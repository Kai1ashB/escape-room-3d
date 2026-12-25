// Put It Back's close-ups: a carving with room under it to write, the notebook (B) with its dictionary, the feather wall, the slate and the guest book,
// and the hints (H). What they send is checked by rules.js.
import { h, btn, small, paper, canvas, panels } from '../panel-kit.js';
import { PAGES, WORDS } from './tongue.js';
import { ROWS, COLS, turned, cellsAt } from './data.js';
import * as X from './textures.js';
import * as W from './words.js';
import { READS, PICS, availableHints, lastHint, linesOf, signOf, signsSeen, wordsIn } from './rules.js';

const HINT_NAME = { signs: 'The language', rings: 'The front door', floor: 'The feather gallery', boulder: 'The boulder', weigh: 'The counting room', clerk: 'The stone face', gap: 'The gap', swap: 'The pedestal', letter: 'The letter and the guest book', ride: 'The ride' };
export const NAME = (k) => (k[0] === 'p' ? 'A picture' : k === 'rings' ? 'Over the front door' : k === 'floor' ? 'By the feather gallery' : k.startsWith('notch') ? `By notch ${Number(k.at(-1)) + 1} on the ramp` : k.startsWith('jar') ? 'On a jar\'s shelf' : k === 'weigh' ? 'Over the empty bag' : k === 'clerk' ? 'What the stone face asks' : k === 'letter' ? 'Orrun\'s letter' : k === 'guest' ? 'What the guest book asks' : ['Next to the front door', 'Over the sand spout', 'By the ramp', 'On the pedestal', 'In the treasury', 'Next to the front door'][Number(k.at(-1))]);
const RACK = ['#a8281e', '#2f7f83', '#c98a1c', '#8b3f6b', '#6b8a46'];

export function makePanels({ ctx, P, act, play, why, hostNow }) {
  const ui = panels(ctx, P);
  let held = null; const pick = () => { held = ctx.hand('sign', () => ui.refresh()); }, toggle = (s) => held.set(held.v === s ? null : s), marked = () => [held?.v ?? null, held?.rest]; // the sign each of you is writing under
  const wordFor = (p, s) => (p.guess[s] === undefined ? '' : WORDS[p.guess[s]]), inked = (p, w) => Boolean(p.ink[Math.floor(WORDS.indexOf(w) / 3)]);
  const signEl = (p, s, onClick, { on = false, label = null } = {}) => { const w = label ?? wordFor(p, s), c = canvas(92, 92, (g) => X.sign(g, s, 8, 8, 76)); c.style.cssText = ''; const el = h(onClick ? 'button' : 'div', { class: `pb-sign${on ? ' on' : ''}${w && !label && inked(p, w) ? ' inked' : ''}`, ...(onClick && { type: 'button', on: { click: onClick }, title: w || 'a sign' }) }, c, h('em', { textContent: w || (onClick ? '?' : '') })); return onClick && held ? held.mark(el, s) : el; };
  const rowsOf = (p, k) => linesOf(p, k).map((x) => wordsIn(p, x).map((w) => signOf(p, w)));
  const lineEl = (p, row, onClick) => h('div', { class: 'pb-line' }, ...row.map((s) => signEl(p, s, onClick && (() => onClick(s)), { on: s === (held?.v ?? null) })));

  const guess = (s, w) => act('guess', { s, w }).then((r) => { if (r?.ok) play('chalk'); });
  // Twenty-seven words to choose from, for the sign that's picked
  function chooser(p) {
    const picked = held.v; if (picked === null) return small('Pick a sign to write under it. Everybody sees what you write, everywhere.');
    const now = p.guess[picked];
    return h('div', {}, h('p', { class: 'pb-h', textContent: 'This sign could be…' }), h('div', { class: 'pb-keys' }, ...WORDS.map((w, i) => { const by = Object.keys(p.guess).find((s) => p.guess[s] === i), b = btn(w, () => guess(picked, now === i ? null : i), now === i ? 'on' : by !== undefined ? 'ghost' : ''); b.style.cssText = 'margin:0;padding:7px 4px;font-size:14px'; b.disabled = inked(p, w) || (now !== undefined && inked(p, WORDS[now])); b.title = by !== undefined && now !== i ? 'Written under another sign' : ''; return b; }), now !== undefined && !inked(p, WORDS[now]) ? btn('Rub out', () => guess(picked, null), 'ghost') : null));
  }
  function openSign(k) {
    play('page', null, { volume: 0.4 }); act('read', { k }); pick();
    ui.open(NAME(k), (b, p) => {
      if (PICS.includes(k)) b.append(canvas(640, 531, (c, w, ht) => X.picture(c, w, ht, { x: p.game.pics[Number(k.slice(1))], rows: rowsOf(p, k), words: {} }), 34));
      const rows = rowsOf(p, k); if (!rows.length) b.append(small('Nothing\'s written here now.'));
      b.append(h('div', { style: `display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(${rows.length > 4 ? 270 : 330}px,1fr))` }, ...rows.map((r) => lineEl(p, r, toggle))), chooser(p));
    }, { wide: true, watch: (p) => [p.guess, p.ink, rowsOf(p, k), marked()] });
  }
  ui.redo = () => ui.refresh();

  // ---------- The notebook ----------
  let tab = 0;
  function dictionary(b, p) {
    const seen = signsSeen(p), left = Math.ceil(((p.jam.stamp ?? 0) - hostNow()) / 1000);
    b.append(small('Three words to a page. Pick a sign below, then the word it stands for. When you think all three on a page are right, stamp it. If they are, they\'re in ink for good. If not, it won\'t say which.'), h('p', { class: 'pb-said', textContent: left > 0 ? `The stamp pad is drying: ${left} s` : '' }));
    b.append(h('div', { class: 'pb-pages' }, ...PAGES.map((page, i) => {
      const cells = page.map((w) => { const n = WORDS.indexOf(w), s = Object.keys(p.guess).find((q) => p.guess[q] === n); return s === undefined ? h('button', { type: 'button', class: 'pb-sign', title: w, on: { click: () => { if (held.v !== null) guess(held.v, n); } } }, canvas(92, 92, (c) => { c.setLineDash([7, 7]); c.strokeStyle = '#b8936a'; c.lineWidth = 3; c.strokeRect(14, 14, 64, 64); }), h('em', { textContent: w })) : signEl(p, Number(s), () => toggle(Number(s)), { on: held.v === Number(s) }); });
      for (const c of cells) c.querySelector('canvas').style.cssText = '';
      const full = page.every((w) => Object.values(p.guess).includes(WORDS.indexOf(w)));
      const st = btn('Stamp it', () => act('stamp', { page: i }).then((r) => { const el = document.querySelector('.pb-said'); if (r?.ok) play('stamp', null, { volume: 0.9 }); else if (r) { play('no'); if (el) el.textContent = why(r); ctx.tried(why(r)); } }), full ? 'primary' : ''); st.disabled = !full;
      return h('div', { class: `pb-page${p.ink[i] ? ' ink' : ''}` }, h('div', { class: 'pb-words' }, ...cells), p.ink[i] ? h('p', { class: 'pb-inked', textContent: 'Correct' }) : st);
    })));
    b.append(h('p', { class: 'pb-h', style: 'margin-top:12px', textContent: seen.length ? `Signs you've seen: ${seen.length} of 27` : 'No signs yet. Look at the carvings.' }), h('div', { class: 'pb-keys' }, ...seen.map((s) => signEl(p, s, () => toggle(s), { on: held.v === s }))), held.v === null ? '' : chooser(p));
  }
  function carvings(b, p) {
    const ks = READS.filter((k) => p.read[k] && linesOf(p, k).length); if (!ks.length) return void b.append(small('Nothing yet. Every carving somebody looks at turns up here, for everybody.'));
    b.append(h('div', { class: 'pb-look' }, ...ks.map((k) => h('div', {}, h('h3', { textContent: NAME(k) }), PICS.includes(k) ? canvas(480, 398, (c, w, ht) => X.picture(c, w, ht, { x: p.game.pics[Number(k.slice(1))], rows: rowsOf(p, k), words: {} }), 40) : '', ...rowsOf(p, k).map((r) => lineEl(p, r, null))))));
  }
  function papers(b, p) {
    b.append(paper(W.FORM.join('\n')), paper(W.LETTER.join('\n\n')), h('p', { class: 'pb-h', textContent: `"${W.BOOK.title}" ${W.BOOK.by}` }), paper(W.BOOK.pages.join('\n\n'))); const n = p.game.pics.filter((_x, i) => p.read[`p${i}`]);
    if (n.length) b.append(small('What Halloran thought the pictures say. He was wrong every single time:'), h('div', { class: 'pb-look' }, ...n.map((x) => h('div', {}, canvas(480, 398, (c, w, ht) => X.picture(c, w, ht, { x, rows: rowsOf(p, `p${x.i}`), words: {} }), 40), small(`"${W.BOOK.wrong[x.i]}"`)))));
  }
  function openBook(at = tab) {
    tab = at; pick(); play('page', null, { volume: 0.4 }); const TABS = [['Dictionary', dictionary], ['Carvings', carvings], ['Papers', papers]];
    ui.open('The notebook', (b, p) => { b.append(h('div', { class: 'pb-tabs' }, ...TABS.map(([t], i) => btn(t, () => { tab = i; held.set(null); ui.redo(); }, i === tab ? 'on' : '')))); TABS[tab][1](b, p); }, { wide: true, watch: (p) => [tab, marked(), p.guess, p.ink, Object.keys(p.read).length, p.asked, p.guest, p.jam.stamp], live: (p) => { const el = document.querySelector('.pb-tabs ~ .pb-said'); if (!el || tab) return; const left = Math.ceil(((p.jam.stamp ?? 0) - hostNow()) / 1000); if (left > 0) el.textContent = `The stamp pad is drying: ${left} s`; else if (el.textContent.startsWith('The stamp pad')) el.textContent = ''; } });
    clearInterval(tick); tick = setInterval(() => { if (!document.querySelector('.pb-pages')) return void clearInterval(tick); ui.refresh(); }, 500);
  }
  let tick = 0;

  // ---------- The feather wall ----------
  function openLoader() {
    let over = null, out = null, cv = null; const turns = ctx.draft('racks', [0, 0, 0, 0, 0], () => ui.refresh()), mine = ctx.hand('wall', () => { ui.refresh(); if (cv) show(); });
    const onNow = () => mine.v?.[0] ?? null, take = (i, at = null) => { over = at; mine.set(i === null ? null : [i, at?.row ?? -1, at?.col ?? -1]); }, w = 400, ht = 480, q = w / COLS;
    const cells = (p, i, t, r, c) => cellsAt(p.game.gallery.racks[i], t, r, c);
    const show = () => { // the row nearest to you is at the bottom, like on the wall
      const p = P(), c = cv.getContext('2d'), on = onNow(), turn = turns.v; X.slab(c, w, ht, '#c98f56'); const paintCell = (k, col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.fillRect((k % COLS) * q + 3, ht - (Math.floor(k / COLS) + 1) * q + 3, q - 6, q - 6); c.globalAlpha = 1; };
      p.racks.forEach((k, i) => { if (k && i !== on) for (const x of cells(p, i, k.t, k.row, k.col)) paintCell(x, RACK[i]); });
      if (on !== null) { const at = over ?? p.racks[on]; if (at) { const t = over ? turn[on] : p.racks[on].t, list = cells(p, on, t, at.row, at.col); for (const x of list ?? []) paintCell(x, RACK[on], over ? 0.65 : 1); } }
      for (const { v: [i, row, col] } of mine.rest) if (row >= 0) for (const x of cells(p, i, turn[i], row, col) ?? []) paintCell(x, RACK[i], 0.4); // where the others hold theirs
      for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) { c.beginPath(); c.arc((k + 0.5) * q, ht - (r + 0.5) * q, q * 0.17, 0, 7); c.fillStyle = '#3c1e0e'; c.fill(); }
    };
    const fit = (p, i, t, r, c) => { const s = turned(p.game.gallery.racks[i], t), H2 = Math.max(...s.map((x) => x[0])), W2 = Math.max(...s.map((x) => x[1])); return { row: Math.max(0, Math.min(ROWS - 1 - H2, r - Math.floor(H2 / 2))), col: Math.max(0, Math.min(COLS - 1 - W2, c - Math.floor(W2 / 2))) }; };
    const spot = (e) => { const b = cv.getBoundingClientRect(); return [Math.max(0, Math.min(ROWS - 1, ROWS - 1 - Math.floor(((e.clientY - b.top) / b.height) * ROWS))), Math.max(0, Math.min(COLS - 1, Math.floor(((e.clientX - b.left) / b.width) * COLS)))]; };
    const twist = () => { const on = onNow(); if (on === null) return; const t = (turns.v[on] + 1) % 4; if (over) take(on, { ...fit(P(), on, t, over.r0, over.c0), r0: over.r0, c0: over.c0 }); turns.set({ [on]: t }); play('rack', null, { volume: 0.3, rate: 1.4 }); };
    let bump = 0;
    ui.open('The feather wall', (b, p) => {
      const on = onNow(), turn = turns.v;
      cv = h('canvas', { width: w, height: ht, class: 'pb-board' }); out = h('p', { class: 'pb-said' });
      cv.addEventListener('pointermove', (e) => { if (on === null) return; const [r, c] = spot(e); take(on, { ...fit(P(), on, turn[on], r, c), r0: r, c0: c }); show(); }); cv.addEventListener('pointerleave', () => { if (on !== null) take(on); show(); });
      cv.addEventListener('click', (e) => { const p2 = P(), [r, c] = spot(e); if (on === null) { const i = p2.racks.findIndex((k, n) => k && cells(p2, n, k.t, k.row, k.col).includes(r * COLS + c)); if (i >= 0) act('rack', { i, to: null }).then((x) => { if (x?.ok) { turns.set({ [i]: p2.racks[i].t }); take(i); bump++; ui.redo(); } }); return; } const at = fit(p2, on, turn[on], r, c); act('rack', { i: on, to: { t: turn[on], ...at } }).then((x) => { if (x?.ok) { play('rack'); take(null); bump++; ui.redo(); } else if (x) { out.textContent = why(x); ctx.tried(why(x)); } }); });
      const icon = (i) => canvas(92, 92, (c) => { const s = turned(p.game.gallery.racks[i], p.racks[i] && on !== i ? p.racks[i].t : turn[i]), H2 = Math.max(...s.map((x) => x[0])) + 1, W2 = Math.max(...s.map((x) => x[1])) + 1, k = Math.min(20, 84 / Math.max(H2, W2)); c.fillStyle = RACK[i]; for (const [r, q2] of s) c.fillRect(46 - (W2 * k) / 2 + q2 * k + 1, 46 + (H2 * k) / 2 - (r + 1) * k + 1, k - 2, k - 2); });
      const side = h('div', {}, h('p', { class: 'pb-h', textContent: 'Racks of darts' }), h('div', { class: 'pb-racks' }, ...p.racks.map((k, i) => { const e = mine.mark(h('button', { type: 'button', class: on === i ? 'on' : '', title: k ? 'In the wall. Click to move it.' : 'Click to pick it up', on: { click: () => { if (on === i) return twist(); if (k) turns.set({ [i]: k.t }); take(i); bump++; ui.redo(); } } }, icon(i), h('small', { textContent: k ? 'in the wall' : '' })), (v) => v[0] === i); e.querySelector('canvas').style.cssText = 'width:100%;height:auto;display:block'; return e; })), h('div', { class: 'pb-row', style: 'margin:10px 0' }, btn('Turn (R)', twist), btn('Take all out', async () => { for (let i = 0; i < 5; i++) if (P().racks[i]) await act('rack', { i, to: null }); take(null); bump++; ui.redo(); }, 'ghost')), small('Every hole shoots at one tile of the floor behind you. The row nearest the door is at the bottom, and left is left as you walk in. A tile whose hole stays empty is safe.'), small('Pick a rack, turn it, click where it goes. Click one in the wall to take it out again.'), out);
      b.append(h('div', { class: 'pb-wall' }, cv, side)); show();
    }, { wide: true, watch: (p) => [p.racks, onNow(), turns.v, mine.rest.map((x) => x.v[0]), bump], shut: (p) => p.done.gallery, onKey: (e) => { if (e.code === 'KeyR' && !e.repeat) twist(); } });
  }

  // ---------- The slate and the guest book ----------
  function openWriter(at) {
    act('read', { k: at }); let out = null; const slate = ctx.draft(`write:${at}`, { signs: [] }, () => ui.refresh()), wipe = () => slate.set({ signs: [] });
    ui.open(at === 'clerk' ? 'The slate' : 'The guest book', (b, p) => {
      const list = slate.v.signs, q = rowsOf(p, at)[0] ?? []; out = h('p', { class: 'pb-said' });
      const send = btn(at === 'clerk' ? 'Show it to him' : 'Write it down', () => act('answer', { at, signs: list }).then((r) => { if (r?.ok) wipe(); else if (r) { play('no'); if (out) out.textContent = why(r); ctx.tried(why(r)); } }), 'primary'); send.disabled = !list.length;
      b.append(h('p', { class: 'pb-h', textContent: at === 'clerk' ? `He asks (${p.asked + 1} of ${p.game.questions.length})` : `It asks (${p.guest + 1} of ${p.game.letter.asks.length})` }), lineEl(p, q, null), h('p', { class: 'pb-h', style: 'margin-top:12px', textContent: 'Your answer, from left to right' }), h('div', { class: 'pb-line' }, ...(list.length ? list.map((s, i) => signEl(p, s, () => slate.set({ signs: list.filter((_x, n) => n !== i) }))) : [small('Click the signs below. Click one up here to take it away.')])), h('div', { class: 'pb-row', style: 'margin:10px 0' }, send, btn('Wipe', wipe, 'ghost')), out);
      b.append(h('div', { class: 'pb-keys' }, ...signsSeen(p).map((s) => signEl(p, s, () => { if (list.length < 8) { slate.set({ signs: [...list, s] }); play('chalk', null, { volume: 0.7 }); } }))));
    }, { wide: true, watch: (p) => [p.guess, p.asked, p.guest, slate.v.signs, signsSeen(p).length], shut: (p) => p.done[at] });
  }

  // ---------- Hints ----------
  function openHints() {
    let text = 'Every tip comes in three parts: a nudge, a push, and nearly the whole answer.', show3 = null;
    const show = (k, n) => { const p = P(); text = `${HINT_NAME[k]} · ${n} of 3\n\n${n === 3 ? lastHint(p, k) : W.HINTS[k][n - 1]}`; show3 = k === 'signs' && n === 3 ? p.tip : null; ui.redo(); };
    const said = ctx.draft('hints', { text: '', signs: false }, () => { const v = said.v; text = v.text || text; show3 = v.signs ? P().tip : null; ui.redo(); });
    if (said.v.text) { text = said.v.text; show3 = said.v.signs ? P().tip : null; }
    ui.open('Miss Thripp, by telegram', (b, p) => {
      const ids = availableHints(p); b.append(h('div', { class: 'paper', textContent: text })); if (show3) b.append(h('div', { class: 'pb-line' }, ...show3.signs.map((s, i) => signEl(p, s, null, { label: PAGES[show3.page][i] }))));
      b.append(h('div', { class: 'list' }, ...ids.map((k) => { const used = p.hints[k] ?? 0; return h('button', { type: 'button', on: { click: () => (used >= 3 ? show(k, 3) : act('hint', { puzzle: k }).then((r) => { if (r?.ok) { play('page', null, { volume: 0.5 }); said.set({ text: `${HINT_NAME[k]} · ${r.level} of 3\n\n${r.level === 3 ? lastHint(P(), k) : W.HINTS[k][r.level - 1]}`, signs: k === 'signs' && r.level === 3 }); } })) } }, HINT_NAME[k], h('small', { textContent: used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : 'not asked yet' })); })));
      const old = ids.flatMap((k) => Array.from({ length: p.hints[k] ?? 0 }, (_, i) => btn(`${HINT_NAME[k]} ${i + 1}`, () => show(k, i + 1)))); if (old.length) b.append(h('div', { class: 'pb-tabs', style: 'margin-top:8px' }, ...old));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p), text, p.tip] });
  }
  return { ui, openSign, openBook, openLoader, openWriter, openHints, openPapers: () => openBook(2), rowsOf, wordFor };
}
