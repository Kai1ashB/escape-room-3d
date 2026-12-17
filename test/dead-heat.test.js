import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, removePlayer, interact, MAX_PLAYERS } from '../client/rooms.js';
import { info, createPuzzle, availableHints, skipTo, statementsOf, dealt, canRead, iceLeft, spawn } from '../client/maps/dead-heat/rules.js';
import {
  SUSPECTS, WEAPONS, TIMES, ANSWER, STATEMENTS, SURFACES, SURFACE_IDS, MATCHABLE, PRINT_CARDS, DEVELOP, CHART, THERMOMETER,
  DEV_CHOICES, STOP_CHOICES, FIX_CHOICES, RELOAD_SECONDS, MATCH_RETRY_SECONDS, TORN_UP_SECONDS, SAFE_BOX, DOCS, HINTS, RIBBON, ICE_MINUTES, deal,
} from '../client/maps/dead-heat/data.js';
import * as THREE from 'three';
import { addClickTarget, DARKROOM_DOOR, wallSpans, doorwayFrameSpans, doorwayCasingSpans, DOOR_H, CORR, DOOR_104, ALLEY_DOOR, ALLEY_TRIM_GAP, DARK } from '../client/maps/dead-heat/world.js';
import { mapById, MAP_IDS } from '../client/maps/index.js';

function setup(n = 2, t0 = 1000) {
  const room = createRoom('HEAT1', 'dead-heat', t0);
  for (let i = 0; i < n; i++) addPlayer(room, `p${i}`, `P${i}`, undefined, undefined, t0 + i);
  const go = (id, action, payload, now = 5000) => interact(room, id, action, payload, now);
  return { room, p: room.puzzle, go };
}
const ok = (r) => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const no = (r, reason) => { assert.equal(r.ok, false, JSON.stringify(r)); assert.equal(r.reason, reason); };

test('map registry: Dead Heat is a noir map for 2-4, difficulty 6, 45 minutes, after Nightbloom', () => {
  assert.equal(MAP_IDS[MAP_IDS.indexOf('nightbloom') + 1], 'dead-heat');
  assert.equal(mapById('dead-heat').info.look, 'noir');
  assert.deepEqual([info.difficulty, info.minPlayers, info.maxPlayers, info.minutes], [6, 2, 4, 45]);
  assert.ok(info.maxPlayers <= MAX_PLAYERS);
  assert.equal(ICE_MINUTES, info.minutes);
});

test('the answer is one of the choices, and every choice list is complete', () => {
  assert.ok(SUSPECTS.some((s) => s.id === ANSWER.suspect));
  assert.ok(WEAPONS.some((w) => w.id === ANSWER.weapon));
  assert.ok(TIMES.includes(ANSWER.time));
  assert.equal(TIMES[0], '11:00 p.m.');
  assert.equal(TIMES.at(-1), '2:00 a.m.');
  assert.equal(TIMES.length, 13);
  assert.ok(TIMES.includes('12:00 a.m.') && TIMES.includes('12:45 a.m.'));
  assert.equal(STATEMENTS.length, 8);
  assert.equal(new Set(STATEMENTS.map((s) => s.id)).size, 8);
});

test('the darkroom door and wall opening share a wide, centered passage', () => {
  assert.equal(DARKROOM_DOOR.x0, -DARKROOM_DOOR.x1);
  assert.equal(DARKROOM_DOOR.x1 - DARKROOM_DOOR.x0, 1.5);
});

test('wall trim spans stop at corridor ends and leave the room and darkroom doorways clear', () => {
  assert.deepEqual(wallSpans(DARK.x0, DARK.x1, [[DARKROOM_DOOR.x0, DARKROOM_DOOR.x1]]), [
    [DARK.x0, DARKROOM_DOOR.x0],
    [DARKROOM_DOOR.x1, DARK.x1],
  ]);
  assert.deepEqual(wallSpans(CORR.z0, 4, [[DOOR_104.z0, DOOR_104.z1]]), [
    [CORR.z0, DOOR_104.z0],
    [DOOR_104.z1, 4],
  ]);
  assert.deepEqual(wallSpans(0, 4, [[-2, 1], [3, 5]]), [[1, 3]]);
});

test('alley door is backed by the wall while waist trim clears the doorway', () => {
  const wall = wallSpans(CORR.z0, 4, [[DOOR_104.z0, DOOR_104.z1]]);
  assert.deepEqual(wall, [
    [CORR.z0, DOOR_104.z0],
    [DOOR_104.z1, 4],
  ]);
  const trim = wallSpans(CORR.z0, 4, [[ALLEY_TRIM_GAP.z0, ALLEY_TRIM_GAP.z1], [DOOR_104.z0, DOOR_104.z1]]);
  assert.deepEqual(trim, [
    [CORR.z0, ALLEY_TRIM_GAP.z0],
    [ALLEY_TRIM_GAP.z1, DOOR_104.z0],
    [DOOR_104.z1, 4],
  ]);
  assert.ok(ALLEY_TRIM_GAP.z0 < ALLEY_DOOR.z0 && ALLEY_TRIM_GAP.z1 > ALLEY_DOOR.z1);
  assert.deepEqual(doorwayCasingSpans(ALLEY_DOOR.z0, ALLEY_DOOR.z1), [
    { z0: ALLEY_DOOR.z0 - 0.06, z1: ALLEY_DOOR.z0, y0: 0, y1: DOOR_H },
    { z0: ALLEY_DOOR.z1, z1: ALLEY_DOOR.z1 + 0.06, y0: 0, y1: DOOR_H },
    { z0: ALLEY_DOOR.z0 - 0.06, z1: ALLEY_DOOR.z1 + 0.06, y0: DOOR_H, y1: DOOR_H + 0.12 },
  ]);
});

test('Room 104 frame pieces fit inside the wall opening without overlapping the transom', () => {
  const parts = doorwayFrameSpans(DOOR_104.z0, DOOR_104.z1);
  assert.deepEqual(parts, [
    { z0: DOOR_104.z0, z1: DOOR_104.z0 + 0.06, y0: 0, y1: DOOR_H },
    { z0: DOOR_104.z1 - 0.06, z1: DOOR_104.z1, y0: 0, y1: DOOR_H },
    { z0: DOOR_104.z0 + 0.06, z1: DOOR_104.z1 - 0.06, y0: DOOR_H - 0.12, y1: DOOR_H },
  ]);
  assert.ok(parts.every(({ z0, z1, y1 }) => z0 >= DOOR_104.z0 && z1 <= DOOR_104.z1 && y1 <= DOOR_H));
});

test('small Dead Heat targets receive a transparent enlarged hit area', () => {
  const parent = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), new THREE.MeshBasicMaterial());
  mesh.position.set(1, 2, 3);
  mesh.userData = { id: 'surface', surface: 'glass' };
  parent.add(mesh);
  const interactables = [mesh];
  const hit = addClickTarget(mesh, interactables);
  assert.ok(hit);
  assert.equal(hit.parent, parent);
  assert.deepEqual(hit.userData, { id: 'surface', surface: 'glass', enlargedHitTarget: true });
  assert.equal(hit.position.x, 1);
  assert.equal(hit.material.opacity, 0);
  assert.ok(hit.geometry.parameters.radius >= 0.2);
  assert.equal(interactables.includes(hit), true);

  const large = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  parent.add(large);
  assert.equal(addClickTarget(large, interactables), null);
});

test('the clues that pin the answer are all in the game', () => {
  const all = JSON.stringify({ STATEMENTS, DOCS });
  // the time: only a quarter-hour between the last photo and the driver's 12:55 sighting
  assert.match(DOCS.register.lines.join(' '), /12:10\s+Lights dipped/);
  assert.match(DOCS.register.lines.join(' '), /lights dipped again/i);
  assert.doesNotMatch(DOCS.register.lines.join(' '), /12:45/);
  assert.match(STATEMENTS.find((s) => s.id === 'ortiz').lines.join(' '), /lights dipped, the second time/);
  assert.match(DOCS.photos.lines.join(' '), /12:41/);
  assert.match(all, /five to one/);
  assert.equal(TIMES.filter((t) => {
    const [hour, minute] = t.match(/^(\d+):(\d+)/).slice(1).map(Number);
    const minutes = 24 * 60 + (hour === 12 ? minute : hour * 60 + minute);
    return minutes > 24 * 60 + 41 && minutes < 24 * 60 + 55;
  }).length, 1);
  assert.equal(ANSWER.time, '12:45 a.m.');
  // the weapon: a flat-edged impact, and the lamp wiped clean
  assert.match(STATEMENTS.find((s) => s.id === 'pratt').lines.join(' '), /flat-edged bruise/);
  assert.equal(SURFACES.lamp.clean, true);
  // the culprit: his print on the bottle and matching initials in the ribbon and ledger
  assert.equal(SURFACES.bottle.print, 'crane');
  assert.ok(RIBBON.startsWith('RCBYONE'));
  assert.match(DOCS.ledger.lines.join(' '), /R\.C\.\s+\$5,000/);
  assert.doesNotMatch(DOCS.cufflink.lines.join(' '), /R\.C\./);
  // the darkroom sum: 9 minutes at 68°F, half a minute off per 2 degrees
  assert.equal(DEVELOP.dev, 9 - ((THERMOMETER - 68) / 2) * 0.5);
  assert.ok(CHART.rows.some(([f, t]) => f === 'Pan 400' && t === '9 min'));
  assert.ok(DEV_CHOICES.includes(DEVELOP.dev) && STOP_CHOICES.includes(DEVELOP.stop) && FIX_CHOICES.includes(DEVELOP.fix));
});

test('every print card is told apart by pattern, direction, ridges or scar', () => {
  const keys = Object.values(PRINT_CARDS).map((c) => `${c.pattern}/${c.opens ?? ''}/${c.ridge}/${c.scar ?? ''}`);
  assert.equal(new Set(keys).size, keys.length);
  for (const s of MATCHABLE) assert.ok(PRINT_CARDS[SURFACES[s].print], s);
});

test('statements are dealt round the table and dealt again when people come and go', () => {
  assert.deepEqual(deal(['a', 'b']).a.length, 4);
  const three = deal(['a', 'b', 'c']);
  assert.deepEqual([three.a.length, three.b.length, three.c.length], [3, 3, 2]);
  const four = deal(['a', 'b', 'c', 'd']);
  assert.ok(Object.values(four).every((l) => l.length === 2));
  const { room, p } = setup(2);
  assert.deepEqual(p.order, ['p0', 'p1']);
  assert.equal(statementsOf(p, 'p0').length, 4);
  addPlayer(room, 'p2', 'P2', undefined, undefined, 2000);
  assert.equal(statementsOf(p, 'p2').length, 2);
  removePlayer(room, 'p0');
  assert.deepEqual(p.order, ['p1', 'p2']);
  const hands = dealt(p);
  assert.equal(hands.p1.length + hands.p2.length, 8);
  assert.equal(statementsOf(p, 'p0').length, 0);
  removePlayer(room, 'p1');
  assert.equal(statementsOf(p, 'p2').length, 8); // alone: you hold them all
});

test('the ice starts melting with the second detective', () => {
  const room = createRoom('HEAT2', 'dead-heat', 0);
  addPlayer(room, 'a', 'A', undefined, undefined, 100);
  assert.equal(room.startedAt, null);
  assert.equal(iceLeft(room, 500), null);
  addPlayer(room, 'b', 'B', undefined, undefined, 1000);
  assert.equal(room.startedAt, 1000);
  assert.equal(iceLeft(room, 1000), 45);
  assert.equal(iceLeft(room, 1000 + 15 * 60000), 30);
  assert.equal(iceLeft(room, 1000 + 99 * 60000), 0);
  const pos = spawn(room, { id: 'c' });
  assert.ok(pos[2] > 4 && pos[2] < 14, 'spawns in the lobby');
});

test('prints: a brush each, dust, then match against the cards', () => {
  const { p, go } = setup(2);
  no(go('p0', 'dust', { surface: 'bottle' }), 'no-brush');
  ok(go('p0', 'brush'));
  no(go('p0', 'brush'), 'have-brush');
  no(go('p0', 'dust', { surface: 'sofa' }), 'bad-surface');
  no(go('p1', 'match', { surface: 'bottle', who: 'crane' }), 'not-dusted');
  assert.equal(ok(go('p0', 'dust', { surface: 'bottle' })).fresh, true);
  assert.equal(ok(go('p0', 'dust', { surface: 'bottle' })).fresh, false);
  ok(go('p0', 'dust', { surface: 'glass' }));
  const wrong = go('p1', 'match', { surface: 'bottle', who: 'nora' }, 5000);
  no(wrong, 'no-match');
  assert.equal(wrong.changed, true);
  assert.equal(wrong.left, MATCH_RETRY_SECONDS * 1000);
  assert.equal(p.matchWrong, 1);
  no(go('p1', 'match', { surface: 'bottle', who: 'crane' }, 5000 + 1000), 'match-wait');
  no(go('p1', 'match', { surface: 'glass', who: 'vivian' }, 5000 + 1000), 'match-wait');
  no(go('p1', 'match', { surface: 'bottle', who: 'nobody' }, 5000 + 1000), 'bad-card');
  ok(go('p1', 'match', { surface: 'bottle', who: 'crane' }, 5000 + MATCH_RETRY_SECONDS * 1000));
  assert.equal(p.matched.bottle, 'crane');
  ok(go('p0', 'dust', { surface: 'lamp' }));
  no(go('p0', 'match', { surface: 'lamp', who: 'crane' }), 'bad-surface');
  for (const s of SURFACE_IDS) ok(go('p0', 'dust', { surface: s }));
  for (const s of MATCHABLE) ok(go('p1', 'match', { surface: s, who: SURFACES[s].print }, 5000 + MATCH_RETRY_SECONDS * 1000));
  assert.ok(!availableHints(p).includes('prints'));
});

test('a leaving detective puts their brush back', () => {
  const { room, p, go } = setup(3);
  ok(go('p2', 'brush'));
  removePlayer(room, 'p2');
  assert.deepEqual(p.brushes, []);
});

test('the darkroom: key from the jacket, film from the camera, and the right times for a hot night', () => {
  const { p, go } = setup(2);
  no(go('p0', 'unlock'), 'no-key');
  no(go('p0', 'develop', { dev: 6, stop: 0.5, fix: 5 }), 'locked');
  assert.ok(!canRead(p, 'jacket'));
  ok(go('p0', 'jacket'));
  assert.ok(p.seen.includes('jacket'));
  ok(go('p0', 'unlock'));
  no(go('p0', 'unlock'), 'already-open');
  no(go('p0', 'develop', { dev: 6, stop: 0.5, fix: 5 }), 'no-film');
  ok(go('p1', 'film'));
  const r = go('p0', 'develop', { dev: 9, stop: 0.5, fix: 5 }, 10000); // the chart's time, ignoring the heat
  no(r, 'over');
  assert.equal(r.changed, true);
  no(go('p0', 'develop', { dev: 6, stop: 0.5, fix: 5 }, 10000 + RELOAD_SECONDS * 1000 - 1), 'reloading');
  no(go('p0', 'develop', { dev: 4, stop: 0.5, fix: 5 }, 40000), 'under');
  no(go('p0', 'develop', { dev: 6, stop: 0.5, fix: 2 }, 70000), 'milky');
  no(go('p0', 'develop', { dev: 'x' }, 100000), 'bad-times');
  ok(go('p0', 'develop', { dev: 6, stop: 0.5, fix: 5 }, 100000));
  assert.ok(p.developed && p.seen.includes('photos'));
  no(go('p0', 'develop', { dev: 6, stop: 0.5, fix: 5 }, 200000), 'already-developed');
});

test('the hotel safe opens box 23 with the claim ticket', () => {
  const { p, go } = setup(2);
  no(go('p0', 'box', { box: 23 }), 'no-ticket');
  no(go('p0', 'box', { box: 99 }), 'bad-box');
  ok(go('p0', 'jacket'));
  no(go('p0', 'box', { box: 7 }), 'wrong-box');
  ok(go('p0', 'box', { box: SAFE_BOX }));
  assert.ok(p.box && p.seen.includes('ledger'));
  ok(go('p1', 'box', { box: SAFE_BOX }));
});

test('reading: open documents go in the casebook; locked ones wait', () => {
  const { p, go } = setup(2);
  assert.ok(p.seen.includes('ruiz'));
  ok(go('p0', 'read', { doc: 'register' }));
  no(go('p0', 'read', { doc: 'ledger' }), 'locked');
  no(go('p0', 'read', { doc: 'nope' }), 'no-such-doc');
  assert.ok(p.seen.includes('register'));
});

test('the report: incomplete, wrong (torn up for a minute), then right', () => {
  const { room, p, go } = setup(2);
  no(go('p0', 'report', { suspect: 'crane' }), 'incomplete');
  const wrong = go('p0', 'report', { suspect: 'vivian', weapon: 'lamp', time: '12:45 a.m.' }, 10000);
  no(wrong, 'wrong-report');
  assert.equal(wrong.changed, true);
  assert.equal(p.wrong, 1);
  no(go('p1', 'report', ANSWER, 10000 + TORN_UP_SECONDS * 1000 - 1), 'torn-up');
  no(go('p1', 'report', { ...ANSWER, time: '12:15 a.m.' }, 10000 + TORN_UP_SECONDS * 1000), 'wrong-report');
  assert.equal(p.wrong, 2);
  ok(go('p1', 'report', ANSWER, 300000));
  assert.ok(p.won);
  assert.equal(room.escapedAt, 300000);
  no(go('p0', 'brush'), 'finished');
  ok(go('p0', 'read', { doc: 'register' }));
});

test('hints: three per puzzle, counted once each', () => {
  const { p, go } = setup(2);
  assert.deepEqual(availableHints(p), HINTS.map((h) => h.id));
  for (let i = 1; i <= 3; i++) assert.equal(ok(go('p0', 'hint', { puzzle: 'when' })).level, i);
  assert.equal(ok(go('p1', 'hint', { puzzle: 'when' })).level, 3);
  assert.equal(p.hintCount, 3);
  no(go('p0', 'hint', { puzzle: 'nope' }), 'no-hint');
  for (const h of HINTS) assert.equal(h.hints.length, 3);
});

test('skipTo: found, then all the evidence', () => {
  const { room, p } = setup(2);
  skipTo(room, 'found');
  assert.ok(p.jacket && p.film && p.darkroom && !p.developed);
  skipTo(room, 'evidence');
  assert.ok(p.developed && p.box);
  assert.equal(Object.keys(p.matched).length, MATCHABLE.length);
});
