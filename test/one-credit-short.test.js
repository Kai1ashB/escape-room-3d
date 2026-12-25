// One Credit Short (map 28): every puzzle, on the rules the host runs, and the man they're hiding from. Time is simulated.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../client/maps/one-credit-short/school.js';
import * as L from '../client/maps/one-credit-short/leon.js';
import * as C from '../client/maps/one-credit-short/car.js';
import * as D from '../client/maps/one-credit-short/data.js';
import * as W from '../client/maps/one-credit-short/words.js';
import * as R from '../client/maps/one-credit-short/rules.js';

function game(n = 2, seed = 7) {
  const room = { players: new Map(), puzzle: R.createPuzzle(D.seeded(seed)), startedAt: null, escapedAt: null };
  let now = Date.now();
  const G = {
    room, get p() { return room.puzzle; }, get g() { return room.puzzle.game; }, get now() { return now; }, ids: Array.from({ length: n }, (_, i) => `p${i}`),
    join(id) { const pl = { id, slot: room.players.size, position: [0, 1.6, 0], rotationY: 0 }; pl.position = R.spawn(room, pl); room.players.set(id, pl); R.onJoin(room, pl, now); },
    leave(id) { room.players.delete(id); R.onLeave(room, id); },
    at(id, at, y = 0) { room.players.get(id).position = [at[0], y + 1.6, at[at.length - 1]]; },
    pos(id) { const q = room.players.get(id).position; return [q[0], q[2]]; },
    do(id, action, payload) { return R.act(room, id, action, payload, now); },
    tick(ms) { const n = Math.ceil(ms / 250); for (let k = 0; k < n; k++) { now += ms / n; R.act(room, [...room.players.keys()][0], 'tick', {}, now); } },
    until(what, most = 200000) { for (let k = 0; k < most; k += 250) { if (what()) return k; G.tick(250); } throw new Error(`never happened: ${what}`); },
    pose: () => R.poseOf(room.puzzle, now),
    get why() { return room.puzzle.leon.why ?? room.puzzle.leon.mode; },
  };
  for (const id of G.ids) G.join(id);
  return G;
}
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); if (reason) assert.equal(r.reason, reason); return r; };
const seeds = (n) => Array.from({ length: n }, (_, i) => i * 7919 + 3);

// ----- Doing each job the way a team would -----
const phone = (G, id, k) => G.at(id, S.phoneAt(k).stand);
function callHim(G, id, from, to, as, pick = 0) { // rings him up and always gives the answer `pick`
  phone(G, id, from); ok(G.do(id, 'ring', { to, as })); G.until(() => G.p.call?.got || !G.p.call);
  while (G.p.call && !G.p.call.end && !G.p.call.last) { G.tick(R.READ_MS + 250); const c = G.p.call, i = c.menu.findIndex((m) => m === pick || (pick === 0 && m >= 10 && m < 100)); G.do(id, 'say', { i }); }
}
function record(G, id = 'p0') { G.at(id, S.SPOTS.reader); for (const k of ['record', 'table', 'memo']) { const [c, r] = G.g.frames[k]; assert.equal(ok(G.do(id, 'film', { c, r })).k, k); } }
function keys(G, id = 'p0') { G.at(id, [23, 4.4]); ok(G.do(id, 'dial', { n: G.g.comb })); }
function plan(G, id = 'p0') { G.at(id, [-27.5, 0]); G.g.order.forEach((c, i) => { if (G.p.board[i] !== c) ok(G.do(id, 'slot', { i, c })); }); ok(G.do(id, 'submit')); }
function walkCard(G, id = 'p0', mps = 2.8) {
  G.at(id, [-27.5, 0]); ok(G.do(id, 'take', { what: 'card' }));
  G.g.order.forEach((c, i) => {
    const at = S.frontOf({ x: S.clockAt(S.CLASSES[c]).at[0], z: S.clockAt(S.CLASSES[c]).at[1], out: S.clockAt(S.CLASSES[c]).out }, 0.8);
    if (i) { const m = S.walkMeters(S.CLASSES[G.g.order[i - 1]], S.CLASSES[c], true) + 2; if (D.BY_HALLS[G.g.order[i - 1]][c] > 4) G.at(id, [-9, 0]); G.tick((m / mps) * 1000); }
    G.at(id, at); assert.equal(ok(G.do(id, 'punch', { k: c })).n, i + 1);
  });
}
const carry = (G, id, what, payload) => { G.at(id, R.HOMES[what]); ok(G.do(id, 'take', { what, ...payload })); G.at(id, R.PLACES[what]); return G.do(id, 'place'); };
const CAR = [
  [[-2, 1, 6.1], [-1, 1, 7.2], [-2, 1, 9], [0, 1, 8.6], [2, -1, 5.9], [-2, -1, 4.1]],
  [[0, 1, 7.5], [1, 1, 2.7], [-2, 1, 12.1], [-1, 1, 7.9], [2, -1, 4.4], [-2, -1, 5.6]],
  [[2, 1, 9.6], [-2, 1, 16.2], [2, 1, 3.9], [-2, 1, 3.3], [2, -1, 4.5], [-2, -1, 3.6]],
];
function park(G) {
  for (const [id, k] of [['p0', 'wheel'], ['p1', 'pedals']]) { G.at(id, R.seatSpot(G.p, k, G.now)); ok(G.do(id, 'seat', { k })); }
  for (const [w, g, m] of CAR[G.g.car]) {
    if (G.p.car.w !== w) ok(G.do('p0', 'steer', { w }));
    ok(G.do('p1', 'pedal', { g })); G.tick((m / (g > 0 ? C.FORWARD : C.BACK)) * 1000); if (!G.p.done.car) ok(G.do('p1', 'pedal', { g: 0 }));
  }
}

test('the map is what the lobby says it is, and it takes two', () => {
  assert.deepEqual([R.info.minPlayers, R.info.maxPlayers, R.info.difficulty, R.info.look], [2, 5, 7.5, 'homeroom']);
  const G = game(1); assert.equal(G.room.startedAt, null); no(G.do('p0', 'pop', { n: 1 }), 'need-two');
  G.join('p1'); assert.ok(G.room.startedAt); assert.equal(R.stageOf(G.p), 'evening');
  assert.ok(Math.hypot(G.pose().x, G.pose().z - 10) > 12, 'he starts far from the lobby');
});

test('every shuffle can be solved, and by the halls alone the schedule never can', () => {
  for (const s of seeds(150)) {
    const g = D.shuffleGame(D.seeded(s));
    assert.deepEqual(D.schedules(g.offer, true), [g.order]); assert.equal(D.schedules(g.offer, false).length, 0);
    const nearly = D.PERMS.filter((o) => D.fits(o, g.offer)); assert.ok(nearly.length >= 5 && nearly.length <= 12);
    const i = g.order.indexOf(1), j = g.order.indexOf(5); assert.equal(Math.abs(i - j), 1, 'History and Math, across the grass');
    // the lockers: exactly one set of pushes, and the smallest number first
    let ways = 0; for (let m = 0; m < 4096; m++) { let row = Array(12).fill(false); for (let k = 1; k <= 12; k++) if (m & (1 << (k - 1))) row = D.swing(row, k); if (row.every((on, q) => on === g.photo[q])) ways++; }
    if (s < 40000) assert.equal(ways, 1);
    let row = Array(12).fill(false); for (const k of D.pushesFor(g.photo)) row = D.swing(row, k); assert.deepEqual(row, g.photo);
    // the cake
    assert.ok([7, 8].includes(D.CAKES.get(D.cakeKey(g.cake)))); let cake = g.cake, n = 0;
    while (D.cakeKey(cake) !== D.cakeKey(D.CAKE_DONE)) { const d = D.CAKES.get(D.cakeKey(cake)); cake = [0, 1, 2, 3, 4].map((q) => D.turnOver(cake, q)).find((c) => D.CAKES.get(D.cakeKey(c)) === d - 1); assert.ok(cake); n++; } assert.ok(n <= 8);
    // the music: one key only, and nothing that could pass for it
    let good = 0; const idx = [0, 1, 2, 3, 4, 5, 6, 7];
    if (s < 160000) { for (const a of idx) for (const b of idx) for (const c of idx) for (const d of idx) if (new Set([a, b, c, d]).size === 4 && D.inTune(g.sheets, [a, b, c, d], g.tune)) good++; assert.equal(good, 1); }
    // the banner
    const has = D.stencilsFor(g.missing); assert.equal(g.missing.length, 3);
    for (const l of D.LETTERS) assert.ok(has.some((q) => [0, 1, 2, 3].some((t) => D.readsAs(q, t) === l)), `a stencil for ${l}`);
    for (const l of g.missing) assert.ok(!has.includes(l));
    // the film and the padlock
    const f = Object.values(g.frames).map(String); assert.equal(new Set(f).size, 3); assert.ok(g.comb.every((c) => c >= 0 && c < D.TICKS)); assert.equal(new Set(g.comb).size >= 2, true);
  }
});

test('the wall can say every flavor, and every shape a tune has is its own', () => {
  for (const f of D.FLAVORS) { const w = D.spellings(f); assert.ok(w.length, f); assert.ok(w.every((a) => D.said(a) === f && a.length <= 8)); }
  assert.equal(new Set(D.TUNES.map((t) => D.shapeOf(t).join())).size, D.TUNES.length);
  assert.equal(D.ELEMENTS.length, 118); assert.equal(new Set(D.ELEMENTS.map((_, i) => D.cellOf(i + 1).join())).size, 118);
  for (let i = 0; i < 118; i++) { const [x, y] = S.tileAt(D.cellOf(i + 1)); assert.ok(x > -9.4 && x < 0.9 && y > 0.5 && y < 3, D.ELEMENTS[i]); }
});

test('he walks his rounds without a jump, and stays where he belongs', () => {
  for (const east of [1, -1]) for (const west of [1, -1]) {
    const r = L.roundOf({ east, west }); let was = null; const seen = new Set();
    for (let t = 0; t < r.T * 2; t += 0.1) {
      const q = L.onRound(r, t); assert.ok(['hall', 'closet'].includes(S.placeOf(q.x, q.z)), `${q.x} ${q.z}`);
      if (was) assert.ok(Math.hypot(q.x - was.x, q.z - was.z) < L.SPEED * 0.1 + 0.02); was = q; seen.add(q.why);
    }
    for (const w of ['trophies', 'clock', 'fern', 'fountain', 'moose', 'coffee']) assert.ok(seen.has(w), w);
    for (const p of [[0, 10], [18, 5], [-18, -3], [7, -10], [-9, 10]]) assert.ok(Number.isFinite(L.whenAt(r, p, 50)));
  }
});

test('what he sees is what the flashlight shows', () => {
  const he = { x: 0, z: 10, a: Math.PI / 2 }; // looking east down the south hall
  assert.ok(L.sees(he, 5, 10) > 0.6); assert.ok(L.sees(he, 8.9, 10) > 0.35); assert.equal(L.sees(he, 9.5, 10), 0); assert.equal(L.sees(he, -4, 10), 0); assert.ok(L.sees(he, -0.8, 10) > 0.9, 'close behind him');
  assert.equal(L.sees(he, 6, 14), 0, 'in the library'); assert.equal(L.sees(he, 0, 13), 0, 'in the lobby'); assert.equal(L.sees({ x: 18, z: 10, a: 0 }, 18, 5), 0, 'behind his back');
  assert.equal(L.sees({ x: 14, z: 10, a: Math.PI / 4 }, 18, 4), 0, 'not around a corner');
  assert.ok(L.sees({ x: 22.6, z: 5.8, a: Math.PI / 2 }, 24, 6) > 0, 'in his closet');
});

test('the telephones: he goes, he talks, he lets three things slip', () => {
  const G = game(2);
  phone(G, 'p0', 'office'); no(G.do('p0', 'ring', { to: 'office', as: 'cap' }), 'bad'); no(G.do('p0', 'ring', { to: 'art', as: 'again' }), 'bad');
  for (const [as, to] of [['cap', 'art'], ['cake', 'history'], ['name', 'band']]) {
    callHim(G, 'p0', 'office', to, as); assert.equal(G.p.facts[as], true); assert.equal(S.placeOf(G.pose().x, G.pose().z), to); G.until(() => !G.p.call); G.until(() => G.p.leon.mode === 'round');
  }
  assert.ok(R.knowsYou(G.p, 'cap')); callHim(G, 'p0', 'office', 'math', 'cap'); G.until(() => !G.p.call); // only a short talk
  // the wrong thing to say, and saying nothing
  const H = game(2); callHim(H, 'p0', 'library', 'chem', 'cap', 2); assert.equal(H.p.call.end.why, 'bad'); assert.equal(H.p.facts.cap, false); H.until(() => !H.p.call); no(H.do('p0', 'ring', { to: 'chem', as: 'cap' }), 'jammed'); H.tick(R.JAM_MS); ok(H.do('p0', 'ring', { to: 'chem', as: 'cap' }));
  H.until(() => H.p.call?.got); H.tick(R.SILENT_MS + 500); assert.equal(H.p.call?.end?.why, 'slow'); H.until(() => !H.p.call && H.p.leon.mode === 'round');
  // one so-so answer is forgiven, two aren't
  phone(H, 'p0', 'library'); ok(H.do('p0', 'ring', { to: 'math', as: 'name' })); H.until(() => H.p.call.got); H.tick(1500); ok(H.do('p0', 'say', { i: H.p.call.menu.indexOf(1) })); assert.equal(H.p.call.menu.length, 2); assert.ok(H.p.call.keep); H.tick(1500); ok(H.do('p0', 'say', { i: H.p.call.menu.indexOf(0) })); H.tick(1500); H.do('p0', 'say', { i: H.p.call.menu.indexOf(1) }); assert.equal(H.p.call.end.why, 'meh');
  // walking off in the middle
  H.until(() => !H.p.call && H.p.leon.mode === 'round'); phone(H, 'p0', 'art'); ok(H.do('p0', 'ring', { to: 'math', as: 'moose' })); H.until(() => H.p.call.got); H.tick(1500); ok(H.do('p0', 'say', { i: H.p.call.menu.findIndex((m) => m >= 10 && m < 100) })); H.at('p0', [12, -18]); H.tick(500); assert.equal(H.p.call.end.why, 'gone'); H.until(() => !H.p.call);
  phone(H, 'p0', 'art'); ok(H.do('p0', 'ring', { to: 'math', as: 'moose' })); assert.equal(H.p.call.step, 2, 'where was I'); H.leave('p0'); H.until(() => !H.p.call, 4000); H.until(() => H.p.leon.mode === 'round');
});

test('how long a story keeps him: a minute, if you take your time', () => {
  const G = game(2); phone(G, 'p0', 'office'); ok(G.do('p0', 'ring', { to: 'art', as: 'mitten' })); G.until(() => G.p.call.got); const t = G.now;
  while (G.p.call && !G.p.call.end) { G.tick(R.SILENT_MS - 1000); if (!G.p.call || G.p.call.end) break; if (!G.p.call.last) ok(G.do('p0', 'say', { i: G.p.call.menu.findIndex((m) => m < 100) })); }
  assert.ok(G.now - t > 60000 && G.now - t < 90000, `${G.now - t}`);
});

test('getting caught: a cookie, the lobby, and the lost and found', () => {
  const G = game(2); G.at('p0', S.SPOTS.antler); ok(G.do('p0', 'take', { what: 'antler' }));
  const face = (id, d = 3) => { const q = G.pose(); G.at(id, [q.x + Math.sin(q.a) * d, q.z + Math.cos(q.a) * d]); };
  G.until(() => G.pose().moving); face('p0'); no(G.do('p0', 'caught'), 'safe'); assert.ok(R.hasPass(G.p, 'p0'));
  G.at('p0', [0, 15]); ok(G.do('p0', 'drop')); face('p1'); assert.equal(ok(G.do('p1', 'caught')).what, null); assert.equal(G.p.cookies, 1); assert.equal(G.why, 'cookie');
  G.until(() => G.p.leon.mode === 'round'); G.at('p0', [0, 15]); no(G.do('p0', 'caught'), 'safe');
  G.p.items.diploma.at = 'home'; G.at('p1', R.HOMES.diploma); ok(G.do('p1', 'take', { what: 'diploma' })); G.until(() => G.pose().moving && G.p.leon.mode === 'round'); face('p1'); assert.equal(ok(G.do('p1', 'caught')).what, 'diploma'); assert.equal(G.p.items.diploma.at, 'lost');
  G.at('p1', S.SPOTS.lost); ok(G.do('p1', 'take', { what: 'diploma' }));
});

test('hiding, running, and what he tidies away', () => {
  const G = game(2); G.at('p0', S.frontOf(S.HIDES[0])); const r = ok(G.do('p0', 'hide', { i: 0 })); assert.deepEqual([r.to[0], r.to[2]], S.insideHide(0)); G.at('p1', S.frontOf(S.HIDES[0])); no(G.do('p1', 'hide', { i: 0 }), 'taken'); no(G.do('p0', 'pop', { n: 5 }), 'in-locker'); ok(G.do('p0', 'unhide'));
  G.until(() => G.p.leon.mode === 'round' && G.pose().moving); let q = G.pose(); G.at('p1', [q.x - Math.sin(q.a) * 4, q.z - Math.cos(q.a) * 4]);
  if (S.placeOf(...G.pos('p1')) === 'hall') { ok(G.do('p1', 'run')); assert.equal(G.why, 'listen'); q = G.pose(); assert.ok(L.sees(q, ...G.pos('p1')) > 0, 'he turned around'); }
  G.until(() => G.p.leon.mode === 'round');
  G.p.items.folder.at = [18, 0, -5]; G.until(() => G.p.items.folder.at === 'lost');
  G.p.row = G.p.row.map((_, i) => i < 3); G.until(() => !G.p.row.some(Boolean));
  // a loose locker brings him over, and he shuts it
  G.until(() => G.p.leon.mode === 'round' && G.pose().moving && S.LOOSE.some((l, n) => L.noticed(G.pose(), [{ n, at: S.frontOf(l, 0.3) }])));
  const n = S.LOOSE.findIndex((l, i) => L.noticed(G.pose(), [{ n: i, at: S.frontOf(l, 0.3) }])); G.at('p1', S.frontOf(S.LOOSE[n])); ok(G.do('p1', 'pop', { n })); G.at('p1', [0, 16]); G.tick(250); assert.equal(G.why, 'locker'); G.until(() => G.why === 'look'); assert.equal(G.p.loose[n], undefined); G.at('p1', S.frontOf(S.LOOSE[n])); no(G.do('p1', 'pop', { n }), 'tight'); G.at('p1', [0, 16]); G.until(() => G.p.leon.mode === 'round');
  G.tick(R.TIGHT_MS); G.at('p1', S.frontOf(S.LOOSE[n])); if (!L.noticed(G.pose(), [{ n, at: S.frontOf(S.LOOSE[n], 0.3) }])) { ok(G.do('p1', 'pop', { n })); G.at('p1', [0, 16]); }
});

test('the record, the key box and the schedule', () => {
  const G = game(2); G.at('p0', [23, 4.4]); no(G.do('p0', 'dial', { n: [1, 2, 3] }), 'dial-wrong'); no(G.do('p0', 'dial', { n: G.g.comb }), 'jammed'); G.tick(R.JAM_MS);
  record(G); keys(G); assert.ok(G.p.done.keys && G.p.read.record && G.p.read.table && G.p.read.memo);
  assert.ok(W.NOTES.record.text(G.g).includes(G.g.comb.join(' - ')));
  G.at('p0', [-27.5, 0]); no(G.do('p0', 'submit'), 'board-empty'); no(G.do('p0', 'take', { what: 'card' }), 'bad');
  const bad = D.PERMS.find((o) => D.fits(o, G.g.offer) && !D.makesIt(o, D.ACROSS)); bad.forEach((c, i) => G.do('p0', 'slot', { i, c })); G.g.order.forEach(() => 0);
  bad.forEach((c, i) => { if (G.p.board[i] !== c) ok(G.do('p0', 'slot', { i, c })); }); no(G.do('p0', 'submit'), 'too-slow'); G.tick(R.JAM_MS * 2);
  const never = D.PERMS.find((o) => !D.fits(o, G.g.offer)); never.forEach((c, i) => { if (G.p.board[i] !== c) ok(G.do('p0', 'slot', { i, c })); }); no(G.do('p0', 'submit'), 'not-offered'); G.tick(R.JAM_MS * 3);
  plan(G); assert.equal(G.p.items.card.at, 'home');
});

test('walking the card: in time, on foot, and by one person', () => {
  for (const s of [7, 11, 23, 40]) {
    const G = game(2, s); G.p.leon = { mode: 'stand', t0: G.now, at: [22.6, 5.8], a: 0, ms: 1e9, why: 'coffee' }; plan(G); walkCard(G); assert.ok(G.p.done.walk); G.at('p0', S.SPOTS.fax); ok(G.do('p0', 'fax')); G.tick(R.FAX_MS + 300); assert.ok(G.p.done.proof && G.p.read.proof);
  }
  const G = game(2); plan(G); G.at('p0', [-27.5, 0]); ok(G.do('p0', 'take', { what: 'card' })); const at = (i) => S.clockAt(S.CLASSES[G.g.order[i]]).at;
  G.at('p0', at(1)); no(G.do('p0', 'punch', { k: G.g.order[1] }), 'not-next'); G.at('p0', at(0)); ok(G.do('p0', 'punch', { k: G.g.order[0] })); G.tick(S.LEG_MS + 500); assert.equal(G.p.walk.n, 0, 'late');
  ok(G.do('p0', 'punch', { k: G.g.order[0] })); ok(G.do('p0', 'run')); assert.equal(G.p.walk.n, 0, 'ran'); ok(G.do('p0', 'punch', { k: G.g.order[0] })); ok(G.do('p0', 'drop')); assert.equal(G.p.walk.n, 0, 'put down');
  G.at('p0', S.SPOTS.fax); no(G.do('p0', 'fax'), 'no-card');
  // the longest walk there is fits in the time, and by the halls the old clock won't have it, however fast you were
  assert.equal(S.walkMeters('history', 'math', true), 36); assert.ok((38 + 5) / 3 < S.LEG_MS / 1000);
  const H = game(2); plan(H); H.p.leon = { mode: 'stand', t0: H.now, at: [22.6, 5.8], a: 0, ms: 1e9, why: 'coffee' }; H.at('p0', [-27.5, 0]); ok(H.do('p0', 'take', { what: 'card' })); let said = null;
  for (const c of H.g.order) { H.at('p0', S.clockAt(S.CLASSES[c]).at); said = H.do('p0', 'punch', { k: c }); if (!said.ok) break; H.tick(14500); } assert.equal(said.reason, 'by-halls'); assert.equal(H.p.walk.n, 0);
});

test('the lockers, the caps, the cake, the wall, the band and the banner', () => {
  for (const s of [7, 19, 31]) {
    const G = game(2, s), g = G.g; G.p.leon = { mode: 'stand', t0: G.now, at: [-18, 5], a: 0, ms: 1e9, why: 'coffee' };
    for (const k of D.pushesFor(g.photo)) { G.at('p0', [19, S.rowZ(k - 1)]); ok(G.do('p0', 'push', { k })); } assert.ok(G.p.done.row);
    const other = (g.cap + 1) % 6; no(carry(G, 'p0', 'capgown', { i: other }), other > g.cap ? 'cap-big' : 'cap-small'); G.at('p0', R.HOMES.capgown); ok(G.do('p0', 'take', { what: 'capgown', i: g.cap })); G.at('p0', R.PLACES.capgown); ok(G.do('p0', 'place'));
    G.at('p1', S.SPOTS.cake); while (!G.p.done.layers) { const d = D.CAKES.get(D.cakeKey(G.p.cake)); ok(G.do('p1', 'flip', { i: [0, 1, 2, 3, 4].find((i) => D.CAKES.get(D.cakeKey(D.turnOver(G.p.cake, i))) === d - 1) })); }
    no(G.do('p1', 'pour'), 'no-flavor');
    const say = (word) => { for (const e of D.spellings(word)[0]) { const i = D.ELEMENTS.indexOf(e), [x, , z] = S.tileAt(D.cellOf(i + 1)); G.at('p1', [x, z + 1]); ok(G.do('p1', 'tile', { e: i })); } return G.do('p1', 'speak'); };
    no(say(D.FLAVORS[(g.flavor + 1) % 8]), 'not-his'); G.tick(R.JAM_MS); ok(say(D.FLAVORS[g.flavor])); G.at('p1', S.SPOTS.bottle); ok(G.do('p1', 'take', { what: 'flavor' })); G.at('p1', S.SPOTS.cake); ok(G.do('p1', 'pour')); ok(carry(G, 'p1', 'cake'));
    G.at('p0', S.SPOTS.baton); no(G.do('p0', 'baton'), 'stands-empty');
    const right = [0, 1, 2, 3].map((i) => g.sheets.findIndex((q) => q.tune === g.tune && D.soundsIn(q, i) === g.key)), set = (a) => a.forEach((q, i) => { G.at('p0', S.STAND_AT[i]); ok(G.do('p0', 'sheet', { i, s: q })); });
    set([right[1], right[0], right[2], right[3]]); G.at('p0', S.SPOTS.baton); no(G.do('p0', 'baton'), 'out-of-tune'); G.tick(R.JAM_MS); set(right); assert.deepEqual(G.p.stands, right); G.at('p0', S.SPOTS.baton); ok(G.do('p0', 'baton')); assert.ok(G.p.done.band); ok(carry(G, 'p0', 'folder'));
    const has = D.stencilsFor(g.missing);
    [...D.LETTERS].forEach((l, i) => { const q = has.find((c) => [0, 1, 2, 3].some((t) => D.readsAs(c, t) === l)), t = [0, 1, 2, 3].find((n) => D.readsAs(q, n) === l); G.at('p0', S.SPOTS.pegs); if (G.p.sten.p0?.s !== q || G.p.sten.p0.r) { if (G.p.sten.p0?.s === q) ok(G.do('p0', 'stencil', { s: q })); ok(G.do('p0', 'stencil', { s: q })); } for (let n = 0; n < t; n++) ok(G.do('p0', 'turn')); G.at('p0', [R.letterAt(i)[0], -20]); ok(G.do('p0', 'paint', { i })); });
    assert.ok(G.p.done.paint); assert.deepEqual(G.p.sten, {}); ok(carry(G, 'p0', 'banner')); assert.equal(R.placed(G.p), 4);
  }
});

test('the car can be parked from everywhere it can stand, by two people', () => {
  for (let c = 0; c < 3; c++) {
    let s = 1; while (D.shuffleGame(D.seeded(s)).car !== c) s++;
    const G = game(2, s); assert.equal(C.inTheWay(G.p.car), null); park(G); assert.ok(G.p.done.car, `from ${c}`); assert.equal(G.p.bumps, 0);
    ok(G.do('p0', 'unseat')); ok(G.do('p1', 'unseat')); assert.equal(G.p.done.crowd, false); G.tick(R.BUS_MS + 300); assert.ok(G.p.done.crowd);
  }
  { // touching something with the pedal still down, but in the space all the same: parked, once the foot comes off
    const G = game(2); for (const [id, k] of [['p0', 'wheel'], ['p1', 'pedals']]) { G.at(id, R.seatSpot(G.p, k, G.now)); ok(G.do(id, 'seat', { k })); }
    let z = 29.15; while (!C.inTheWay({ x: 30.65, z: z + 0.01, h: 0 })) z += 0.01; G.p.car = { x: 30.65, z, h: 0.05, w: 2, g: 0, t0: G.now, s: 0, hit: { k: 'curb' } }; if (C.isParked(G.p.car)) { ok(G.do('p1', 'pedal', { g: 0 })); assert.ok(G.p.done.car); }
    assert.ok(C.isParked({ x: 30.65, z, h: 0 }), 'against the curb is in the space');
  }
  const G = game(2); G.at('p0', R.seatSpot(G.p, 'wheel', G.now)); ok(G.do('p0', 'seat', { k: 'wheel' })); G.at('p1', R.seatSpot(G.p, 'wheel', G.now)); no(G.do('p1', 'seat', { k: 'wheel' }), 'taken'); no(G.do('p0', 'pedal', { g: 1 }), 'not-yours');
  ok(G.do('p1', 'seat', { k: 'pedals' })); ok(G.do('p1', 'pedal', { g: 1 })); G.tick(60000); assert.equal(G.p.car.g, 0); assert.ok(G.p.bumps); assert.equal(C.inTheWay(G.p.car), null, 'it stops before it touches'); const r = ok(G.do('p1', 'unseat')); assert.equal(C.LOT.x0 < r.to[0] + 1, true);
});

test('the diploma needs the board first, and all three lines right', () => {
  const G = game(2), g = G.g, form = { name: g.name, year: D.YEARS.indexOf(1971), credit: g.dropped }; G.at('p0', S.SPOTS.computer); no(G.do('p0', 'print', form), 'short'); G.p.done.proof = true;
  no(G.do('p0', 'print', { ...form, credit: (g.dropped + 1) % 7 }), 'form-record'); G.tick(R.JAM_MS); no(G.do('p0', 'print', { ...form, name: (g.name + 1) % 6 }), 'form-name'); no(G.do('p0', 'print', form), 'jammed'); G.tick(R.JAM_MS * 2); ok(G.do('p0', 'print', form)); ok(carry(G, 'p0', 'diploma'));
});

// Opens lockers one after the other as soon as he's shutting the last, always on the way to the Quad
function lure(G, chain) {
  for (let i = 0; i < chain.length; i++) {
    const n = chain[i]; G.until(() => (i ? ['shut', 'look', 'wait'].includes(G.why) && G.p.leon.n !== undefined || G.why === 'look' || G.why === 'wait' : G.why === 'closet'), 60000);
    const id = `p${i % 2}`; G.at(id, S.frontOf(S.LOOSE[n])); ok(G.do(id, 'pop', { n })); G.at(id, [0, 16]); G.until(() => G.why === 'locker' && G.p.leon.n === n, 12000);
  }
  G.until(() => G.why === 'shut'); G.at('p0', [-15, 0]); ok(G.do('p0', 'ajar')); G.until(() => G.p.done.quad, 60000);
}
test('the last round: all the way to the Quad, by either end of the building', () => {
  for (const chain of [[0, 1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6], [15, 14, 13, 12, 11, 10, 9, 8, 7]]) {
    const G = game(2); R.skipTo(G.room, 'last', G.now); assert.ok(G.p.done.all); assert.equal(G.p.done.quad, false); assert.equal(G.why, 'closet');
    no((phone(G, 'p0', 'office'), G.do('p0', 'ring', { to: 'art', as: 'moose' })), 'no-line'); G.at('p0', S.SPOTS.antler); no(G.do('p0', 'take', { what: 'antler' }), 'no-pass');
    lure(G, chain); assert.equal(R.stageOf(G.p), 'shh'); assert.ok(G.p.shut >= chain.length);
  }
  // left alone, he goes back to his chair
  const G = game(2); R.skipTo(G.room, 'last', G.now); G.at('p0', S.frontOf(S.LOOSE[1])); ok(G.do('p0', 'pop', { n: 1 })); G.at('p0', [0, 16]); G.until(() => G.why === 'locker'); G.until(() => G.why === 'home'); G.until(() => G.why === 'closet');
});

test('shh: everybody holds, nobody lets go, and then everybody does', () => {
  const G = game(3); R.skipTo(G.room, 'quad', G.now); G.at('p2', [0, 16]); no(G.do('p2', 'hold-start', { target: 'cord0' }), 'too-far');
  const hold = (i) => { G.at(`p${i}`, S.CORDS[i], S.STAGE.y); return G.do(`p${i}`, 'hold-start', { target: `cord${i}` }); };
  ok(hold(0)); ok(hold(1)); G.tick(1000); assert.equal(G.why, 'door'); ok(hold(2)); G.tick(500); assert.equal(G.why, 'aisle'); G.tick(3000); ok(G.do('p1', 'hold-end')); G.tick(500); assert.equal(G.why, 'retreat'); assert.equal(G.p.early, 1);
  ok(hold(1)); G.tick(250); assert.equal(G.why, 'aisle'); G.until(() => G.p.shh !== null, 20000); assert.equal(G.p.won, false); ok(G.do('p0', 'hold-end')); ok(G.do('p1', 'hold-end')); assert.equal(G.p.won, false); ok(G.do('p2', 'hold-end')); assert.ok(G.p.won && G.room.escapedAt);
  // somebody who has gone for a sandwich can't stop it, and somebody who leaves doesn't either
  const H = game(2); R.skipTo(H.room, 'quad', H.now); for (const i of [0, 1]) { H.at(`p${i}`, S.CORDS[i], S.STAGE.y); ok(H.do(`p${i}`, 'hold-start', { target: `cord${i}` })); } H.until(() => H.p.shh !== null, 20000); ok(H.do('p0', 'hold-end')); H.tick(9500); assert.ok(H.p.won);
  const K = game(3); R.skipTo(K.room, 'quad', K.now); K.leave('p2'); for (const i of [0, 1]) { K.at(`p${i}`, S.CORDS[i], S.STAGE.y); ok(K.do(`p${i}`, 'hold-start', { target: `cord${i}` })); } K.tick(500); assert.equal(K.why, 'aisle');
});

test('the whole evening, by two people, from the front door to the end', () => {
  for (const s of [3, 8, 21]) {
    const G = game(2, s), g = G.g, free = () => { G.p.leon = { mode: 'stand', t0: G.now, at: [22.6, 5.8], a: Math.PI / 2, ms: 1e9, why: 'coffee' }; };
    for (const [as, to] of [['cap', 'art'], ['cake', 'math'], ['name', 'history']]) { callHim(G, 'p0', 'office', to, as); G.until(() => !G.p.call); }
    record(G); G.until(() => S.placeOf(G.pose().x, G.pose().z) !== 'closet'); keys(G); plan(G); free(); walkCard(G); G.at('p0', S.SPOTS.fax); ok(G.do('p0', 'fax')); G.tick(R.FAX_MS + 300);
    G.at('p0', S.SPOTS.computer); ok(G.do('p0', 'print', { name: g.name, year: D.YEARS.indexOf(1971), credit: g.dropped })); ok(carry(G, 'p0', 'diploma'));
    G.p.leon.at = [-18, 5]; for (const k of D.pushesFor(g.photo)) { G.at('p0', [19, S.rowZ(k - 1)]); ok(G.do('p0', 'push', { k })); } ok(carry(G, 'p0', 'capgown', { i: g.cap }));
    R.act(G.room, 'p0', 'tick', {}, G.now); const q = game(2, s); R.skipTo(q.room, 'made', q.now); for (const k of ['cake', 'folder', 'banner']) { G.p.items[k] = { ...q.p.items[k] }; ok(carry(G, 'p1', k)); }
    G.p.leon.ms = 0; park(G); ok(G.do('p0', 'unseat')); ok(G.do('p1', 'unseat')); G.tick(R.BUS_MS + 500); assert.ok(G.p.done.all); assert.equal(G.p.read.last, true); G.until(() => G.why === 'closet'); lure(G, [0, 1, 2, 3, 4, 5, 6]);
    for (const i of [0, 1]) { G.at(`p${i}`, S.CORDS[i], S.STAGE.y); ok(G.do(`p${i}`, 'hold-start', { target: `cord${i}` })); } G.until(() => G.p.shh !== null, 20000); for (const i of [0, 1]) ok(G.do(`p${i}`, 'hold-end')); assert.ok(G.p.won); assert.equal(R.stageOf(G.p), 'won'); assert.deepEqual(R.availableHints(G.p), []);
  }
});

test('hints: three for every open puzzle, and the last one is the answer', () => {
  const G = game(2); for (const st of ['record', 'keys', 'facts', 'plan', 'walk', 'proof', 'made', 'last', 'quad']) {
    R.skipTo(G.room, st, G.now); const open = R.availableHints(G.p); assert.ok(open.length, st);
    for (const k of open) { const t = W.HINTS[k].tips(G.g, G.p); assert.equal(t.length, 3, k); t.forEach((q) => assert.ok(q && !/undefined|NaN/.test(q), `${k}: ${q}`)); }
  }
  for (const s of seeds(40)) { const g = D.shuffleGame(D.seeded(s)), p = { cake: g.cake }; for (const [k, n] of Object.entries(W.NOTES)) assert.ok(!/undefined|NaN|null/.test(n.text(g)), k); for (const [k, h] of Object.entries(W.HINTS)) assert.ok(!/undefined|NaN|null/.test(h.tips(g, p).join()), k); for (const k of ['cap', 'cake', 'name']) assert.ok(!/\{|undefined/.test(W.factLine(k, g).say)); }
  const H = game(2); assert.equal(ok(H.do('p0', 'hint', { puzzle: 'lockers' })).level, 1); H.do('p0', 'hint', { puzzle: 'lockers' }); H.do('p0', 'hint', { puzzle: 'lockers' }); no(H.do('p0', 'hint', { puzzle: 'lockers' }), 'no-hint');
});

test('nothing anybody sends can break the evening', () => {
  const r = D.seeded(99), ACTS = ['tick', 'caught', 'run', 'pop', 'ajar', 'hide', 'unhide', 'take', 'drop', 'place', 'film', 'dial', 'ring', 'say', 'hangup', 'slot', 'submit', 'punch', 'fax', 'print', 'push', 'flip', 'pour', 'tile', 'wipe', 'speak', 'sheet', 'baton', 'stencil', 'turn', 'paint', 'seat', 'unseat', 'steer', 'pedal', 'hold-start', 'hold-end', 'read', 'hint', 'nonsense'];
  const any = () => [null, undefined, -1, 0, 1, 2, 5, 11, 40, 1.5, 'x', 'cap', 'art', 'office', 'card', 'antler', 'wheel', 'pedals', 'cord1', 'E', '3', [], [1, 2, 3], {}, NaN, Infinity][Math.floor(r() * 26)];
  const spots = [...Object.values(S.SPOTS), ...S.PHONES.map((k) => S.phoneAt(k).stand), ...S.LOOSE.map((l) => S.frontOf(l)), ...S.HIDES.map((l) => S.frontOf(l)), ...S.CORDS, ...S.STAND_AT, [0, 16], [18, 0], [41, 16]];
  for (const st of ['start', 'keys', 'plan', 'made', 'last', 'quad']) {
    const G = game(3, 5 + st.length); if (st !== 'start') R.skipTo(G.room, st, G.now);
    for (let i = 0; i < 2500; i++) {
      const id = G.ids[Math.floor(r() * 3)]; if (r() < 0.4) G.at(id, spots[Math.floor(r() * spots.length)]);
      const payload = Object.fromEntries(['i', 'n', 'k', 's', 'c', 'r', 'e', 'w', 'g', 'to', 'as', 'what', 'name', 'year', 'credit', 'target', 'puzzle'].map((k) => [k, any()]));
      const a = ACTS[Math.floor(r() * ACTS.length)]; if (a === 'ring' && r() < 0.6) { payload.to = S.PHONES[Math.floor(r() * 8)]; payload.as = ['cap', 'moose', 'name'][Math.floor(r() * 3)]; } if (a === 'say') payload.i = Math.floor(r() * 3);
      const res = G.do(id, a, r() < 0.05 ? null : payload); assert.equal(typeof res.ok, 'boolean', a); G.tick(r() < 0.1 ? 2000 : 100);
      const q = G.pose(); assert.ok(Number.isFinite(q.x + q.z + q.a), `${a} ${JSON.stringify(G.p.leon)}`); assert.ok(S.placeOf(q.x, q.z), `he's in a wall: ${q.x} ${q.z}`);
      assert.equal(Object.values(G.p.items).filter((x) => x.by === id).length <= 1, true); if (G.p.won) break;
    }
    assert.deepEqual(JSON.parse(JSON.stringify(G.p)), JSON.parse(JSON.stringify(G.p)));
  }
});

test('the car pushes people straight out from its sides', async () => {
  const { flatSide, REAR, FRONT, SIDE } = await import('../client/maps/one-credit-short/car.js');
  for (const h of [0, 0.7, -2.1]) for (let u = -1.6; u <= 4.1; u += 0.19) for (let v = -1.5; v <= 1.5; v += 0.17) {
    const at = [3 + Math.cos(h) * u - Math.sin(h) * v, 0, 5 + Math.sin(h) * u + Math.cos(h) * v], m = flatSide(at, { x: 3, z: 5, h }, -REAR, FRONT, SIDE, 1.5), dx = at[0] - m.x, dz = at[2] - m.z, d = Math.hypot(dx, dz), gap = m.r + 0.27 - d;
    const du = (Math.cos(h) * dx + Math.sin(h) * dz) / d, dv = (Math.cos(h) * dz - Math.sin(h) * dx) / d, inside = u > -REAR && u < FRONT && Math.abs(v) < SIDE;
    assert.ok(!inside || gap > 0.29, `inside at ${u} ${v}`);
    const [x, y] = [u + du * Math.max(0, gap), v + dv * Math.max(0, gap)]; assert.ok(x > FRONT + 0.05 || x < -REAR - 0.05 || Math.abs(y) > SIDE + 0.05, `not out at ${u} ${v}`);
    if (u > -0.4 && u < 2.9 && Math.abs(v) > SIDE) assert.ok(Math.abs(du) < 1e-6, 'the side pushes sideways');
  }
});
