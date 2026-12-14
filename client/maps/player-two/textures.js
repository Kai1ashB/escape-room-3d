// Player Two's pictures, all drawn in code as pixel art: tiny canvases sampled with nearest
// filtering (design/style-explore/looks/pixel.js), plus the screens that show the room state
// (STARFALL, MAXINE, the security monitor), which the close-up panels draw too.
import * as THREE from 'three';
import {
  SPRITE_P1, CABINETS, HIGH_SCORES, PILOTS, CORE, FIELD, HEARTS, DISKS, diskById, CLAW_COLS, CLAW_ROWS,
} from './data.js';

export const PAL = { navy: '#1b1e34', panel: '#2b2d42', cream: '#fdf0d5', teal: '#5cf2d6', coral: '#ff6b6b', yellow: '#ffd23f', violet: '#7b5cff', green: '#7dffb0', crt: '#0b1a16' };
export const FONT = '"Press Start 2P", monospace';

// A canvas texture with hard pixel edges; texture.userData.redraw(...args) draws it again
export function pixelTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const g = c.getContext('2d');
  const redraw = (...args) => { g.imageSmoothingEnabled = false; draw(g, w, h, ...args); tex.needsUpdate = true; };
  redraw();
  tex.userData.redraw = redraw;
  tex.userData.canvas = c;
  return tex;
}
// Text needs the pixel font: draw again once it has loaded
export function fontTexture(w, h, draw) {
  const tex = pixelTexture(w, h, draw);
  document.fonts?.load(`8px ${FONT}`).then(() => tex.userData.redraw()).catch(() => {});
  return tex;
}
// Repeating textures get mipmaps (still hard-edged up close) so far-off tiles don't shimmer
export const tiled = (tex, rx, ry) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry);
  tex.generateMipmaps = true; tex.minFilter = THREE.NearestMipmapLinearFilter; tex.needsUpdate = true;
  return tex;
};

// Pixel art from rows of characters and a palette (missing characters stay transparent)
export function paintRows(g, rows, palette, x0 = 0, y0 = 0, s = 1) {
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!palette[ch]) return;
    g.fillStyle = palette[ch];
    g.fillRect(x0 + x * s, y0 + y * s, s, s);
  }));
}
export const rowsTexture = (rows, palette) => pixelTexture(rows[0].length, rows.length, (g) => paintRows(g, rows, palette));

// Pixel lettering; steps down in whole font-grid sizes when it wouldn't fit across the canvas
function text(g, str, x, y, size, color, align = 'left') {
  g.font = `${size}px ${FONT}`;
  const W = g.canvas?.width ?? Infinity;
  const room = align === 'center' ? 2 * Math.min(x, W - x) - 2 : align === 'right' ? x - 1 : W - x - 1;
  while (size > 8 && g.measureText(str).width > room) {
    size -= 4;
    g.font = `${size}px ${FONT}`;
  }
  g.textAlign = align;
  g.textBaseline = 'top';
  g.fillStyle = color;
  g.fillText(str, x, y);
}

// ---------- Surfaces ----------
export const textures = {
  carpet: () => tiled(rowsTexture([
    'aaaaaaaaaaaaaaaa', 'aaaabaaaaaaaaaaa', 'aaabcbaaaaaaaada', 'aaaabaaaaaaaadad', 'aaaaaaaaaaaaaada', 'aaaaaaaaaaaaaaaa', 'aaaaaaaeeaaaaaaa', 'aaaaaaaeeaaaaaaa',
    'aaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaa', 'aadaaaaaaaaaaaaa', 'adadaaaaaaabaaaa', 'aadaaaaaaabcbaaa', 'aaaaaaaaaaabaaaa', 'aaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaa',
  ], { a: '#22264a', b: '#ff6b6b', c: '#ffd23f', d: '#5cf2d6', e: '#7b5cff' }), 6, 5),
  checker: () => tiled(rowsTexture([
    'aaaabbbb', 'acaabbbb', 'aaaabbbb', 'aaaabbbb', 'bbbbaaaa', 'bbbbacaa', 'bbbbaaaa', 'bbbbaaaa',
  ], { a: '#36456e', b: '#2c3859', c: '#4d5f91' }), 5, 4),
  wall: () => tiled(rowsTexture([
    'dddddddddddddddd', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'abbbbbbbabbbbbbb', 'aaaaaaaaaaaaaaaa',
    'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'bbbbabbbbbbbabbb', 'aaaaaaaaaaaaaaaa',
  ], { a: '#5560c4', b: '#6c7ae0', d: '#8390f0' }), 1, 1),
  dark: () => tiled(rowsTexture([
    'aaaaaaab', 'aaaaaaab', 'aaaaaaab', 'bbbbbbbb', 'aaabaaaa', 'aaabaaaa', 'aaabaaaa', 'bbbbbbbb',
  ], { a: '#0d0f1c', b: '#151832' }), 6, 6),
  wood: () => tiled(rowsTexture(['aaaaaaaa', 'abaaaaab', 'aaaaaaaa', 'bbbbbbbb', 'aaaaaaaa', 'aaabaaaa', 'aaaaaaaa', 'bbbbbbbb'], { a: '#c97b49', b: '#a35f35' }), 2, 1),
  metal: () => tiled(rowsTexture(['aaaaaaab', 'acaaaaab', 'aaaaaaab', 'bbbbbbbb'], { a: '#8d99ae', b: '#6b7590', c: '#b8c2d6' }), 2, 2),
  rack: () => rowsTexture([
    'aaaaaaaa', 'abbbbbba', 'abgbrbba', 'abbbbbba', 'aaaaaaaa', 'abbbbbba', 'abbgbbba', 'abbbbbba', 'aaaaaaaa', 'abbbbbba', 'abrbbgba', 'abbbbbba', 'aaaaaaaa',
  ], { a: '#0a0b14', b: '#14172a', g: '#1f6b3c', r: '#6b1f2a' }),
  // Drop-ceiling tiles (the arcade's is the lab's floor from below)
  ceiling: () => tiled(rowsTexture([
    'abbbbbbbabbbbbbb', 'bcccccccbccccccc', 'bcccdcccbccccccc', 'bcccccccbcccccdc', 'bccccccdbccccccc', 'bcdcccccbccccccc', 'bcccccccbccdcccc', 'bcccccccbccccccc',
  ], { a: '#3d4372', b: '#4a5188', c: '#646cab', d: '#565d99' }), 10, 8),
  shutter: () => tiled(rowsTexture(['aaaaaaaa', 'aaaaaaaa', 'bbbbbbbb', 'cccccccc'], { a: '#8d99ae', b: '#6b7590', c: '#4a5068' }), 3, 10),
};

// ---------- STARFALL's side art: Player One's ship, and where Player Two's sticker was ----------
export function drawSideArt(g, w, h) {
  g.fillStyle = PAL.navy; g.fillRect(0, 0, w, h);
  // stars
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 5 ? '#4d5f91' : PAL.cream; g.fillRect((i * 37) % w, (i * 53) % h, 2, 2); }
  text(g, 'STARFALL', w / 2, 6, 16, PAL.yellow, 'center');
  text(g, 'PLAYER ONE', w / 2, 30, 8, PAL.coral, 'center');
  // Player One's ship, big, nose to the right
  const s = 10, x0 = (w - 8 * s) / 2, y0 = 46;
  paintRows(g, SPRITE_P1, { '#': PAL.coral }, x0, y0, s);
  g.strokeStyle = PAL.cream; g.lineWidth = 2; g.strokeRect(x0 - 3, y0 - 3, 8 * s + 6, 8 * s + 6);
  // The peeled-off Player Two sticker: just glue marks and a torn corner
  g.fillStyle = '#2b2d42'; g.fillRect(14, h - 60, w - 28, 48);
  g.fillStyle = '#3b3f72';
  for (let i = 0; i < 9; i++) g.fillRect(20 + i * 13, h - 54 + (i % 3) * 12, 8, 4);
  g.fillStyle = PAL.violet; g.beginPath(); g.moveTo(w - 14, h - 60); g.lineTo(w - 40, h - 60); g.lineTo(w - 14, h - 34); g.fill();
  text(g, 'PLAYER TWO', w / 2, h - 72, 8, '#6b6e94', 'center');
}

// ---------- Marquees, plaques, signs ----------
export function marqueeTexture(cab) {
  return fontTexture(128, 32, (g, w, h) => {
    g.fillStyle = cab.color; g.fillRect(0, 0, w, h);
    g.fillStyle = PAL.navy; g.fillRect(3, 3, w - 6, h - 6);
    const words = cab.name.split(' ');
    words.forEach((word, i) => text(g, word, w / 2, 6 + i * 11, 8, cab.color, 'center'));
  });
}
export function plaqueTexture(label, year) {
  return fontTexture(64, 24, (g, w, h) => {
    g.fillStyle = '#c9a24a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8a6a26'; g.fillRect(0, h - 2, w, 2); g.fillRect(w - 2, 0, 2, h);
    text(g, label, w / 2, 3, 8, '#3a2a10', 'center');
    text(g, String(year), w / 2, 13, 8, '#3a2a10', 'center');
  });
}
export function signTexture(lines, { w = 128, h = 32, bg = PAL.navy, fg = PAL.yellow, border = null, size = 8 } = {}) {
  return fontTexture(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); }
    const rows = [lines].flat();
    rows.forEach((row, i) => text(g, row, w / 2, h / 2 - (rows.length * (size + 3)) / 2 + i * (size + 3) + 1, size, fg, 'center'));
  });
}
// Each little cabinet shows its own game on its screen
export function cabinetScreen(cab, i) {
  return pixelTexture(32, 24, (g, w, h) => {
    g.fillStyle = '#05060c'; g.fillRect(0, 0, w, h);
    g.fillStyle = cab.color;
    for (let k = 0; k < 6; k++) g.fillRect((k * 11 + i * 5) % (w - 4), (k * 7 + i * 3) % (h - 4), 3, 3);
    g.fillStyle = PAL.cream; g.fillRect(w / 2 - 2, h - 6, 4, 3);
    g.fillStyle = '#4d5f91'; g.fillRect(0, h - 2, w, 2);
  });
}

// ---------- Screens that follow the room state ----------
// STARFALL's screen (128 × 96): lockdown, attract mode, high scores, Sector 8, credits
export function drawStarfall(g, w, h, p, t = 0) {
  g.fillStyle = '#05060c'; g.fillRect(0, 0, w, h);
  const mode = p?.starfall ?? 'lockdown';
  if (mode === 'lockdown') {
    text(g, 'LOCKDOWN', w / 2, 30, 8, PAL.coral, 'center');
    text(g, 'INSERT', w / 2, 50, 8, PAL.cream, 'center');
    text(g, 'PLAYER TWO', w / 2, 62, 8, PAL.cream, 'center');
    return;
  }
  if (mode === 'attract') {
    for (let i = 0; i < 30; i++) { g.fillStyle = i % 4 ? '#3b3f72' : PAL.cream; g.fillRect((i * 29 + Math.floor(t * 20)) % w, (i * 41) % h, 1, 1); }
    text(g, 'STARFALL', w / 2, 16, 12, PAL.yellow, 'center');
    paintRows(g, SPRITE_P1, { '#': PAL.coral }, 30, 40, 3);
    if (Math.floor(t * 2) % 2 === 0) text(g, 'INSERT TOKEN', w / 2, 76, 8, PAL.cream, 'center');
    return;
  }
  if (mode === 'scores') {
    g.fillStyle = PAL.crt; g.fillRect(0, 0, w, h);
    text(g, 'HIGH SCORES', w / 2, 4, 8, PAL.green, 'center');
    HIGH_SCORES.forEach(([who, score], i) => {
      text(g, `${String(i + 1).padStart(2, ' ')} ${who} ${String(score).padStart(6, '0')}`, 8, 16 + i * 8, 7, PAL.green);
    });
    return;
  }
  if (mode === 'sector8') { drawField(g, w, h, p); return; }
  // credits
  for (let i = 0; i < 40; i++) { g.fillStyle = [PAL.yellow, PAL.coral, PAL.teal, PAL.violet][i % 4]; g.fillRect((i * 31 + Math.floor(t * 9) * (i % 3)) % w, (i * 17 + Math.floor(t * 30)) % h, 2, 2); }
  text(g, 'SECTOR 8', w / 2, 14, 12, PAL.yellow, 'center');
  text(g, 'FOR DOT,', w / 2, 44, 8, PAL.cream, 'center');
  text(g, 'MY PLAYER TWO.', w / 2, 56, 8, PAL.cream, 'center');
  text(g, '- OZ', w / 2, 72, 8, PAL.teal, 'center');
}

// The Sector 8 asteroid field with the ship, for the cabinet screen and the panel
export function drawField(g, w, h, p) {
  g.fillStyle = '#05060c'; g.fillRect(0, 0, w, h);
  const cols = FIELD[0].length, rows = FIELD.length;
  const top = Math.round(h * 0.12);
  const s = Math.floor(Math.min(w / cols, (h - top) / rows));
  const x0 = Math.floor((w - s * cols) / 2), y0 = top + Math.floor((h - top - s * rows) / 2);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const ch = FIELD[y][x];
    const px = x0 + x * s, py = y0 + y * s;
    if (ch === '#') { g.fillStyle = '#8d6e5a'; g.fillRect(px + 1, py + 1, s - 2, s - 2); g.fillStyle = '#5e4638'; g.fillRect(px + s / 2, py + s / 2, s / 3, s / 3); }
    else if (ch === '*') { g.fillStyle = PAL.yellow; g.fillRect(px + s / 2 - s / 8, py + s / 4, s / 4, s / 2); g.fillRect(px + s / 4, py + s / 2 - s / 8, s / 2, s / 4); }
    else if (ch === '8') { g.fillStyle = PAL.teal; g.fillRect(px + 1, py + 1, s - 2, s - 2); g.fillStyle = '#05060c'; g.fillRect(px + s / 3, py + s / 5, s / 3, s / 5); g.fillRect(px + s / 3, py + (3 * s) / 5, s / 3, s / 5); }
    else if ((x * 7 + y * 13) % 5 === 0) { g.fillStyle = '#2c3157'; g.fillRect(px + s / 2, py + s / 2, 1, 1); }
  }
  const ship = p?.ship;
  if (ship) {
    const px = x0 + ship.x * s, py = y0 + ship.y * s;
    g.fillStyle = PAL.violet;
    g.fillRect(px + s / 5, py + s / 3, (3 * s) / 5, s / 3);
    g.fillRect(px + (2 * s) / 5, py + s / 6, s / 5, (2 * s) / 3);
    g.fillStyle = PAL.cream; g.fillRect(px + s / 2, py + s / 2 - 1, 2, 2);
  }
  // Hearts
  for (let i = 0; i < HEARTS; i++) {
    g.fillStyle = ship && i < ship.hearts ? PAL.coral : '#3b3f72';
    const hx = 4 + i * 9, hy = 3;
    g.fillRect(hx, hy + 1, 7, 3); g.fillRect(hx + 1, hy, 2, 1); g.fillRect(hx + 4, hy, 2, 1); g.fillRect(hx + 1, hy + 4, 5, 1); g.fillRect(hx + 2, hy + 5, 3, 1); g.fillRect(hx + 3, hy + 6, 1, 1);
  }
  text(g, 'SECTOR 8', w - 4, 3, Math.max(6, Math.floor(top * 0.6)), PAL.yellow, 'right');
}

// MAXINE's big screen (160 × 96): the sprite editor in Act 1, then her status
export function drawMaxine(g, w, h, p, t = 0) {
  g.fillStyle = PAL.crt; g.fillRect(0, 0, w, h);
  const line = (s, y, c = PAL.green) => text(g, s, 6, y, 7, c);
  if (!p || !p.tube) {
    line('MAXINE v8.8', 4);
    line('LOCKDOWN', 14, PAL.coral);
    line('DRAW PLAYER TWO:', 26);
    const s = 7, x0 = 52, y0 = 36;
    g.strokeStyle = '#1f5a3a'; g.lineWidth = 1;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const on = p?.sprite?.[y * 8 + x] === '1';
      g.fillStyle = on ? PAL.green : '#0f2a20';
      g.fillRect(x0 + x * s, y0 + y * s, s - 1, s - 1);
    }
    if (Math.floor(t * 2) % 2) g.fillRect(6, 88, 5, 2);
    return;
  }
  line('PLAYER TWO: OK', 4);
  line('TUBE: ONLINE', 14);
  if (p.lockdown) {
    line(p.switchPanel ? 'SWITCHES: READY' : 'SWITCHES: NO KEY', 24, p.switchPanel ? PAL.green : PAL.coral);
    line('LOCKDOWN', 40, PAL.coral);
    return;
  }
  line('LOCKDOWN LIFTED', 24, PAL.yellow);
  if (!p.compiled) {
    line('LOAD THE DISKS IN', 40);
    line('THE ORDER THEY', 50);
    line('WERE MADE.', 60);
    p.drive.forEach((d, i) => { g.fillStyle = diskById(d).color; g.fillRect(8 + i * 18, 74, 14, 14); });
    for (let i = p.drive.length; i < 4; i++) { g.strokeStyle = PAL.green; g.strokeRect(8.5 + i * 18, 74.5, 13, 13); }
    return;
  }
  if (!p.keysTurned) {
    line('SECTOR 8 COMPILED', 40, PAL.yellow);
    line('P1 + P2:', 56);
    line('TURN YOUR KEYS', 66);
    return;
  }
  line(p.won ? 'GOODNIGHT,' : 'SECTOR 8 RUNNING', 40, PAL.yellow);
  if (p.won) line('PLAYER TWO.', 52, PAL.yellow);
}

// The security monitor: the Dark Core maze, the zap tiles, and a dot for everyone inside
export function drawMonitor(g, w, h, dots = [], t = 0) {
  g.fillStyle = '#04060a'; g.fillRect(0, 0, w, h);
  const cols = CORE[0].length, rows = CORE.length;
  const s = Math.floor(Math.min((w - 8) / cols, (h - 18) / rows));
  const x0 = Math.floor((w - s * cols) / 2), y0 = 14;
  text(g, 'CORE CAM', 4, 3, Math.max(6, Math.floor(s / 4)), PAL.green);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ch = CORE[r][c];
    const px = x0 + c * s, py = y0 + r * s;
    g.fillStyle = ch === '#' ? '#3b6b4a' : '#0d1f16';
    g.fillRect(px, py, s - 1, s - 1);
    if (ch === 'z') { g.fillStyle = Math.floor(t * 3) % 2 ? PAL.coral : '#a83a3a'; g.fillRect(px + s * 0.2, py + s * 0.2, s * 0.6 - 1, s * 0.6 - 1); g.fillStyle = '#04060a'; g.fillRect(px + s * 0.45, py + s * 0.25, s * 0.1, s * 0.5); }
    if (ch === 'P') { g.fillStyle = PAL.coral; g.fillRect(px + s * 0.3, py + s * 0.3, s * 0.4, s * 0.4); }
    if (ch === 'E') { g.fillStyle = PAL.green; g.fillRect(px, py + s - 3, s - 1, 2); }
  }
  // the door is at the bottom
  text(g, 'DOOR', x0 + (CORE[5].indexOf('E') + 0.5) * s, y0 + rows * s + 1, Math.max(5, Math.floor(s / 5)), PAL.green, 'center');
  for (const d of dots) {
    const px = x0 + d.c * s, py = y0 + d.r * s;
    g.fillStyle = d.color;
    g.fillRect(px - 3, py - 3, 7, 7);
    g.fillStyle = PAL.cream; g.fillRect(px - 1, py - 1, 3, 3);
  }
}

// The claw machine's front view for the operator: only left and right are clear
export function drawClawFront(g, w, h, claw) {
  g.fillStyle = PAL.navy; g.fillRect(0, 0, w, h);
  const s = Math.floor((w - 20) / CLAW_COLS);
  for (let c = 0; c < CLAW_COLS; c++) { g.fillStyle = '#3b3f72'; g.fillRect(10 + c * s + 2, h - 30, s - 4, 20); }
  const x = 10 + claw.x * s + s / 2;
  g.fillStyle = '#b8c2d6'; g.fillRect(x - 1, 0, 3, 40); g.fillRect(x - 10, 40, 21, 4); g.fillRect(x - 10, 44, 3, 10); g.fillRect(x + 8, 44, 3, 10);
  text(g, 'DEPTH ?', w / 2, h / 2, 8, '#8d8fb5', 'center');
  void CLAW_ROWS;
}

// The STARFALL Cup '88 poster: the pilots alphabetically, with their squad's colour and symbol
export function drawPoster(g, w, h) {
  g.fillStyle = PAL.navy; g.fillRect(0, 0, w, h);
  g.fillStyle = PAL.yellow; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4);
  text(g, 'STARFALL', w / 2, 10, 12, PAL.yellow, 'center');
  text(g, "CUP '88", w / 2, 26, 8, PAL.coral, 'center');
  const names = Object.keys(PILOTS).sort();
  names.forEach((who, i) => {
    const d = diskById(PILOTS[who]);
    const y = 44 + i * 13;
    g.fillStyle = d.color; g.fillRect(18, y, 9, 9);
    text(g, who, 36, y + 1, 8, PAL.cream);
    text(g, d.symbol === '★' ? '*' : d.symbol === '♥' ? 'v' : d.symbol === '◆' ? '<>' : '^', w - 20, y + 1, 8, d.color, 'right');
  });
  text(g, 'BYTE CLUB', w / 2, h - 16, 6, PAL.teal, 'center');
}

// The night street outside the shutter and the lab windows
export function drawStreet(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0d0f24'); sky.addColorStop(1, '#2c2457');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) { g.fillStyle = PAL.cream; g.fillRect((i * 47) % w, (i * 23) % (h / 2), 1, 1); }
  const blocks = [[0, 40, 26], [26, 52, 20], [46, 30, 30], [76, 58, 18], [94, 44, 34]];
  for (const [x, top, bw] of blocks) {
    g.fillStyle = '#151832'; g.fillRect(x * (w / 128), h - top * (h / 96), bw * (w / 128), h);
    for (let wy = h - top * (h / 96) + 4; wy < h - 10; wy += 7) for (let wx = x * (w / 128) + 3; wx < (x + bw) * (w / 128) - 3; wx += 6) {
      if ((wx * 3 + wy * 7) % 5 < 2) { g.fillStyle = '#ffd23f'; g.fillRect(wx, wy, 2, 3); }
    }
  }
  g.fillStyle = '#ff6b6b'; g.fillRect(0, h - 8, w, 2);
}

export const diskColor = (id) => DISKS.find((d) => d.id === id)?.color ?? PAL.cream;
export const cabinetById = (id) => CABINETS.find((c) => c.id === id);
