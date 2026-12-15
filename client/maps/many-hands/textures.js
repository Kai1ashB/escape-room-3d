// Many Hands' pictures, drawn on canvases: sandstone, flagstones, the carved glyph band, Lumari
// hand numbers, the market frieze and the gate's lintel (baskets of fruit to count), the trade
// pictures on the council seats, the four rule pictures on the table's rim, the east wall's key to
// them, the basin marks, and Win's drawing from 1912.
export const SAND = '#d9b98a', SAND_D = '#a8865c', SAND_L = '#e9d3a8', INK = '#5c4630', MOSS = '#6f9a3c', MOSS_D = '#3f6b2a', TURQ = '#3fd0c4';
export const FRUIT = { mango: ['#f2a03a', '#e06a2a'], fig: ['#7a4a8a', '#5a2e6a'], lime: ['#9ccf4a', '#6fa02e'], plum: ['#b8435a', '#7f2a3e'], nut: ['#a8784a', '#6e4a2a'] };

// Seeded random, so pictures look the same for everyone
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function noise(c, w, h, amount = 20, seed = 7) {
  const r = rng(seed);
  const img = c.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * amount;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  c.putImageData(img, 0, 0);
}
export function moss(c, x, y, rad, r = Math.random) {
  for (let i = 0; i < 22; i++) {
    c.fillStyle = i % 3 ? MOSS : MOSS_D; c.globalAlpha = 0.5;
    c.beginPath(); c.arc(x + (r() - 0.5) * rad * 2, y + (r() - 0.5) * rad, rad * (0.15 + r() * 0.3), 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}
// A grainy sandstone surface with pits
export function drawStone(c, w, h, base = SAND, seed = 3) {
  const r = rng(seed);
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  noise(c, w, h, 24, seed);
  for (let i = 0; i < (w * h) / 900; i++) {
    c.fillStyle = `rgba(80,55,30,${0.06 + r() * 0.12})`;
    c.beginPath(); c.arc(r() * w, r() * h, 0.6 + r() * 2.2, 0, Math.PI * 2); c.fill();
  }
}
// Coursed blocks, with moss creeping up from the ground
export function drawAshlar(c, w, h, { courses = 6, mossy = true, seed = 5 } = {}) {
  const r = rng(seed);
  drawStone(c, w, h, SAND, seed);
  const ch = h / courses;
  for (let row = 0; row < courses; row++) {
    let x = (row % 2) * -60;
    while (x < w) {
      const bw = 110 + r() * 70;
      c.fillStyle = `rgba(${140 + r() * 50},${105 + r() * 40},${70 + r() * 25},0.28)`;
      c.fillRect(x, row * ch, bw, ch);
      c.strokeStyle = '#6a5236'; c.lineWidth = 4; c.strokeRect(x, row * ch, bw, ch);
      x += bw;
    }
  }
  if (mossy) {
    const g = c.createLinearGradient(0, h, 0, h * 0.6);
    g.addColorStop(0, 'rgba(70,110,40,0.6)'); g.addColorStop(1, 'rgba(70,110,40,0)');
    c.fillStyle = g; c.fillRect(0, h * 0.6, w, h * 0.4);
    for (let i = 0; i < 10; i++) moss(c, r() * w, h * (0.7 + r() * 0.3), 20, r);
  }
}
export function drawFlags(c, w, h, seed = 11) {
  const r = rng(seed);
  drawStone(c, w, h, '#cfae80', seed);
  const rows = 4;
  for (let row = 0; row < rows; row++) {
    const rh = h / rows;
    let x = -r() * 100;
    while (x < w) {
      const fw = 140 + r() * 120;
      c.fillStyle = `rgba(${150 + r() * 40},${115 + r() * 30},${75 + r() * 20},0.35)`;
      c.fillRect(x + 4, row * rh + 4, fw - 8, rh - 8);
      c.strokeStyle = '#6a5236'; c.lineWidth = 6; c.strokeRect(x, row * rh, fw, rh);
      if (r() < 0.4) moss(c, x + fw * r(), row * rh + (r() < 0.5 ? 0 : rh), 20, r);
      x += fw;
    }
  }
}
export function drawGrass(c, w, h, seed = 13) {
  const r = rng(seed);
  c.fillStyle = '#7aa043'; c.fillRect(0, 0, w, h);
  noise(c, w, h, 26, seed);
  for (let i = 0; i < 900; i++) {
    c.strokeStyle = r() < 0.5 ? 'rgba(60,100,30,0.5)' : 'rgba(150,190,80,0.45)';
    c.lineWidth = 1.5;
    const x = r() * w, y = r() * h;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 6); c.stroke();
  }
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(160,120,70,0.25)'; c.beginPath(); c.arc(r() * w, r() * h, 4 + r() * 14, 0, Math.PI * 2); c.fill(); }
}
export function drawBark(c, w, h) {
  c.fillStyle = '#7a5a3a'; c.fillRect(0, 0, w, h); noise(c, w, h, 30, 17);
  const r = rng(17);
  for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(50,30,15,0.5)'; c.lineWidth = 2; const x = r() * w; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 3, h); c.stroke(); }
}
export function drawLeaf(c, w, h) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#5f9a34'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.24, h * 0.45, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#3f6b2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2, h * 0.1); c.lineTo(w / 2, h * 0.9); c.stroke();
}
export function drawTuft(c, w, h, seed = 19) {
  const r = rng(seed);
  c.clearRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    c.strokeStyle = i % 2 ? MOSS : '#8fbf4f'; c.lineWidth = 3; c.beginPath();
    const x = w / 2 + (r() - 0.5) * 70;
    c.moveTo(x, h); c.quadraticCurveTo(x + (r() - 0.5) * 30, h * 0.5, x + (r() - 0.5) * 60, h * (0.1 + r() * 0.4)); c.stroke();
  }
}
export function drawWater(c, w, h, t = 0) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5fc8c0'); g.addColorStop(1, '#3a9fae');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(23);
  for (let i = 0; i < 60; i++) {
    c.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.25})`; c.lineWidth = 2;
    const x = r() * w, y = (r() * h + t * 30) % h, len = 10 + r() * 30;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len / 2, y - 3, x + len, y); c.stroke();
  }
}
export function drawSky(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#3f97e6'); g.addColorStop(0.5, '#8fcdf6'); g.addColorStop(1, '#e9e2c8');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}

// The glyph band (spirals, step frets, suns, peaks), with a turquoise dot in each
export function glyphBand(c, x0, y0, w, h, lw = 5) {
  c.save(); c.translate(x0, y0); c.strokeStyle = INK; c.lineWidth = lw; c.lineCap = 'round';
  const cell = h;
  for (let i = 0; i * cell < w; i++) {
    const cx = i * cell + cell / 2, cy = h / 2, r = cell * 0.32, kind = i % 4;
    c.beginPath();
    if (kind === 0) { for (let a = 0; a < Math.PI * 5; a += 0.2) { const rr = (a / (Math.PI * 5)) * r; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } }
    else if (kind === 1) { c.moveTo(cx - r, cy + r); c.lineTo(cx - r, cy - r); c.lineTo(cx + r * 0.3, cy - r); c.lineTo(cx + r * 0.3, cy + r * 0.2); c.lineTo(cx - r * 0.3, cy + r * 0.2); c.moveTo(cx + r, cy - r); c.lineTo(cx + r, cy + r); }
    else if (kind === 2) { c.arc(cx, cy, r * 0.45, 0, Math.PI * 2); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; c.moveTo(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }
    else { c.moveTo(cx - r, cy + r); c.lineTo(cx, cy - r); c.lineTo(cx + r, cy + r); c.closePath(); }
    c.stroke();
    c.fillStyle = TURQ; c.globalAlpha = 0.6; c.beginPath(); c.arc(cx, cy, Math.max(2, lw * 0.8), 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  }
  c.restore();
}
// The ruins' wall: ashlar with a carved frieze band near the top
export function drawWall(c, w, h, seed = 5) {
  drawAshlar(c, w, h, { seed });
  c.fillStyle = '#e3c89c'; c.fillRect(0, h * 0.12, w, h * 0.14);
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(-4, h * 0.12, w + 8, h * 0.14);
  glyphBand(c, 0, h * 0.13, w, h * 0.12);
}

// ---------- Lumari hand numbers ----------
// One hand: a palm with n of its four fingers raised (the thumb is always tucked in). A fist (0)
// shows four knuckles.
export function drawHand(c, x, y, s, n, { color = INK, fill = SAND_L, glow = false } = {}) {
  c.save(); c.translate(x, y); c.lineWidth = Math.max(2, s * 0.06); c.strokeStyle = color; c.fillStyle = fill; c.lineJoin = 'round';
  const pw = s * 0.62, ph = s * 0.5, px = -pw / 2, py = -ph / 2 + s * 0.18;
  const fw = pw / 4;
  // the fingers
  for (let k = 0; k < 4; k++) {
    const up = k < n;
    const fx = px + k * fw + fw * 0.12, fh = up ? s * (0.42 + (k === 1 || k === 2 ? 0.06 : 0)) : s * 0.1;
    c.beginPath();
    c.roundRect(fx, py - fh + 2, fw * 0.76, fh + 4, fw * 0.38);
    c.fill(); c.stroke();
  }
  // the palm and the tucked thumb
  c.beginPath(); c.roundRect(px, py, pw, ph, s * 0.1); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(px + pw * 0.28, py + ph * 0.55, pw * 0.22, ph * 0.18, -0.3, 0, Math.PI * 2); c.stroke();
  if (glow) { c.fillStyle = TURQ; c.beginPath(); c.arc(0, py + ph * 0.5, s * 0.05, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
// A number in hands: one hand under 5, else two stacked (the top counts fives)
export function drawNumber(c, x, y, s, n, opts) {
  if (n < 5) return drawHand(c, x, y, s, n, opts);
  drawHand(c, x, y - s * 0.52, s, Math.floor(n / 5), opts);
  drawHand(c, x, y + s * 0.52, s, n % 5, opts);
}

// ---------- Baskets of fruit ----------
// n fruit in neat rows on top of a woven basket, so they can be counted
export function drawBasket(c, x, y, s, n, kind = 'mango') {
  const [col, dark] = FRUIT[kind];
  c.save(); c.translate(x, y);
  const bw = s, bh = s * 0.42;
  // fruit, in rows of up to 7, bottom row widest
  const per = 6, r = s * 0.065;
  const rows = [];
  let left = n;
  while (left > 0) { const k = Math.min(per - rows.length % 2, left); rows.push(k); left -= k; }
  rows.forEach((k, ri) => {
    for (let i = 0; i < k; i++) {
      const fx = (i - (k - 1) / 2) * r * 2.35, fy = -ri * r * 1.95 - r * 0.6;
      c.fillStyle = col; c.strokeStyle = dark; c.lineWidth = Math.max(1.5, s * 0.012);
      c.beginPath(); c.ellipse(fx, fy, r, r * 0.92, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(fx - r * 0.35, fy - r * 0.35, r * 0.25, 0, Math.PI * 2); c.fill();
    }
  });
  // the basket
  c.fillStyle = '#b8874a'; c.strokeStyle = INK; c.lineWidth = Math.max(2, s * 0.02);
  c.beginPath(); c.moveTo(-bw / 2, 0); c.lineTo(bw / 2, 0); c.lineTo(bw * 0.38, bh); c.lineTo(-bw * 0.38, bh); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(92,70,48,0.6)'; c.lineWidth = Math.max(1, s * 0.01);
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-bw / 2 + (bw * 0.12 * i) / 4, (bh * i) / 4); c.lineTo(bw / 2 - (bw * 0.12 * i) / 4, (bh * i) / 4); c.stroke(); }
  for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo((i * bw) / 10, 0); c.lineTo((i * bw * 0.76) / 10, bh); c.stroke(); }
  c.restore();
}
const KINDS_ORDER = ['mango', 'fig', 'lime', 'plum', 'nut'];
// The courtyard's market frieze: each basket with its count carved beside it
export function drawMarket(c, w, h, counts) {
  drawStone(c, w, h, '#d4b285', 31);
  c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
  glyphBand(c, 20, 18, w - 40, 34, 3);
  const cell = (w - 40) / counts.length;
  counts.forEach((n, i) => {
    const cx = 20 + cell * (i + 0.5);
    drawBasket(c, cx - cell * 0.12, h * 0.62, cell * 0.62, n, KINDS_ORDER[i % KINDS_ORDER.length]);
    drawNumber(c, cx + cell * 0.32, h * 0.55, cell * 0.22, n, { glow: true });
  });
  moss(c, 40, h - 20, 24, rng(3)); moss(c, w - 60, h - 26, 20, rng(4));
}
// The gate's lintel: three baskets, no numbers
export function drawLintel(c, w, h, counts) {
  drawStone(c, w, h, '#d4b285', 37);
  c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
  const cell = (w - 40) / counts.length;
  counts.forEach((n, i) => drawBasket(c, 20 + cell * (i + 0.5), h * 0.7, cell * 0.72, n, ['mango', 'plum', 'lime'][i]));
  glyphBand(c, 20, h - 46, w - 40, 30, 3);
}
// The gate's dial plate: three pairs of carved hand stones (drawn for the 3D gate)
export function drawDialPlate(c, w, h) {
  drawStone(c, w, h, '#cdab7e', 41);
  c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(8, 8, w - 16, h - 16);
  for (let i = 0; i < 3; i++) {
    const x = w * (0.2 + i * 0.3);
    drawHand(c, x, h * 0.32, h * 0.3, 0); drawHand(c, x, h * 0.7, h * 0.3, 0);
  }
}

// ---------- The council: trades, rules and the east wall's key ----------
export const TRADE_PICTURES = {
  weaver: 'a loom', cook: 'a pot over a fire', drummer: 'a drum', farmer: 'a sprouting seed', builder: 'a wall of blocks',
  healer: 'a leaf', fisher: 'a fish', child: 'a small figure', potter: 'a pot on a wheel', storyteller: 'a mouth with three lines coming out',
};
export function drawTrade(c, x, y, s, trade, color = INK) {
  c.save(); c.translate(x, y); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = Math.max(2, s * 0.07); c.lineCap = 'round'; c.lineJoin = 'round';
  const r = s / 2;
  c.beginPath();
  switch (trade) {
    case 'weaver': c.strokeRect(-r * 0.7, -r * 0.8, r * 1.4, r * 1.6); for (let i = -2; i <= 2; i++) { c.moveTo(i * r * 0.25, -r * 0.8); c.lineTo(i * r * 0.25, r * 0.8); } c.moveTo(-r * 0.7, 0); c.lineTo(r * 0.7, 0); break;
    case 'cook': c.arc(0, -r * 0.1, r * 0.55, 0, Math.PI); c.moveTo(-r * 0.6, -r * 0.1); c.lineTo(r * 0.6, -r * 0.1); for (const dx of [-0.3, 0, 0.3]) { c.moveTo(dx * r, r * 0.95); c.quadraticCurveTo(dx * r + r * 0.15, r * 0.7, dx * r, r * 0.55); } c.moveTo(-r * 0.2, -r * 0.4); c.quadraticCurveTo(-r * 0.05, -r * 0.6, -r * 0.2, -r * 0.85); break;
    case 'drummer': c.ellipse(0, -r * 0.5, r * 0.55, r * 0.2, 0, 0, Math.PI * 2); c.moveTo(-r * 0.55, -r * 0.5); c.lineTo(-r * 0.45, r * 0.7); c.lineTo(r * 0.45, r * 0.7); c.lineTo(r * 0.55, -r * 0.5); c.moveTo(-r * 0.5, -r * 0.3); c.lineTo(r * 0.5, r * 0.5); c.moveTo(r * 0.5, -r * 0.3); c.lineTo(-r * 0.5, r * 0.5); break;
    case 'farmer': c.moveTo(-r * 0.7, r * 0.6); c.lineTo(r * 0.7, r * 0.6); c.moveTo(0, r * 0.6); c.lineTo(0, -r * 0.3); c.moveTo(0, -r * 0.1); c.quadraticCurveTo(-r * 0.6, -r * 0.2, -r * 0.55, -r * 0.7); c.quadraticCurveTo(-r * 0.15, -r * 0.6, 0, -r * 0.1); c.moveTo(0, -r * 0.3); c.quadraticCurveTo(r * 0.6, -r * 0.4, r * 0.55, -r * 0.9); c.quadraticCurveTo(r * 0.15, -r * 0.8, 0, -r * 0.3); break;
    case 'builder': for (let row = 0; row < 3; row++) for (let k = 0; k < 3 - (row % 2); k++) { const bx = -r * 0.75 + (row % 2) * r * 0.25 + k * r * 0.5; c.rect(bx, r * 0.45 - row * r * 0.45, r * 0.48, r * 0.42); } break;
    case 'healer': c.moveTo(0, r * 0.85); c.quadraticCurveTo(-r * 0.85, 0, 0, -r * 0.85); c.quadraticCurveTo(r * 0.85, 0, 0, r * 0.85); c.moveTo(0, r * 0.85); c.lineTo(0, -r * 0.6); for (const k of [-0.3, 0, 0.3]) { c.moveTo(0, k * r); c.lineTo(-r * 0.3, k * r - r * 0.25); c.moveTo(0, k * r); c.lineTo(r * 0.3, k * r - r * 0.25); } break;
    case 'fisher': c.moveTo(-r * 0.7, 0); c.quadraticCurveTo(0, -r * 0.7, r * 0.45, 0); c.quadraticCurveTo(0, r * 0.7, -r * 0.7, 0); c.moveTo(r * 0.45, 0); c.lineTo(r * 0.85, -r * 0.35); c.lineTo(r * 0.85, r * 0.35); c.closePath(); c.moveTo(-r * 0.35, -r * 0.08); c.arc(-r * 0.4, -r * 0.08, r * 0.05, 0, Math.PI * 2); break;
    case 'child': c.arc(0, -r * 0.45, r * 0.22, 0, Math.PI * 2); c.moveTo(0, -r * 0.22); c.lineTo(0, r * 0.35); c.moveTo(0, r * 0.35); c.lineTo(-r * 0.25, r * 0.8); c.moveTo(0, r * 0.35); c.lineTo(r * 0.25, r * 0.8); c.moveTo(-r * 0.45, -r * 0.2); c.lineTo(0, 0); c.lineTo(r * 0.45, -r * 0.2); break;
    case 'potter': c.moveTo(-r * 0.35, -r * 0.55); c.quadraticCurveTo(-r * 0.65, -r * 0.05, -r * 0.3, r * 0.3); c.lineTo(r * 0.3, r * 0.3); c.quadraticCurveTo(r * 0.65, -r * 0.05, r * 0.35, -r * 0.55); c.closePath(); c.moveTo(-r * 0.8, r * 0.45); c.lineTo(r * 0.8, r * 0.45); c.moveTo(0, r * 0.45); c.lineTo(0, r * 0.85); break;
    case 'storyteller': c.arc(-r * 0.3, 0, r * 0.35, -0.6, 0.6, true); c.moveTo(-r * 0.3 + Math.cos(0.6) * r * 0.35, Math.sin(0.6) * r * 0.35); c.lineTo(-r * 0.3, 0); c.lineTo(-r * 0.3 + Math.cos(0.6) * r * 0.35, -Math.sin(0.6) * r * 0.35); for (const a of [-0.45, 0, 0.45]) { c.moveTo(r * 0.2 + Math.cos(a) * r * 0.1, Math.sin(a) * r * 0.5); c.lineTo(r * 0.2 + Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.85); } break;
  }
  c.stroke();
  c.restore();
}
// The four rule symbols
export function drawSymbol(c, x, y, s, id, color = INK) {
  c.save(); c.translate(x, y); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = Math.max(2, s * 0.08); c.lineCap = 'round'; c.lineJoin = 'round';
  const r = s / 2;
  c.beginPath();
  if (id === 'arrow') { c.moveTo(-r * 0.8, 0); c.lineTo(r * 0.7, 0); c.moveTo(r * 0.35, -r * 0.35); c.lineTo(r * 0.8, 0); c.lineTo(r * 0.35, r * 0.35); }
  else if (id === 'seesaw') { c.moveTo(-r * 0.9, -r * 0.35); c.lineTo(r * 0.9, r * 0.35); c.moveTo(-r * 0.25, r * 0.65); c.lineTo(0, 0); c.lineTo(r * 0.25, r * 0.65); c.closePath(); }
  else if (id === 'crossed') { c.moveTo(-r * 0.75, -r * 0.55); c.quadraticCurveTo(0, r * 0.3, r * 0.75, r * 0.15); c.moveTo(r * 0.75, -r * 0.55); c.quadraticCurveTo(0, r * 0.3, -r * 0.75, r * 0.15); }
  else if (id === 'linked') { c.arc(-r * 0.32, 0, r * 0.4, 0, Math.PI * 2); c.moveTo(r * 0.72, 0); c.arc(r * 0.32, 0, r * 0.4, 0, Math.PI * 2); }
  c.stroke();
  c.restore();
}
// The table's top: the ten trades round the rim and the four rules in the middle
export function drawTableTop(c, w, h, trades, rules) {
  drawStone(c, w, h, '#d6b88a', 43);
  const cx = w / 2, cy = h / 2, R = w * 0.44;
  c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, R + 16, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R - 60, 0, Math.PI * 2); c.stroke();
  trades.forEach((t, k) => {
    const a = (k * Math.PI * 2) / trades.length; // seat k is at angle a from +z (toward the gate)
    // canvas: +y on the plane maps to -z when laid flat, so seat 0 (z+) is at the bottom
    drawTrade(c, cx + Math.sin(a) * (R - 26), cy + Math.cos(a) * (R - 26), 56, t);
  });
  rules.forEach((rule, i) => {
    const y = cy - 120 + i * 80;
    c.fillStyle = 'rgba(255,240,210,0.35)'; c.fillRect(cx - 150, y - 34, 300, 68);
    if (rule.b) { drawTrade(c, cx - 90, y, 52, rule.a); drawSymbol(c, cx, y, 58, rule.id, '#2f7f78'); drawTrade(c, cx + 90, y, 52, rule.b); }
    else {
      drawTrade(c, cx - 90, y, 52, rule.a); drawSymbol(c, cx, y, 58, rule.id, '#2f7f78');
      c.strokeStyle = INK; c.setLineDash([6, 6]); c.lineWidth = 3; c.beginPath(); c.arc(cx + 90, y, 22, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    }
  });
}
// The east wall's frieze: four little scenes, one for each symbol
export function drawKey(c, w, h) {
  drawStone(c, w, h, '#d4b285', 47);
  c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
  const cell = (w - 40) / 4;
  const person = (x, y, s, { up = false, sad = false, arms = 'down' } = {}) => {
    c.beginPath(); c.arc(x, y - s * 0.75, s * 0.2, 0, Math.PI * 2); c.moveTo(x, y - s * 0.55); c.lineTo(x, y - s * 0.05);
    c.moveTo(x, y - s * 0.05); c.lineTo(x - s * 0.2, y + s * 0.4); c.moveTo(x, y - s * 0.05); c.lineTo(x + s * 0.2, y + s * 0.4);
    if (arms === 'down') { c.moveTo(x - s * 0.3, y - s * 0.15); c.lineTo(x, y - s * 0.4); c.lineTo(x + s * 0.3, y - s * 0.15); }
    if (arms === 'up') { c.moveTo(x - s * 0.3, y - s * 0.75); c.lineTo(x, y - s * 0.4); c.lineTo(x + s * 0.3, y - s * 0.75); }
    if (arms === 'folded') { c.moveTo(x - s * 0.22, y - s * 0.35); c.lineTo(x + s * 0.22, y - s * 0.25); c.moveTo(x + s * 0.22, y - s * 0.35); c.lineTo(x - s * 0.22, y - s * 0.25); }
    if (arms === 'out') { c.moveTo(x - s * 0.42, y - s * 0.32); c.lineTo(x + s * 0.42, y - s * 0.32); }
    c.stroke();
    if (sad) { c.beginPath(); c.arc(x, y - s * 0.66, s * 0.08, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    if (up) { /* nothing more */ }
  };
  c.lineWidth = 4; c.strokeStyle = INK; c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const x0 = 20 + i * cell, mx = x0 + cell / 2, by = h * 0.78;
    const id = ['seesaw', 'arrow', 'crossed', 'linked'][i];
    drawSymbol(c, mx, h * 0.2, 60, id, '#2f7f78');
    c.strokeStyle = INK; c.lineWidth = 4;
    if (id === 'seesaw') {
      c.beginPath(); c.moveTo(mx - cell * 0.38, by - 70); c.lineTo(mx + cell * 0.38, by - 10); c.moveTo(mx - 14, by + 10); c.lineTo(mx, by - 40); c.lineTo(mx + 14, by + 10); c.stroke();
      person(mx - cell * 0.32, by - 100, 60, { arms: 'up' }); person(mx + cell * 0.32, by - 40, 60);
    } else if (id === 'arrow') {
      // a mother duck and her duckling following
      const duck = (x, y, s) => { c.beginPath(); c.ellipse(x, y, s, s * 0.6, 0, 0, Math.PI * 2); c.moveTo(x + s * 1.2, y - s * 0.8); c.arc(x + s * 0.8, y - s * 0.8, s * 0.4, 0, Math.PI * 2); c.moveTo(x + s * 1.2, y - s * 0.8); c.lineTo(x + s * 1.6, y - s * 0.7); c.stroke(); };
      duck(mx + 30, by - 30, 34); duck(mx - 60, by - 14, 16);
      c.setLineDash([4, 8]); c.beginPath(); c.moveTo(mx - 110, by + 20); c.lineTo(mx + 70, by + 20); c.stroke(); c.setLineDash([]);
    } else if (id === 'crossed') {
      person(mx - 40, by - 30, 70, { arms: 'folded' }); person(mx + 40, by - 30, 70, { arms: 'folded' });
      c.beginPath(); c.moveTo(mx, by - 110); c.lineTo(mx, by + 20); c.stroke();
    } else {
      for (let k = 0; k < 4; k++) person(mx - 90 + k * 50, by - 30, 50, { arms: k === 2 ? 'down' : 'out', sad: k === 2 });
      c.setLineDash([6, 6]); c.beginPath(); c.arc(mx + 60, by - 40, 20, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    }
  }
}
// A basin's mark: a carved number in hands, and a little jar
export function drawMark(c, w, h, n) {
  drawStone(c, w, h, '#cdab7e', 53 + n);
  c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12);
  drawNumber(c, w * 0.4, h * 0.5, h * 0.36, n, { glow: true });
  c.fillStyle = '#b5603a'; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.ellipse(w * 0.78, h * 0.55, w * 0.08, h * 0.16, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillRect(w * 0.74, h * 0.34, w * 0.08, h * 0.08);
}

// Win's drawing, 1912: her family in front of the Hall, with crayon sunshine
export function drawWinPicture(c, w, h) {
  c.fillStyle = '#f6efdc'; c.fillRect(0, 0, w, h); noise(c, w, h, 10, 61);
  c.lineWidth = 5; c.lineCap = 'round';
  c.strokeStyle = '#f2b632'; c.beginPath(); c.arc(w * 0.85, h * 0.15, 40, 0, Math.PI * 2); c.stroke();
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; c.beginPath(); c.moveTo(w * 0.85 + Math.cos(a) * 52, h * 0.15 + Math.sin(a) * 52); c.lineTo(w * 0.85 + Math.cos(a) * 72, h * 0.15 + Math.sin(a) * 72); c.stroke(); }
  c.strokeStyle = '#c0884a'; c.strokeRect(w * 0.15, h * 0.3, w * 0.5, h * 0.45);
  for (let i = 0; i < 6; i++) drawHand(c, w * 0.2 + i * w * 0.08, h * 0.4, 30, (i % 4) + 1, { color: '#c0884a', fill: 'rgba(0,0,0,0)' });
  const fig = (x, s, col) => { c.strokeStyle = col; c.beginPath(); c.arc(x, h * 0.8 - s, s * 0.25, 0, Math.PI * 2); c.moveTo(x, h * 0.8 - s * 0.75); c.lineTo(x, h * 0.8 - s * 0.2); c.lineTo(x - s * 0.2, h * 0.8 + s * 0.2); c.moveTo(x, h * 0.8 - s * 0.2); c.lineTo(x + s * 0.2, h * 0.8 + s * 0.2); c.moveTo(x - s * 0.3, h * 0.8 - s * 0.55); c.lineTo(x + s * 0.3, h * 0.8 - s * 0.55); c.stroke(); };
  fig(w * 0.72, 120, '#3d6fb8'); fig(w * 0.82, 110, '#c8552f'); fig(w * 0.9, 70, '#d64a8a');
  c.strokeStyle = '#6a3a1a'; c.beginPath(); c.arc(w * 0.93, h * 0.6, 14, 0, Math.PI * 2); c.stroke(); // a monkey, probably
  c.fillStyle = '#3d6fb8'; c.font = '700 34px Marcellus, serif'; c.fillText('ME, MOTHER, FATHER', 30, h - 24);
}
