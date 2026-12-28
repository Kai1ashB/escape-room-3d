// Red-Eye's pictures, drawn in code: the cabin's carpet, seat fabric and wall panels, signs, the
// avionics bay's breaker wall and the cockpit's breaker chart, the EICAS screen, the radio
// compass (RMI), the autopilot panel, the fuel panel, Winnie's ocean chart with its bearing
// lines and plotter, her Morse card, the view out of a window (the wing in the storm, lit by
// lightning), the windscreen, container doors and placards.
import {
  BREAKER_ROWS, BREAKER_COLS, BREAKER_NAMES, POPPED, BEACONS, KESTREL, MORSE, TANKS,
} from './data.js';

export const NAVY = '#1e3557', TANGERINE = '#ff7a2f', CREAM = '#f4f0e6', SKYBLUE = '#2f6fd6', INK = '#18202c', AMBER = '#ffb547';
export const GREEN = '#58e08a', CYAN = '#7fdcff', NIGHT = '#0c1626';
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const F = (px, w = 700) => `${w} ${Math.round(px)}px 'Barlow Condensed', 'Oswald', sans-serif`;
const MONO = (px) => `600 ${Math.round(px)}px 'Barlow Condensed', monospace`;

// ---------- The cabin ----------
export function drawCarpet(c, w, h) {
  c.fillStyle = '#22325a'; c.fillRect(0, 0, w, h);
  const r = rng(4);
  c.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 900; i++) c.fillRect(r() * w, r() * h, 2, 2);
  for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? -32 : 0; x < w; x += 64) { // (from half a step before the edge: a square on it is whole where the picture repeats)
    c.fillStyle = 'rgba(255,122,47,0.5)'; c.fillRect(x + 28, y + 28, 8, 8);
    c.fillStyle = 'rgba(127,220,255,0.18)'; c.fillRect(x + 12, y + 44, 4, 4);
  }
}
export function drawFabric(c, w, h, { base = NAVY, fleck = 'rgba(255,255,255,0.06)' } = {}) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const r = rng(9);
  c.fillStyle = fleck;
  for (let i = 0; i < 1400; i++) c.fillRect(r() * w, r() * h, 1.5, 1.5);
  c.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 1);
}
export function drawPanel(c, w, h, { base = CREAM } = {}) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0.08)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(30,53,87,0.12)'; c.lineWidth = 3;
  for (let x = 0; x < w; x += w / 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
}
// Text no wider than max: the letters get smaller, never squeezed
const fitted = (c, text, x, y, size, max, font) => { c.font = font(size); const wide = c.measureText(text).width; if (wide > max) c.font = font((size * max) / wide); c.fillText(text, x, y); };
export function drawSign(c, w, h, { text = '', sub = '', bg = NAVY, fg = CREAM, accent = TANGERINE, glow = false } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  if (accent) { c.fillStyle = accent; c.fillRect(0, 0, h * 0.12, h); }
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (glow) { c.shadowColor = fg; c.shadowBlur = h * 0.15; }
  // long placards take two lines, then smaller letters
  c.font = F(h * 0.56); const words = text.split(' '), x = w / 2 + (accent ? h * 0.06 : 0);
  if (!sub && words.length > 3 && c.measureText(text).width > w * 1.2) { const k = Math.ceil(words.length / 2); fitted(c, words.slice(0, k).join(' '), x, h * 0.29, h * 0.38, w * 0.9, F); fitted(c, words.slice(k).join(' '), x, h * 0.73, h * 0.38, w * 0.9, F); }
  else fitted(c, text, x, h * (sub ? 0.4 : 0.52), h * (sub ? 0.42 : 0.56), w * 0.88, F);
  c.shadowBlur = 0;
  if (sub) { c.globalAlpha = 0.8; fitted(c, sub, w / 2, h * 0.78, h * 0.2, w * 0.9, (px) => F(px, 600)); c.globalAlpha = 1; }
}
export function drawText(c, w, h, { title = '', lines = [], bg = '#fbf8f1', fg = INK, accent = NAVY, size = 0.05, mono = false } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = accent; c.fillRect(0, 0, w, h * 0.12);
  c.fillStyle = CREAM; c.font = F(h * 0.07); c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillText(title, w * 0.05, h * 0.06, w * 0.9);
  c.fillStyle = fg; c.font = mono ? MONO(h * size) : F(h * size, 500); c.textBaseline = 'top';
  lines.forEach((l, i) => c.fillText(l, w * 0.05, h * 0.16 + i * h * size * 1.3, w * 0.9));
}
// ---------- The avionics bay: the breaker wall ----------
// `pushed`: codes of popped breakers pushed back in. Popped ones show a white collar.
export function drawBreakerWall(c, w, h, { pushed = [] } = {}) {
  c.fillStyle = '#2b3038'; c.fillRect(0, 0, w, h);
  const ox = w * 0.06, oy = h * 0.1, cw = (w - ox * 1.4) / BREAKER_COLS, ch = (h - oy * 1.3) / BREAKER_ROWS.length;
  c.fillStyle = '#e6e6e6'; c.font = F(h * 0.05); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < BREAKER_COLS; i++) c.fillText(String(i + 1), ox + cw * (i + 0.5), oy * 0.5);
  [...BREAKER_ROWS].forEach((r, j) => {
    c.fillStyle = '#e6e6e6'; c.fillText(r, ox * 0.5, oy + ch * (j + 0.5));
    for (let i = 0; i < BREAKER_COLS; i++) {
      const code = `${r}${i + 1}`, x = ox + cw * (i + 0.5), y = oy + ch * (j + 0.5);
      const out = POPPED.includes(code) && !pushed.includes(code);
      c.fillStyle = '#15181d'; c.beginPath(); c.arc(x, y, Math.min(cw, ch) * 0.32, 0, Math.PI * 2); c.fill();
      if (out) { c.fillStyle = '#f4f4f4'; c.beginPath(); c.arc(x, y, Math.min(cw, ch) * 0.26, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = out ? '#3a3f47' : '#4a505a'; c.beginPath(); c.arc(x, y, Math.min(cw, ch) * (out ? 0.16 : 0.22), 0, Math.PI * 2); c.fill();
    }
  });
  c.fillStyle = AMBER; c.font = F(h * 0.04); c.textAlign = 'left';
  c.fillText('P6 · MAIN DC BUS · LABELS ON CHART (FLIGHT DECK)', ox, h * 0.96);
}
// The breaker chart on the cockpit's back wall: every breaker's name
export function drawBreakerChart(c, w, h) {
  c.fillStyle = '#fbf8f1'; c.fillRect(0, 0, w, h);
  c.fillStyle = NAVY; c.fillRect(0, 0, w, h * 0.08);
  c.fillStyle = CREAM; c.font = F(h * 0.045); c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillText('CIRCUIT BREAKER CHART · P6 PANEL (AVIONICS BAY)', w * 0.02, h * 0.04);
  const ox = w * 0.04, oy = h * 0.12, cw = (w - ox * 1.2) / BREAKER_COLS, ch = (h - oy * 1.1) / BREAKER_ROWS.length;
  c.textAlign = 'center';
  for (let i = 0; i < BREAKER_COLS; i++) { c.fillStyle = NAVY; c.font = F(h * 0.03); c.fillText(String(i + 1), ox + cw * (i + 0.5), oy - h * 0.02); }
  [...BREAKER_ROWS].forEach((r, j) => {
    c.fillStyle = NAVY; c.font = F(h * 0.035); c.fillText(r, ox * 0.45, oy + ch * (j + 0.5));
    for (let i = 0; i < BREAKER_COLS; i++) {
      const name = BREAKER_NAMES[`${r}${i + 1}`], x = ox + cw * i, y = oy + ch * j;
      c.strokeStyle = 'rgba(30,53,87,0.3)'; c.lineWidth = 1; c.strokeRect(x, y, cw, ch);
      c.fillStyle = INK; c.font = F(Math.min(h * 0.022, cw * 0.15), 600);
      const words = name.split(' ');
      const rows = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [name];
      rows.forEach((t, k) => c.fillText(t, x + cw / 2, y + ch / 2 + (k - (rows.length - 1) / 2) * ch * 0.3, cw * 0.92));
    }
  });
}

// ---------- The cockpit ----------
export function drawEicas(c, w, h, { lines = [], dark = false } = {}) {
  c.fillStyle = '#05080c'; c.fillRect(0, 0, w, h);
  if (dark) return;
  c.strokeStyle = '#1d2a38'; c.lineWidth = 2; c.strokeRect(4, 4, w - 8, h - 8);
  c.fillStyle = CYAN; c.font = F(h * 0.07); c.textAlign = 'left'; c.textBaseline = 'top';
  c.fillText('EICAS', w * 0.05, h * 0.04);
  // four engine gauges along the top
  for (let i = 0; i < 4; i++) {
    const x = w * (0.32 + i * 0.17), y = h * 0.14, r = h * 0.08;
    c.strokeStyle = '#d8dee6'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, Math.PI, Math.PI * 2.4); c.stroke();
    c.strokeStyle = GREEN; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(Math.PI * 1.9) * r, y + Math.sin(Math.PI * 1.9) * r); c.stroke();
    c.fillStyle = '#d8dee6'; c.font = F(h * 0.045); c.textAlign = 'center'; c.fillText(String(i + 1), x, y + r * 0.3);
  }
  c.textAlign = 'left';
  const step = Math.min(0.064, 0.69 / lines.length); // (however many there are, they all fit above the frame)
  lines.forEach((l, i) => {
    const t = typeof l === 'string' ? l : l.text;
    c.fillStyle = typeof l === 'string' ? AMBER : l.color;
    c.font = F(h * Math.min(0.058, step * 0.94), 600);
    c.fillText(t, w * 0.06, h * (0.262 + i * step), w * 0.9);
  });
}
// The RMI: a compass card with a needle pointing at the tuned beacon, the IDENT lamp, the frequency
export function drawRmi(c, w, h, { deg = null, lamp = false, khz = null, dark = false } = {}) {
  c.fillStyle = '#0b0e12'; c.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.52, r = Math.min(w, h) * 0.38;
  c.fillStyle = '#141a22'; c.beginPath(); c.arc(cx, cy, r * 1.08, 0, Math.PI * 2); c.fill();
  if (dark) return;
  c.strokeStyle = '#e8edf2'; c.fillStyle = '#e8edf2'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let d = 0; d < 360; d += 5) {
    const a = ((d - 90) * Math.PI) / 180, long = d % 10 === 0, k = d % 30 === 0 ? 0.82 : long ? 0.88 : 0.93;
    c.lineWidth = d % 30 === 0 ? 3 : 1.5;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke();
    if (d % 30 === 0) { c.font = F(r * 0.15); c.fillText(d === 0 ? 'N' : d === 90 ? 'E' : d === 180 ? 'S' : d === 270 ? 'W' : String(d / 10), cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68); }
  }
  c.fillStyle = TANGERINE; c.beginPath(); c.moveTo(cx, cy - r * 1.08); c.lineTo(cx - r * 0.06, cy - r * 1.2); c.lineTo(cx + r * 0.06, cy - r * 1.2); c.fill();
  if (deg != null) {
    const a = ((deg - 90) * Math.PI) / 180;
    c.strokeStyle = GREEN; c.lineWidth = r * 0.05; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx - Math.cos(a) * r * 0.75, cy - Math.sin(a) * r * 0.75); c.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); c.stroke();
    c.fillStyle = GREEN; c.beginPath();
    c.moveTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95);
    c.lineTo(cx + Math.cos(a + 0.12) * r * 0.72, cy + Math.sin(a + 0.12) * r * 0.72);
    c.lineTo(cx + Math.cos(a - 0.12) * r * 0.72, cy + Math.sin(a - 0.12) * r * 0.72); c.fill();
    c.lineCap = 'butt';
  }
  c.fillStyle = '#e8edf2'; c.beginPath(); c.arc(cx, cy, r * 0.06, 0, Math.PI * 2); c.fill();
  c.fillStyle = lamp ? '#ffe08a' : '#3a3220'; c.beginPath(); c.arc(w * 0.1, h * 0.08, h * 0.04, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#9fb0c4'; c.font = F(h * 0.045); c.textAlign = 'left'; c.fillText('IDENT', w * 0.15, h * 0.08);
  if (khz != null) { c.fillStyle = AMBER; c.textAlign = 'right'; c.font = F(h * 0.06); c.fillText(`ADF ${khz}`, w * 0.95, h * 0.08); }
}
// The autopilot panel's windows
export function drawMcp(c, w, h, { mcp = null, armed = false } = {}) {
  c.fillStyle = '#3a414d'; c.fillRect(0, 0, w, h);
  const fields = [['NAV', mcp ? mcp.nav.toFixed(2) : '---'], ['CRS', mcp ? String(mcp.crs).padStart(3, '0') : '---'], ['HDG', mcp ? String(mcp.hdg).padStart(3, '0') : '---'], ['ALT', mcp ? String(mcp.alt) : '-----'], ['BARO', mcp ? String(mcp.baro) : '----']];
  fields.forEach(([k, v], i) => {
    const x = w * (0.03 + i * 0.165), bw = w * 0.15;
    c.fillStyle = '#c8d0da'; c.font = F(h * 0.18); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(k, x + bw / 2, h * 0.2);
    c.fillStyle = '#05080c'; c.fillRect(x, h * 0.36, bw, h * 0.4);
    c.fillStyle = mcp ? AMBER : '#3a3220'; c.font = F(h * 0.3); c.fillText(v, x + bw / 2, h * 0.57, bw * 0.92);
  });
  c.fillStyle = armed ? GREEN : '#20262e'; c.fillRect(w * 0.86, h * 0.36, w * 0.11, h * 0.4);
  c.fillStyle = armed ? '#06210f' : '#9fb0c4'; c.font = F(h * 0.24); c.fillText('APP', w * 0.915, h * 0.57);
}
// The overhead fuel panel, as it looks from below
export function drawFuelPanel(c, w, h, { fuel = {}, xfeed = false } = {}) {
  c.fillStyle = '#3a414d'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#c8d0da'; c.font = F(h * 0.09); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('FUEL', w / 2, h * 0.08);
  const row = (keys, y, label) => keys.forEach((k, i) => {
    const x = w * (0.1 + i * (0.8 / Math.max(1, keys.length - 1)));
    const on = Boolean(fuel[k]);
    c.fillStyle = on ? (k.startsWith('x') ? SKYBLUE : '#1d6b3a') : '#20262e'; c.fillRect(x - w * 0.05, y - h * 0.07, w * 0.1, h * 0.14);
    c.fillStyle = '#e6ecf2'; c.font = F(h * 0.06); c.fillText(label(k), x, y + h * 0.13);
  });
  row(['m1', 'm2', 'c1', 'c2', 'm3', 'm4'], h * 0.32, (k) => (k[0] === 'c' ? `CTR ${k[1]}` : `MAIN ${k[1]}`));
  row(['x1', 'x2', 'x3', 'x4'], h * 0.7, (k) => `XFEED ${k[1]}`);
  if (!xfeed) { c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, h * 0.56, w, h * 0.3); }
}
// ---------- Winnie's chart ----------
// lines: { FAR: 217, ... } bearings drawn through their beacons; mark: our square; plot: [[x, y], [x, y]]
export function drawChart(c, w, h, { lines = {}, mark = null, plot = [], hover = null } = {}) {
  c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h);
  const r = rng(12);
  c.fillStyle = 'rgba(120,90,40,0.06)';
  for (let i = 0; i < 300; i++) c.fillRect(r() * w, r() * h, 3, 3);
  const sx = w / 10, sy = h / 10;
  c.strokeStyle = 'rgba(40,70,110,0.35)'; c.lineWidth = 1;
  for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(i * sx, 0); c.lineTo(i * sx, h); c.stroke(); c.beginPath(); c.moveTo(0, i * sy); c.lineTo(w, i * sy); c.stroke(); }
  c.fillStyle = 'rgba(40,70,110,0.7)'; c.font = F(sy * 0.22); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < 10; i++) { c.fillText('ABCDEFGHIJ'[i], (i + 0.5) * sx, sy * 0.15); c.fillText(String(i + 1), sx * 0.12, (i + 0.5) * sy); }
  // the islands
  const island = (x, y, s) => { c.fillStyle = '#c9b98e'; c.beginPath(); c.ellipse(x * sx, y * sy, s * sx, s * 0.7 * sy, 0.4, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#8a7a52'; c.stroke(); };
  island(2.15, 6.6, 0.25); island(8.65, 2.5, 0.3); island(KESTREL[0], KESTREL[1], 0.45);
  // beacons
  for (const [id, b] of Object.entries(BEACONS)) {
    if (!b.at) continue;
    const [x, y] = [b.at[0] * sx, b.at[1] * sy];
    c.strokeStyle = '#7a2e6a'; c.lineWidth = 2;
    for (const rr of [6, 11, 16]) { c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#7a2e6a'; c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill();
    // labels to the right of each beacon
    // (near the right edge they go under the beacon instead)
    const left = x > w * 0.7, lx = left ? x + 18 : x + 20, ly = left ? y + 40 : y;
    c.textAlign = left ? 'right' : 'left';
    c.font = F(sy * 0.24); c.fillText(`${b.name.toUpperCase()} NDB`, lx, ly - 8);
    c.font = F(sy * 0.2, 600); c.fillText(`${id}  ${MORSE_TEXT(id)}`, lx, ly + 12);
    c.strokeStyle = 'rgba(122,46,106,0.6)'; c.beginPath(); c.moveTo(lx, ly + 26); c.lineTo(lx + (left ? -50 : 50), ly + 26); c.stroke();
    c.font = F(sy * 0.17, 500); c.fillText(`${b.khz + 37} kHz (1971)`, lx, ly + 30);
    c.textAlign = 'left';
  }
  // Kestrel Island and its runway
  const [kx, ky] = [KESTREL[0] * sx, KESTREL[1] * sy];
  c.save(); c.translate(kx, ky); c.rotate(((263 - 90) * Math.PI) / 180); c.fillStyle = INK; c.fillRect(-sx * 0.28, -3, sx * 0.56, 6); c.restore();
  c.fillStyle = INK; c.font = F(sy * 0.26); c.textAlign = 'left'; c.fillText('KESTREL ISLAND', kx + 20, ky + 30);
  c.font = F(sy * 0.18, 500); c.fillText('RWY 08/26 · ILS', kx + 20, ky + 52);
  // compass rose
  c.strokeStyle = 'rgba(40,70,110,0.5)'; c.beginPath(); c.arc(sx * 1.2, sy * 1.6, sx * 0.55, 0, Math.PI * 2); c.stroke();
  c.fillStyle = 'rgba(40,70,110,0.7)'; c.font = F(sy * 0.2); c.textAlign = 'center'; c.fillText('N', sx * 1.2, sy * 0.95);
  c.beginPath(); c.moveTo(sx * 1.2, sy * 1.1); c.lineTo(sx * 1.13, sy * 1.6); c.lineTo(sx * 1.27, sy * 1.6); c.fill();
  // bearing lines (through each beacon, both ways)
  for (const [id, d] of Object.entries(lines)) {
    const b = BEACONS[id]; if (!b?.at || d == null) continue;
    const a = (d * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a);
    c.strokeStyle = 'rgba(214,60,40,0.85)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo((b.at[0] - dx * 20) * sx, (b.at[1] - dy * 20) * sy); c.lineTo((b.at[0] + dx * 20) * sx, (b.at[1] + dy * 20) * sy); c.stroke();
    c.fillStyle = 'rgba(214,60,40,0.9)'; c.font = F(sy * 0.2); c.fillText(`${id} ${String(d).padStart(3, '0')}°`, (b.at[0] - dx * 1.2) * sx, (b.at[1] - dy * 1.2) * sy);
  }
  if (hover) { c.fillStyle = 'rgba(47,111,214,0.15)'; c.fillRect(Math.floor(hover[0]) * sx, Math.floor(hover[1]) * sy, sx, sy); }
  if (mark) {
    const col = 'ABCDEFGHIJ'.indexOf(mark[0]), row = Number(mark.slice(1)) - 1;
    c.strokeStyle = SKYBLUE; c.lineWidth = 4; c.strokeRect(col * sx + 3, row * sy + 3, sx - 6, sy - 6);
    c.fillStyle = SKYBLUE; c.font = F(sy * 0.22); c.fillText('US', (col + 0.5) * sx, (row + 0.5) * sy);
  }
  // the plotter: a straight edge from the first click to the second
  if (plot.length) {
    c.fillStyle = INK; for (const [x, y] of plot) { c.beginPath(); c.arc(x * sx, y * sy, 5, 0, Math.PI * 2); c.fill(); }
    if (plot.length === 2) {
      c.strokeStyle = INK; c.setLineDash([10, 6]); c.lineWidth = 2;
      c.beginPath(); c.moveTo(plot[0][0] * sx, plot[0][1] * sy); c.lineTo(plot[1][0] * sx, plot[1][1] * sy); c.stroke(); c.setLineDash([]);
    }
  }
  c.fillStyle = 'rgba(40,70,110,0.8)'; c.font = F(sy * 0.18, 600); c.textAlign = 'right';
  c.fillText('NORTH ATLANTIC · PLOTTING CHART · W. HALE · 1971', w - 8, h - 12);
}
const MORSE_TEXT = (id) => [...id].map((ch) => MORSE[ch]).join('  ').replace(/\./g, '·').replace(/-/g, '–');
export function drawMorseCard(c, w, h) {
  c.fillStyle = '#fbf3df'; c.fillRect(0, 0, w, h);
  c.fillStyle = NAVY; c.font = F(h * 0.07); c.textAlign = 'left'; c.textBaseline = 'top';
  c.fillText('MORSE · W. HALE', w * 0.05, h * 0.03);
  c.font = F(h * 0.052, 600);
  Object.entries(MORSE).forEach(([k, v], i) => {
    const col = Math.floor(i / 9), row = i % 9;
    c.fillText(`${k}  ${v.replace(/\./g, '·').replace(/-/g, '–')}`, w * (0.05 + col * 0.32), h * (0.15 + row * 0.092));
  });
}

// ---------- The window view: the wing in the storm ----------
// side: -1 left, 1 right; over: 0..1 how far along the wing this window sits (null: no wing);
// flash 0..1; leak: mist on the right wing between engines 3 and 4
// A soft puff of cloud, drawn once and stamped from then on
let puffs = null;
function puff(c, x, y, r, a, bright) {
  if (!puffs) puffs = ['32,44,70', '196,206,240'].map((rgb) => { const o = document.createElement('canvas'); o.width = o.height = 128; const p = o.getContext('2d'), g = p.createRadialGradient(64, 64, 4, 64, 64, 64); for (const [at, k] of [[0, 1], [0.35, 0.72], [0.7, 0.2], [1, 0]]) g.addColorStop(at, `rgba(${rgb},${k})`); p.fillStyle = g; p.fillRect(0, 0, 128, 128); return o; });
  c.globalAlpha = Math.min(1, a); c.drawImage(puffs[bright ? 1 : 0], x - r, y - r * 0.5, r * 2, r); c.globalAlpha = 1;
}
export function drawWindowView(c, w, h, { side = 1, over = null, flash = 0, leak = true, t = 0, landing = 0 } = {}) {
  const f = Math.max(0, Math.min(1, flash)), mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), rgb = (v, a = 1) => `rgba(${v.join(',')},${a})`;
  // ----- the storm -----
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, rgb(mix([7, 12, 26], [150, 162, 214], f))); sky.addColorStop(0.55, rgb(mix([18, 30, 54], [198, 206, 240], f))); sky.addColorStop(1, rgb(mix([6, 10, 20], [70, 80, 116], f)));
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  const r = rng(77), wide = w * 1.7;
  for (let i = 0; i < 44; i++) {
    const far = i < 24, x = r() * wide + t * side * (far ? 26 : 120) * (0.7 + r() * 0.6), y = h * (far ? 0.3 + r() * 0.4 : 0.55 + r() * 0.6), size = w * (far ? 0.16 + r() * 0.2 : 0.26 + r() * 0.3), at = ((x % wide) + wide) % wide - w * 0.35;
    puff(c, at, y, size, far ? 0.75 : 0.6, false); if (f > 0) puff(c, at - size * 0.1, y - size * 0.1, size * 0.8, f * 0.6, true);
  }
  if (f > 0.5) { // a bolt in the distance, with its glow
    const rb = rng(Math.floor(t * 3)), pts = []; let x = w * (0.2 + rb() * 0.6), y = 0; pts.push([x, y]);
    while (y < h * 0.44) { x += (rb() - 0.5) * w * 0.07; y += h * 0.045; pts.push([x, y]); }
    const line = (lw, style, q) => { c.strokeStyle = style; c.lineWidth = lw; c.beginPath(); q.forEach(([a, b], n) => (n ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); };
    c.lineJoin = c.lineCap = 'round'; line(14, 'rgba(210,220,255,0.25)', pts); line(3.5, '#ffffff', pts); const [bx, by] = pts[4]; line(1.8, 'rgba(255,255,255,0.8)', [[bx, by], [bx + w * 0.04, by + h * 0.06], [bx + w * 0.05, by + h * 0.13]]);
  }
  if (landing > 0) for (let i = 0; i < 16; i++) { // the runway's lights rushing past below
    const x = ((i / 16 + t * 1.3) % 1) * w, at = side > 0 ? x : w - x, y = h * 0.88, s = 5 + landing * 9, g = c.createRadialGradient(at, y, 0, at, y, s * 2.4); g.addColorStop(0, `rgba(255,240,200,${Math.min(1, landing)})`); g.addColorStop(0.3, `rgba(255,214,140,${0.6 * Math.min(1, landing)})`); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(at - s * 2.4, y - s * 2.4, s * 4.8, s * 4.8);
  }
  if (over != null) drawWing(c, w, h, { side, over, f, leak, t, rgb, mix });
  // ----- rain streaming back over the glass, beads that cling to it -----
  const rr = rng(9); c.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const len = w * (0.03 + rr() * 0.09), speed = 260 + rr() * 420, x = ((rr() * w * 1.3 + t * speed) % (w * 1.3)) - w * 0.15, y = rr() * h, at = side > 0 ? x : w - x; c.strokeStyle = `rgba(190,210,245,${0.07 + rr() * 0.12 + f * 0.2})`; c.lineWidth = 1 + rr() * 1.6; c.beginPath(); c.moveTo(at, y); c.lineTo(at + side * len, y + len * 0.06); c.stroke(); }
  for (let i = 0; i < 70; i++) { const x = rr() * w, y = rr() * h, s = 1.2 + rr() * 2.6; c.fillStyle = `rgba(150,175,220,${0.16 + f * 0.25})`; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.fillStyle = `rgba(235,242,255,${0.3 + f * 0.4})`; c.beginPath(); c.arc(x - s * 0.3, y - s * 0.35, s * 0.35, 0, 7); c.fill(); }
  frame(c, w, h);
}
// The wing as it really lies: its corners in meters (out from the cabin, back along it), seen from your window
function drawWing(c, w, h, { side, over, f, leak, t, rgb, mix }) {
  const eyeZ = -3.4 + over * 2.4, yaw = Math.atan2(5 - eyeZ, 11), cs = Math.cos(yaw), sn = Math.sin(yaw), F_ = w * 0.68, shake = Math.sin(t * 7) * 0.012;
  const at = (o, z, up = 0) => { const dz = z - eyeZ, depth = Math.max(0.35, (o + 0.4) * cs + dz * sn), x = dz * cs - (o + 0.4) * sn, y = 3.1 - o * 0.105 - o * o * shake * 0.02 - up; return [w / 2 + side * x / depth * F_, h * 0.36 + y / depth * F_, depth]; };
  const front = (o) => -4.6 + o * 0.62, back = (o) => 4.8 + o * 0.34, TIP = 24.8;
  const shape = (pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  const strip = (za, zb, up0 = 0, up1 = 0) => { const a = [], b = []; for (let o = -0.1; o <= TIP; o += TIP / 14) { a.push(at(o, za(o), up0)); b.unshift(at(o, zb(o), up1)); } return [...a, ...b]; };
  const lit = (v, k = 1) => rgb(mix(v.map((q) => q * 0.3), v, f * k));
  // the engines hang ahead of it and below, their numbers on the side you see: 1 to 4, left to right across the airplane
  const names = side > 0 ? ['3', '4'] : ['2', '1'];
  [[17.4, 1], [9.2, 0]].forEach(([o, i]) => {
    const R = 1.32, y = -0.7, zf = front(o) - 4.1, zb = front(o) + 1.6, a = at(o, zf, y), b = at(o, zb, y), ra = R / a[2] * F_, rb = R * 0.78 / b[2] * F_;
    const hull = c.createLinearGradient(0, a[1] - ra, 0, a[1] + ra); hull.addColorStop(0, lit([232, 238, 246])); hull.addColorStop(0.45, lit([176, 186, 202])); hull.addColorStop(1, lit([70, 80, 100]));
    shape([at(o, front(o) - 0.9, -0.1), at(o, front(o) + 1.8, 0), at(o, front(o) + 1.8, y), at(o, front(o) - 2.4, y + R * 0.8)], lit([150, 160, 176]));
    c.fillStyle = hull; c.beginPath(); c.moveTo(a[0], a[1] - ra); c.bezierCurveTo(a[0] + (b[0] - a[0]) * 0.4, a[1] - ra * 1.12, b[0], b[1] - rb, b[0], b[1] - rb); c.lineTo(b[0], b[1] + rb); c.bezierCurveTo(b[0], b[1] + rb, a[0] + (b[0] - a[0]) * 0.4, a[1] + ra * 1.12, a[0], a[1] + ra); c.closePath(); c.fill();
    // the bright lip and the dark mouth
    c.fillStyle = lit([240, 244, 250]); c.beginPath(); c.ellipse(a[0], a[1], ra * 0.36, ra * 1.0, 0, 0, 7); c.fill(); c.fillStyle = lit([24, 28, 38]); c.beginPath(); c.ellipse(a[0] - side * ra * 0.05, a[1], ra * 0.25, ra * 0.84, 0, 0, 7); c.fill();
    const mid = at(o, front(o) - 2.65, y + 0.3); c.fillStyle = rgb(mix([190, 92, 36], [255, 122, 47], f)); c.font = F(ra * 1.05); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(names[i], mid[0], mid[1] + ra * 0.06);
  });
  // the top of the wing: lighter along the front edge, panel lines, flaps and spoilers at the back, the painted walkway
  const p0 = at(6, front(6)), p1 = at(6, back(6)), skin = c.createLinearGradient(p0[0], p0[1], p1[0], p1[1]); skin.addColorStop(0, lit([244, 247, 252])); skin.addColorStop(0.16, lit([196, 204, 218])); skin.addColorStop(1, lit([128, 138, 158]));
  shape(strip((o) => front(o), (o) => back(o)), skin); shape(strip(front, (o) => front(o) + 0.5 - o * 0.008), lit([250, 252, 255]));
  const seam = (za, zb, o0, o1, lw = 1.4, color = [60, 68, 84]) => { const a = at(o0, za(o0)), b = at(o1, zb(o1)); c.strokeStyle = rgb(mix(color.map((q) => q * 0.35), color, f), 0.75); c.lineWidth = lw; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
  const part = (k) => (o) => front(o) + (back(o) - front(o)) * k; seam(part(0.18), part(0.18), 0, TIP); seam(part(0.76), part(0.76), 0, TIP, 2); seam(part(0.62), part(0.62), 1, 15); for (let o = 2; o < TIP; o += 2.6) seam(part(0.18), part(0.76), o, o, 1); for (const o of [4.5, 9.2, 14, 19]) seam(part(0.76), part(1), o, o, 2);
  seam(part(0.3), part(0.3), 0.6, 7, 2.5, [255, 150, 60]); seam(part(0.56), part(0.56), 0.6, 7, 2.5, [255, 150, 60]);
  // the tip: turned up, tangerine, its lamp (red on the left, green on the right) and the strobe
  shape([at(TIP - 0.3, front(TIP), 0), at(TIP, back(TIP), 0), at(TIP + 0.5, back(TIP) + 0.9, 1.9), at(TIP + 0.45, front(TIP) + 1.5, 1.9)], rgb(mix([110, 50, 20], [255, 122, 47], f)));
  const tip = at(TIP + 0.5, front(TIP) + 1.6, 1.0), shine = (x, y, s, color, a) => { const g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.18, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); };
  shine(tip[0], tip[1], 20, side > 0 ? '61,255,122' : '255,64,64', 0.95); if ((t % 1.3) < 0.09) shine(tip[0], tip[1], 60, '235,242,255', 1);
  // a pale curl of damp air off the tip: every wing does that
  const curl = at(TIP, back(TIP) + 6, 1.2), curl2 = at(TIP - 1, back(TIP) + 16, 0.4); c.strokeStyle = `rgba(220,230,255,${0.08 + 0.3 * f})`; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(tip[0], tip[1]); c.quadraticCurveTo(curl[0], curl[1], curl2[0], curl2[1]); c.stroke();
  // the leak: a glittering fan of mist off the back edge between engines 3 and 4, only in a flash
  if (leak && side > 0 && f > 0.25) {
    const rr = rng(Math.floor(t * 20)); c.lineCap = 'round';
    for (let i = 0; i < 300; i++) { const o = 11.6 + rr() * 2.8, d = rr(), z = back(o) + d * d * 11, a = at(o + (rr() - 0.5) * d * 2.2, z, -d * 0.5 + (rr() - 0.5) * d * 1.3), b = at(o, z + 0.35, -d * 0.5); c.strokeStyle = `rgba(244,249,255,${0.75 * f * (1 - d * 0.85)})`; c.lineWidth = 1.2 + rr() * 2.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + (b[0] - a[0]) * 0.25 + side * 3, a[1] + 1); c.stroke(); }
    const s = at(13, back(13) + 1.2, -0.1), g = c.createRadialGradient(s[0], s[1], 2, s[0], s[1], 90); g.addColorStop(0, `rgba(255,255,255,${0.75 * f})`); g.addColorStop(1, 'rgba(230,240,255,0)'); c.fillStyle = g; c.fillRect(s[0] - 90, s[1] - 90, 180, 180);
  }
}
function frame(c, w, h) {
  // the rounded window: a soft shadow round the inside of the glass
  c.save();
  const round = () => { c.beginPath(); c.roundRect(w * 0.04, h * 0.03, w * 0.92, h * 0.94, Math.min(w, h) * 0.24); };
  round(); c.clip(); c.shadowColor = 'rgba(2,5,14,0.9)'; c.shadowBlur = 34; c.strokeStyle = 'rgba(8,14,30,0.95)'; c.lineWidth = 10; round(); c.stroke(); c.shadowBlur = 0;
  c.restore(); c.save(); c.globalCompositeOperation = 'destination-in'; round(); c.fill(); c.restore();
}

// ---------- The holds ----------
export function drawContainerDoor(c, w, h, { id = '0000', open = false } = {}) {
  c.fillStyle = '#c9d2db'; c.fillRect(0, 0, w, h);
  if (open) { // rolled up: what's left of the curtain, its number drawn so it reads right on a strip an eighth as tall
    const k = 0.12; c.save(); c.scale(1, 1 / k); const H = h * k, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8d98a4'); g.addColorStop(0.35, '#e2e8ee'); g.addColorStop(1, '#98a3af'); c.fillStyle = g; c.fillRect(0, 0, w, H);
    c.fillStyle = 'rgba(40,52,68,0.5)'; for (const y of [0.24, 0.78]) c.fillRect(0, H * y, w, 1.5); c.fillStyle = TANGERINE; c.fillRect(w * 0.1, H * 0.86, w * 0.8, H * 0.08);
    c.fillStyle = INK; c.font = F(H * 0.46); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`AKE ${id} AU`, w / 2, H * 0.52); c.restore(); return;
  }
  c.strokeStyle = '#7d848d'; c.lineWidth = 4;
  for (let y = h * 0.1; y < h; y += h * 0.15) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = '#ffffff'; c.fillRect(w * 0.1, h * 0.08, w * 0.8, h * 0.2);
  c.fillStyle = INK; c.font = F(h * 0.15); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(`AKE ${id} AU`, w / 2, h * 0.185, w * 0.76);
  c.fillStyle = TANGERINE; c.fillRect(w * 0.1, h * 0.85, w * 0.8, h * 0.05);
}
export function drawTag(c, w, h, { text = '', color = TANGERINE } = {}) {
  c.fillStyle = color; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.font = F(h * 0.4); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2, w * 0.9);
}
export function drawTartan(c, w, h, { base = '#2f6b3a' } = {}) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(0,30,10,0.45)';
  for (let x = 0; x < w; x += 40) c.fillRect(x, 0, 14, h);
  for (let y = 0; y < h; y += 40) c.fillRect(0, y, w, 14);
  c.fillStyle = 'rgba(255,215,90,0.5)';
  for (let x = 20; x < w; x += 40) c.fillRect(x, 0, 3, h);
  for (let y = 20; y < h; y += 40) c.fillRect(0, y, w, 3);
}
export const TANK_ROW = TANKS;
