// Sign Here, the players' side: draws the yard from the room state, keeps the neon alive, and turns aiming and E into
// actions for the host (rules.js). What every beginner map does the same (hints, notebook, guide lights) is in guide-kit.js.
import * as THREE from 'three';
import { audio } from '../../audio.js';
import { h, btn, small } from '../panel-kit.js';
import { clamp, damp, ease, guide } from '../guide-kit.js';
import { movingSolids } from '../../drop.js';
import { buildWorld, SKY } from './world.js';
import { registerSounds } from './sounds.js';
import * as D from './data.js';
import * as X from './textures.js';
import { availableHints, boardOn, createPuzzle, letterFree, litCount } from './rules.js';
import { INTRO } from './intro.js';

const BLINK = 1.7; // seconds: how often the letter that can't hold still goes out
const FRAME = 0.62; // seconds each picture of Lola stays on

export function createMap(ctx) {
  registerSounds(audio);
  const { root, interactables, m, bounds } = buildWorld();
  const G = guide(ctx, { prefix: 'sh', root, open: availableHints, words: { notes: D.NOTES, text: D.noteText, hints: D.HINTS, hintText: D.hintText, reasons: D.REASONS, helper: D.HELPER, beacon: X.C.acid } });
  const { P, play, say, tell, once, paint, act } = G, hand = (p = P()) => p?.hands[G.me()];
  const loops = {}, roosterMat = D.GASES.map((g) => m.lit(g.color, 1.5));
  let wonAt = null, ajar = 0, wag = 0, pulled = 0, dotTalks = 0, blinkOn = true, frame = -1;

  // ---------- Drawing the state ----------
  function draw(p, snap) {
    const g = p.game;
    m.strings.forEach((o) => { o.material = p.done.power ? m.lit('#ffc37a', 1.25) : m.DIM; });
    m.genLamp.material = p.done.power ? m.lit('#a4ff4a', 1.6) : m.lit('#ff3b2f', 1.1);
    // the letters: on the signs, on the rack, or in somebody's hand
    m.letters.forEach((list, s) => { once(`word${s}`, [p.fixed[s], g.missing[s]], () => { list.forEach((o, i) => paint(o2(o), { ch: D.SIGNS[s].word[i], color: D.SIGNS[s].color, on: p.fixed[s], gap: !p.fixed[s] && i === g.missing[s] })); m.toppers[s].top.on(p.fixed[s]); if (!p.fixed[s]) m.toppers[s].rows.forEach((o) => { o.material = m.DIM; }); }); });
    m.rack.forEach((o, i) => { o.visible = letterFree(p, i); once(`rack${i}`, g.rack[i].c, () => paint(o2(o.face), { ch: g.rack[i].c })); });
    // the numbers on the signs come on with the board at the gate
    const on = boardOn(p); g.way.forEach(([s], i) => { m.toppers[s].num.visible = on; once(`num${s}`, [i, on], () => paint(o2(m.toppers[s].num), { t: i + 1, on: true })); });
    // Big Red
    D.PARTS.forEach((q, i) => { m.rooster[q].material = p.gases[i] === null ? m.GLASS : roosterMat[p.gases[i]]; once(`valve${i}`, p.gases[i], () => paint(m.valves[i].tag, { t: q.toUpperCase(), sub: p.gases[i] === null ? 'empty' : D.GASES[p.gases[i]].name, edge: p.gases[i] === null ? '#5a3f94' : D.GASES[p.gases[i]].color })); });
    m.legs.material = p.done.rooster ? m.lit('#ffb21f', 1.4) : m.GLASS;
    // Lola's numbers
    m.figures.forEach((f, i) => once(`fig${i}`, [p.numbers[i], p.done.diver], () => paint(o2(f.num), { t: p.numbers[i], on: p.done.diver, color: '#19e3ff' })));
    m.pool.forEach((o) => o.on(p.done.power));
    // the old signs join in, a few at a time
    const at = { star: p.done.power, moon: p.fixed.filter(Boolean).length >= 2, flamingo: p.fixed.filter(Boolean).length >= 3, cactus: p.done.letters, donut: p.done.rooster, boot: p.done.diver, arrow: on }; for (const [id, v] of Object.entries(at)) m.decor[id].on(v);
    // the gate
    once('board', [litCount(p), on, p.done.word], () => paint(m.board, { lit: litCount(p), on, word: g.word, done: p.done.word }));
    m.leverLamp.material = p.done.word ? m.lit('#a4ff4a', 1.6) : m.lit('#ff3b2f', 1.0);
    if (!p.won) G.setSolid(m.gate.s, true); // (won: it stays shut until the leaves are most of the way open, see finale)
    if (snap && p.won && wonAt === null) wonAt = performance.now() - 60000;
  }
  const o2 = (o) => ({ userData: { tex: o.material.map } });

  // Things that just happened, told once to everybody
  function changes(b, p) {
    const now = (k) => p.done[k] && !b.done[k];
    if (p.pulls > b.pulls) { pulled = 1; play(p.done.power ? 'engine' : 'cough', D.GENERATOR, { volume: 0.9 }); }
    if (now('power')) { play('zap', [0, 4, 4], { volume: 0.7 }); tell(D.SAY.power, 9000, 'talk', m.dot); }
    p.fixed.forEach((v, s) => { if (v && !b.fixed[s]) { play('zap', m.toppers[s].top, { volume: 1 }); } });
    if (now('letters')) { play('good', null, { volume: 0.5 }); if (!boardOn(p)) tell(p.done.diver || p.done.rooster ? D.SAY.lettersLast : D.SAY.letters, 8000, 'talk', m.dot); }
    if (now('diver')) { play('good', null, { volume: 0.5 }); play('splash', [12, 2, -1], { volume: 0.9 }); tell(D.SAY.diver, 6500, 'talk', m.dot); }
    if (now('rooster')) { play('good', null, { volume: 0.5 }); play('crow', m.roosterG, { volume: 1 }); tell(D.SAY.rooster, 6500, 'talk', m.dot); }
    if (boardOn(p) && !boardOn(b)) tell(D.SAY.all, 11000, 'talk', m.dot);
    if (now('word')) { play('good', null, { volume: 0.6 }); tell(D.SAY.word, 9000, 'talk', m.dot); }
    if (p.won && !b.won) { wonAt = performance.now(); G.hush(); ctx.closePanel?.(); play('click', D.LEVER, { volume: 1 }); }
  }

  // ---------- Every frame ----------
  // What can be done next: the guide lights float over these
  function targets(p) {
    if (!p || p.won) return [];
    if (!p.done.power) return [[D.GENERATOR[0], 1.95, D.GENERATOR[2]]];
    if (p.done.word) return [[D.LEVER[0], 2.45, D.LEVER[2]]];
    if (boardOn(p)) return [[D.BOARD[0], 2.45, D.BOARD[2]]];
    const out = [];
    if (!p.done.letters) { if (hand(p) === undefined) out.push([-10.5, 2.75, 12.2]); else D.SIGNS.forEach((s, i) => { if (!p.fixed[i]) out.push([s.at[0] + Math.sin(s.ry) * 0.35, 4.75, s.at[1] + Math.cos(s.ry) * 0.35]); }); }
    if (!p.done.diver) out.push([12.9, 1.75, -4]); if (!p.done.rooster) out.push([-12.9, 2.1, -4]);
    return out;
  }
  const level = (l, v, dt) => { l.intensity = damp(l.intensity, v, 3, dt); };
  function update(dt, s) {
    const p = s?.puzzle; G.update(dt, targets(p)); const t = G.t;
    if (!p) return;
    // the light each sign throws on the ground
    D.SIGNS.forEach((_, n) => level(m.lights[n], p.fixed[n] ? 13 : 0, dt)); level(m.lights.strings, p.done.power ? 20 : 0, dt); level(m.lights.arch, p.won ? 34 : 0, dt); level(m.lights.rooster, p.gases.filter((v) => v !== null).length * (p.done.rooster ? 5 : 2.5), dt); level(m.lights.diver, p.done.diver ? 18 : p.done.power ? 5 : 0, dt); m.lights.rooster.color.set(p.gases[2] === null ? '#ff8a5c' : D.GASES[p.gases[2]].color);
    // bulbs that run around the edges
    const step = Math.floor(t * 4) % 3; m.toppers.forEach((o, n) => { if (p.fixed[n]) o.rows.forEach((r, i) => { r.material = i === step ? m.lit('#ffe9c0', 1.5) : m.DIM; }); }); m.archBulbs.forEach((o, i) => { o.material = p.won ? (i === step ? m.lit('#ffe9c0', 1.7) : m.lit('#ff5fa4', 0.8)) : m.DIM; });
    // one letter in each word sign can't hold still, until somebody has read them
    const on = !(boardOn(p) && !p.done.word) || t % BLINK > BLINK * 0.42; if (on !== blinkOn) { blinkOn = on; p.game.way.forEach(([n, i]) => { m.letters[n][i].material.color.setScalar(on ? 1 : 0.13); }); }
    // Lola: one picture after the other, in the order of the numbers
    { const n = p.done.power ? Math.floor(t / FRAME) % 6 + 1 : 0; if (n !== frame) { frame = n; m.figures.forEach((f, i) => f.on(n > 0 && p.numbers[i] === n)); if (p.done.diver && n === 5 && G.eye().distanceTo(m.figures[4].num.getWorldPosition(new THREE.Vector3())) < 9) play('splash', [13, 2, -1.2], { volume: 0.3 }); } }
    // the generator's cord, valves and switches ease back
    pulled = Math.max(0, pulled - dt * 1.6); const c = Math.sin(clamp(pulled) * Math.PI) * 0.55; m.cord.position.z = D.GENERATOR[2] - 0.5 - c; m.rope.scale.z = 0.05 + c; m.generator.position.y = 0.86 + (p.done.power ? Math.sin(t * 60) * 0.002 : 0);
    m.valves.forEach((v, i) => { const want = (p.gases[i] === null ? 0 : p.gases[i] + 1) * 1.05; v.a = damp(v.a ?? want, want, 8, dt); v.wheel.rotation.x = v.a; });
    m.knobs.forEach((o) => { o.k = damp(o.k ?? 0, 0, 9, dt); o.scale.y = 1 - o.k * 0.5; });
    m.lever.rotation.x = damp(m.lever.rotation.x, p.won ? 0.75 : -0.75, 5, dt);
    // Dot and Fuse
    { const e = G.nearest(m.dot.position), dx = e.x - m.dot.position.x, dz = e.z - m.dot.position.z, a = Math.atan2(dx, dz), near = Math.hypot(dx, dz) < 6; const want = near ? a : -0.7; let d = (want - m.dot.rotation.y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; m.dot.rotation.y += d * (1 - Math.exp(-4 * dt)); dotTalks = Math.max(0, dotTalks - dt); m.dot.wave(t, dotTalks > 0 || p.won || !s.startedAt); }
    wag = Math.max(0, wag - dt); { const k = wag > 0 || p.won ? 1 : 0.3; m.dogTail.rotation.y = Math.sin(t * (k > 0.5 ? 22 : 7)) * 0.7 * k; m.dog.rotation.y = -2.1 + Math.sin(t * 22) * 0.05 * (k > 0.5 ? 1 : 0); m.dogHead.rotation.x = wag > 0 ? -0.35 : Math.sin(t * 0.9) * 0.08; m.dogHead.rotation.y = Math.sin(t * 0.5) * 0.3; }
    m.motes.position.y = Math.sin(t * 0.25) * 0.25; m.motes.rotation.y = t * 0.008;
    // the hum grows with every sign
    if (p.done.power) { loops.hum ??= audio.emitter('sh-hum', { position: [0, 3, -3], volume: 0.2 }); }
    if (p.won) finale(dt, t);
  }

  // ---------- The gate opens ----------
  const beats = new Set();
  function finale(dt, t) {
    const el = (performance.now() - wonAt) / 1000, at = (k, sec, fn) => { if (el >= sec && !beats.has(k)) { beats.add(k); fn(el < sec + 5); } };
    at('zap', 0.4, (live) => { if (live) { play('zap', [0, 5, -12], { volume: 1 }); say(D.SAY.won, 6500); } });
    m.arch.forEach((o, i) => { const on = el > 0.8 + i * 0.22; if (on && !o.visible) { o.visible = true; paint(o2(o), { ch: o.userData.ch, color: o.userData.color, on: true }); o.material.color.setScalar(1.15); if (el < 6) play('click', o, { volume: 0.7 }); } });
    at('gate', 3.2, (live) => { if (live) play('gate', [0, 2, -13], { volume: 1 }); }); at('tune', 3.6, (live) => { if (live) play('finale', null, { volume: 0.75 }); }); at('horns', 4.4, (live) => { if (live) play('horns', [0, 1, -22], { volume: 1 }); }); at('bark', 5.2, (live) => { if (live) { wag = 8; play('bark', m.dog, { volume: 0.8 }); } });
    at('end', 7.6, (live) => { if (live) say(D.SAY.end, 7000); });
    const k = ease(clamp((el - 3.2) / 2.4)); m.gate.leaves.forEach((g, i) => { g.rotation.y = (i ? -1 : 1) * k * 1.62; });
    ajar = k >= 1 ? ajar + 1 : 0; G.setSolid(m.gate.s, k < 0.75); movingSolids(m.gate.solids, ajar > 2, G.solidChanged); // (not solid while they swing)
    m.visitors.forEach((v, i) => { const a = clamp((el - 5 - i * 0.35) / 1.2); v.visible = a > 0; v.scale.setScalar(Math.max(0.01, ease(a))); v.position.y = Math.abs(Math.sin(t * (4.6 + i * 0.4) + i)) * 0.14; v.wave(t + i, true); v.position.y = Math.abs(Math.sin(t * (4.6 + i * 0.4) + i)) * 0.14; });
    m.cars.forEach((c, i) => { c.position.y = i < 3 ? Math.abs(Math.sin(t * 7 + i)) * 0.012 : 0; });
  }

  // ---------- What the crosshair says ----------
  function prompt(obj) {
    const p = P(), u = obj.userData;
    if (!p) return '';
    const got = hand(p), power = p.done.power;
    switch (u.id) {
      case 'cord': return power ? 'The generator hums along' : `E · Pull the cord${p.pulls ? ` (${p.pulls} of ${D.PULLS})` : ''}`;
      case 'dot': return 'E · Ask Dot for a hint (H)';
      case 'dog': return 'E · Pet Fuse';
      case 'note': return `E · ${D.NOTES[u.note].title}`;
      case 'letter': return !letterFree(p, u.letter) ? '' : !power ? 'Loose letters. The power first!' : got !== undefined ? 'You have a letter already (Q puts it back)' : `E · Take the ${p.game.rack[u.letter].c}`;
      case 'sign': { const s = D.SIGNS[u.sign], gap = [...s.word].map((c, i) => (i === p.game.missing[u.sign] ? '_' : c)).join(' '); return p.fixed[u.sign] ? `${s.word}, good as new` : !power ? `${gap} · no power yet` : got !== undefined ? `E · Put the ${p.game.rack[got].c} in  ${gap}` : `${gap} · with ${s.what} on top. A letter is missing.`; }
      case 'valve': { const v = p.gases[u.part]; return `His ${D.PARTS[u.part]}: ${v === null ? 'empty' : D.GASES[v].name}${p.done.rooster ? '' : power ? ' · E next gas · Q back' : ' · no power yet'}`; }
      case 'knob': return p.done.diver ? 'Lola dives' : power ? `E · Switch ${u.knob + 1}` : `Switch ${u.knob + 1} · no power yet`;
      case 'board': return p.done.word ? `The magic word was ${p.game.word}` : boardOn(p) ? 'E · Say the magic word' : `The gate board: ${litCount(p)} of 6 signs lit`;
      case 'lever': return p.won ? '' : p.done.word ? 'E · Pull the big lever!' : 'Locked. It wants the magic word first.';
    }
    return '';
  }

  // ---------- Pressing E ----------
  function interact(obj) {
    const p = P(), u = obj.userData;
    if (!p) return;
    switch (u.id) {
      case 'cord': return p.done.power ? null : act('pull');
      case 'dot': dotTalks = 1.5; play('talk', m.dot, { volume: 0.6 }); return G.openHints();
      case 'dog': return act('pat');
      case 'note': return G.openNote(u.note, u.note === 'postcard' ? () => pic(X.postcard, 640, 450) : null);
      case 'letter': return letterFree(p, u.letter) ? act('take', { letter: u.letter }) : null;
      case 'sign': return p.fixed[u.sign] ? null : act('place', { sign: u.sign });
      case 'valve': return p.done.rooster ? null : act('valve', { part: u.part, dir: 1 });
      case 'knob': return p.done.diver ? null : act('knob', { knob: u.knob });
      case 'board': return p.done.word ? null : boardOn(p) ? openWord() : say(D.REASONS['not-yet'], 4500);
      case 'lever': return p.won ? null : act('lever');
    }
  }
  const pic = (fn, w, ht) => { const c = h('canvas', { width: w, height: ht, style: 'max-width:100%;max-height:44vh;display:block;margin:0 auto 12px' }); fn(c.getContext('2d'), w, ht); return c; };
  G.onReact((action, pay, r, mine) => {
    if (!r.ok) { if (r.reason === 'wrong-letter') play('tin', mine ? null : D.letterAt(pay.sign, 2), { volume: 0.6 }); return; }
    if (action === 'take') { play('tin', D.rackAt(pay.letter), { volume: 0.6 }); if (mine) say(`You have the ${P().game.rack[pay.letter].c}. Find the word that needs it.`, 3500); }
    if (action === 'put-back' && mine) play('tin', null, { volume: 0.4 });
    if (action === 'valve') play('valve', D.valveAt(pay.part), { volume: 0.7 });
    if (action === 'knob') { m.knobs[pay.knob].k = 1; play('click', D.knobAt(pay.knob), { volume: 0.8 }); }
    if (action === 'pat') { wag = 3; play('bark', m.dog, { volume: 0.6 }); if (mine) say(D.DOG_SAYS[r.pats % D.DOG_SAYS.length], 4000); }
  });

  // Four letters, one from each numbered sign. Everybody at the board sees what's typed
  function openWord() {
    let show = () => {};
    const d = ctx.draft('word', { text: '' }, () => show());
    G.ui.open('What\'s the magic word?', (b) => {
      const slots = h('div', { style: 'display:flex;justify-content:center;gap:12px;margin:6px 0 14px' }), out = small('Four signs have numbers now. In each of them, one letter keeps going out. Those four letters, in the order 1, 2, 3, 4, are the word.');
      const input = h('input', { type: 'text', maxLength: 4, autocomplete: 'off', spellcheck: false, 'aria-label': 'The magic word', style: 'width:210px;font-size:30px;text-align:center;letter-spacing:10px;text-transform:uppercase' });
      const go = () => { const word = d.v.text.toUpperCase().replace(/[^A-Z]/g, ''); if (word.length < 4) { out.textContent = 'Four letters, please.'; return; } act('word', { word }).then((r) => { if (r && !r.ok) out.textContent = D.REASONS[r.reason] ?? ''; }); };
      show = () => slots.replaceChildren(...[0, 1, 2, 3].map((i) => h('div', { class: 'dial', style: 'width:64px;height:76px;display:grid;place-items:center;font-size:40px', textContent: (d.v.text[i] ?? '').toUpperCase() || String(i + 1) })));
      d.bind(input, 'text'); input.addEventListener('input', () => show()); input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      show(); b.append(slots, h('div', { style: 'display:flex;justify-content:center;gap:8px;align-items:center;flex-wrap:wrap' }, input, btn('Say it', go, 'primary')), out); setTimeout(() => input.focus(), 60);
    }, { shut: (p) => p.done.word });
  }

  draw(createPuzzle(() => 0.42), true); G.redraw = (p) => draw(p, true);

  // ---------- HUD ----------
  function status(s) {
    const p = s.puzzle;
    if (p.won) return 'THE YARD IS OPEN';
    if (!p.done.power) return 'Next: start the generator, behind you';
    if (p.done.word) return 'Next: pull the big lever at the gate';
    if (boardOn(p)) return 'Next: read the four blinking letters';
    return `Signs lit: ${litCount(p)} of 6 · next: ${[p.done.letters ? '' : 'the missing letters', p.done.rooster ? '' : 'the rooster', p.done.diver ? '' : 'the diver'].filter(Boolean).join(' or ')}`;
  }
  return {
    root, bounds, interactables, background: SKY, fog: new THREE.Fog(SKY, 40, 210), intro: INTRO,
    named: { dot: m.dot, dog: m.dog }, lobbyView: { position: [2.4, 3.1, 10.4], lookAt: [-1.6, 2.5, -8] },
    help: 'WASD move · Shift sprint · Space jump · C crouch · E use · Q put back · B notebook · H hints · L guide lights · Enter chat · Esc menu',
    apply(next) { G.apply(next, { draw, changes, start: () => { loops.night ??= audio.emitter('sh-night', { position: [0, 6, 18], volume: 0.6 }); if (!P().done.power) setTimeout(() => { dotTalks = 3; tell(D.SAY.start, 11000, 'talk', m.dot); }, 1200); } }); },
    prompt, interact, release() {}, update,
    event(msg) { G.reacted(msg.action, msg.payload ?? {}, msg.result, false); },
    key(e) {
      if (e.code === 'KeyQ' && P()) { if (hand() !== undefined) { act('put-back'); return true; } const u = G.aimed(interactables)?.userData; if (u?.id === 'valve' && !P().done.rooster) { act('valve', { part: u.part, dir: -1 }); return true; } return false; }
      return G.key(e);
    },
    hud(s) { const got = hand(s.puzzle); return { status: status(s), holding: `${got === undefined ? '' : `Carrying the letter ${s.puzzle.game.rack[got].c} · <kbd>Q</kbd> put it back · `}<kbd>H</kbd> hints · <kbd>B</kbd> notebook` }; },
    movers: () => (P()?.won ? m.visitors.filter((v) => v.visible && v.scale.x > 0.5).map((v) => ({ x: v.position.x, z: v.position.z, r: 0.3 })) : []), // the visitors
    heldBy: (s, id) => { const i = s.puzzle.hands[id]; return i === undefined ? null : m.rack[i]; },
    playerTag: (pl) => { const i = G.state?.puzzle?.hands[pl.id]; return i === undefined ? '' : ` · the letter ${G.state.puzzle.game.rack[i].c}`; },
    ending: (s) => G.card(s, { title: 'You made it!', first: 'Every sign in the yard is lit, the gate is open, and somebody has already asked where the restrooms are.', clean: 'Not one wrong letter, not one wrong word.', helped: (n) => `Dot was asked ${n} time${n > 1 ? 's' : ''}. She enjoyed it.`, alone: 'Dot was never asked. She pretends not to mind.', extra: [s.puzzle.pats ? `Fuse was petted ${s.puzzle.pats} time${s.puzzle.pats > 1 ? 's' : ''}. He\'d like that to be more.` : 'Nobody petted Fuse. He\'s still hoping.'] }),
    dispose() { for (const l of Object.values(loops)) l?.stop(); root.traverse((o) => { o.geometry?.dispose(); }); },
  };
}
