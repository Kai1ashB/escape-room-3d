// Songlight's pictures, drawn on canvases in code: the sand, the station's painted panels and
// floor grating, Ines's whiteboard (the glow table and the station plan), the sonar screen, the
// intake gauge and wheel, the breaker panel, the computer's REEF GLOW meter, room signs and a
// 1997 Glow Count poster. Every draw(c, w, h, ...) paints the whole canvas.
import { BOARD, REEF, CREATURES, BEDS, MAST, HYDRO, STATION, SONAR_CELL, GREEN, VALVE_STEPS, EARS } from './data.js';

export const TEAL = '#3ff0d0', PINK = '#ff4fd8', CYAN = '#7fd8ff', DEEP = '#010812', NAVY = '#04182c', CRT = '#5dffc9';
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const font = (px, w = 700, fam = 'Nunito') => `${w} ${px}px ${fam}, sans-serif`;
// set a font, shrunk until the text fits in maxW
function fitFont(c, text, size, weight, family, maxW) {
  let px = size;
  c.font = font(px, weight, family);
  while (px > 8 && c.measureText(text).width > maxW) { px *= 0.94; c.font = font(px, weight, family); }
}
function wrap(c, text, x, y, maxW, lh) {
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? `${line} ${word}` : word;
    if (c.measureText(t).width > maxW && line) { c.fillText(line, x, y); y += lh; line = word; } else line = t;
  }
  if (line) c.fillText(line, x, y);
  return y + lh;
}

// Dark sand with soft ripples and a few pebbles and shells
export function drawSand(c, w, h) {
  c.fillStyle = '#2b3d4a'; c.fillRect(0, 0, w, h);
  const r = rng(5);
  for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '200,215,220' : '10,20,30'},${0.05 + r() * 0.08})`; c.fillRect(r() * w, r() * h, 2, 2); }
  c.strokeStyle = 'rgba(180,205,215,0.12)'; c.lineWidth = 3;
  for (let y = 10; y < h; y += 22) {
    c.beginPath();
    for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x * 0.03 + y) * 5);
    c.stroke();
  }
  for (let i = 0; i < 24; i++) { c.fillStyle = r() < 0.5 ? '#5c6f78' : '#7d8a86'; c.beginPath(); c.ellipse(r() * w, r() * h, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, Math.PI * 2); c.fill(); }
}
// The station's hull panels, outside (teal-gray, rivets, a stripe) or inside (cream, 1990s)
export function drawPanels(c, w, h, inside = false) {
  c.fillStyle = inside ? '#d9d2bd' : '#4a6470'; c.fillRect(0, 0, w, h);
  const r = rng(inside ? 3 : 4);
  for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.06})`; c.fillRect(r() * w, r() * h, 3, 3); }
  c.strokeStyle = inside ? 'rgba(90,80,60,0.4)' : 'rgba(10,25,35,0.6)'; c.lineWidth = 3;
  for (let x = 0; x <= w; x += w / 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  c.fillStyle = inside ? 'rgba(90,80,60,0.5)' : 'rgba(200,220,225,0.35)';
  for (let x = 6; x < w; x += w / 16) for (const y of [6, h / 2 - 6, h / 2 + 6, h - 6]) { c.beginPath(); c.arc(x, y, 2.5, 0, Math.PI * 2); c.fill(); }
  if (!inside) { c.fillStyle = '#e0b43a'; c.fillRect(0, h * 0.78, w, h * 0.05); }
  else { c.fillStyle = '#3f7f8f'; c.fillRect(0, h * 0.8, w, h * 0.04); }
}
export function drawGrating(c, w, h) {
  c.fillStyle = '#3c4448'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#20272b';
  for (let y = 4; y < h; y += 16) for (let x = 4; x < w; x += 16) c.fillRect(x, y, 10, 10);
}
// Ines's whiteboard: the glow table, her notes and a little plan of the reef
export function drawBoard(c, w, h) {
  c.fillStyle = '#f4f6f2'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#9aa4a8'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
  const blue = '#1f4fa8', red = '#c0392b', green = '#1e7f5a', ink = '#1d2a33';
  c.fillStyle = blue; c.font = font(44, 800, 'Syne'); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  for (let s = 44; s > 20 && c.measureText(BOARD.title).width > w * 0.68 - 60; s--) c.font = font(s, 800, 'Syne');
  c.fillText(BOARD.title, 32, 62);
  c.fillStyle = ink; c.font = font(22, 600, 'Patrick Hand');
  wrap(c, BOARD.intro, 32, 96, w * 0.56, 26);
  // the table
  const cols = [32, 262, 455, 745], top = 160;
  c.font = font(21, 800); c.fillStyle = red;
  ['WHO', 'WHERE', 'WAKES IF YOU...', 'GLOWS'].forEach((t, i) => c.fillText(t, cols[i], top));
  c.strokeStyle = red; c.lineWidth = 2; c.beginPath(); c.moveTo(28, top + 8); c.lineTo(w * 0.62 + 40, top + 8); c.stroke();
  c.font = font(21, 600); c.fillStyle = ink;
  BOARD.rows.forEach((row, i) => row.forEach((t, k) => { c.fillStyle = k === 0 ? blue : ink; c.fillText(t, cols[k], top + 40 + i * 34); }));
  // notes
  c.font = font(20, 600); c.fillStyle = green;
  let y = top + 40 + BOARD.rows.length * 34 + 30;
  for (const n of BOARD.notes) { y = wrap(c, `• ${n}`, 32, y, w * 0.62, 25) + 6; }
  // the plan, on the right
  const px = w * 0.68, pw = w * 0.29, py = 40, ph = h - 80;
  c.strokeStyle = blue; c.lineWidth = 3; c.setLineDash([8, 6]); c.strokeRect(px, py, pw, ph); c.setLineDash([]);
  c.fillStyle = blue; c.font = font(22, 800); c.textAlign = 'center'; c.fillText('THE REEF (N ↑)', px + pw / 2, py + 30);
  const X = (x) => px + pw / 2 + (x / 30) * pw, Z = (z) => py + 60 + ((z + 9) / 38) * (ph - 80);
  c.fillStyle = '#c8d2d8'; c.fillRect(X(STATION.x0), Z(STATION.z0), X(STATION.x1) - X(STATION.x0), Z(STATION.z1) - Z(STATION.z0));
  c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(X(STATION.x0), Z(STATION.z0), X(STATION.x1) - X(STATION.x0), Z(STATION.z1) - Z(STATION.z0));
  c.fillStyle = ink; c.font = font(15, 800); c.fillText('STATION', X(0), Z(0) + 5);
  const dot = (x, z, col, label, dy = -12) => { c.fillStyle = col; c.beginPath(); c.arc(X(x), Z(z), 7, 0, Math.PI * 2); c.fill(); c.fillStyle = ink; c.font = font(15, 700); c.fillText(label, X(x), Z(z) + dy); };
  dot(-5.6, -4.1, '#999', 'intake', -12);
  dot(CREATURES.teal.at[0], CREATURES.teal.at[2], '#18b89a', 'teal', 22);
  dot(CREATURES.pink.at[0], CREATURES.pink.at[2], '#e03cba', 'pink');
  dot(MAST[0], MAST[2], green, 'mast');
  dot(CREATURES.pip.at[0], CREATURES.pip.at[2], '#d88ac0', 'Pip', 22);
  c.fillStyle = 'rgba(79,168,255,0.25)'; c.fillRect(X(BEDS.x0), Z(BEDS.z0), X(BEDS.x1) - X(BEDS.x0), Z(BEDS.z1) - Z(BEDS.z0));
  c.fillStyle = blue; c.font = font(16, 800); c.fillText('PLANKTON BEDS', X(0), Z((BEDS.z0 + BEDS.z1) / 2));
  c.font = font(15, 600); c.fillText('(hydrophone somewhere here!)', X(0), Z((BEDS.z0 + BEDS.z1) / 2) + 20);
  c.textAlign = 'left';
}
// The sonar: a green grid over the reef south of the station, the range ring of the beacon's last
// ping (from one of the two south legs) and whoever's outside (at the edge, with an arrow, if off it)
export const SONAR = { x0: -12, x1: 12, z0: 4, z1: 28 };
export function drawSonar(c, w, h, { divers = [], rings = [], sweep = 0, on = true } = {}) {
  c.fillStyle = '#00130d'; c.fillRect(0, 0, w, h);
  if (!on) { c.fillStyle = '#0c2a20'; c.font = font(26, 700, 'IBM Plex Mono'); c.textAlign = 'center'; c.fillText('NO POWER', w / 2, h / 2); c.textAlign = 'left'; return; }
  const m = 46, gw = w - m - 12, gh = h - m - 12;
  const cols = (SONAR.x1 - SONAR.x0) / SONAR_CELL, rows = (SONAR.z1 - SONAR.z0) / SONAR_CELL;
  const X = (x) => m + ((x - SONAR.x0) / (SONAR.x1 - SONAR.x0)) * gw, Z = (z) => m + ((z - SONAR.z0) / (SONAR.z1 - SONAR.z0)) * gh;
  c.strokeStyle = 'rgba(93,255,201,0.25)'; c.lineWidth = 1;
  for (let i = 0; i <= cols; i++) { c.beginPath(); c.moveTo(X(SONAR.x0 + i * SONAR_CELL), m); c.lineTo(X(SONAR.x0 + i * SONAR_CELL), m + gh); c.stroke(); }
  for (let j = 0; j <= rows; j++) { c.beginPath(); c.moveTo(m, Z(SONAR.z0 + j * SONAR_CELL)); c.lineTo(m + gw, Z(SONAR.z0 + j * SONAR_CELL)); c.stroke(); }
  c.fillStyle = CRT; c.font = font(14, 600, 'IBM Plex Mono'); c.textAlign = 'center';
  for (let i = 0; i < cols; i++) c.fillText(String.fromCharCode(65 + i), X(SONAR.x0 + (i + 0.5) * SONAR_CELL), m - 10);
  for (let j = 0; j < rows; j++) c.fillText(String(j + 1), m / 2, Z(SONAR.z0 + (j + 0.5) * SONAR_CELL) + 5);
  c.fillText('W', m - 16, m - 10); c.fillText('E', w - 8, m - 10);
  // the beds, the mast and the station's south edge
  c.strokeStyle = 'rgba(93,255,201,0.55)'; c.setLineDash([6, 5]); c.strokeRect(X(BEDS.x0), Z(BEDS.z0), X(BEDS.x1) - X(BEDS.x0), Z(BEDS.z1) - Z(BEDS.z0)); c.setLineDash([]);
  c.fillStyle = 'rgba(93,255,201,0.7)'; c.fillRect(X(STATION.x0), m, X(STATION.x1) - X(STATION.x0), 4);
  c.font = font(12, 600, 'IBM Plex Mono'); c.fillText('STATION', X(0), m + 18);
  c.beginPath(); c.arc(X(MAST[0]), Z(MAST[2]), 5, 0, Math.PI * 2); c.fill(); c.fillText('MAST', X(MAST[0]), Z(MAST[2]) - 9);
  // the sweep
  const sx = X(0), sz = m;
  c.save(); c.translate(sx, sz); c.rotate(sweep);
  const g = c.createLinearGradient(0, 0, gh * 1.2, 0); g.addColorStop(0, 'rgba(93,255,201,0.35)'); g.addColorStop(1, 'rgba(93,255,201,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, gh * 1.25, -0.08, 0.08); c.fill(); c.restore();
  // the receivers on the south legs, and the beacon's range ring from the one that heard it last
  for (const [ear, [ex, ez]] of Object.entries(EARS)) {
    c.fillStyle = CRT; c.fillRect(X(ex) - 5, Z(Math.max(ez, SONAR.z0)) - 2, 10, 6);
    c.font = font(12, 700, 'IBM Plex Mono'); c.fillText(ear === 'west' ? 'W LEG' : 'E LEG', X(ex), m + 32);
  }
  c.save(); c.beginPath(); c.rect(m, m, gw, gh); c.clip();
  for (const r of rings) {
    const [ex, ez] = EARS[r.ear];
    c.strokeStyle = `rgba(255,220,120,${0.35 + 0.65 * (r.fresh ?? 1)})`; c.lineWidth = 3;
    c.beginPath(); c.ellipse(X(ex), Z(ez), (r.r / (SONAR.x1 - SONAR.x0)) * gw, (r.r / (SONAR.z1 - SONAR.z0)) * gh, 0, 0, Math.PI * 2); c.stroke();
  }
  c.restore();
  const inX = (x) => Math.min(SONAR.x1, Math.max(SONAR.x0, x)), inZ = (z) => Math.min(SONAR.z1, Math.max(SONAR.z0, z));
  for (const d of divers) {
    const off = d.x < SONAR.x0 || d.x > SONAR.x1 || d.z < SONAR.z0 || d.z > SONAR.z1;
    const x = X(inX(d.x)), z = Z(inZ(d.z));
    c.fillStyle = d.color ?? CRT; c.beginPath();
    if (off) {
      // an arrow on the edge, pointing the way they are
      const a = Math.atan2(Z(d.z) - z, X(d.x) - x);
      c.moveTo(x + Math.cos(a) * 10, z + Math.sin(a) * 10);
      c.lineTo(x + Math.cos(a + 2.4) * 9, z + Math.sin(a + 2.4) * 9);
      c.lineTo(x + Math.cos(a - 2.4) * 9, z + Math.sin(a - 2.4) * 9);
    } else c.arc(x, z, 6, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = CRT; c.font = font(13, 700, 'IBM Plex Mono'); c.fillText(d.name ?? '', Math.min(w - 40, Math.max(m + 30, x)), z + (z < m + 20 ? 22 : -10));
  }
  c.textAlign = 'left';
}
export const sonarSquare = (x, z) => {
  if (x < SONAR.x0 || x > SONAR.x1 || z < SONAR.z0 || z > SONAR.z1) return null;
  return `${String.fromCharCode(65 + Math.floor((x - SONAR.x0) / SONAR_CELL))}${Math.floor((z - SONAR.z0) / SONAR_CELL) + 1}`;
};
// The intake gauge: 0..100 with a green band; the needle rests at zero unless PRIME is held
export function drawGauge(c, w, h, needle = 0) {
  c.fillStyle = '#1a1f22'; c.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.6, r = Math.min(w, h) * 0.42;
  c.fillStyle = '#f1ecdf'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#555'; c.lineWidth = 6; c.stroke();
  const ang = (v) => Math.PI * 0.8 + (v / 100) * Math.PI * 1.4;
  c.lineWidth = r * 0.12;
  c.strokeStyle = '#d24b3c'; c.beginPath(); c.arc(cx, cy, r * 0.8, ang(GREEN[1]), ang(100)); c.stroke();
  c.strokeStyle = '#2fae5a'; c.beginPath(); c.arc(cx, cy, r * 0.8, ang(GREEN[0]), ang(GREEN[1])); c.stroke();
  c.strokeStyle = '#222'; c.lineWidth = 2;
  for (let v = 0; v <= 100; v += 10) { const a = ang(v); c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 0.66, cy + Math.sin(a) * r * 0.66); c.lineTo(cx + Math.cos(a) * r * 0.74, cy + Math.sin(a) * r * 0.74); c.stroke(); }
  c.fillStyle = '#222'; c.font = font(r * 0.13, 800); c.textAlign = 'center'; c.fillText('INTAKE PSI', cx, cy + r * 0.45);
  const a = ang(needle);
  c.strokeStyle = '#b8261a'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78); c.stroke();
  c.fillStyle = '#333'; c.beginPath(); c.arc(cx, cy, 8, 0, Math.PI * 2); c.fill();
  c.textAlign = 'left';
}
// The intake wheel seen from the front: twelve notches, SHUT at the left stop, a painted pointer
export function drawWheel(c, w, h, turn = 0) {
  c.fillStyle = '#0d2230'; c.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.4;
  const ang = (k) => Math.PI * 0.75 + (k / (VALVE_STEPS - 1)) * Math.PI * 1.5;
  c.strokeStyle = '#7d8f96'; c.lineWidth = 3;
  for (let k = 0; k < VALVE_STEPS; k++) { const a = ang(k); c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 1.08, cy + Math.sin(a) * r * 1.08); c.lineTo(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2); c.stroke(); }
  c.fillStyle = '#e0b43a'; c.font = font(r * 0.16, 800); c.textAlign = 'center';
  const s = ang(0); c.fillText('SHUT', cx + Math.cos(s) * r * 1.0, cy + Math.sin(s) * r * 1.0 + r * 0.35);
  const o = ang(VALVE_STEPS - 1); c.fillText('OPEN', cx + Math.cos(o) * r * 1.0, cy + Math.sin(o) * r * 1.0 + r * 0.35);
  c.strokeStyle = '#c23b2b'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(cx, cy, r * 0.85, 0, Math.PI * 2); c.stroke();
  const a = ang(turn);
  c.save(); c.translate(cx, cy); c.rotate(a);
  c.strokeStyle = '#c23b2b'; c.lineWidth = r * 0.09;
  for (let k = 0; k < 3; k++) { c.rotate((Math.PI * 2) / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.85, 0); c.stroke(); }
  c.restore();
  c.fillStyle = '#f2f2e8'; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 1.02, cy + Math.sin(a) * r * 1.02); c.lineTo(cx + Math.cos(a + 0.12) * r * 0.8, cy + Math.sin(a + 0.12) * r * 0.8); c.lineTo(cx + Math.cos(a - 0.12) * r * 0.8, cy + Math.sin(a - 0.12) * r * 0.8); c.fill();
  c.fillStyle = '#333'; c.beginPath(); c.arc(cx, cy, r * 0.14, 0, Math.PI * 2); c.fill();
  c.textAlign = 'left';
}
// The breaker panel: big lever, two lamps
export function drawBreaker(c, w, h, { power = false, low = false } = {}) {
  c.fillStyle = '#7d8a8f'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#3d474b'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
  c.fillStyle = '#1d2326'; fitFont(c, 'MAIN BREAKER', w * 0.08, 800, 'Syne', w * 0.86); c.textAlign = 'center'; c.fillText('MAIN BREAKER', w / 2, h * 0.14);
  const lamp = (y, on, col, text) => {
    c.fillStyle = on ? col : '#3a3f42'; c.beginPath(); c.arc(w * 0.2, y, w * 0.06, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1d2326'; c.font = font(w * 0.055, 800); c.textAlign = 'left'; c.fillText(text, w * 0.3, y + w * 0.02);
  };
  lamp(h * 0.3, low, '#ff5a3c', 'LOW INTAKE PRESSURE');
  lamp(h * 0.44, power, '#5dff8a', 'POWER');
  c.fillStyle = '#2b3135'; c.fillRect(w * 0.4, h * 0.55, w * 0.2, h * 0.36);
  c.fillStyle = power ? '#2fae5a' : '#c23b2b'; c.fillRect(w * 0.43, power ? h * 0.58 : h * 0.74, w * 0.14, h * 0.14);
  c.fillStyle = '#1d2326'; c.font = font(w * 0.05, 800); c.textAlign = 'center';
  c.fillText('ON', w * 0.5, h * 0.54); c.fillText('OFF', w * 0.5, h * 0.97);
  c.textAlign = 'left';
}
// The computer's screen: REEF GLOW meter (six lights), SIGNAL, and Mira's distance
export function drawComputer(c, w, h, { on = false, signal = false, lights = [], km = null, recorded = false } = {}) {
  c.fillStyle = '#04120e'; c.fillRect(0, 0, w, h);
  if (!on) return;
  c.fillStyle = CRT; c.font = font(h * 0.08, 700, 'IBM Plex Mono'); c.textAlign = 'left';
  c.fillText('TETHYS · SONG RECORDER v2.1', w * 0.05, h * 0.13);
  c.fillText(`HYDROPHONE: ${signal ? 'SIGNAL ✓' : 'NO SIGNAL'}`, w * 0.05, h * 0.27);
  if (km != null) c.fillText(`MIRA: ${km.toFixed(1)} KM`, w * 0.05, h * 0.39);
  c.fillText('REEF GLOW', w * 0.05, h * 0.56);
  REEF.forEach((k, i) => {
    const x = w * (0.09 + i * 0.164), y = h * 0.72, onK = lights.includes(k);
    c.fillStyle = onK ? CREATURES[k].color : '#12302a';
    c.beginPath(); c.arc(x, y, h * 0.065, 0, Math.PI * 2); c.fill();
    c.fillStyle = CRT; c.font = font(h * 0.04, 600, 'IBM Plex Mono'); c.textAlign = 'center';
    c.fillText(k.toUpperCase(), x, y + h * 0.14); c.textAlign = 'left';
  });
  if (recorded) { c.fillStyle = '#ff5a8a'; c.font = font(h * 0.08, 700, 'IBM Plex Mono'); c.fillText('● REC', w * 0.75, h * 0.13); }
}
export function drawSign(c, w, h, text, { bg = '#21465a', fg = '#e8f6f2' } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = fg; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12);
  c.fillStyle = fg; fitFont(c, text, h * 0.42, 800, 'Syne', w - 36); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, w / 2, h / 2 + 2);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}
// A friendly 1997 poster: GLOW COUNT, with a moon jelly
export function drawPoster(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#062a46'); g.addColorStop(1, '#011020');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = TEAL; fitFont(c, 'GLOW COUNT', w * 0.13, 800, 'Syne', w * 0.88); c.textAlign = 'center'; c.fillText('GLOW COUNT', w / 2, h * 0.14);
  c.fillStyle = PINK; fitFont(c, 'DARK NIGHT · DEC 14, 1997', w * 0.08, 800, undefined, w * 0.88); c.fillText('DARK NIGHT · DEC 14, 1997', w / 2, h * 0.22);
  c.fillStyle = 'rgba(201,216,255,0.85)'; c.beginPath(); c.ellipse(w / 2, h * 0.46, w * 0.25, h * 0.12, 0, Math.PI, 0); c.fill();
  c.strokeStyle = 'rgba(201,216,255,0.7)'; c.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const x = w * 0.28 + i * w * 0.055; c.beginPath(); c.moveTo(x, h * 0.46); c.bezierCurveTo(x + 10, h * 0.55, x - 10, h * 0.65, x + 4, h * 0.74); c.stroke(); }
  c.fillStyle = '#d8fbff'; c.font = font(w * 0.06, 700); c.fillText('Lights off, eyes open!', w / 2, h * 0.86);
  c.font = font(w * 0.045, 600); c.fillText('Halcyon Bay Marine Society', w / 2, h * 0.93);
  c.textAlign = 'left';
}
export function drawDisks(c, w, h) {
  c.fillStyle = '#5a4632'; c.fillRect(0, 0, w, h);
  const cols = ['#2a2a2a', '#1d3f7a', '#7a1d2a', '#2a5a2a', '#444'];
  for (let i = 0; i < 9; i++) {
    const x = 6 + i * (w - 12) / 9;
    c.fillStyle = cols[i % cols.length]; c.fillRect(x, 8, (w - 12) / 9 - 6, h - 16);
    c.fillStyle = '#f2efe4'; c.fillRect(x + 4, 14, (w - 12) / 9 - 14, h * 0.35);
    c.fillStyle = '#222'; c.font = font(11, 700); c.save(); c.translate(x + 14, h - 14); c.rotate(-Math.PI / 2); c.fillText(i < 8 ? `MIRA ${1989 + i}` : 'MIRA 1997', 0, 0); c.restore();
  }
}
export { HYDRO };
