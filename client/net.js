// Peer-to-peer transport. The player who creates a room hosts it: their browser runs
// RoomHost, and everyone else connects straight to them over WebRTC. PeerJS's free
// public broker only introduces the browsers to each other.
//
// Positions travel on a second, unordered channel between the same two browsers (see
// move-relay.js), so a lost packet never stalls the room; everything else stays reliable.
//
// Privacy: the room is a star. Guests only ever connect to the host (game data and voice,
// see voice.js), never to each other, so no guest can learn another guest's IP address.
// Inside the room players are known by random ids, not by their PeerJS ids: a PeerJS id is
// an address another browser could open a connection to (and read its IP from), so only
// the host's transport knows them.
//
// The broker itself isn't trusted either: it only ever sees a scramble of the room's code, and
// what the browsers send each other through it is signed with a key made from that code
// (secrets.js). Whoever runs it, or breaks into it, can't join, listen in or pose as the host.
import Peer from 'peerjs';
import { roomSecrets, signPeer } from './secrets.js';
import { RoomHost } from './room-host.js';
import { MOVE_CHANNEL, RELAY_MS, counter, freshness, createMoveBatcher, unbatch } from './move-relay.js';

const ID_PREFIX = 'escroom3d-v2-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CONNECT_TIMEOUT_MS = 15000;
export const HOST_PLAYER_ID = 'host'; // the host's id inside the room

// A fresh random id for a player inside the room (never their PeerJS id)
export function playerId() {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return 'p' + [...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}

// `npm run dev:local` (vite --mode lan) uses a broker on this machine instead of the public one.
const PEER_OPTIONS = __PEER_LOCAL__
  ? { host: location.hostname, port: __PEER_PORT__, path: '/peer', secure: false }
  : {};

// A room's code is its only secret, so it has to be long enough that nobody can guess it
// (32 possible characters, 8 of them: over a trillion codes)
const CODE_LENGTH = 8;
export function randomCode(length = CODE_LENGTH) {
  return [...crypto.getRandomValues(new Uint8Array(length))].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}
// How a code is written for people: ABCD-EFGH
export const codeText = (code) => code.replace(/^(.{4})(.{4})$/, '$1-$2');

// Working out a room's address and key takes a moment, so it's done ahead: for the next room
// we might make, or for the one we've been invited to
let spare = null;
export function prepareRoom(code) {
  if (!code) code = (spare ??= randomCode());
  roomSecrets(code).catch(() => {});
}
export function nextCode() {
  const code = spare ?? randomCode();
  spare = null;
  return code;
}

export function normalizeCode(text) {
  return String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function openPeer(id, key) {
  return new Promise((resolve, reject) => {
    const peer = id ? new Peer(id, PEER_OPTIONS) : new Peer(PEER_OPTIONS);
    try { signPeer(peer, key); } catch (err) { peer.destroy(); return reject(err); }
    const fail = (err) => { peer.destroy(); reject(err); };
    peer.once('open', () => { peer.off('error', fail); resolve(peer); });
    peer.once('error', fail);
  });
}

// Calls onGone once when the other side goes away. PeerJS's own 'close' event doesn't
// always fire when a tab is closed, so also watch the underlying WebRTC connection.
function watchConnection(conn, onGone) {
  let done = false;
  let timer;
  const gone = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    onGone();
  };
  const check = () => {
    const state = conn.peerConnection?.connectionState;
    clearTimeout(timer);
    if (state === 'failed' || state === 'closed') gone();
    // 'disconnected' can recover on its own, so give it a few seconds
    else if (state === 'disconnected') timer = setTimeout(() => { if (conn.peerConnection?.connectionState !== 'connected') gone(); }, 4000);
  };
  conn.peerConnection?.addEventListener('connectionstatechange', check);
  conn.dataChannel?.addEventListener('close', gone);
  conn.on('close', gone);
  conn.on('error', gone);
}

// A session looks the same to the game whether we host or join:
// { selfId, hostId, peer, isHost, code, send(msg), onMessage(fn), close() }
// `peer` is the PeerJS object. selfId is our id inside the room; a guest learns it from the
// host's welcome. The host's session also has peerIdOf(playerId) (voice.js calls guests
// with it); a guest's has hostPeerId, the only PeerJS id it ever needs.

// options: { map, debug, hard, intro } for the RoomHost
export async function hostRoom(code, { map, debug = false, hard = false, intro = false } = {}) {
  const { address, key } = await roomSecrets(code);
  const peer = await openPeer(ID_PREFIX + address, key);
  const conns = new Map(); // player id -> data connection
  const moveConns = new Map(); // player id -> the guest's positions channel
  const idByPeer = new Map(); // PeerJS id -> player id
  const batch = createMoveBatcher();
  const moves = freshness();
  let deliver = () => {};
  const self = HOST_PLAYER_ID;

  const host = new RoomHost(code, {
    map,
    debug,
    hard,
    intro,
    // (a guest's welcome says positions can go on their own channel)
    send: (id, msg) => (id === self ? deliver(msg) : conns.get(id)?.send(msg?.t === 'welcome' ? { ...msg, moveChannel: MOVE_CHANNEL } : msg)),
    broadcast: (msg, except) => {
      if (except !== self) deliver(msg);
      // others' moves wait for the next batch (a few milliseconds)
      if (msg?.t === 'moved') { batch.add(msg.player); return; }
      for (const [id, conn] of conns) if (id !== except && conn.open) conn.send(msg);
    },
  });
  const relay = setInterval(() => {
    for (const [id, msg] of batch.flush(conns.keys())) {
      const quick = moveConns.get(id);
      (quick?.open ? quick : conns.get(id))?.send(msg);
    }
  }, RELAY_MS);
  // A move is handled only if it's newer than the last one from that player
  const takeMove = (id, msg) => { if (moves.fresh(id, msg.n)) host.handle(id, msg); };

  peer.on('connection', (conn) => {
    if (conn.label === MOVE_CHANNEL) {
      // a guest's positions channel: only from a guest already in the room
      conn.on('open', () => {
        const id = idByPeer.get(conn.peer);
        if (!id) { conn.close(); return; }
        moveConns.get(id)?.close();
        moveConns.set(id, conn);
      });
      conn.on('data', (msg) => {
        const id = idByPeer.get(conn.peer);
        if (id && moveConns.get(id) === conn && msg?.t === 'move') takeMove(id, msg);
      });
      return;
    }
    const id = playerId();
    conn.on('open', () => {
      conns.set(id, conn);
      idByPeer.set(conn.peer, id);
      watchConnection(conn, () => {
        if (conns.get(id) !== conn) return;
        conns.delete(id);
        idByPeer.delete(conn.peer);
        moveConns.get(id)?.close();
        moveConns.delete(id);
        moves.forget(id);
        batch.forget(id);
        host.leave(id);
      });
    });
    conn.on('data', (msg) => (msg?.t === 'move' ? takeMove(id, msg) : host.handle(id, msg)));
  });
  // Lost the broker: guests already connected keep playing, but new ones can't join until we reconnect.
  peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => peer.reconnect(), 2000); });
  addEventListener('pagehide', () => peer.destroy());

  return {
    selfId: self,
    hostId: self,
    peer,
    isHost: true,
    code,
    peerIdOf: (id) => conns.get(id)?.peer ?? null,
    send: (msg) => queueMicrotask(() => host.handle(self, msg)),
    onMessage: (fn) => { deliver = fn; },
    close: () => { clearInterval(relay); for (const c of [...conns.values(), ...moveConns.values()]) c.close(); peer.destroy(); },
  };
}

export async function joinRoom(code, name) {
  const { address, key } = await roomSecrets(code);
  const hostPeerId = ID_PREFIX + address;
  const peer = await openPeer(null, key);
  const conn = peer.connect(hostPeerId, { reliable: true, serialization: 'json' });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => fail(new Error('timeout')), CONNECT_TIMEOUT_MS);
    function fail(err) { clearTimeout(timer); peer.destroy(); reject(err); }
    peer.once('error', (err) => fail(err.type === 'peer-unavailable' ? new Error('no-room') : err));
    conn.once('open', () => { clearTimeout(timer); resolve(); });
  });

  // Nobody but the host should know our PeerJS id; refuse anything that finds it anyway
  peer.on('connection', (c) => c.close());

  let deliver = () => {};
  let closed = false;
  let quick = null; // the positions channel, once the host offers one
  const number = counter();
  const fresh = freshness();
  const receive = (msg) => { for (const m of unbatch(msg, (from, n) => fresh.fresh(from, n))) deliver(m); };
  const session = {
    selfId: null, // set from the host's welcome
    hostId: HOST_PLAYER_ID,
    hostPeerId,
    peer,
    isHost: false,
    code,
    send: (msg) => {
      if (msg?.t === 'move') {
        const m = { ...msg, n: number() };
        return quick?.open ? quick.send(m) : conn.open && conn.send(m);
      }
      return conn.open && conn.send(msg);
    },
    onMessage: (fn) => { deliver = fn; },
    close: () => { closed = true; quick?.close(); conn.close(); peer.destroy(); },
  };
  conn.on('data', (msg) => {
    if (msg?.t === 'welcome' && typeof msg.you?.id === 'string') {
      session.selfId = msg.you.id;
      if (msg.moveChannel === MOVE_CHANNEL && !quick) {
        quick = peer.connect(hostPeerId, { reliable: false, serialization: 'json', label: MOVE_CHANNEL });
        quick.on('data', receive);
        quick.on('error', () => {}); // positions just fall back to the main channel
      }
    }
    receive(msg);
  });
  watchConnection(conn, () => { if (!closed) deliver({ t: 'host-left' }); });
  addEventListener('pagehide', () => conn.close());
  return session;
}
