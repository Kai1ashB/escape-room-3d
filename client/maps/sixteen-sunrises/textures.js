// Sixteen Sunrises' painted surfaces, all drawn on canvas: quilted wall panels, floor plates, Odile's
// labels, breakers, speakers, gauges, the windows into the bean's chamber, the planet and the stars.
import * as D from './data.js';

export const WHITE = '#e9edee', ORANGE = '#ff6a1f', DEEP = '#d94f0a', NAVY = '#1c2a3a', GRAY = '#9aa3a8', SAGE = '#6fa67a', BLUE = '#3f8fd6', ICE = '#bdf1ff', PAPER = '#fbfcfc', BRASS = '#c9973d';
const HEAD = '"Space Grotesk", sans-serif', MONO = '"Space Mono", monospace';
export const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export function fit(c, text, x, y, max, size, { font = HEAD, color = NAVY, weight = 700, align = 'center' } = {}) { let s = size; c.textAlign = align; c.textBaseline = 'middle'; do { c.font = `${weight} ${s}px ${font}`; s -= 1; } while (c.measureText(text).width > max && s > 8); c.fillStyle = color; c.fillText(text, x, y); }
export function lines(c, text, max) { const out = []; for (const par of String(text).split('\n')) { let row = ''; for (const w of par.split(' ')) { const next = row ? `${row} ${w}` : w; if (c.measureText(next).width > max && row) { out.push(row); row = w; } else row = next; } out.push(row); } return out; }
// text in a box, as big as it goes; centered up and down
export function block(c, text, x, y, w, h, { size = 40, font = HEAD, color = NAVY, weight = 600, align = 'left', lead = 1.32, top = false } = {}) {
  let s = size, rows; do { c.font = `${weight} ${s}px ${font}`; rows = lines(c, text, w); s -= 1; } while ((rows.length * (s + 1) * lead > h || rows.some((r) => c.measureText(r).width > w)) && s > 8);
  s += 1; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; const y0 = top ? y + s * lead / 2 : y + (h - rows.length * s * lead) / 2 + s * lead / 2; rows.forEach((r, i) => c.fillText(r, align === 'center' ? x + w / 2 : x, y0 + i * s * lead));
}

const SMALL = ['PANEL A-04', 'AIR RETURN', 'SNACKS (SHARED)', 'NOTHING HERE', 'SPARE PANEL', 'THIS WAY UP*', 'PANEL C-12', 'HUM QUIETLY', 'STRING, SHORT', 'STRING, LONG', 'LEFT GLOVES', 'DO NOT TICKLE'];
export function drawQuilt(c, w, h) { // 4 by 2 cushions, 1 m each
  c.fillStyle = '#cfd6d9'; c.fillRect(0, 0, w, h); const s = w / 4;
  for (let x = 0; x < 4; x++) for (let y = 0; y < 2; y++) {
    const g = c.createRadialGradient((x + 0.5) * s, (y + 0.45) * s, s * 0.08, (x + 0.5) * s, (y + 0.5) * s, s * 0.72); g.addColorStop(0, '#f1f4f4'); g.addColorStop(0.7, '#e4e9ea'); g.addColorStop(1, '#bcc5c9');
    c.fillStyle = g; c.beginPath(); c.roundRect(x * s + 4, y * s + 4, s - 8, s - 8, s * 0.1); c.fill(); c.strokeStyle = '#a5afb4'; c.lineWidth = 2.5; c.stroke();
    c.setLineDash([8, 7]); c.strokeStyle = '#c9d1d4'; c.lineWidth = 2; c.beginPath(); c.roundRect(x * s + 17, y * s + 17, s - 34, s - 34, s * 0.07); c.stroke(); c.setLineDash([]);
  }
}
// The stowage labels sewn on some of the cushions, one to a row: the world puts them only where a whole one fits
export const TAGS = SMALL.length, TAG = [0.7, 0.0875]; // how many, and how big one is (m)
export function drawTags(c, w, h) { c.clearRect(0, 0, w, h); const s = h / TAGS; SMALL.forEach((t, i) => { c.fillStyle = i % 2 ? ORANGE : NAVY; c.fillRect(s * 0.06, (i + 0.08) * s, s * 0.3, s * 0.84); fit(c, t, s * 0.68, (i + 0.52) * s, w - s * 0.8, Math.round(s * 0.67), { font: MONO, align: 'left', color: '#3b4a57' }); }); }
export function drawDeck(c, w, h) { c.fillStyle = '#bcc5c9'; c.fillRect(0, 0, w, h); const s = w / 2; for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { c.fillStyle = (x + y) % 2 ? '#d6dcde' : '#ccd3d6'; c.beginPath(); c.roundRect(x * s + 3, y * s + 3, s - 6, s - 6, 10); c.fill(); for (const [a, b] of [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]]) { c.fillStyle = '#97a2a7'; c.beginPath(); c.arc((x + a) * s, (y + b) * s, 4, 0, 7); c.fill(); } } }
// 3 m by 3 m of the hull's covers, in three rows; it goes on in every direction. Rows: [where, how high, how wide each one is], in quarter meters
export function drawHull(c, w, h) {
  const s = w / 12, r = rnd(23), tones = ['#dde3e5', '#d6dcdf', '#e2e6e7', '#d9dfe2', '#e0dccf', '#ccd4d8']; c.fillStyle = '#9ba6ac'; c.fillRect(0, 0, w, h);
  for (const [y, high, ...wide] of [[0, 4, 6, 6], [4, 4, 4, 5, 3], [8, 4, 3, 3, 6]]) { let x = 0; for (const n of wide) {
    const X = x * s + s * 0.09, Y = y * s + s * 0.09, W = n * s - s * 0.18, T = high * s - s * 0.18, k = Math.floor(r() * tones.length); x += n;
    c.fillStyle = tones[k]; c.beginPath(); c.roundRect(X, Y, W, T, s * 0.2); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = s * 0.05; c.beginPath(); c.roundRect(X + s * 0.05, Y + s * 0.05, W - s * 0.1, T - s * 0.1, s * 0.17); c.stroke();
    c.setLineDash([s * 0.16, s * 0.12]); c.strokeStyle = 'rgba(70,90,106,0.3)'; c.lineWidth = s * 0.035; c.beginPath(); c.roundRect(X + s * 0.26, Y + s * 0.26, W - s * 0.52, T - s * 0.52, s * 0.12); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(60,78,92,0.42)'; for (const a of [0.13, W / s - 0.13]) for (const b of [0.13, T / s - 0.13]) { c.beginPath(); c.arc(X + a * s, Y + b * s, s * 0.045, 0, 7); c.fill(); }
    if (n === 5) { c.strokeStyle = 'rgba(70,90,106,0.5)'; c.lineWidth = s * 0.05; c.beginPath(); c.arc(X + W / 2, Y + T / 2, s * 0.95, 0, 7); c.stroke(); c.fillStyle = 'rgba(70,90,106,0.45)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(X + W / 2 + Math.cos(i * 0.7854) * s * 0.8, Y + T / 2 + Math.sin(i * 0.7854) * s * 0.8, s * 0.04, 0, 7); c.fill(); } }
    if (n === 4) { c.fillStyle = 'rgba(70,90,106,0.38)'; for (let i = 0; i < 5; i++) c.fillRect(X + W * 0.24, Y + T * (0.3 + i * 0.09), W * 0.52, s * 0.1); }
  } }
}
export function drawRadiator(c, w, h) { c.fillStyle = '#b3bdc2'; c.fillRect(0, 0, w, h); c.fillStyle = '#eef2f3'; c.fillRect(w * 0.02, h * 0.03, w * 0.96, h * 0.94); c.fillStyle = 'rgba(96,118,134,0.3)'; for (let i = 1; i < 12; i++) c.fillRect(w * 0.02, h * (0.03 + 0.94 * i / 12) - 2, w * 0.96, 4); c.fillStyle = '#c6cfd3'; for (const x of [1 / 3, 2 / 3]) c.fillRect(w * x - 5, h * 0.03, 10, h * 0.94); }

const card = (c, w, h, band = 0, color = DEEP) => { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.strokeStyle = '#aab4b9'; c.lineWidth = Math.max(4, w / 120); c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth); if (band) { c.fillStyle = color; c.fillRect(0, 0, w, band); } };
export function drawLabel(c, w, h, { text = '' } = {}) { card(c, w, h); c.fillStyle = ORANGE; c.fillRect(0, 0, w * 0.035, h); block(c, text, w * 0.08, h * 0.08, w * 0.86, h * 0.84, { size: Math.round(h * 0.27), font: MONO, weight: 700 }); }
export function drawNote(c, w, h, { title = '', n = 'READ ME' } = {}) { card(c, w, h, h * 0.2); fit(c, n, w * 0.06, h * 0.105, w * 0.88, Math.round(h * 0.09), { font: MONO, color: '#fff', align: 'left' }); block(c, title, w * 0.07, h * 0.24, w * 0.86, h * 0.36, { size: Math.round(h * 0.17), weight: 700 }); c.fillStyle = '#c3ccd0'; for (let i = 0; i < 4; i++) c.fillRect(w * 0.07, h * (0.66 + i * 0.075), w * (i === 3 ? 0.44 : 0.84), h * 0.022); }
export function drawDoorSign(c, w, h, { m = D.MODULES[0] } = {}) { card(c, w, h); c.fillStyle = NAVY; c.fillRect(0, 0, h * 1.05, h); fit(c, String(m.n), h * 0.52, h * 0.54, h * 0.9, Math.round(h * 0.78), { color: '#fff' }); fit(c, m.name.toUpperCase(), h * 1.05 + (w - h * 1.05) / 2, h * 0.53, w - h * 1.35, Math.round(h * 0.5)); }
export function drawBreaker(c, w, h, { m = D.MODULES[0], on = false, always = false } = {}) {
  card(c, w, h, h * 0.2, on ? DEEP : '#54616c'); fit(c, `${m.n} · ${m.name.toUpperCase()}`, w / 2, h * 0.105, w * 0.9, Math.round(h * 0.09), { color: '#fff' });
  const Y = h * 0.43, W = w * 0.62, H = h * 0.24; c.fillStyle = on ? ORANGE : '#b9c2c7'; c.beginPath(); c.roundRect((w - W) / 2, Y - H / 2, W, H, H / 2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(on ? w / 2 + W / 2 - H / 2 : w / 2 - W / 2 + H / 2, Y, H * 0.41, 0, 7); c.fill();
  fit(c, always ? 'NEVER SLEEPS' : on ? 'AWAKE' : 'ASLEEP', w / 2, h * 0.67, w * 0.9, Math.round(h * 0.13)); fit(c, `NEEDS ${m.cost} kW`, w / 2, h * 0.85, w * 0.9, Math.round(h * 0.1), { font: MONO, color: '#4a5965' });
}
export function drawSpeaker(c, w, h, { n = 1, words = ['', '', ''], live = '' } = {}) {
  c.fillStyle = NAVY; c.fillRect(0, 0, w, h); c.fillStyle = '#31465c'; for (let i = 0; i < 7; i++) c.fillRect(w * 0.06, h * (0.14 + i * 0.11), w * 0.2, h * 0.05);
  fit(c, `SPEAKER ${n}`, w * 0.64, h * 0.13, w * 0.62, Math.round(h * 0.1), { font: MONO, color: '#9fb4c4' });
  if (live) { fit(c, live, w * 0.64, h * 0.55, w * 0.64, Math.round(h * 0.3), { color: ORANGE }); return; }
  D.CALLS.forEach((k, i) => { const y = h * (0.34 + i * 0.235); fit(c, String(i + 1), w * 0.35, y, 60, Math.round(h * 0.12), { font: MONO, color: '#9fb4c4' }); fit(c, words[i] || '. . .', w * 0.42, y, w * 0.54, Math.round(h * 0.16), { color: words[i] ? '#fff' : '#5f7486', align: 'left' }); });
}
export function drawBoard(c, w, h, { awake = {}, made = 4, used = 1 } = {}) {
  c.fillStyle = NAVY; c.fillRect(0, 0, w, h); fit(c, 'WHO IS AWAKE', w * 0.04, h * 0.09, w * 0.5, Math.round(h * 0.09), { color: '#fff', align: 'left' }); fit(c, `${used} OF ${made} kW`, w * 0.96, h * 0.09, w * 0.4, Math.round(h * 0.09), { font: MONO, color: ORANGE, align: 'right' });
  D.MODULES.forEach((m, i) => { const col = i % 4, row = 2 - m.deck, x = w * (0.03 + col * 0.24), y = h * (0.19 + row * 0.265), W = w * 0.22, H = h * 0.235, on = awake[m.id]; c.fillStyle = on ? ORANGE : '#2c4056'; c.beginPath(); c.roundRect(x, y, W, H, 12); c.fill(); fit(c, `${m.n} ${m.name}`, x + W / 2, y + H * 0.36, W * 0.88, Math.round(H * 0.26), { color: on ? '#1c1206' : '#dfe8ee' }); fit(c, `${on ? 'awake' : 'asleep'} · ${m.cost} kW`, x + W / 2, y + H * 0.72, W * 0.88, Math.round(H * 0.2), { font: MONO, color: on ? '#3b1c06' : '#a9bccb' }); });
}
export function drawTag(c, w, h, { i = 0, held = '' } = {}) { // what a handle does, in plain words
  card(c, w, h, h * 0.24, held ? '#2f7a45' : NAVY); fit(c, held ? `HANDLE ${i + 1} · ${held}` : `HANDLE ${i + 1}`, w / 2, h * 0.13, w * 0.92, Math.round(h * 0.16), { color: '#fff' });
  pulls(D.HANDLES[i]).forEach((t, k) => fit(c, t, w / 2, h * (0.38 + k * 0.23), w * 0.92, Math.round(h * 0.19)));
}
export const pulls = ([x, y, z]) => [x ? `${Math.abs(x)} ${x > 0 ? 'STARBOARD' : 'PORT'}` : '', y ? `${Math.abs(y)} ${y > 0 ? 'UP' : 'DOWN'}` : '', z ? `${Math.abs(z)} ${z > 0 ? 'AFT' : 'FORE'}` : ''].filter(Boolean);
export function drawTrim(c, w, h, { v = null, people = 3, level = false } = {}) {
  c.fillStyle = NAVY; c.fillRect(0, 0, w, h); fit(c, 'THE BALL IS', w / 2, h * 0.12, w * 0.9, Math.round(h * 0.1), { font: MONO, color: '#9fb4c4' });
  if (!v) { block(c, 'Not yet. First wake her up.', w * 0.08, h * 0.25, w * 0.84, h * 0.6, { size: Math.round(h * 0.15), color: '#dfe8ee', align: 'center' }); return; }
  const list = pulls(v); if (!list.length) { fit(c, level ? 'LEVEL. HOLD STILL!' : 'LEVEL', w / 2, h * 0.52, w * 0.9, Math.round(h * 0.24), { color: ORANGE }); } else list.forEach((t, k) => fit(c, t, w / 2, h * (0.33 + k * 0.2), w * 0.9, Math.round(h * 0.18), { color: ORANGE }));
  fit(c, `${people} aboard`, w / 2, h * 0.91, w * 0.9, Math.round(h * 0.09), { font: MONO, color: '#9fb4c4' });
}
export function drawDesk(c, w, h, { title = '', big = '', small = '', on = true } = {}) { c.fillStyle = on ? '#101b28' : '#0b1118'; c.fillRect(0, 0, w, h); c.fillStyle = on ? ORANGE : '#3a4650'; c.fillRect(0, 0, w, h * 0.16); fit(c, title, w / 2, h * 0.085, w * 0.92, Math.round(h * 0.1), { color: on ? '#1c1206' : '#aab4b9' }); if (!on) { fit(c, 'ASLEEP', w / 2, h * 0.56, w * 0.8, Math.round(h * 0.16), { font: MONO, color: '#6c7a86' }); return; } fit(c, big, w / 2, h * 0.5, w * 0.92, Math.round(h * 0.26), { color: ICE }); fit(c, small, w / 2, h * 0.82, w * 0.92, Math.round(h * 0.1), { font: MONO, color: '#9fb4c4' }); }

// A window into the bean's chamber: dark where there's a peg somewhere along the line, and the bean
export function drawPort(c, w, h, { port = 'front', path = [D.BEAN_START], on = true, plain = false } = {}) {
  c.fillStyle = on ? '#2a1830' : '#120d16'; c.fillRect(0, 0, w, h); const p = D.PORTS[port], pad = w * 0.13, s = (w - pad * 2) / 5, X = (a) => pad + a * s, Y = (b) => h - pad - (b + 1) * s;
  if (!on) { fit(c, 'ASLEEP', w / 2, h / 2, w * 0.7, Math.round(h * 0.12), { font: MONO, color: '#8b7a92' }); return; }
  for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const dark = D.shadowIn(port, a, b); c.fillStyle = dark ? '#3a2742' : '#ffc7ea'; c.fillRect(X(a) + 2, Y(b) + 2, s - 4, s - 4); if (dark) { c.fillStyle = '#23152a'; c.beginPath(); c.arc(X(a) + s / 2, Y(b) + s / 2, s * 0.3, 0, 7); c.fill(); } }
  const at = (q) => [X(q[p.sees[0]]) + s / 2, Y(q[p.sees[1]]) + s / 2]; c.strokeStyle = '#2f8f4a'; c.lineWidth = s * 0.17; c.lineCap = c.lineJoin = 'round'; c.beginPath(); path.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...at(q))); c.stroke();
  const tip = at(path.at(-1)); c.fillStyle = '#7fdc6a'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(tip[0] + d * s * 0.15, tip[1] - s * 0.06, s * 0.2, s * 0.11, d * -0.5, 0, 7); c.fill(); }
  const g = at(D.BEAN_GOAL); c.strokeStyle = ORANGE; c.lineWidth = s * 0.08; c.beginPath(); c.arc(g[0], g[1], s * 0.38, 0, 7); c.stroke();
  const nm = [['LEFT', 'RIGHT'], ['LOW', 'HIGH'], ['NEAR', 'FAR']], [ax, ay] = p.sees, fz = Math.round(w * 0.045); if (plain) return;
  fit(c, nm[ax][0], X(0), h - pad * 0.45, w * 0.3, fz, { font: MONO, color: '#ffd9f1', align: 'left' }); fit(c, nm[ax][1], X(5), h - pad * 0.45, w * 0.3, fz, { font: MONO, color: '#ffd9f1', align: 'right' });
  c.save(); c.translate(pad * 0.5, h / 2); c.rotate(-Math.PI / 2); fit(c, nm[ay][0], -s * 2.5, 0, w * 0.3, fz, { font: MONO, color: '#ffd9f1', align: 'left' }); fit(c, nm[ay][1], s * 2.5, 0, w * 0.3, fz, { font: MONO, color: '#ffd9f1', align: 'right' }); c.restore();
  fit(c, `${p.name.toUpperCase()} · ${path.length - 1} STEPS`, w / 2, pad * 0.5, w * 0.9, Math.round(w * 0.05), { color: '#fff' });
}

// ---------- Sky ----------
export function drawEarth(c, w, h) { // wraps left to right
  c.fillStyle = '#1f63b0'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(210,235,255,0.55)'); g.addColorStop(0.22, 'rgba(60,140,220,0)'); g.addColorStop(0.78, 'rgba(60,140,220,0)'); g.addColorStop(1, 'rgba(210,235,255,0.55)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rnd(41), land = (x, y, R, col, k) => { for (const q of [x - w, x, x + w]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, m = R * (0.7 + 0.2 * Math.sin(a * 3 + k) + 0.12 * Math.sin(a * 7 + k * 2) + 0.05 * Math.sin(a * 17 + k)); c.lineTo(q + Math.cos(a) * m * 1.25, y + Math.sin(a) * m); } c.fill(); } };
  [[0.12, 0.35, 0.16, '#5d9150'], [0.2, 0.66, 0.12, '#6b9a55'], [0.42, 0.3, 0.13, '#8aa05a'], [0.5, 0.58, 0.17, '#b99c5a'], [0.55, 0.68, 0.09, '#5d9150'], [0.7, 0.32, 0.18, '#7a9c58'], [0.82, 0.44, 0.09, '#5d9150'], [0.88, 0.7, 0.1, '#c2a262'], [0.3, 0.12, 0.09, '#e6eef2']].forEach(([x, y, q, col], i) => land(x * w, y * h, q * h, col, i * 1.7));
  for (let i = 0; i < 170; i++) { // clouds: soft ellipses (a blur filter here would take the browser most of a minute)
    const x = r() * w, y = (0.06 + r() * 0.88) * h, a = 24 + r() * w * 0.08, b = 8 + r() * h * 0.028, k = 0.3 + r() * 0.5, tilt = (r() - 0.5) * 0.5;
    for (const q of [x - w, x, x + w]) { if (q < -a || q > w + a) continue; c.save(); c.translate(q, y); c.rotate(tilt); c.scale(a, b); const g2 = c.createRadialGradient(0, 0, 0.2, 0, 0, 1); g2.addColorStop(0, `rgba(255,255,255,${k})`); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(-1, -1, 2, 2); c.restore(); }
  }
}
export function drawMoon(c, w, h) { c.fillStyle = '#cfd2d6'; c.fillRect(0, 0, w, h); const r = rnd(9); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, q = 4 + r() * w * 0.05; c.fillStyle = `rgba(120,126,134,${0.2 + r() * 0.35})`; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } }
// x to the right and y up, about -1 to 1
export const STARS = {
  dipper: { name: 'BIG DIPPER', at: [[-1, 0.35], [-0.62, 0.42], [-0.3, 0.2], [0.02, 0], [0.12, -0.42], [0.72, -0.4], [0.75, 0.08]], join: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  orion: { name: 'ORION', at: [[-0.5, 0.9], [0.45, 0.8], [-0.17, 0.05], [0, 0.1], [0.17, 0.15], [-0.4, -0.85], [0.5, -0.8]], join: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]] },
  cross: { name: 'SOUTHERN CROSS', at: [[0, 0.8], [0.08, -0.85], [-0.55, 0.05], [0.5, 0.18], [0.24, -0.25]], join: [[0, 1], [2, 3]] },
};
export function drawStars(c, w, h, { k = 'orion' } = {}) { c.clearRect(0, 0, w, h); const S = STARS[k], P = S.at.map(([x, y]) => [w / 2 + x * w * 0.38, h * 0.46 - y * h * 0.36]); c.strokeStyle = 'rgba(150,200,255,0.6)'; c.lineWidth = w / 170; for (const [a, b] of S.join) { c.beginPath(); c.moveTo(...P[a]); c.lineTo(...P[b]); c.stroke(); } for (const [x, y] of P) { const g = c.createRadialGradient(x, y, 0, x, y, w / 28); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#e6f2ff'); g.addColorStop(1, 'rgba(150,200,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, w / 28, 0, 7); c.fill(); } fit(c, S.name, w / 2, h * 0.94, w * 0.9, Math.round(h * 0.06), { font: MONO, color: '#a8cdf0' }); }
export function drawGlow(c, w, h) { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(0.16, '#fff8e4'); g.addColorStop(0.2, 'rgba(255,226,168,0.5)'); g.addColorStop(0.4, 'rgba(255,205,130,0.16)'); g.addColorStop(0.7, 'rgba(255,190,110,0.03)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
export function drawWing(c, w, h) { c.fillStyle = '#16285c'; c.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) { c.fillStyle = (x + y) % 2 ? '#1f3a80' : '#1a3170'; c.fillRect((x * w) / 8 + 3, (y * h) / 4 + 3, w / 8 - 6, h / 4 - 6); c.fillStyle = 'rgba(200,220,255,0.35)'; c.fillRect((x * w) / 8 + w / 16, (y * h) / 4 + 3, 2, h / 4 - 6); } }
export function drawMat(c, w, h) { c.fillStyle = '#8a5a34'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5c3a1f'; c.lineWidth = 14; c.strokeRect(14, 14, w - 28, h - 28); fit(c, 'WELCOME', w / 2, h / 2, w * 0.8, Math.round(h * 0.4), { color: '#2d1a0c' }); }

// ---------- Panels ----------
// What you see from the six sides of the station, laid out like an unfolded box
export function drawViews(c, w, h, { view = D.TUMBLED, puffs = null } = {}) {
  c.fillStyle = '#101b28'; c.fillRect(0, 0, w, h); const s = Math.min(w / 4.3, h / 3.25), x0 = w / 2 - s * 2, y0 = h / 2 - s * 1.5, at = { zenith: [1, 0], port: [0, 1], fore: [1, 1], starboard: [2, 1], aft: [3, 1], nadir: [1, 2] }, pic = { earth: ['#2f86cf', '#fff'], sun: ['#ffd873', '#1c1206'], moon: ['#cfd2d6', '#1c2a3a'], dipper: ['#182b49', '#bfe0ff'], orion: ['#182b49', '#bfe0ff'], cross: ['#182b49', '#bfe0ff'] };
  for (const [k, [X, Y]] of Object.entries(at)) { const x = x0 + X * s, y = y0 + Y * s, [bg, fg] = pic[view[k]]; c.fillStyle = bg; c.beginPath(); c.roundRect(x + 4, y + 4, s - 8, s - 8, 12); c.fill(); fit(c, k.toUpperCase(), x + s / 2, y + s * 0.2, s * 0.86, Math.round(s * 0.12), { font: MONO, color: fg }); block(c, D.SKY[view[k]].replace(/^the /, ''), x + s * 0.1, y + s * 0.34, s * 0.8, s * 0.5, { size: Math.round(s * 0.17), color: fg, weight: 700, align: 'center' }); }
  if (puffs) { fit(c, `PUFFS: ${puffs.length} OF ${D.PUFFS}`, x0 + s * 2.2, y0 + s * 0.3, s * 1.7, Math.round(s * 0.13), { font: MONO, color: '#9fb4c4', align: 'left' }); fit(c, puffs.join(', ') || 'none yet', x0 + s * 2.2, y0 + s * 0.55, s * 1.7, Math.round(s * 0.13), { color: ORANGE, align: 'left' }); }
}
// One gauge: a needle on a scale from much too little to much too much
export function drawGauge(c, w, h, { name = '', value = 0, less = 'low', more = 'high' } = {}) {
  c.fillStyle = '#101b28'; c.fillRect(0, 0, w, h); const X = (v) => w / 2 + Math.sign(v) * Math.sqrt(Math.min(1, Math.abs(v) / 12)) * w * 0.43, y = h * 0.62; fit(c, name, w * 0.04, h * 0.14, w * 0.5, Math.round(h * 0.15), { color: '#fff', align: 'left' });
  fit(c, Math.abs(value) < 0.05 ? 'spot on' : `${Math.abs(value).toFixed(1)} m ${value < 0 ? less : more}`, w * 0.96, h * 0.14, w * 0.6, Math.round(h * 0.15), { font: MONO, color: Math.abs(value) < 0.4 ? '#8ff0a8' : ORANGE, align: 'right' });
  c.fillStyle = '#2f7a45'; c.fillRect(X(-0.4), y - h * 0.13, X(0.4) - X(-0.4), h * 0.26); c.strokeStyle = '#5f7486'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.05, y); c.lineTo(w * 0.95, y); c.stroke(); for (const v of [-12, -6, -3, -1, 0, 1, 3, 6, 12]) { c.beginPath(); c.moveTo(X(v), y - h * 0.08); c.lineTo(X(v), y + h * 0.08); c.stroke(); fit(c, String(Math.abs(v)), X(v), y + h * 0.2, 60, Math.round(h * 0.085), { font: MONO, color: '#9fb4c4' }); }
  c.fillStyle = ORANGE; c.beginPath(); c.moveTo(X(value), y - h * 0.03); c.lineTo(X(value) - h * 0.07, y - h * 0.24); c.lineTo(X(value) + h * 0.07, y - h * 0.24); c.fill();
}
// The snare's little camera: the pin going by, and two lamps
export function drawSnare(c, w, h, { side = 9, height = 9, reach = 9, live = true } = {}) {
  c.fillStyle = '#0b131d'; c.fillRect(0, 0, w, h); if (!live) { fit(c, 'NO CAPSULE IN SIGHT', w / 2, h / 2, w * 0.8, Math.round(h * 0.08), { font: MONO, color: '#6c7a86' }); return; }
  const Y = h * 0.42, x = w / 2 - side * w * 0.11; c.strokeStyle = '#2a3d50'; c.lineWidth = 2; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo((i * w) / 10, h * 0.08); c.lineTo((i * w) / 10, h * 0.76); c.stroke(); }
  c.fillStyle = '#e9edee'; c.beginPath(); c.arc(x, Y, h * 0.2, 0, 7); c.fill(); c.fillStyle = ORANGE; c.beginPath(); c.arc(x, Y, h * 0.055, 0, 7); c.fill(); c.strokeStyle = Math.abs(side) < 0.6 ? '#8ff0a8' : '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(w / 2, Y, h * 0.12, 0, 7); c.stroke();
  [['HEIGHT', height], ['REACH', reach]].forEach(([t, v], i) => { const X = w * (0.27 + i * 0.46), on = Math.abs(v) < 0.45; c.fillStyle = on ? '#8ff0a8' : '#5a2413'; c.beginPath(); c.arc(X - w * 0.13, h * 0.88, h * 0.035, 0, 7); c.fill(); fit(c, `${t} ${on ? 'GOOD' : 'OFF'}`, X - w * 0.08, h * 0.885, w * 0.3, Math.round(h * 0.07), { font: MONO, color: '#dfe8ee', align: 'left' }); });
}
// The crates seen from above, one picture for each layer
export function drawTruss(c, w, h, { wire = [D.WIRE_START] } = {}) {
  c.fillStyle = '#101b28'; c.fillRect(0, 0, w, h); const P = (i) => { const x = i % 4, y = Math.floor(i / 4) % 2, z = Math.floor(i / 8); return [w * (0.12 + x * 0.21 + z * 0.075), h * (0.8 - y * 0.5 + (z - 1) * -0.11)]; }, used = new Set(wire.slice(1).map((b, i) => D.strutOf(wire[i], b)));
  D.STRUTS.forEach(([a, b, hot], i) => { c.strokeStyle = used.has(i) ? '#8ff0a8' : hot ? ORANGE : BLUE; c.lineWidth = used.has(i) ? 14 : 8; c.beginPath(); c.moveTo(...P(a)); c.lineTo(...P(b)); c.stroke(); });
  for (const i of D.CLIPS) { const [x, y] = P(i), last = i === wire.at(-1); c.fillStyle = last ? '#8ff0a8' : '#e9edee'; c.beginPath(); c.arc(x, y, last ? 25 : 20, 0, 7); c.fill(); fit(c, String(D.CLIPS.indexOf(i) + 1), x, y + 1, 30, 22); }
}
