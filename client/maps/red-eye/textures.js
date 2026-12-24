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
  for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < w; x += 64) {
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
// A cabin window from inside: the night outside, rain streaks, a lightning flash
export function drawPane(c, w, h, { flash = 0 } = {}) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, flash ? '#cfd8ff' : '#0b1424'); g.addColorStop(1, flash ? '#8090c0' : '#16243c');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = flash ? 'rgba(255,255,255,0.6)' : 'rgba(160,190,230,0.25)'; c.lineWidth = 2;
  const r = rng(3);
  for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x - w * 0.15, y + h * 0.06); c.stroke(); }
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
  lines.slice(0, 11).forEach((l, i) => {
    const t = typeof l === 'string' ? l : l.text;
    c.fillStyle = typeof l === 'string' ? AMBER : l.color;
    c.font = F(h * 0.058, 600);
    c.fillText(t, w * 0.06, h * 0.3 + i * h * 0.064, w * 0.9);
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
export function drawWindscreen(c, w, h, { flash = 0, t = 0 } = {}) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, flash ? '#d8deff' : '#0a1220'); g.addColorStop(1, flash ? '#7f8fc0' : '#1a2840');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(Math.floor(t * 8) + 1);
  c.strokeStyle = flash ? 'rgba(255,255,255,0.7)' : 'rgba(170,200,240,0.35)'; c.lineWidth = 2;
  for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * 0.02, y + h * 0.05); c.stroke(); }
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
export function drawWindowView(c, w, h, { side = 1, over = null, flash = 0, leak = true, t = 0, landing = 0 } = {}) {
  const sky = c.createLinearGradient(0, 0, 0, h);
  const f = flash;
  sky.addColorStop(0, f ? `rgb(${120 + 120 * f},${130 + 110 * f},${170 + 80 * f})` : '#070d18');
  sky.addColorStop(0.6, f ? `rgb(${70 + 120 * f},${80 + 100 * f},${120 + 90 * f})` : '#0f1a2c');
  sky.addColorStop(1, f ? '#3a4460' : '#050910');
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  // cloud masses
  const r = rng(77);
  for (let i = 0; i < 18; i++) {
    const x = ((r() * 1.4 - 0.2) * w + t * 60 * (1 + r()) * -side) % (w * 1.4), y = h * (0.45 + r() * 0.5);
    c.fillStyle = f ? `rgba(210,215,240,${0.25 + 0.3 * f})` : 'rgba(40,52,74,0.5)';
    c.beginPath(); c.ellipse((x + w * 1.4) % (w * 1.4) - w * 0.2, y, w * (0.12 + r() * 0.15), h * (0.05 + r() * 0.06), 0, 0, Math.PI * 2); c.fill();
  }
  // a bolt in the distance
  if (f > 0.5) {
    const rb = rng(Math.floor(t * 3));
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; c.beginPath();
    let x = w * (0.2 + rb() * 0.6), y = 0; c.moveTo(x, y);
    while (y < h * 0.55) { x += (rb() - 0.5) * w * 0.08; y += h * 0.06; c.lineTo(x, y); }
    c.stroke();
  }
  if (landing > 0) {
    // runway approach: lights rushing past below
    c.fillStyle = `rgba(255,220,150,${Math.min(1, landing)})`;
    for (let i = 0; i < 12; i++) { const x = ((i / 12 + t * 1.3) % 1) * w; c.beginPath(); c.arc(side > 0 ? w - x : x, h * 0.86, 3 + landing * 3, 0, Math.PI * 2); c.fill(); }
  }
  if (over == null) return frame(c, w, h);
  // the wing: from the body (near edge) out to the tip, swept back
  const near = side > 0 ? 0 : w, dir = side > 0 ? 1 : -1;
  const wing = (x) => near + dir * x * w;
  const lit = (base, k = 1) => {
    const b = parseInt(base.slice(1), 16), R = b >> 16, G = (b >> 8) & 255, B = b & 255;
    const m = 0.35 + 0.65 * f * k;
    return `rgb(${Math.round(R * m)},${Math.round(G * m)},${Math.round(B * m)})`;
  };
  const shift = (over - 0.5) * w * 0.6; // where along the wing this window looks
  c.save(); c.translate(-dir * shift, 0);
  c.fillStyle = lit('#b9c2cc');
  c.beginPath();
  c.moveTo(wing(-0.3), h * 0.62); c.lineTo(wing(1.3), h * 0.5); c.lineTo(wing(1.3), h * 0.54); c.lineTo(wing(-0.3), h * 0.82); c.closePath(); c.fill();
  c.fillStyle = lit('#8b96a3'); c.beginPath(); c.moveTo(wing(-0.3), h * 0.8); c.lineTo(wing(1.3), h * 0.535); c.lineTo(wing(1.3), h * 0.545); c.lineTo(wing(-0.3), h * 0.84); c.fill();
  // engines (inboard at 0.3, outboard at 0.75), numbered
  const eng = side > 0 ? ['3', '4'] : ['2', '1'];
  [0.3, 0.75].forEach((p, i) => {
    const x = wing(p), y = h * (0.66 - p * 0.13);
    c.fillStyle = lit('#d6dbe1'); c.beginPath(); c.ellipse(x, y + h * 0.07, w * 0.07, h * 0.06, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = lit('#2a3038'); c.beginPath(); c.ellipse(x - dir * w * 0.03, y + h * 0.07, w * 0.03, h * 0.045, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = lit(TANGERINE.replace('#', '#'), 1); c.font = F(h * 0.05); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(eng[i], x + dir * w * 0.035, y + h * 0.07);
  });
  // the navigation light at the tip (red left, green right), blinking strobe
  const tip = wing(1.15), tipY = h * 0.515;
  c.fillStyle = side > 0 ? '#3dff7a' : '#ff4040'; c.beginPath(); c.arc(tip, tipY, 4, 0, Math.PI * 2); c.fill();
  if (Math.floor(t * 1.2) % 2 === 0 && (t % 0.83) < 0.08) { c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(tip, tipY, 10, 0, Math.PI * 2); c.fill(); }
  // wingtip vapor (normal): a pale curl off the tip
  c.strokeStyle = `rgba(220,230,255,${0.12 + 0.4 * f})`; c.lineWidth = 6;
  c.beginPath(); c.moveTo(tip, tipY); c.bezierCurveTo(tip - dir * w * 0.05, tipY + h * 0.08, tip - dir * w * 0.2, tipY + h * 0.1, tip - dir * w * 0.4, tipY + h * 0.06); c.stroke();
  // the leak: a glittering fan of mist off the trailing edge between engines 3 and 4, only in a flash
  if (leak && side > 0 && f > 0.25) {
    const x0 = wing(0.42), x1 = wing(0.66);
    const rr = rng(Math.floor(t * 20));
    for (let i = 0; i < 160; i++) {
      const k = rr(), x = x0 + (x1 - x0) * k, y0 = h * (0.79 - (0.42 + k * 0.24) * 0.3 * 0.9);
      const d = rr();
      c.fillStyle = `rgba(235,245,255,${(0.6 * f) * (1 - d)})`;
      c.fillRect(x - dir * d * w * 0.25, y0 + d * h * 0.18 + rr() * 6, 2, 2);
    }
  }
  c.restore();
  frame(c, w, h);
}
function frame(c, w, h) {
  // the rounded window frame
  c.save();
  c.globalCompositeOperation = 'destination-in';
  c.beginPath(); c.roundRect(w * 0.06, h * 0.04, w * 0.88, h * 0.92, Math.min(w, h) * 0.22); c.fill();
  c.restore();
}

// ---------- The holds ----------
export function drawContainerDoor(c, w, h, { id = '0000' } = {}) {
  c.fillStyle = '#b8bec6'; c.fillRect(0, 0, w, h);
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
