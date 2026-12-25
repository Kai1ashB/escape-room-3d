// Not My Fault's close-ups: notes, drum sheets and charts, the little map of the Syrup Sea, the model of the hill, the notebook (B) and the hints (H).
// What they send is checked by rules.js.
import { h, btn, small, paper, canvas, panels } from '../panel-kit.js';
import * as X from './textures.js';
import * as L from './lava.js';
import * as W from './words.js';
import { ISLES, clicks } from './data.js';
import { NOTES, OLD, SHEETS, availableHints, hillOf, lastHint } from './rules.js';

export const POUR_MS = 62; // the syrup on the model: one square
export const pouredTo = (p, now) => (p.pour ? Math.min(p.pour.path.length, Math.floor(Math.max(0, now - p.pour.t) / POUR_MS)) : 0);
const ENDS = { station: 'It ends in the station.', beach: 'It ends on the beach. No use to a boat.', harbor: 'It ends in the bay!' };
const CHART = { card: 'The card on the door', chartW: 'The sea floor, Ida\'s side', chartE: 'The sea floor, Bram\'s side', isles: 'The Storr Islands' };
const ORDER = ['start', 'jump', 'map', 'shaker', 'hall', 'sea', 'model', 'start2', 'lava'];

export function makePanels({ ctx, P, act, play, why, hostNow, aim, riders }) {
  const ui = panels(ctx, P);
  const read = (k) => act('read', { k });
  // Every picture there is, as big as the page allows
  const sheet = (p, s, vh = 58) => canvas(1400, 884, (c, w, ht) => X.sheet(c, w, ht, { s, quakes: p.game.quakes }), vh);
  const strip = (p, n, vh = 50) => canvas(1300, 520, (c, w, ht) => X.strip(c, w, ht, { i: p.game.shake[n], n }), vh);
  const chart = (p, k, vh = 58) => (k === 'card' ? canvas(1100, 579, (c, w, ht) => X.card(c, w, ht, { card: p.game.card }), vh) : k === 'isles' ? canvas(1100, 921, (c, w, ht) => X.isles(c, w, ht, { rocks: p.game.rocks }), vh) : canvas(1500, 600, (c, w, ht) => X.chart(c, w, ht, { west: k === 'chartW', speed: k === 'chartW' ? p.game.west : p.game.east }), vh));
  const floor = (p, vh = 58) => canvas(1200, 1050, (c, w, ht) => X.floorMap(c, w, ht, { quakes: p.game.quakes, arcs: p.arcs, flags: p.flags }), vh);
  const page = (k) => paper(W.READS[k].b.join('\n\n'));

  function openNote(k) {
    play('page', null, { volume: 0.5 }); read(k);
    ui.open(W.READS[k].t, (b, p) => { if (k === 'photo') b.append(canvas(900, 617, X.photo, 40)); b.append(page(k)); if (k === 'jump') b.append(h('div', { style: 'margin-top:10px' }, chart(p, 'card', 34))); }, { wide: k === 'jump' });
  }
  function openSheet(s) { play('page', null, { volume: 0.5 }); read(`sheet${s}`); ui.open(`Drum sheet of station ${s + 1}`, (b, p) => b.append(sheet(p, s), small('Three quakes, each in the color of its flag and its chalk. P is when the quick wave came in, S is when the slow one did.')), { wide: true }); }
  function openStrip(n) { play('page', null, { volume: 0.5 }); read(`old${n}`); ui.open(`The big one of ${X.YEARS[n]}`, (b, p) => b.append(strip(p, n), small('Ten seconds from side to side.')), { wide: true }); }
  function openChart(k) { play('page', null, { volume: 0.5 }); read(k); ui.open(CHART[k], (b, p) => b.append(chart(p, k)), { wide: true }); }
  function openFloor() { play('page', null, { volume: 0.5 }); ui.open('Ida\'s floor map, from above', (b, p) => b.append(floor(p, 60), small('A square is ten kilometers, a meter on the floor. The numbers are the three stations, one on each reel. The letters are the places on the rim where she could open.')), { wide: true, watch: (p) => [p.arcs, p.flags] }); }
  function openBoard() {
    const draw = (c, w, ht, p) => X.tankMap(c, w, ht, { pos: p.sea.pos, burners: p.game.tank.burners, ram: p.sea.ram, aim: aim() });
    ui.open('The Syrup Sea, from above', (b, p) => b.append(canvas(780, 900, (c, w, ht) => draw(c, w, ht, p), 64), small('Black circles are the valves. Red ones push the nearest plate away on all four sides, blue ones pull it in, and two squares is as far as they reach.')), { watch: (p) => p.sea.pos.concat(p.sea.ram) });
  }

  // ---------- The model ----------
  function openModel() {
    let cv = null, said = null, over = null, shown = '', out = '';
    const EDGE = 1, CW = 40, w = (L.W + 2 * EDGE) * CW, ht = (L.H + 2 * EDGE) * CW, at = (e) => { const r = cv.getBoundingClientRect(), c = Math.floor(((e.clientX - r.left) / r.width) * (L.W + 2 * EDGE)) - EDGE, q = Math.floor(((e.clientY - r.top) / r.height) * (L.H + 2 * EDGE)) - EDGE; return c < 0 || q < 0 || c >= L.W || q >= L.H ? null : [c, q]; };
    const show = () => {
      if (!cv?.isConnected) return; const p = P(), n = pouredTo(p, hostNow()), k = JSON.stringify([p.clay, p.jug, p.pour?.t, n, over]);
      if (k !== shown) { shown = k; const c = cv.getContext('2d'); X.model(c, w, ht, { hill: hillOf(p), clay: p.clay, jug: p.jug, path: p.pour?.path ?? [], n, edge: EDGE }); if (over) { c.strokeStyle = '#1d2523'; c.lineWidth = 4; c.strokeRect((over[0] + EDGE) * CW + 2, (over[1] + EDGE) * CW + 2, CW - 4, CW - 4); } }
      const left = Math.ceil(((p.jam.model ?? 0) - hostNow()) / 1000), text = p.pour && n < p.pour.path.length ? 'It runs…' : left > 0 && p.pour ? `${ENDS[p.pour.end]} But that isn't where she opens. Wiping up: ${left} s` : p.pour ? `${ENDS[p.pour.end]}${p.pour.end === 'harbor' && !p.done.map ? ' But will she open there? The three flags on Ida\'s floor should say.' : ''}` : out;
      if (said && said.textContent !== text) said.textContent = text; requestAnimationFrame(show);
    };
    const send = (a, pay, sound) => { if (P().done.model) return; out = ''; act(a, pay).then((r) => { if (r?.ok) { if (sound) play(sound, null, { volume: 0.7 }); } else if (r && !['which-vent', 'not-there', 'jammed'].includes(r.reason)) { out = why(r); ctx.tried(out); } }); };
    read('model');
    ui.open('The model of the hill', (b, p) => {
      cv = h('canvas', { width: w, height: ht, class: 'nf-board' }); said = h('p', { class: 'nf-said' }); shown = '';
      cv.addEventListener('pointermove', (e) => { over = at(e); }); cv.addEventListener('pointerleave', () => { over = null; });
      cv.addEventListener('click', (e) => { const q = at(e); if (!q) return; if (q[1] === 0) { const v = L.VENTS.findIndex((x) => Math.abs(x - q[0]) <= 0.5); if (v >= 0) send('jug', { v }, 'put'); return; } send('clay', { i: L.at(...q) }, 'clay'); });
      const left = L.WALLS - p.clay.length, jug = h('div', { class: 'nf-row' }, ...L.VENTS.map((_v, i) => btn('ABCDEF'[i], () => send('jug', { v: i }, 'put'), p.jug === i ? 'on' : '')));
      const go = btn('Pour', () => send('pour', {}, 'pour'), 'primary'); go.disabled = p.done.model;
      b.append(h('div', { class: 'nf-model' }, cv, h('div', {}, h('p', { class: 'nf-h', style: 'margin-top:0', textContent: 'The jug is over' }), jug, h('p', { class: 'nf-h', textContent: `Clay: ${left === 0 ? 'all three are on the hill' : `${left} left`}` }), h('div', { class: 'nf-row' }, btn('Take the clay off', async () => { for (const i of [...P().clay]) await act('clay', { i }); }, 'ghost')), h('div', { class: 'nf-row', style: 'margin:14px 0 4px' }, go), said, small('Click a square to put a wall of clay there, and again to take it away. The darker lines are steps down. The top of the hill is at the top.'), small(W.READS.model.b[1]))));
      requestAnimationFrame(show);
    }, { wide: true, watch: (p) => [p.clay, p.jug, p.done.model] });
  }

  // ---------- The notebook ----------
  let tab = 0;
  const empty = (text) => small(text);
  function notes(b, p) { const ks = NOTES.filter((k) => p.read[k]); if (!ks.length) return void b.append(empty('Nothing yet. Whatever somebody reads turns up here, for everybody.')); b.append(h('div', { class: 'nf-notes' }, ...ks.map((k) => h('div', {}, h('p', { class: 'nf-h', textContent: W.READS[k].t }), page(k))))); }
  function sheets(b, p) { const a = SHEETS.map((k, i) => p.read[k] && h('div', {}, sheet(p, i, 90))).filter(Boolean), o = OLD.map((k, i) => p.read[k] && h('div', {}, strip(p, i, 90))).filter(Boolean); if (!a.length && !o.length) return void b.append(empty('Nothing yet. The sheets are on the reels in the yellow half, and on the wall in the blue half.')); b.append(h('div', { class: 'nf-sheets' }, ...a, ...o)); }
  const drawn = (p) => p.arcs.some((a) => a.some(Boolean)) || p.flags.some(Boolean);
  function charts(b, p) { const ks = ['card', 'chartW', 'chartE', 'isles'].filter((k) => p.read[k]); if (!ks.length && !drawn(p)) return void b.append(empty('Nothing yet. There\'s a chart on the north wall of each half.')); b.append(h('div', { class: 'nf-sheets' }, ...(drawn(p) ? [h('div', {}, floor(p, 90))] : []), ...ks.map((k) => h('div', {}, chart(p, k, 90))))); if (p.read.dates) b.append(h('p', { class: 'nf-h', textContent: W.READS.dates.t }), page('dates')); }
  function counted(b, p) {
    b.append(small('Brand-new rock clicks 64 times in ten seconds. After every million years it\'s half as many.')); const rows = ISLES.map((n, i) => [n, p.counts[i] ? String(clicks(p.game.rocks.isles.find((q) => q.n === n).age)) : '?']);
    b.append(h('table', { class: 'nf-table' }, h('tr', {}, h('th', { textContent: 'Rock from' }), h('th', { textContent: 'Clicks in ten seconds' })), ...rows.map(([a, c]) => h('tr', {}, h('td', { textContent: a }), h('td', { textContent: c })))));
  }
  const shouted = (p) => ORDER.filter((k) => (k === 'start' ? p.started : k === 'start2' ? p.lava : p.done[k])).sort((a, b) => (p.when[a] ?? (a === 'start' ? 0 : p.when.model ?? 0)) - (p.when[b] ?? (b === 'start' ? 0 : p.when.model ?? 0)));
  function shouts(b, p) { b.append(small('From the mail boat. They\'re four meters apart, and neither of them is talking to the other.'), h('div', { class: 'nf-notes' }, ...shouted(p).map((k) => paper(W.SHOUTS[k].join('\n'))))); }
  const TABS = [['Notes', notes], ['Drum sheets', sheets], ['Charts', charts], ['Clicks', counted], ['What they shout', shouts]];
  function openBook(at = tab) {
    tab = at; play('page', null, { volume: 0.4 });
    ui.open('The notebook', (b, p) => { b.append(h('div', { class: 'nf-tabs' }, ...TABS.map(([t], i) => btn(t, () => { tab = i; ui.refresh(); }, i === tab ? 'on' : '')))); TABS[tab][1](b, p); }, { wide: true, watch: (p) => [tab, Object.keys(p.read).length, p.counts, p.done, Boolean(p.lava), p.flags, tab === 2 && p.arcs] });
  }

  // ---------- Hints ----------
  const FIRST = 'She has been listening to those two for thirty years, and she knows all of it by heart. Every tip comes in three parts: a nudge, a push, and nearly the whole answer.';
  function openHints() {
    let text = FIRST;
    const show = (k, n) => { text = `${W.HINT_NAME[k]} · ${n} of 3\n\n${n === 3 ? lastHint(P(), k, riders()) : W.HINTS[k][n - 1]}`; ui.refresh(); };
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text || text; ui.refresh(); });
    if (said.v.text) text = said.v.text;
    ui.open('The boat\'s cook, by radio', (b, p) => {
      const ids = availableHints(p); b.append(h('div', { class: 'paper', textContent: text }));
      b.append(h('div', { class: 'list' }, ...ids.map((k) => { const used = p.hints[k] ?? 0; return h('button', { type: 'button', on: { click: () => (used >= 3 ? show(k, 3) : act('hint', { puzzle: k }).then((r) => { if (r?.ok) { play('page', null, { volume: 0.5 }); said.set({ text: `${W.HINT_NAME[k]} · ${r.level} of 3\n\n${r.level === 3 ? lastHint(P(), k, riders()) : W.HINTS[k][r.level - 1]}` }); } })) } }, W.HINT_NAME[k], h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : k === 'sea' || k === 'lava' ? ' · press to ask again from here' : ''}` : 'not asked yet' })); })));
      const old = ids.flatMap((k) => Array.from({ length: p.hints[k] ?? 0 }, (_, i) => btn(`${W.HINT_NAME[k]} ${i + 1}`, () => show(k, i + 1)))); if (old.length) b.append(h('div', { class: 'nf-tabs', style: 'margin-top:8px' }, ...old));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p), text] });
  }
  return { ui, openNote, openSheet, openStrip, openChart, openFloor, openBoard, openModel, openBook, openHints };
}
