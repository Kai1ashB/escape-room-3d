// Tray Tables Up's pictures, drawn in code: the sky-blue carpet and seat fabric, the cloud-white
// wall panels, signs, the view out of a window (the apron, the clouds, the islands), the tray lids,
// the duty-free cart's price card, the lavatory's OCCUPIED sign and the door placards.
import { CATALOG, RATE } from './data.js';

export const SKY = '#5fb4ee', DEEP = '#2d7fc9', SUN = '#ffd23f', CORAL = '#ff7f6b', CLOUD = '#fbfcff', INK = '#1d2b3a', MINT = '#4cc38a';
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const F = (px, w = 700) => `${w} ${Math.round(px)}px 'Outfit', 'Trebuchet MS', sans-serif`;

// ---------- The cabin ----------
export function drawCarpet(c, w, h) {
  c.fillStyle = '#3f86c4'; c.fillRect(0, 0, w, h);
  const r = rng(11);
  c.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 900; i++) c.fillRect(r() * w, r() * h, 2, 2);
  for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < w; x += 64) {
    c.fillStyle = 'rgba(255,210,63,0.55)'; c.beginPath(); c.arc(x + 32, y + 32, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,127,107,0.4)'; c.fillRect(x + 10, y + 50, 4, 4);
  }
}
export function drawFabric(c, w, h, { base = SKY } = {}) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const r = rng(5);
  c.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 1200; i++) c.fillRect(r() * w, r() * h, 1.5, 1.5);
  c.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 1);
}
export function drawPanel(c, w, h) {
  c.fillStyle = CLOUD; c.fillRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(45,127,201,0.06)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(45,127,201,0.12)'; c.lineWidth = 3;
  for (let x = 0; x < w; x += w / 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  c.fillStyle = 'rgba(255,210,63,0.5)'; c.fillRect(0, h * 0.86, w, h * 0.02);
}
export function drawSign(c, w, h, { text = '', sub = '', bg = DEEP, fg = CLOUD, accent = SUN } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  if (accent) { c.fillStyle = accent; c.fillRect(0, h * 0.86, w, h * 0.14); }
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  fitted(c, text, w / 2, h * (sub ? 0.36 : 0.46), h * (sub ? 0.4 : 0.52), w * 0.9);
  if (sub) { c.globalAlpha = 0.85; fitted(c, sub, w / 2, h * 0.68, h * 0.2, w * 0.9, 500); c.globalAlpha = 1; }
}
export function drawText(c, w, h, { title = '', lines = [], size = 0.06 } = {}) {
  c.fillStyle = CLOUD; c.fillRect(0, 0, w, h);
  c.fillStyle = DEEP; c.fillRect(0, 0, w, h * 0.14);
  c.fillStyle = CLOUD; c.font = F(h * 0.08); c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillText(title, w * 0.05, h * 0.07, w * 0.9);
  c.fillStyle = INK; c.font = F(h * size, 500); c.textBaseline = 'top';
  lines.forEach((l, i) => c.fillText(l, w * 0.05, h * 0.2 + i * h * size * 1.35, w * 0.9));
}

// ---------- Out of the window ----------
function cloud(c, x, y, s, a = 1) {
  c.fillStyle = `rgba(255,255,255,${a})`;
  for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.8], [-0.85, 0.2, 0.75], [0.35, -0.45, 0.7], [-0.35, -0.35, 0.6]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); c.fill(); }
}
// phase: 'boarding' (the apron at Port Ellery), 'cruise' (the top of the clouds), 'descent'
// (the turquoise sea, the islands), 'landed' (Larkspur's little airport). t moves the clouds.
export function drawView(c, w, h, { phase = 'boarding', t = 0 } = {}) {
  const sky = c.createLinearGradient(0, 0, 0, h);
  if (phase === 'cruise') { sky.addColorStop(0, '#1f78d6'); sky.addColorStop(0.55, '#7cc4f5'); sky.addColorStop(1, '#e8f6ff'); }
  else { sky.addColorStop(0, '#4aa5ee'); sky.addColorStop(1, '#cfeaff'); }
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,250,220,0.9)'; c.beginPath(); c.arc(w * 0.78, h * 0.16, h * 0.07, 0, Math.PI * 2); c.fill();
  const r = rng(3);
  if (phase === 'boarding') {
    c.fillStyle = '#8a929c'; c.fillRect(0, h * 0.62, w, h * 0.38);
    c.fillStyle = '#ffd23f'; for (let x = 0; x < w; x += w / 6) c.fillRect(x, h * 0.8, w / 12, h * 0.012);
    c.fillStyle = '#e6e9ee'; c.fillRect(w * 0.05, h * 0.4, w * 0.6, h * 0.22);
    c.fillStyle = '#7cc4f5'; for (let x = w * 0.08; x < w * 0.62; x += w * 0.07) c.fillRect(x, h * 0.45, w * 0.05, h * 0.08);
    c.fillStyle = DEEP; c.font = F(h * 0.05); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('PORT ELLERY', w * 0.08, h * 0.58);
    c.fillStyle = '#ff7f6b'; c.fillRect(w * 0.7, h * 0.7, w * 0.16, h * 0.06); c.fillStyle = '#333'; for (const x of [0.73, 0.83]) { c.beginPath(); c.arc(w * x, h * 0.77, h * 0.018, 0, Math.PI * 2); c.fill(); }
    for (let i = 0; i < 3; i++) cloud(c, w * (0.2 + i * 0.3), h * 0.18, h * 0.05, 0.8);
  } else if (phase === 'cruise') {
    const off = (t * 18) % w;
    for (let i = 0; i < 14; i++) cloud(c, ((r() * w * 1.4 - off) % (w * 1.4) + w * 1.4) % (w * 1.4) - w * 0.2, h * (0.7 + r() * 0.2), h * (0.08 + r() * 0.08), 0.95);
    c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.82, w, h * 0.18);
    for (let i = 0; i < 3; i++) cloud(c, ((w * (0.3 + i * 0.35) - off * 2) % w + w) % w, h * 0.35, h * 0.035, 0.6);
  } else if (phase === 'descent') {
    c.fillStyle = '#2fb5c8'; c.fillRect(0, h * 0.5, w, h * 0.5);
    c.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 40; i++) c.fillRect(r() * w, h * (0.52 + r() * 0.46), w * 0.03, 2);
    for (const [x, y, s] of [[0.3, 0.62, 0.12], [0.7, 0.75, 0.08]]) {
      c.fillStyle = '#f5e2a8'; c.beginPath(); c.ellipse(w * x, h * y, w * s * 1.15, h * s * 0.5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#4cae5a'; c.beginPath(); c.ellipse(w * x, h * y, w * s, h * s * 0.4, 0, 0, Math.PI * 2); c.fill();
    }
    const off = (t * 30) % w;
    for (let i = 0; i < 4; i++) cloud(c, ((w * i * 0.3 - off) % w + w) % w, h * 0.38, h * 0.05, 0.85);
  } else {
    c.fillStyle = '#9aa0a6'; c.fillRect(0, h * 0.64, w, h * 0.36);
    c.fillStyle = '#f5e2a8'; c.fillRect(w * 0.05, h * 0.44, w * 0.5, h * 0.2);
    c.fillStyle = CORAL; c.fillRect(w * 0.05, h * 0.42, w * 0.5, h * 0.04);
    c.fillStyle = DEEP; c.font = F(h * 0.05); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('LARKSPUR ISLANDS', w * 0.08, h * 0.54);
    for (const x of [0.65, 0.8, 0.92]) {
      c.fillStyle = '#7a5a3a'; c.fillRect(w * x - 3, h * 0.38, 6, h * 0.26);
      c.fillStyle = '#3c9a4a'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(w * x + Math.cos(k * 1.3) * w * 0.03, h * 0.38, w * 0.04, h * 0.02, k * 1.3, 0, Math.PI * 2); c.fill(); }
    }
  }
}

// ---------- Galley things ----------
export function drawLid(c, w, h, { n = 1 } = {}) {
  c.fillStyle = '#e9eef4'; c.fillRect(0, 0, w, h);
  c.fillStyle = DEEP; c.beginPath(); c.arc(w / 2, h / 2, h * 0.36, 0, Math.PI * 2); c.fill();
  c.fillStyle = CLOUD; c.font = F(h * 0.5); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), w / 2, h * 0.53);
}
// Text no wider than max: the letters get smaller, never squeezed
function fitted(c, text, x, y, size, max, weight) { c.font = F(size, weight); const wide = c.measureText(text).width; if (wide > max) c.font = F((size * max) / wide, weight); c.fillText(text, x, y); }
export function drawPriceCard(c, w, h) {
  c.fillStyle = CLOUD; c.fillRect(0, 0, w, h);
  c.fillStyle = DEEP; c.fillRect(0, 0, w, h * 0.16);
  c.fillStyle = CLOUD; c.textAlign = 'center'; c.textBaseline = 'middle'; fitted(c, 'LARKSPUR AIR · SKY SHOP', w / 2, h * 0.08, h * 0.09, w * 0.92);
  c.textAlign = 'left'; c.fillStyle = INK;
  CATALOG.forEach((it, i) => { const y = h * (0.26 + i * 0.11); fitted(c, it.name.replace(' perfume', ''), w * 0.05, y, h * 0.065, w * 0.7, 500); c.textAlign = 'right'; fitted(c, `$${it.usd}`, w * 0.95, y, h * 0.065, w * 0.17, 500); c.textAlign = 'left'; });
  c.fillStyle = CORAL; c.fillRect(0, h * 0.84, w, h * 0.16);
  c.fillStyle = CLOUD; c.textAlign = 'center'; fitted(c, `$1 = ${RATE} crowns`, w / 2, h * 0.893, h * 0.06, w * 0.92); fitted(c, 'change given in crowns', w / 2, h * 0.953, h * 0.045, w * 0.92);
}
export function drawLavSign(c, w, h, { vacant = false } = {}) {
  c.fillStyle = '#e9eef4'; c.fillRect(0, 0, w, h);
  c.fillStyle = INK; c.font = F(h * 0.2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LAVATORY', w / 2, h * 0.25);
  c.fillStyle = vacant ? MINT : '#e0473a'; c.fillRect(w * 0.1, h * 0.5, w * 0.8, h * 0.36);
  c.fillStyle = CLOUD; c.font = F(h * 0.22); c.fillText(vacant ? 'VACANT' : 'OCCUPIED', w / 2, h * 0.69);
}
export function drawDoorPlacard(c, w, h, { door = 'L1', armed = false, checked = false } = {}) {
  c.fillStyle = '#e9eef4'; c.fillRect(0, 0, w, h);
  c.fillStyle = INK; c.font = F(h * 0.18); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`DOOR ${door}`, w / 2, h * 0.16);
  c.fillStyle = armed ? '#e0473a' : '#8a929c'; c.fillRect(w * 0.08, h * 0.34, w * 0.84, h * 0.3);
  c.fillStyle = CLOUD; c.font = F(h * 0.18); c.fillText(armed ? 'ARMED' : 'DISARMED', w / 2, h * 0.5);
  c.fillStyle = checked ? MINT : 'rgba(0,0,0,0.12)'; c.fillRect(w * 0.08, h * 0.72, w * 0.84, h * 0.2);
  c.fillStyle = checked ? CLOUD : '#6a7380'; c.font = F(h * 0.12); c.fillText(checked ? '✓ CROSS-CHECKED' : 'NOT CHECKED', w / 2, h * 0.82);
}
