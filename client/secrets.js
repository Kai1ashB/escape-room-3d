// Keeping the services this game leans on from learning anything worth stealing. The two of them
// (PeerJS's matchmaking server and the Firebase project) are treated as if they could be broken
// into any day:
//   - the matchmaking server never learns a room's code, and what the players' browsers say to
//     each other through it is signed, so it can't change it, pose as somebody or listen in
//   - Firebase never gets a username or a password, only scrambles of them that can't be undone
// Everything here is the browser's own cryptography (WebCrypto).

const ROUNDS = 600000; // slow on purpose (a fraction of a second): guessing costs this much per try
const bytesOf = (text) => new TextEncoder().encode(text);
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

// Scrambles a text one way: the same text and salt always give the same bytes, and there's no way back
async function stretch(text, salt, bytes) {
  const key = await crypto.subtle.importKey('raw', bytesOf(text), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytesOf(salt), iterations: ROUNDS }, key, bytes * 8));
}

// ---------- Accounts ----------
// What Firebase knows an account by: { email, password }, both scrambles. The email is at an
// address that can't exist. (The password's scramble depends on the username, so two people with
// the same password don't look alike.)
export async function accountKeys(username, password) {
  const name = username.toLowerCase();
  const [who, secret] = await Promise.all([
    stretch(name, 'escape-room-3d/account-name', 20),
    stretch(password, `escape-room-3d/account-password/${name}`, 32),
  ]);
  return { email: `${hex(who)}@players.invalid`, password: hex(secret) };
}

// ---------- Rooms ----------
// From a room's code: the address the matchmaking server knows it by, and the key that signs
// what goes through that server. The code itself only travels between the players.
const rooms = new Map(); // code -> promise of { address, key }
export function roomSecrets(code) {
  if (!rooms.has(code)) {
    const made = stretch(code, 'escape-room-3d/room', 52).then(async (bits) => ({
      address: hex(bits.subarray(0, 20)),
      key: await crypto.subtle.importKey('raw', bits.subarray(20), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']),
    }));
    made.catch(() => rooms.delete(code));
    rooms.set(code, made);
  }
  return rooms.get(code);
}

// The same text for the same value, however a server on the way ordered its fields
const plain = (v) => (Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, plain(v[k])])) : v);
const textOf = (value, about) => bytesOf(`${about}|${JSON.stringify(plain(JSON.parse(JSON.stringify(value))))}`);

// about: who it's from, who it's to and what it is, so a signed message can't be passed off as another one
export async function sign(key, value, about) {
  return toBase64(new Uint8Array(await crypto.subtle.sign('HMAC', key, textOf(value, about))));
}
// False if it was signed with another key, or changed on the way
export async function verify(key, value, about, proof) {
  try { return await crypto.subtle.verify('HMAC', key, fromBase64(proof), textOf(value, about)); } catch { return false; }
}

// Signs everything a PeerJS object sends another browser through the matchmaking server (the
// offers, answers and network addresses that set up a connection), and drops whatever arrives
// without this room's signature. Those messages carry the fingerprints of the keys the browsers
// then encrypt all their traffic with, so with them signed nobody in the middle can swap in their
// own and listen. (They're signed, not hidden: the public server only passes on messages it can
// recognize, and all they give away are the network addresses of whoever connects to it anyway.)
const SIGNED = new Set(['OFFER', 'ANSWER', 'CANDIDATE']);
export function signPeer(peer, key) {
  const { socket } = peer;
  // (these are PeerJS's insides: if an update moves them, refuse to connect rather than go unsigned)
  if (typeof socket?.send !== 'function' || typeof peer._handleMessage !== 'function') throw new Error('peerjs-changed');
  const send = socket.send.bind(socket), handle = peer._handleMessage.bind(peer);
  let sending = Promise.resolve(), taking = Promise.resolve(); // one at a time, so they stay in order
  socket.send = (msg) => {
    if (!SIGNED.has(msg?.type)) return send(msg);
    const { type, dst, payload } = msg;
    sending = sending
      .then(async () => send({ ...msg, payload: { ...payload, proof: await sign(key, payload, `${type}|${peer.id}|${dst}`) } }))
      .catch((err) => console.warn('[net] could not sign a message', err));
  };
  peer._handleMessage = (msg) => {
    if (!SIGNED.has(msg?.type)) return handle(msg);
    const { proof, ...payload } = msg.payload ?? {};
    taking = taking
      .then(async () => {
        if (await verify(key, payload, `${msg.type}|${msg.src}|${peer.id}`, proof)) handle({ ...msg, payload });
        else console.warn('[net] ignored a message that was not from this room');
      })
      .catch((err) => console.warn('[net] could not take a message', err));
  };
}
