// Peer-to-peer transport. The player who creates a room hosts it: their browser runs
// RoomHost, and everyone else connects straight to them over WebRTC. PeerJS's free
// public broker only introduces the browsers to each other.
import Peer from 'peerjs';
import { RoomHost } from './room-host.js';

const ID_PREFIX = 'escroom3d-v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CONNECT_TIMEOUT_MS = 15000;

// `npm run dev:local` (vite --mode lan) uses a broker on this machine instead of the public one.
const PEER_OPTIONS = __PEER_LOCAL__
  ? { host: location.hostname, port: __PEER_PORT__, path: '/peer', secure: false }
  : {};

export function randomCode(length = 5) {
  let code = '';
  for (let i = 0; i < length; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

export function hostPeerId(code) {
  return ID_PREFIX + code;
}

export function normalizeCode(text) {
  return String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function openPeer(id) {
  return new Promise((resolve, reject) => {
    const peer = id ? new Peer(id, PEER_OPTIONS) : new Peer(PEER_OPTIONS);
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
// { selfId, peer, isHost, code, send(msg), onMessage(fn), close() }
// `peer` is the PeerJS object; player ids are PeerJS ids, so players can reach each other directly.

// options: { map, debug } for the RoomHost
export async function hostRoom(code, { map, debug = false } = {}) {
  const peer = await openPeer(hostPeerId(code));
  const conns = new Map();
  let deliver = () => {};

  const host = new RoomHost(code, {
    map,
    debug,
    send: (id, msg) => (id === peer.id ? deliver(msg) : conns.get(id)?.send(msg)),
    broadcast: (msg, except) => {
      if (except !== peer.id) deliver(msg);
      for (const [id, conn] of conns) if (id !== except && conn.open) conn.send(msg);
    },
  });

  peer.on('connection', (conn) => {
    conn.on('open', () => {
      conns.set(conn.peer, conn);
      watchConnection(conn, () => {
        conns.delete(conn.peer);
        host.leave(conn.peer);
      });
    });
    conn.on('data', (msg) => host.handle(conn.peer, msg));
  });
  // Lost the broker: guests already connected keep playing, but new ones can't join until we reconnect.
  peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => peer.reconnect(), 2000); });
  addEventListener('pagehide', () => peer.destroy());

  return {
    selfId: peer.id,
    peer,
    isHost: true,
    code,
    send: (msg) => queueMicrotask(() => host.handle(peer.id, msg)),
    onMessage: (fn) => { deliver = fn; },
    close: () => { for (const c of conns.values()) c.close(); peer.destroy(); },
  };
}

export async function joinRoom(code, name) {
  const peer = await openPeer();
  const conn = peer.connect(hostPeerId(code), { reliable: true, serialization: 'json' });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => fail(new Error('timeout')), CONNECT_TIMEOUT_MS);
    function fail(err) { clearTimeout(timer); peer.destroy(); reject(err); }
    peer.once('error', (err) => fail(err.type === 'peer-unavailable' ? new Error('no-room') : err));
    conn.once('open', () => { clearTimeout(timer); resolve(); });
  });

  let deliver = () => {};
  let closed = false;
  conn.on('data', (msg) => deliver(msg));
  watchConnection(conn, () => { if (!closed) deliver({ t: 'host-left' }); });
  addEventListener('pagehide', () => conn.close());

  return {
    selfId: peer.id,
    peer,
    isHost: false,
    code,
    send: (msg) => conn.open && conn.send(msg),
    onMessage: (fn) => { deliver = fn; },
    close: () => { closed = true; conn.close(); peer.destroy(); },
  };
}
