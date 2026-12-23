// Best times, accounts and the signing that protects the rooms: the parts that need no browser or network
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeDone, decodeTime, encodeTime, fastest, finishedIn, justFinished, namesText, teamNames, timeText } from '../client/online-data.js';
import { createOnline } from '../client/online.js';
import { accountKeys, roomSecrets, sign, signPeer, verify } from '../client/secrets.js';
import { plainColor, playerColor } from '../client/characters.js';
import { MAPS } from '../client/maps/index.js';
import { RoomHost } from '../client/room-host.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const answer = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });

test('times and names read well', () => {
  assert.equal(timeText(65400), '1:05');
  assert.equal(timeText(3722600), '1:02:03');
  assert.equal(namesText(['Ann']), 'Ann');
  assert.equal(namesText(['Ann', 'Ben', 'Cy']), 'Ann, Ben and Cy');
  assert.deepEqual(teamNames([{ name: ' Ann ' }, { name: '' }, {}]), ['Ann', 'Player', 'Player']);
});

test('only a game that was really played counts', () => {
  const info = MAPS['golden-hour'].info, start = 1e12;
  assert.equal(finishedIn({ startedAt: start, escapedAt: start + 20 * 60000 }, info), 20 * 60000);
  assert.equal(finishedIn({ startedAt: start, escapedAt: start + 10000 }, info), null, 'too fast to be true');
  assert.equal(finishedIn({ startedAt: null, escapedAt: start }, info), null);
  for (const { info: i } of Object.values(MAPS)) assert.ok(fastest(i) >= 5000 && fastest(i) <= 6 * 60000, i.title);
  const now = { map: 'kapow', game: 2, escapedAt: 5 };
  assert.ok(justFinished(now, { map: 'kapow', game: 2, escapedAt: null }));
  assert.ok(!justFinished(now, null), 'joining after the end');
  assert.ok(!justFinished(now, { map: 'kapow', game: 1, escapedAt: null }), 'another game');
  assert.ok(!justFinished(now, { map: 'kapow', game: 2, escapedAt: 5 }), 'already over');
});

test('what the database sends back is cut down to size', () => {
  const time = { ms: 61000, names: ['Ann', 'Ben'], hard: true };
  assert.deepEqual(decodeTime({ fields: encodeTime(time) }), { ms: 61000, names: ['Ann', 'Ben'] });
  const huge = decodeTime({ fields: encodeTime({ ms: 1, names: Array(50).fill('x'.repeat(500)) }) });
  assert.equal(huge.names.length, 10);
  assert.equal(huge.names[0].length, 20);
  assert.equal(decodeTime({ fields: { names: 'junk' } }), null);
  assert.equal(decodeTime(undefined), null);
  assert.deepEqual(decodeDone({ fields: { done: { mapValue: { fields: { kapow: { booleanValue: true }, x: { stringValue: 'y' } } } } } }), ['kapow']);
  assert.deepEqual(decodeDone(null), []);
});

test('without a project set up, nothing is ever asked of the network', async () => {
  const online = createOnline({ config: { projectId: '', apiKey: '' }, storage: memory(), fetch: () => assert.fail('asked') });
  assert.equal(online.enabled, false);
  await online.start();
});

test('signing up sends no username and no password', async () => {
  const sent = [];
  const online = createOnline({
    config: { projectId: 'p', apiKey: 'k' }, storage: memory(),
    fetch: async (url, { body }) => { sent.push(url + body); return answer({ localId: 'u1', idToken: 't', expiresIn: '3600', refreshToken: 'r' }); },
  });
  await online.signUp('Marigold', 'correct horse');
  assert.equal(online.account.name, 'Marigold');
  assert.equal(sent.length, 1);
  assert.doesNotMatch(sent[0], /marigold|horse/i);
  await assert.rejects(online.signUp('a b', 'correct horse'), { reason: 'bad-username' });
  await assert.rejects(online.signUp('Marigold', 'short'), { reason: 'short-password' });
});

test('the same login gives the same scramble, whatever the case of the name; another password does not', async () => {
  const a = await accountKeys('Ann', 'password1'), b = await accountKeys('ANN', 'password1'), c = await accountKeys('Ann', 'password2'), d = await accountKeys('Ben', 'password1');
  assert.deepEqual(a, b);
  assert.notEqual(a.password, c.password);
  assert.notEqual(a.password, d.password);
  assert.match(a.email, /^[0-9a-f]{40}@players\.invalid$/);
});

test('a finished time waits when the network is down, and goes later', async () => {
  const storage = memory();
  const time = { map: 'kapow', ms: 900000, names: ['Ann'], hard: false, floor: 5000 };
  const config = { projectId: 'p', apiKey: 'k' };
  assert.equal(await createOnline({ config, storage, fetch: async () => { throw new Error('down'); } }).submit(time), false);
  const urls = [];
  const online = createOnline({ config, storage, fetch: async (url) => { urls.push(url); return answer(url.includes('runQuery') ? [{}] : {}); } });
  await online.start();
  assert.ok(urls.some((u) => u.includes(':commit')));
  assert.equal(storage.getItem('times.waiting'), '[]');
  assert.deepEqual(online.knownBest('kapow'), { ms: 900000, names: ['Ann'] });
});

test("the matchmaking server never gets a room's code, and signed messages can't be changed, moved or faked", async () => {
  const { address, key } = await roomSecrets('ABCDEFGH'), other = await roomSecrets('ABCDEFGJ');
  assert.match(address, /^[0-9a-f]{40}$/);
  assert.notEqual(address, other.address);
  const offer = { type: 'data', sdp: { type: 'offer', sdp: 'fingerprint' }, metadata: undefined }, about = 'OFFER|a|b';
  const proof = await sign(key, offer, about);
  assert.ok(await verify(key, { sdp: { sdp: 'fingerprint', type: 'offer' }, type: 'data' }, about, proof), 'fields in another order');
  assert.ok(!await verify(key, { ...offer, sdp: { type: 'offer', sdp: 'another fingerprint' } }, about, proof), 'changed on the way');
  assert.ok(!await verify(key, offer, 'OFFER|x|b', proof), 'posing as somebody else');
  assert.ok(!await verify(other.key, offer, about, proof), 'another room');
  for (const junk of [undefined, '', '%%', 5]) assert.ok(!await verify(key, offer, about, junk));
});

test("only messages signed with the room's key get through to PeerJS, in order", async () => {
  const { key } = await roomSecrets('ABCDEFGH'), stranger = (await roomSecrets('HGFEDCBA')).key;
  const wire = [], got = [];
  const peerOf = (id) => ({ id, socket: { send: (m) => wire.push(m) }, _handleMessage: (m) => got.push(m) });
  const guest = peerOf('guest'), host = peerOf('host'), thief = peerOf('guest');
  signPeer(guest, key); signPeer(host, key); signPeer(thief, stranger);
  guest.socket.send({ type: 'HEARTBEAT' });
  for (let n = 0; n < 5; n++) guest.socket.send({ type: 'CANDIDATE', dst: 'host', payload: { n } });
  thief.socket.send({ type: 'OFFER', dst: 'host', payload: { n: 'evil' } });
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(wire.length, 7);
  host._handleMessage({ type: 'OFFER', src: 'guest', payload: { n: 'not signed' } });
  host._handleMessage({ type: 'OFFER', src: 'guest' });
  for (const { type, payload } of wire) if (type !== 'HEARTBEAT') host._handleMessage({ type, src: 'guest', payload });
  host._handleMessage({ type: 'EXPIRE', src: 'x' });
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(got.filter((m) => m.type === 'CANDIDATE').map((m) => m.payload), [0, 1, 2, 3, 4].map((n) => ({ n })));
  assert.ok(!got.some((m) => m.type === 'OFFER'));
  assert.ok(got.some((m) => m.type === 'EXPIRE'), "the server's own messages still arrive");
  assert.throws(() => signPeer({ socket: {} }, key), /peerjs-changed/);
});

test("another player's color can't carry anything but a color", () => {
  assert.equal(plainColor('#ff8800'), '#ff8800');
  assert.equal(plainColor('red;background:url(//x)'), '#888888');
  assert.equal(playerColor({ character: 'nobody', color: '"><img src=x>' }), '#888888');
});

test('only the host can announce a new best time', () => {
  const heard = [];
  const host = new RoomHost('ABCDEFGH', { send: () => {}, broadcast: (msg) => heard.push(msg) });
  for (const id of ['host', 'guest']) host.handle(id, { t: 'join', name: id });
  heard.length = 0;
  host.handle('guest', { t: 'record', map: 'kapow', ms: 1000 });
  assert.equal(heard.length, 0);
  host.handle('host', { t: 'record', map: 'kapow', ms: 1000 });
  assert.deepEqual(heard, [{ t: 'record', map: 'kapow', ms: 1000 }]);
});
