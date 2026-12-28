// Vital Signs' pictures, all drawn in code on canvases: the checkerboard linoleum, the mint tile
// dado, the ceiling tiles, room signs, the boomerang-print curtains, the eye chart, the X-ray films
// of Lucy's patients, the mercury column, Dr. Lindqvist's scrawl, Harold's skin and his signs, the
// Nightingale's lamp panel, Lucy's crayon poster, the TV's test pattern, bottle labels and charts.
export const MINT = '#93d1b9', SEA = '#5db5a3', DEEP = '#2b7d72', CREAM = '#f5f0e2', WHITE = '#fbfaf5';
export const RED = '#d9443b', BUTTER = '#f3cd5d', NAVY = '#22385a', CORAL = '#f08a6c';
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function wrapLines(c, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const t = line ? `${line} ${word}` : word;
      if (c.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t;
    }
    out.push(line);
  }
  return out;
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

// The floor: big checkerboard linoleum (2 m a picture), marbled, with a faint wax sheen
export function drawFloor(c, w, h) {
  const n = 4, s = w / n, r = rng(3);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const dark = (i + j) % 2; c.fillStyle = dark ? '#c6e4d6' : '#efe9da'; c.fillRect(i * s, j * s, s, s);
    c.save(); c.beginPath(); c.rect(i * s, j * s, s, s); c.clip(); c.lineCap = 'round';
    for (let k = 0; k < 26; k++) { const x = (i + r()) * s, y = (j + r()) * s, l = s * (0.08 + r() * 0.2), a = r() * 0.9 + (dark ? 0.2 : 1.6); c.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,0.35)' : dark ? 'rgba(60,130,110,0.14)' : 'rgba(150,130,90,0.13)'; c.lineWidth = s * (0.006 + r() * 0.02); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + s * 0.03, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    c.restore();
  }
  c.strokeStyle = 'rgba(60,90,80,0.28)'; c.lineWidth = w * 0.0025;
  for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); }
}
// The walls (3 m by 3 m a picture): mint tile up to the rail, a coral stripe and a seafoam rail, cream plaster above
export function drawWall(c, w, h) {
  const u = h / 3, r = rng(17), rail = h * 0.55, top = h - rail, t = w / 20;
  c.fillStyle = CREAM; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 900; k++) { c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(160,140,100,0.05)'; c.beginPath(); c.arc(r() * w, r() * top, u * (0.004 + r() * 0.012), 0, 7); c.fill(); }
  c.fillStyle = '#e9f3ea'; c.fillRect(0, top, w, rail); // grout
  for (let y = top, j = 0; y < h; y += t, j++) for (let i = 0; i < 20; i++) {
    const g = t * 0.045, x = i * t + g, q = t - 2 * g, v = r(); c.fillStyle = v > 0.86 ? '#a2dac5' : v < 0.14 ? '#85c6ad' : MINT; c.fillRect(x, y + g, q, q);
    c.fillStyle = 'rgba(255,255,255,0.32)'; c.fillRect(x, y + g, q, t * 0.05); c.fillRect(x, y + g, t * 0.05, q); c.fillStyle = 'rgba(20,90,75,0.16)'; c.fillRect(x, y + g + q - t * 0.05, q, t * 0.05); c.fillRect(x + q - t * 0.05, y + g, t * 0.05, q);
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.moveTo(x + q * 0.55, y + g); c.lineTo(x + q * 0.85, y + g); c.lineTo(x + q * 0.35, y + g + q); c.lineTo(x + q * 0.05, y + g + q); c.fill();
  }
  c.fillStyle = CORAL; c.fillRect(0, top - u * 0.115, w, u * 0.075); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, top - u * 0.115, w, u * 0.012);
  c.fillStyle = SEA; c.fillRect(0, top - u * 0.04, w, u * 0.08); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(0, top - u * 0.036, w, u * 0.014); c.fillStyle = 'rgba(0,50,45,0.25)'; c.fillRect(0, top + u * 0.028, w, u * 0.012);
  c.fillStyle = DEEP; c.fillRect(0, h - u * 0.12, w, u * 0.12); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(0, h - u * 0.12, w, u * 0.012);
}
// The ceiling: acoustic tiles with little holes
export function drawCeiling(c, w, h) {
  c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#d8d2c0'; c.lineWidth = 3; c.strokeRect(0, 0, w, h);
  const r = rng(7);
  c.fillStyle = 'rgba(120,110,90,0.25)';
  for (let k = 0; k < 220; k++) { c.beginPath(); c.arc(r() * w, r() * h, 1.2, 0, Math.PI * 2); c.fill(); }
}
// A room sign: a white plate with a red cross and big letters
export function drawSign(c, w, h, { text = '', sub = '', bg = WHITE, fg = NAVY, cross = true } = {}) {
  c.fillStyle = bg; rr(c, 2, 2, w - 4, h - 4, h * 0.18); c.fill();
  c.strokeStyle = NAVY; c.lineWidth = 4; c.stroke();
  // the cross and the words, in the middle of the plate together; the letters get smaller to fit, never squeezed
  const s = h * 0.5, side = h * 0.2, lead = cross ? s + h * 0.15 : 0, room = w - side * 2 - lead; c.textBaseline = 'middle';
  const fitted = (t, size, font) => { c.font = font(size); const wide = c.measureText(t).width; if (wide > room) { c.font = font((size * room) / wide); return [c.font, room]; } return [c.font, wide]; };
  const big = fitted(text, h * (sub ? 0.36 : 0.48), (px) => `600 ${Math.round(px)}px Oswald, sans-serif`), small = sub ? fitted(sub, h * 0.2, (px) => `500 ${Math.round(px)}px Lexend, sans-serif`) : ['', 0], wide = Math.max(big[1], small[1]), x0 = (w - lead - wide) / 2;
  if (cross) { const cx = x0 + s / 2, cy = h / 2; c.fillStyle = RED; c.fillRect(cx - s / 2, cy - s / 6, s, s / 3); c.fillRect(cx - s / 6, cy - s / 2, s / 3, s); }
  const line = ([font, w1], t, y, color) => { c.font = font; c.fillStyle = color; c.fillText(t, x0 + lead + (cross ? 0 : (wide - w1) / 2), y); };
  line(big, text, sub ? h * 0.38 : h / 2, fg); if (sub) line(small, sub, h * 0.74, DEEP);
}
// A plain card of words (signs, posters, charts)
export function drawText(c, w, h, { title = '', lines = [], bg = WHITE, fg = NAVY, accent = RED, font = 'Lexend', size = 0.06, titleFont = 'Righteous' } = {}) {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = NAVY; c.lineWidth = Math.max(3, w * 0.008); c.strokeRect(2, 2, w - 4, h - 4);
  const tall = () => { // how far down the words would reach at this size
    let to = h * 0.06;
    c.font = `400 ${Math.round(w * size * 1.35)}px ${titleFont}, sans-serif`;
    if (title) to += (wrapLines(c, title, w * 0.88).length * 1.5 + 0.3) * w * size;
    c.font = `500 ${Math.round(w * size)}px ${font}, sans-serif`;
    for (const para of lines) to += (wrapLines(c, para, w * 0.88).length * 1.3 + 0.5) * w * size;
    return to - w * size * 0.7;
  };
  while (size > 0.02 && tall() > h * 0.96) size *= 0.96;
  let y = h * 0.06;
  if (title) {
    c.fillStyle = accent; c.font = `400 ${Math.round(w * size * 1.35)}px ${titleFont}, sans-serif`; c.textBaseline = 'top';
    for (const l of wrapLines(c, title, w * 0.88)) { c.fillText(l, w * 0.06, y); y += w * size * 1.5; }
    y += w * size * 0.3;
  }
  c.fillStyle = fg; c.font = `500 ${Math.round(w * size)}px ${font}, sans-serif`; c.textBaseline = 'top';
  for (const para of lines) {
    for (const l of wrapLines(c, para, w * 0.88)) { c.fillText(l, w * 0.06, y); y += w * size * 1.3; }
    y += w * size * 0.5;
  }
}
// Boomerang-print privacy curtains
export function drawCurtain(c, w, h) {
  c.fillStyle = '#eef6f0'; c.fillRect(0, 0, w, h);
  const r = rng(11);
  const cols = [SEA, CORAL, BUTTER];
  for (let k = 0; k < 34; k++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI * 2, s = 14 + r() * 10;
    c.save(); c.translate(x, y); c.rotate(a);
    c.strokeStyle = cols[k % 3]; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.9, s, 0); c.stroke();
    c.restore();
  }
  c.fillStyle = 'rgba(0,0,0,0.05)';
  for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 6, h);
}
// The eye chart
export function drawEyeChart(c, w, h) {
  c.fillStyle = WHITE; c.fillRect(0, 0, w, h);
  c.strokeStyle = NAVY; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  const rows = ['E', 'F P', 'T O Z', 'L P E D', 'P E C F D', 'E D F C Z P', 'F E L O P Z D'];
  const feet = [200, 100, 70, 50, 40, 30, 20];
  let y = h * 0.05;
  rows.forEach((row, i) => {
    const size = h * (0.185 - i * 0.024);
    c.font = `700 ${Math.round(size)}px Lexend, sans-serif`;
    c.fillStyle = NAVY; c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillText(row, w / 2, y);
    c.font = `500 ${Math.round(h * 0.022)}px Lexend, sans-serif`; c.fillStyle = RED; c.textAlign = 'left';
    c.fillText(`20/${feet[i]}`, w * 0.05, y + size * 0.3);
    y += size * 1.12;
  });
  c.textAlign = 'left';
}
// An X-ray film: up to three of Lucy's patients, ghostly soft outlines with what's inside them
// drawn bright. toys: ids in slot order
export function drawFilm(c, w, h, { toys = [], blank = false } = {}) {
  c.fillStyle = '#0b1418'; c.fillRect(0, 0, w, h);
  if (blank) { // no film clipped up: the empty milky panel, switched low
    const g = c.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.6); g.addColorStop(0, '#8fa6ab'); g.addColorStop(1, '#5d7278'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(20,40,50,0.35)'; c.lineWidth = 3; for (const x of [1 / 3, 2 / 3]) { c.beginPath(); c.moveTo(w * x, 0); c.lineTo(w * x, h); c.stroke(); }
    c.fillStyle = '#39494e'; for (const x of [1, 3, 5]) c.fillRect(w * x / 6 - 26, 0, 52, 20); c.fillStyle = 'rgba(20,35,45,0.75)'; c.font = `600 ${Math.round(h * 0.075)}px Oswald, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NO FILM', w / 2, h * 0.5); c.textAlign = 'left'; return;
  }
  const cw = w / 3;
  toys.forEach((toy, i) => {
    if (!toy) return;
    const cx = cw * i + cw / 2, cy = h * 0.52;
    c.save();
    c.fillStyle = 'rgba(160,200,220,0.18)'; c.strokeStyle = 'rgba(200,230,240,0.35)'; c.lineWidth = 3;
    const blob = (x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.stroke(); };
    // the soft body
    if (toy === 'giraffe') { blob(cx, cy + 40, 50, 60); blob(cx + 10, cy - 70, 16, 70); blob(cx + 20, cy - 140, 26, 18); }
    else if (toy === 'duck') { blob(cx, cy + 30, 70, 55); blob(cx - 40, cy - 40, 34, 32); blob(cx - 78, cy - 36, 20, 8); }
    else if (toy === 'elephant') { blob(cx, cy + 20, 75, 62); blob(cx - 60, cy - 40, 42, 40); blob(cx - 92, cy + 10, 12, 46); blob(cx - 30, cy - 60, 30, 34); }
    else if (toy === 'rabbit') { blob(cx, cy + 30, 58, 64); blob(cx, cy - 50, 38, 34); blob(cx - 16, cy - 110, 10, 36); blob(cx + 16, cy - 110, 10, 36); }
    else if (toy === 'monkey') { blob(cx, cy + 30, 52, 62); blob(cx, cy - 50, 40, 36); blob(cx - 44, cy - 52, 14, 14); blob(cx + 44, cy - 52, 14, 14); c.beginPath(); c.moveTo(cx + 40, cy + 70); c.quadraticCurveTo(cx + 90, cy + 90, cx + 70, cy + 10); c.stroke(); }
    else { blob(cx, cy + 30, 62, 66); blob(cx, cy - 52, 42, 38); blob(cx - 34, cy - 84, 14, 14); blob(cx + 34, cy - 84, 14, 14); }
    // what's inside, bright white
    c.fillStyle = '#eef8ff'; c.strokeStyle = '#eef8ff'; c.lineWidth = 4;
    if (toy === 'bear') { rr(c, cx - 16, cy + 14, 32, 22, 6); c.fill(); c.beginPath(); c.arc(cx, cy + 25, 5, 0, Math.PI * 2); c.fillStyle = '#0b1418'; c.fill(); }
    else if (toy === 'giraffe') { c.beginPath(); for (let k = 0; k < 9; k++) { c.moveTo(cx - 8, cy - 120 + k * 14); c.lineTo(cx + 18, cy - 113 + k * 14); } c.stroke(); c.beginPath(); c.arc(cx, cy + 40, 12, 0, Math.PI * 2); c.fill(); }
    else if (toy === 'duck') { const r = rng(5); for (let k = 0; k < 40; k++) { c.beginPath(); c.ellipse(cx - 40 + r() * 80, cy + r() * 60, 4, 6, r() * 3, 0, Math.PI * 2); c.fill(); } }
    else if (toy === 'elephant') {
      // the key: a round bow, a shaft and teeth
      c.lineWidth = 6; c.beginPath(); c.arc(cx - 34, cy + 20, 14, 0, Math.PI * 2); c.stroke();
      c.fillRect(cx - 20, cy + 16, 60, 8); c.fillRect(cx + 26, cy + 24, 6, 12); c.fillRect(cx + 34, cy + 24, 6, 8);
    } else if (toy === 'monkey') { rr(c, cx - 22, cy + 8, 44, 30, 4); c.stroke(); c.beginPath(); for (let k = 0; k < 6; k++) { c.moveTo(cx - 16 + k * 6, cy + 14); c.lineTo(cx - 16 + k * 6, cy + 32); } c.stroke(); c.beginPath(); c.arc(cx + 30, cy + 22, 6, 0, Math.PI * 2); c.fill(); }
    else if (toy === 'rabbit') { c.beginPath(); c.arc(cx, cy + 30, 16, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(cx, cy + 30, 6, 0, Math.PI * 2); c.fill(); }
    c.restore();
    c.fillStyle = 'rgba(230,245,255,0.7)'; c.font = `600 ${Math.round(h * 0.05)}px 'IBM Plex Mono', monospace`; c.textAlign = 'center';
    c.fillText(`${i + 1}`, cx, h * 0.93);
    c.textAlign = 'left';
  });
  c.fillStyle = 'rgba(230,245,255,0.55)'; c.font = `600 ${Math.round(h * 0.035)}px 'IBM Plex Mono', monospace`;
  c.fillText('JUNIPER HILL GEN. · ORBIT · L', 12, 10 + h * 0.035);
}
// The mercury column of a wall unit (only the one working the bulb sees it)
export function drawMercury(c, w, h, { value = 0, open = false } = {}) {
  c.fillStyle = '#e9ecee'; rr(c, 0, 0, w, h, 18); c.fill();
  c.strokeStyle = NAVY; c.lineWidth = 4; c.stroke();
  const top = h * 0.06, bot = h * 0.9, x = w * 0.5;
  const yOf = (v) => bot - ((bot - top) * v) / 260;
  c.font = `600 ${Math.round(w * 0.09)}px Oswald, sans-serif`; c.fillStyle = NAVY; c.textAlign = 'right'; c.textBaseline = 'middle';
  for (let v = 0; v <= 260; v += 2) {
    const y = yOf(v), big = v % 10 === 0;
    c.fillStyle = NAVY; c.fillRect(x + 22, y - 1, big ? 26 : (v % 2 === 0 ? 12 : 6), big ? 2.5 : 1.2);
    if (v % 20 === 0) c.fillText(String(v), x - 18, y);
  }
  c.fillStyle = '#fff'; rr(c, x - 8, top - 6, 16, bot - top + 14, 8); c.fill(); c.strokeStyle = '#9aa4a8'; c.lineWidth = 2; c.stroke();
  const y = yOf(Math.max(0, Math.min(260, value)));
  const g = c.createLinearGradient(x - 6, 0, x + 6, 0); g.addColorStop(0, '#8a9398'); g.addColorStop(0.5, '#f4f7f8'); g.addColorStop(1, '#7a8388');
  c.fillStyle = g; rr(c, x - 6, y, 12, bot - y + 4, 6); c.fill();
  c.textAlign = 'center'; c.fillStyle = open ? RED : DEEP; c.font = `600 ${Math.round(w * 0.08)}px Lexend, sans-serif`;
  c.fillText(open ? 'VALVE OPEN' : 'VALVE SHUT', w / 2, h * 0.96);
  c.fillText('mm Hg', w * 0.8, h * 0.025 + 8);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}
// Dr. Lindqvist's order, in a terrible slanted scrawl on a pharmacy slip
export function drawOrder(c, w, h, lines) {
  c.fillStyle = '#fffbe9'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(93,181,163,0.5)'; c.lineWidth = 1;
  for (let y = 70; y < h; y += 44) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = RED; c.font = `600 ${Math.round(w * 0.04)}px Oswald, sans-serif`; c.fillText('JUNIPER HILL GENERAL · PHYSICIAN\'S ORDER', 20, 40);
  c.fillStyle = '#1a2a6a'; c.font = `400 ${Math.round(w * 0.06)}px 'Patrick Hand', cursive`;
  const r = rng(13);
  lines.forEach((l, i) => {
    c.save(); c.translate(26 + r() * 10, 100 + i * 44); c.rotate(-0.05 + r() * 0.04); c.transform(1, 0, -0.25, 1, 0, 0);
    c.fillText(l, 0, 0); c.restore();
  });
  c.strokeStyle = '#1a2a6a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(w * 0.55, h - 30); for (let k = 0; k < 10; k++) c.lineTo(w * 0.55 + k * 18, h - 30 - (k % 2) * 16); c.stroke();
}
// Harold's skin: warm coral-pink with branching blue and red vessels
export function drawHeartSkin(c, w, h) {
  c.fillStyle = '#e4645b'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
  // whatever crosses an edge of the picture comes back in on the other side
  const all = (draw) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { c.save(); c.translate(dx, dy); draw(); c.restore(); } };
  for (const [x, y, q, col] of [[0.2, 0.25, 0.34, '246,140,124'], [0.72, 0.7, 0.36, '244,130,116'], [0.7, 0.18, 0.3, '206,70,66'], [0.24, 0.78, 0.3, '204,68,66']]) all(() => { const g = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, q * w); g.addColorStop(0, `rgba(${col},0.55)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect((x - q) * w, y * h - q * w, q * w * 2, q * w * 2); });
  const r = rng(17);
  const vessel = (x, y, a, len, wid, col, depth) => {
    if (depth > 4 || wid < 1) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, mx = (x + x2) / 2 + (r() - 0.5) * 30, my = (y + y2) / 2 + (r() - 0.5) * 30;
    all(() => { c.strokeStyle = col; c.lineWidth = wid; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, x2, y2); c.stroke(); });
    vessel(x2, y2, a - 0.5 + r() * 0.2, len * 0.7, wid * 0.65, col, depth + 1);
    vessel(x2, y2, a + 0.4 + r() * 0.2, len * 0.6, wid * 0.6, col, depth + 1);
  };
  for (let k = 0; k < 4; k++) vessel(r() * w, 0, Math.PI / 2 + (r() - 0.5), 90, 10, k % 2 ? '#3d6fc0' : '#b0283a', 0);
  c.fillStyle = 'rgba(255,255,255,0.08)';
  for (let k = 0; k < 60; k++) { const x = r() * w, y = r() * h, q = 4 + r() * 10; all(() => { c.beginPath(); c.arc(x, y, q, 0, Math.PI * 2); c.fill(); }); }
}
// The Nightingale's front panel: rows of round lamps (lit ones glow), two tape reels drawn in
export function drawNightingale(c, w, h, { mode = 'lockout', t = 0 } = {}) {
  c.fillStyle = '#e8e4d8'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#c9d3d0'; c.fillRect(0, 0, w, h * 0.12);
  c.fillStyle = NAVY; c.font = `400 ${Math.round(h * 0.07)}px Righteous, sans-serif`; c.fillText('NIGHTINGALE 7', w * 0.04, h * 0.09);
  const r = rng(19 + t);
  for (let row = 0; row < 5; row++) for (let col = 0; col < 12; col++) {
    const x = w * 0.06 + col * w * 0.075, y = h * 0.2 + row * h * 0.07;
    const on = r() > 0.55;
    const color = mode === 'lockout' ? (on ? '#ff5a4a' : '#5a2a26') : (on ? (row % 2 ? '#7dffb0' : '#ffd56a') : '#3a4a40');
    c.fillStyle = color; c.beginPath(); c.arc(x, y, h * 0.022, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = mode === 'lockout' ? RED : DEEP;
  rr(c, w * 0.06, h * 0.58, w * 0.88, h * 0.1, 8); c.fill();
  c.fillStyle = '#fff'; c.font = `600 ${Math.round(h * 0.06)}px Oswald, sans-serif`; c.textAlign = 'center';
  c.fillText(mode === 'lockout' ? '*** LOCKOUT ***' : mode === 'round' ? 'ROUND REQUIRED' : 'WARD MODE', w / 2, h * 0.65);
  c.textAlign = 'left';
  // the reels
  for (const cx of [w * 0.28, w * 0.72]) {
    c.fillStyle = '#2a2a2a'; c.beginPath(); c.arc(cx, h * 0.84, h * 0.11, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#9aa4a8'; c.beginPath(); c.arc(cx, h * 0.84, h * 0.03, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#555'; c.lineWidth = 3;
    for (let k = 0; k < 3; k++) { const a = t * 0.8 + (k * Math.PI * 2) / 3; c.beginPath(); c.moveTo(cx, h * 0.84); c.lineTo(cx + Math.cos(a) * h * 0.09, h * 0.84 + Math.sin(a) * h * 0.09); c.stroke(); }
  }
}
// The waiting room TV's test pattern
export function drawTestPattern(c, w, h) {
  const bars = ['#f0f0f0', '#e8e060', '#60d8e0', '#60d060', '#d060d0', '#d06060', '#6060d0'];
  bars.forEach((b, i) => { c.fillStyle = b; c.fillRect((i * w) / bars.length, 0, w / bars.length + 1, h); });
  c.fillStyle = '#222'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.32, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#eee'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.28, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#222'; c.font = `700 ${Math.round(h * 0.1)}px Oswald, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('PLEASE', w / 2, h * 0.44); c.fillText('STAND BY', w / 2, h * 0.57);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}
// A bottle's label (a short line in two)
export function drawLabel(c, w, h, { text = '', color = '#fff' } = {}) {
  c.fillStyle = color; c.fillRect(0, 0, w, h);
  c.fillStyle = RED; c.fillRect(0, 0, w, h * 0.14);
  c.fillStyle = NAVY; c.font = `600 ${Math.round(h * 0.15)}px Oswald, sans-serif`; c.textBaseline = 'top';
  const lines = wrapLines(c, text.replaceAll(' · ', '\n'), w * 0.9);
  lines.slice(0, 5).forEach((l, i) => c.fillText(l, w * 0.05, h * 0.2 + i * h * 0.16));
}
// A starburst clock face (the hands are meshes)
export function drawClock(c, w, h) {
  c.fillStyle = WHITE; c.beginPath(); c.arc(w / 2, h / 2, w * 0.3, 0, Math.PI * 2); c.fill();
  c.strokeStyle = NAVY; c.lineWidth = 4; c.stroke();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    c.strokeStyle = k % 3 ? SEA : CORAL; c.lineWidth = k % 3 ? 5 : 8;
    c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * 0.33, h / 2 + Math.sin(a) * w * 0.33); c.lineTo(w / 2 + Math.cos(a) * w * (k % 3 ? 0.44 : 0.49), h / 2 + Math.sin(a) * w * (k % 3 ? 0.44 : 0.49)); c.stroke();
    c.fillStyle = NAVY; c.beginPath(); c.arc(w / 2 + Math.cos(a) * w * 0.25, h / 2 + Math.sin(a) * w * 0.25, 4, 0, Math.PI * 2); c.fill();
  }
}
// The lead-glass window's little warning sign, and the X-ray room's lamp
export function drawRadiation(c, w, h) {
  c.fillStyle = BUTTER; c.fillRect(0, 0, w, h);
  c.strokeStyle = NAVY; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  c.fillStyle = NAVY; c.font = `600 ${Math.round(h * 0.2)}px Oswald, sans-serif`; c.textAlign = 'center';
  c.fillText('X-RAY IN USE', w / 2, h * 0.38);
  c.font = `500 ${Math.round(Math.min(h * 0.13, w * 0.066))}px Lexend, sans-serif`;
  c.fillText('Staff behind the lead wall', w / 2, h * 0.62);
  c.fillText('when the lamp is lit', w / 2, h * 0.82);
  c.textAlign = 'left';
}
