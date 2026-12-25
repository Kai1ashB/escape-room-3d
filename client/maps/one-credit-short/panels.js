// One Credit Short's close-ups: the microfiche reader, the padlock, the telephone, Mr. Lyman's board, the sheet music, the
// diploma, the notebook (B) and the hints (H). What they send is checked by rules.js.
import { h, btn, small, paper, canvas, panels } from '../panel-kit.js';
import * as S from './school.js';
import * as D from './data.js';
import * as X from './textures.js';
import * as W from './words.js';
import { SILENT_MS, READ_MS, LAST_MS, NEEDS, availableHints, inPlace, placed, knowsYou, topicLines } from './rules.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LETTER = (i) => String.fromCharCode(65 + i);
export const THINGS = { antler: 'the hall pass', card: 'the time card', flavor: 'the flavoring', capgown: 'the cap and gown', cake: 'the cake', diploma: 'the diploma', folder: 'the march', banner: 'the banner', proof: 'the proof', crowd: 'everybody else' };
const JOB = { proof: 'Proof', diploma: 'Diploma', cake: 'Cake', capgown: 'Cap and gown', folder: 'Music', banner: 'Banner', crowd: 'Everybody else' };

// g: { ctx, P (the puzzle), act, play, why, me, nameOf, hostNow, place() }
export function makePanels({ ctx, P, act, play, why, me, nameOf, hostNow, spot }) {
  const ui = panels(ctx, P), answer = (out) => (r) => { if (r && !r.ok) { out.textContent = why(r); ctx.tried(out.textContent); } };
  const every = (ms, fn) => { const t = setInterval(fn, ms); return () => clearInterval(t); };
  const drawn = {}; // the film's frames, drawn once a game

  // ---------- Papers ----------
  const picture = { rounds: (p) => canvas(1100, 860, (c, w, ht) => X.lobbyMap(c, w, ht, { route: p.game.route, keys: p.done.keys }), 52), chart: () => canvas(1100, 712, X.chart, 50), photo: (p) => canvas(1000, 700, (c, w, ht) => X.clubPhoto(c, w, ht, { row: p.game.photo }), 46) };
  function openNote(k) {
    play('page', null, { volume: 0.5 }); act('read', { k });
    ui.open(W.NOTES[k].title, (b, p) => { if (picture[k]) b.append(picture[k](p)); b.append(paper(W.NOTES[k].text(p.game))); }, { wide: Boolean(picture[k]) });
  }

  // ---------- The microfiche reader: what you push left, you see go right ----------
  function openFilm() {
    const g = P().game, w = 760, ht = 470, FW = 660, FH = 420, film = ctx.draft('film', () => (P().film ? [...P().film] : [0, 0]), () => { if (!drag) { [to[0], to[1]] = film.v; still = 0; } }), at = film.v, to = [...at]; let drag = null, moved = false, sent = '', still = 0, stop = null, note = null;
    const key = String(g.seed); if (drawn.key !== key) { for (const k of Object.keys(drawn)) delete drawn[k]; drawn.key = key; }
    const one = (c, r) => (drawn[`${c},${r}`] ??= (() => { const o = document.createElement('canvas'); o.width = FW; o.height = FH; X.frame(o.getContext('2d'), FW, FH, { g, at: [c, r] }); return o; })());
    const push = (c, r) => { moved = true; film.set({ 0: clamp(c, 0, D.FILM.cols - 1), 1: clamp(r, 0, D.FILM.rows - 1) }); }; // everybody at the reader sees it slide
    ui.open('The microfiche reader', (b) => {
      const cv = h('canvas', { width: w, height: ht, class: 'oc-film' }), c = cv.getContext('2d'); note = small('');
      const show = () => { c.fillStyle = '#22302d'; c.fillRect(0, 0, w, ht); c.save(); c.translate(w, ht); c.rotate(Math.PI); for (let i = Math.floor(at[0]) - 1; i <= at[0] + 2; i++) for (let j = Math.floor(at[1]) - 1; j <= at[1] + 2; j++) { if (i < 0 || j < 0 || i >= D.FILM.cols || j >= D.FILM.rows) continue; c.drawImage(one(i, j), w / 2 + (i - at[0]) * (FW + 14) - FW / 2, ht / 2 + (j - at[1]) * (FH + 14) - FH / 2); } c.restore(); };
      cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, at: [...at], k: w / cv.getBoundingClientRect().width }; });
      cv.addEventListener('pointermove', (e) => { if (!drag) return; to[0] = at[0] = clamp(drag.at[0] - ((e.clientX - drag.x) * drag.k) / FW, -0.3, D.FILM.cols - 0.7); to[1] = at[1] = clamp(drag.at[1] - ((e.clientY - drag.y) * drag.k) / FH, -0.3, D.FILM.rows - 0.7); still = 0; film.set({ 0: at[0], 1: at[1] }); show(); });
      const up = () => { if (!drag) return; drag = null; push(Math.round(at[0]), Math.round(at[1])); play('film', null, { volume: 0.6 }); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      b.append(cv, small('Drag the film, or push it with the arrow keys. The lens turns everything around, so it goes the other way from what you\'d think.'), note); show();
      stop = every(16, () => {
        if (drag) return; const d = Math.abs(to[0] - at[0]) + Math.abs(to[1] - at[1]);
        if (d > 0.002) { for (const i of [0, 1]) at[i] += (to[i] - at[i]) * 0.24; if (d < 0.01) { at[0] = to[0]; at[1] = to[1]; } show(); still = 0; return; }
        still += 16; const now = to.join(); if (still > 420 && moved && now !== sent && Number.isInteger(to[0]) && Number.isInteger(to[1])) { sent = now; moved = false; act('film', { c: to[0], r: to[1] }).then((r) => { if (r?.k) { play('good'); note.textContent = r.k === 'record' ? 'That\'s Leon\'s own card! It\'s in everybody\'s notebook now (B), the right way up.' : 'That\'s the one. It\'s in everybody\'s notebook now (B), the right way up.'; } }); }
      });
    }, { wide: true, onKey: (e) => { const m = { ArrowLeft: [1, 0], KeyA: [1, 0], ArrowRight: [-1, 0], KeyD: [-1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }[e.code]; if (!m) return; e.preventDefault(); push(Math.round(to[0]) + m[0], Math.round(to[1]) + m[1]); play('film', null, { volume: 0.5 }); }, onClose: () => stop?.() });
  }

  // ---------- The padlock: right, left, right ----------
  const T = D.TICKS, atNow = (v) => ((Math.round(v) % T) + T) % T;
  function openDial() {
    let seen = 0, stop = null, hold = null, grab = null, out = null, line = null, big = null;
    const dial = ctx.draft('dial', { v: 0, legs: [], said: '' }, () => { if (big) tell(); }); seen = dial.v.v; // legs: { d: 1 right | -1 left, n: ticks, end: the number it stopped on }
    const step = (d) => { // one tick; turning right, the numbers go down
      let { v, legs } = dial.v; legs = legs.map((x) => ({ ...x })); v -= d; const l = legs.at(-1); if (l?.d === d) l.n += 1; else if (l && l.n <= 2 && legs.length > 1) { legs.pop(); const b = legs.at(-1); b.n += 1; } else legs.push({ d, n: 1 }); legs.at(-1).end = atNow(v); dial.set({ v, legs: legs.slice(-4), said: '' }); play('tick', null, { volume: 0.7 });
    };
    const tell = () => { const { v, legs, said } = dial.v; out.textContent = said; big.textContent = String(atNow(v)); line.textContent = legs.length ? legs.slice(-3).map((l) => `${l.d > 0 ? 'right' : 'left'} ${l.n >= T ? `${Math.floor(l.n / T)}× around ` : ''}to ${l.end}`).join(' · ') : 'Turn it to the right to begin.'; };
    const pull = () => {
      const [a, b, c] = dial.v.legs.slice(-3), no = (said) => dial.set({ said }); play('click', null, { volume: 0.9 });
      if (!c || a.d !== 1 || b.d !== -1 || c.d !== 1) return no('It won\'t budge. It wants three numbers: right, left, right.');
      if (a.n < T * 2 - 2) return no('It won\'t budge. To the right at least twice around first, or it doesn\'t wake up.');
      if (b.n <= T || b.n > T * 2) return no('It won\'t budge. Going left, you have to pass the first number once.');
      if (c.n >= T) return no('It won\'t budge. The last turn goes straight to the third number.');
      act('dial', { n: [a.end, b.end, c.end] }).then((r) => { if (r?.ok) ctx.closePanel(); else if (r) dial.set({ legs: [], said: why(r) ?? '' }); });
    };
    ui.open('Leon\'s padlock', (b) => {
      const R = 210, cv = h('canvas', { width: R * 2, height: R * 2, class: 'oc-dial' }), c = cv.getContext('2d'); out = small(''); line = small(''); big = h('div', { class: 'dial', textContent: '0' });
      const show = () => {
        c.clearRect(0, 0, R * 2, R * 2); c.save(); c.translate(R, R); const disc = (r, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); }; disc(R * 0.98, '#c3cad0'); disc(R * 0.92, '#8d979f'); disc(R * 0.9, '#15191f'); c.save(); c.rotate((-seen / T) * Math.PI * 2);
        for (let i = 0; i < T; i++) { c.save(); c.rotate((i / T) * Math.PI * 2); c.fillStyle = '#f7f3e6'; const l = i % 5 ? 12 : 22; c.fillRect(-1.5, -R * 0.88, 3, l); if (i % 5 === 0) { c.font = `700 ${R * 0.13}px 'Atkinson Hyperlegible', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i), 0, -R * 0.68); } c.restore(); }
        disc(R * 0.5, '#2a3038'); for (let i = 0; i < 30; i++) { c.save(); c.rotate((i / 30) * Math.PI * 2); c.fillStyle = '#4a545e'; c.fillRect(-3, -R * 0.5, 6, R * 0.09); c.restore(); } disc(R * 0.4, '#c3cad0'); c.restore(); c.fillStyle = '#f7c63f'; c.beginPath(); c.moveTo(0, -R * 0.84); c.lineTo(-13, -R * 0.99); c.lineTo(13, -R * 0.99); c.fill(); c.restore();
      };
      const angle = (e) => { const r = cv.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
      cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); grab = { a: angle(e), rest: 0 }; }); cv.addEventListener('pointermove', (e) => { if (!grab) return; let d = angle(e) - grab.a; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; grab.a = angle(e); grab.rest += (d / (Math.PI * 2)) * T; while (Math.abs(grab.rest) >= 1) { const s = Math.sign(grab.rest); step(s); grab.rest -= s; } tell(); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { grab = null; });
      cv.addEventListener('wheel', (e) => { e.preventDefault(); step(e.deltaY > 0 ? 1 : -1); tell(); }, { passive: false });
      const turn = (label, d, n) => { const k = btn(label, () => {}, 'ghost'); k.addEventListener('pointerdown', () => { if (n > 1) { hold = { d, left: n }; } else { step(d); tell(); hold = { d, wait: 18 }; } }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) k.addEventListener(ev, () => { if (hold && !hold.left) hold = null; }); return k; };
      b.append(h('div', { class: 'oc-lock' }, cv, h('div', {}, big, line, h('div', { class: 'oc-row' }, turn('◀ Left', -1, 1), turn('Right ▶', 1, 1)), h('div', { class: 'oc-row' }, turn('◀◀ Around', -1, T), turn('Around ▶▶', 1, T)), btn('Pull', pull, 'primary'), out)), small('Drag the dial, scroll over it, or use the ← and → keys. Enter pulls.'));
      stop = every(16, () => { if (hold?.left) { for (let i = 0; i < 2 && hold?.left; i++) { step(hold.d); hold.left -= 1; if (!hold.left) hold = null; } tell(); } else if (hold) { hold.wait -= 1; if (hold.wait <= 0) { step(hold.d); hold.wait = 3; tell(); } } const { v } = dial.v; if (Math.abs(seen - v) > 0.001) { seen += (v - seen) * 0.42; show(); } }); show(); tell();
    }, { shut: (p) => p.done.keys, onKey: (e) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { e.preventDefault(); step(e.code === 'ArrowRight' ? 1 : -1); tell(); } else if (e.key === 'Enter') { e.preventDefault(); pull(); } }, onClose: () => stop?.() });
  }

  // ---------- The telephone ----------
  const said = (c, g) => { const f = W.FACTS[c.as]; if (c.again) return W.STORIES.again.lines[c.step]; if (!f) return W.STORIES[c.as].lines[c.step]; const it = f.it(g), s = f.steps[c.step]; return (c.keep ? s.keep : s.say).replaceAll('{it}', it).replaceAll('{It}', it[0].toUpperCase() + it.slice(1)); };
  const option = (c, n) => (n >= 100 ? W.BYE[n - 100] : n >= 10 ? W.ASK[n - 10] : W.FACTS[c.as].steps[c.step].a[n]);
  function openPhone(room) {
    let stop = null, bar = null, picks = [], out = null, shown = '', redo = () => {}; const plan = ctx.draft(`phone:${room}`, { who: '', where: '' }, () => redo()); // who you say you are, and where it rings
    const label = (as, p) => { const f = W.FACTS[as]; if (f) return p.facts[as] ? `${f.label}: ${f.it(p.game)}` : `Could get us: ${f.label.toLowerCase()}`; const n = p.heard[as] ?? 0, all = topicLines(as); return n >= all ? 'He\'s told us all of it' : n ? `Heard ${n} of ${all}` : 'Just to keep him busy'; };
    ui.open(`The telephone, ${S.ROOMS[room].name}`, (b, p) => {
      const c = p.call; redo = () => {}; bar = null; picks = []; out = small(shown); shown = '';
      if (!c) {
        const make = () => {
          const { who, where } = plan.v;
          b.append(h('div', { class: 'oc-phone' }, h('div', {}, h('h3', { textContent: 'Who are you?' }), h('div', { class: 'list' }, ...[...Object.keys(W.FACTS), ...Object.keys(W.STORIES).filter((k) => k !== 'again')].map((as) => btnTwo(W.topicName(as), label(as, P()), () => plan.set({ who: as }), who === as ? 'on' : '')))), h('div', {}, h('h3', { textContent: 'Where does it ring?' }), h('div', { class: 'list' }, ...S.PHONES.filter((k) => k !== room).map((k) => btnTwo(S.ROOMS[k].name, S.LOCKED.includes(k) && !P().done.keys ? 'Locked, but he has the key' : 'He\'ll walk over and answer', () => plan.set({ where: k }), where === k ? 'on' : ''))))), h('div', { class: 'oc-row' }, btn('Ring it', () => act('ring', { to: where, as: who }).then(answer(out)), 'primary', { disabled: !who || !where || P().done.all })), out);
          if (P().done.all) out.textContent = 'The line\'s quiet. He isn\'t answering telephones anymore tonight.';
        }; redo = () => { b.replaceChildren(); make(); }; make(); return;
      }
      const mine = c.by === me(), name = nameOf(c.by), as = W.topicName(c.as), text = c.end ? (c.got ? W.HANGS_UP[c.end.why] : 'Click.') : c.got ? said(c, p.game) : null;
      b.append(h('p', { class: 'oc-line', textContent: mine ? `You: ${as}` : `${name}: ${as}` }));
      if (text === null) b.append(h('div', { class: 'screen-text', textContent: `It's ringing in ${S.ROOMS[c.to].name === 'The Quad' ? 'the Quad' : S.ROOMS[c.to].name}…\nHe's on his way.` })); else b.append(h('div', { class: 'screen-text oc-says', textContent: `“${text}”` }));
      if (!mine) return void b.append(small('You can listen in. Only the one who rang can answer him.'));
      if (c.got && !c.end) {
        const inner = h('i'); b.append(h('div', { class: 'oc-patience', title: 'How long he\'ll wait' }, inner)); bar = inner;
        if (c.last) b.append(small(W.FACTS[c.as] && !c.again ? `Written down: ${W.FACTS[c.as].label.toLowerCase()}, ${W.FACTS[c.as].it(p.game)}.` : 'That was all of it. He\'ll say good night by himself.'));
        else { b.append(h('div', { class: 'list oc-picks' }, ...(picks = c.menu.map((n, i) => btn(option(c, n), () => act('say', { i }).then((r) => { if (r?.reason === 'hung-up') shown = why(r); answer(out)(r); }), '', { disabled: true })))), small('Keep asking. Never say what it\'s for. (1, 2, 3)')); }
      }
      b.append(out); if (!c.end) b.append(h('div', { class: 'oc-row' }, btn('Hang up', () => act('hangup'), 'ghost')));
    }, { wide: true, watch: (p) => [p.call && [p.call.by, p.call.to, p.call.as, p.call.got, p.call.step, p.call.keep, p.call.last, p.call.menu, p.call.end?.why], p.facts, p.done.all], onKey: (e) => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0 && picks[i] && !picks[i].disabled) picks[i].click(); }, onClose: () => { stop?.(); const c = P()?.call; if (c && c.by === me() && !c.end) act('hangup'); } });
    stop = every(80, () => { const c = P()?.call; if (!c?.got || c.end) return; const gone = hostNow() - c.at; if (bar) bar.style.width = `${clamp(100 - (gone / (c.last ? LAST_MS : SILENT_MS)) * 100, 0, 100)}%`; for (const k of picks) k.disabled = gone < READ_MS + 60; });
  }
  const btnTwo = (a, b2, fn, cls = '') => h('button', { type: 'button', class: cls, on: { click: fn } }, a, h('small', { textContent: b2 }));

  // ---------- Mr. Lyman's board ----------
  const chip = (k, extra = '') => h('span', { class: `oc-magnet ${extra}`, style: `background:${X.MAGNET[S.CLASSES[k]]}`, textContent: S.CLASS_NAME[S.CLASSES[k]] });
  function openBoard() {
    let out = null, redo = () => {}; const held = ctx.hand('board', () => redo()); act('read', { k: 'chart' });
    ui.open('Mr. Lyman\'s board', (b, p) => {
      out = small(out?.textContent ?? ''); redo = () => { b.replaceChildren(); make(); }; const make = () => {
        const q = P(), pick = held.v; b.append(small(q.done.plan ? 'It can be done.' : '“It can\'t be done.” Seven classes, seven periods, four minutes from bell to bell.'));
        b.append(h('div', { class: 'oc-slots' }, ...q.board.map((k, i) => held.mark(h('button', { type: 'button', class: `oc-slot ${k !== null && k === pick ? 'on' : ''}`, disabled: q.done.plan, on: { click: () => { out.textContent = ''; if (pick === null) return held.set(k); held.set(null); act('slot', { i, c: pick === k ? null : pick }).then(answer(out)); } } }, h('small', { textContent: `Period ${i + 1}` }), k === null ? h('span', { class: 'oc-magnet empty', textContent: '·' }) : chip(k)), (c) => c === k))));
        if (!q.done.plan) b.append(h('div', { class: 'oc-pool' }, ...S.CLASSES.map((_, k) => held.mark(h('button', { type: 'button', class: `oc-chip ${pick === k ? 'on' : ''}`, on: { click: () => held.set(pick === k ? null : k) } }, chip(k, q.board.includes(k) ? 'used' : '')), k))), h('div', { class: 'oc-row' }, btn('Put it to the board', () => act('submit').then((r) => { if (r?.ok) ctx.closePanel(); else answer(out)(r); }), 'primary', { disabled: q.board.includes(null) }), out), small(pick === null ? 'Pick a class, then the period it goes in. Pick one that\'s up there to move it, or press it twice to take it down.' : `${S.CLASS_NAME[S.CLASSES[pick]]}: which period?`));
        const cell = (t, cls = '') => h('td', { class: cls, textContent: t }), name = (k) => h('th', { textContent: S.CLASS_NAME[S.CLASSES[k]] });
        const offer = q.seen.table ? h('table', { class: 'oc-table' }, h('tr', {}, h('th', { textContent: 'Taught in' }), ...[1, 2, 3, 4, 5, 6, 7].map((n) => h('th', { textContent: String(n) }))), ...S.CLASSES.map((_, k) => h('tr', {}, name(k), ...[1, 2, 3, 4, 5, 6, 7].map((n) => cell(q.game.offer[k].includes(n) ? '●' : '', q.game.offer[k].includes(n) ? 'yes' : ''))))) : small(q.seen.record ? 'Which periods each class was taught in is on the film, in the library. Leon\'s record says which frame.' : 'You\'d need to know which seven classes, and when they were taught. The library has the old records on film.');
        const walk = h('table', { class: 'oc-table' }, h('tr', {}, h('th', { textContent: 'By the halls' }), ...S.CLASSES.map((_, k) => name(k))), ...S.CLASSES.map((_, a) => h('tr', {}, name(a), ...S.CLASSES.map((__, z) => cell(a === z ? '' : String(D.BY_HALLS[a][z]), a === z ? 'off' : D.BY_HALLS[a][z] > 4 ? 'far' : '')))));
        b.append(h('div', { class: 'oc-two' }, offer, h('div', {}, walk, small('Minutes on foot, from the chart on the wall.'))));
      }; make();
    }, { wide: true, watch: (p) => [p.board, p.done.plan, p.seen], onClose: () => {} });
  }

  // ---------- Eight sheets of music ----------
  const sheet = (p, s, vh = 17) => canvas(560, 300, (c, w, ht) => X.sheetMusic(c, w, ht, { ...p.game.sheets[s], name: `Sheet ${LETTER(s)}` }), vh);
  function openSheets(i) {
    let out = null; const st = D.STANDS[i];
    ui.open(`The ${st.name.toLowerCase()}'s stand`, (b, p) => {
      out = small(out?.textContent ?? ''); b.append(small(`Reads a C, and we hear ${D.noteName(-st.down)}. ${p.read.tune ? `The tune Leon whistles goes: ${W.shapeText(p.game.tune)}.` : 'Which of these is the tune Leon whistles? Somebody should go and listen.'}`), out);
      b.append(h('div', { class: 'oc-sheets' }, ...p.game.sheets.map((_, s) => { const on = p.stands.indexOf(s); return h('button', { type: 'button', class: on === i ? 'on' : '', disabled: p.done.band, on: { click: () => act('sheet', { i, s: on === i ? null : s }).then(answer(out)) } }, sheet(p, s), h('small', { textContent: on === i ? 'On this stand. Press to take it off' : on >= 0 ? `On the ${D.STANDS[on].name.toLowerCase()}'s stand` : 'In the box' })); })));
    }, { wide: true, watch: (p) => [p.stands, p.done.band, p.read.tune] });
  }

  // ---------- The office computer ----------
  function openComputer() {
    let out = null; const form = ctx.draft('diploma', { name: -1, year: -1, credit: -1 });
    ui.open('Diplomas', (b, p) => {
      if (p.done.print) return void b.append(h('div', { class: 'screen-text', textContent: 'PRINTED: 1.\nThank you for printing. Please think of the trees.' }));
      if (!p.done.proof) return void b.append(h('div', { class: 'screen-text', textContent: `APPLEGATE, L.\nCREDITS: 23 of 24.\n\nNO DIPLOMA. ONE CREDIT SHORT.\n\nOnly the school board can change this. (They have a fax machine.)` }));
      out = small(out?.textContent ?? ''); const sel = (k, label, items) => h('label', { class: 'oc-field' }, h('span', { textContent: label }), form.bind(h('select', {}, h('option', { value: '-1', textContent: '…' }), ...items.map((t, i) => h('option', { value: String(i), textContent: t }))), k, { read: (el) => Number(el.value) }));
      b.append(h('div', { class: 'screen-text', textContent: 'The school board says he has 24 of 24. Fill in every line. It goes on good paper.' }), sel('name', 'First name, in full', D.NAMES), h('label', { class: 'oc-field' }, h('span', { textContent: 'Last name' }), h('b', { textContent: 'Applegate' })), sel('year', 'Class of', D.YEARS.map(String)), sel('credit', 'For the missing credit in', S.CLASSES.map((k) => W.CREDITS[k])), h('div', { class: 'oc-row' }, btn('Print it', () => act('print', form.v).then((r) => { if (r?.ok) ctx.closePanel(); else answer(out)(r); }), 'primary'), out));
    }, { watch: (p) => [p.done.print, p.done.proof] });
  }

  // ---------- The notebook ----------
  let page = 0;
  function openBook() {
    play('page', null, { volume: 0.5 }); let body = null;
    const pages = () => {
      const p = P(), out = [{ title: 'Operation Tassel', make: () => h('div', {}, h('ul', { class: 'oc-check' }, ...NEEDS.map((k) => { const it = p.items[k], ok = inPlace(p, k), t = ok ? 'in place' : { proof: p.fax ? 'the fax is on its way' : p.done.walk ? 'the time card is full: fax it, in the office' : p.done.plan ? `the time card: ${p.walk.n} of 7 punched` : p.done.record ? 'find a way to fit the seven classes in (history)' : 'start with his record, in the library', diploma: p.done.proof ? 'print it, in the office' : 'after the proof', cake: p.done.layers ? 'now the flavoring' : 'Home Ec', capgown: 'the Math Club\'s lockers, in the east hall', folder: 'the band room', banner: 'the art room', crowd: p.bus ? 'the bus is coming in' : 'move the car out of the bus lane (parking lot)' }[k], at = it && !ok && it.at !== 'none' ? (it.at === 'hand' ? `${nameOf(it.by)} has it` : it.at === 'lost' ? 'in the lost and found' : it.at === 'home' ? 'ready to be carried to the Quad' : 'lying around somewhere') : null; return h('li', { class: ok ? 'ok' : '' }, h('b', { textContent: JOB[k] }), h('span', { textContent: at ?? t })); })), small(`${placed(p)} of 7 in place. Cookies so far: ${p.cookies}.`), paper(W.NOTES.plan.text())) }];
      const read = Object.keys(W.NOTES).filter((k) => p.read[k] && k !== 'plan'), talk = Object.keys(W.STORIES).filter((k) => k !== 'again' && p.heard[k]), facts = Object.keys(W.FACTS).filter((k) => p.facts[k]);
      if (p.done.all) out.unshift({ title: 'The last round', make: () => paper(W.NOTES.last.text()) });
      out.push({ title: 'The school', make: () => h('div', {}, canvas(1100, 760, (c, w, ht) => X.schoolMap(c, w, ht, { route: p.read.rounds ? p.game.route : null, keys: p.done.keys, you: spot() }), 58), small(p.read.rounds ? 'The red line is the way Leon goes.' : 'His rounds are on the wall of the lobby. Read them, and they\'ll be on here.')) });
      out.push({ title: `Papers (${read.length})`, make: () => (read.length ? h('div', { class: 'oc-papers' }, ...read.map((k) => paper(`${W.NOTES[k].title.toUpperCase()}\n\n${W.NOTES[k].text(p.game)}`))) : paper('Nothing yet. Whatever one of you reads out there is copied in here for everybody.')) });
      out.push({ title: 'What Leon said', make: () => h('div', { class: 'oc-papers' }, ...facts.map((k) => paper(`${W.FACTS[k].label.toUpperCase()}: ${W.FACTS[k].it(p.game)}\n“${W.factLine(k, p.game).say}”`)), ...talk.map((k) => paper(`${W.STORIES[k].who.toUpperCase()}\n${W.STORIES[k].lines.slice(0, p.heard[k]).map((t) => `“${t}”`).join('\n')}`)), ...(facts.length + talk.length ? [] : [paper('Nothing yet. He answers every telephone.')])) });
      if (p.read.tune && !p.done.band) out.push({ title: 'The sheets', make: () => h('div', {}, small(`His tune, after the first note: ${W.shapeText(p.game.tune)}.`), h('div', { class: 'oc-sheets' }, ...p.game.sheets.map((_, s) => h('div', {}, sheet(p, s))))) });
      return out;
    };
    const redo = () => { const all = pages(); page = clamp(page, 0, all.length - 1); body.replaceChildren(h('div', { class: 'oc-tabs' }, ...all.map((q, i) => btn(q.title, () => { page = i; redo(); }, i === page ? 'on' : ''))), all[page].make()); };
    ui.open('The notebook', (b) => { body = h('div'); b.append(body); redo(); }, { wide: true, watch: (p) => [p.read, p.facts, p.heard, p.done, p.items, p.cookies, p.walk.n, p.stands], onKey: (e) => { if (e.code !== 'ArrowRight' && e.code !== 'ArrowLeft') return; page += e.code === 'ArrowRight' ? 1 : -1; redo(); } });
  }

  // ---------- Hints ----------
  function openHints() {
    let text = 'Every tip comes in three parts: a nudge, a push, and nearly the whole answer. Ask three times for all of it.'; const name = (k) => W.HINTS[k].title;
    const show = (k, n) => { const p = P(); text = `${name(k)}, ${W.HINTS[k].at} · ${n} of 3\n\n${W.HINTS[k].tips(p.game, p)[n - 1]}`; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; };
    const said = ctx.draft('hints', { text: '' }, () => { text = said.v.text; const el = document.querySelector('#panel-body .screen-text'); if (el) el.textContent = text; });
    if (said.v.text) text = said.v.text;
    ui.open('From Tess', (b, p) => {
      const ids = availableHints(p); b.append(h('div', { class: 'screen-text', textContent: text }), h('div', { class: 'list oc-hints' }, ...ids.map((k) => { const used = p.hints[k] ?? 0; return btnTwo(name(k), used ? `${used} of 3 asked${used < 3 ? ' · press for the next' : ''}` : W.HINTS[k].at, () => (used >= 3 ? show(k, 3) : act('hint', { puzzle: k }).then((r) => { if (r?.ok) { play('page', null, { volume: 0.4 }); said.set({ text: `${name(k)}, ${W.HINTS[k].at} · ${r.level} of 3\n\n${W.HINTS[k].tips(P().game, P())[r.level - 1]}` }); } }))); })));
      const old = ids.flatMap((k) => Array.from({ length: p.hints[k] ?? 0 }, (_, i) => btn(`${name(k)} ${i + 1}`, () => show(k, i + 1)))); if (old.length) b.append(h('div', { class: 'oc-tabs' }, ...old));
    }, { wide: true, watch: (p) => [p.hints, availableHints(p)] });
  }

  return { ui, openNote, openFilm, openDial, openPhone, openBoard, openSheets, openComputer, openBook, openHints, said };
}
