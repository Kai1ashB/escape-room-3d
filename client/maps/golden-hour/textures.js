// Golden Hour's painted things: the view from the lounge window (sky, sun, sea and the
// skyline with four marked buildings), the suncatcher discs and the light they throw, the
// polaroid, the songbook page (with and without the red lamp on it) and paw prints.
import { canvasTexture } from '../kit.js';
import { DISCS, PARTS, MIX, HATCH_CODE } from './data.js';

// ---------- Shapes on the suncatcher discs ----------
// Drawn upright at rotation 0, centered on (0, 0), about `s` pixels across. A disc's
// rotation (0-7) turns its shape by 45° steps; the targets are in data.js.
export const SHAPES = {
  // At 0 the crescent arches up like a frown; turned 180° it lies like a smile
  crescent(c, s) {
    c.beginPath();
    c.arc(0, s * 0.18, s * 0.42, Math.PI * 1.05, Math.PI * 1.95);
    c.arc(0, s * 0.42, s * 0.42, Math.PI * 1.83, Math.PI * 1.17, true);
    c.closePath();
    c.fill();
  },
  ears(c, s) {
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(side * s * 0.38, s * 0.22);
      c.lineTo(side * s * 0.25, -s * 0.36);
      c.lineTo(side * s * 0.04, s * 0.12);
      c.closePath();
      c.fill();
    }
  },
  note(c, s) {
    c.beginPath();
    c.ellipse(-s * 0.08, s * 0.26, s * 0.17, s * 0.12, -0.4, 0, Math.PI * 2);
    c.fill();
    c.fillRect(s * 0.06, -s * 0.38, s * 0.06, s * 0.64);
    c.beginPath();
    c.moveTo(s * 0.12, -s * 0.38);
    c.quadraticCurveTo(s * 0.34, -s * 0.24, s * 0.28, -s * 0.04);
    c.lineTo(s * 0.12, -s * 0.18);
    c.fill();
  },
};

// A glass disc for the window: tinted glass with its shape cut clear, so light comes through
export function discTexture(disc) {
  return canvasTexture(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = disc.color;
    c.globalAlpha = 0.55;
    c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
    c.lineWidth = 8; c.strokeStyle = '#fff6e0';
    c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2); c.stroke();
    c.save();
    c.translate(w / 2, h / 2);
    c.fillStyle = '#fffbe8';
    SHAPES[disc.id](c, w * 0.8);
    c.restore();
  });
}

// Where each disc's light lands on the booth wall (in the projection's pixels)
const SPOTS = { crescent: [512, 430], ears: [512, 240], note: [690, 330] };

// The colored light on the booth's back wall. Redrawn with the discs' rotations; when all
// three are right, the white light in the middle shows the hatch code (small: read it close).
export function projectionTexture() {
  return canvasTexture(1024, 640, (c, w, h, discs = DISCS.map((d) => d.start), solved = false) => {
    c.clearRect(0, 0, w, h);
    const glowAt = (x, y, r, color, alpha) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = alpha; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
    };
    glowAt(w / 2, h / 2, 420, '#ffcf8a', 0.25); // the evening sun on the wall
    c.globalCompositeOperation = 'lighter';
    DISCS.forEach((d, i) => {
      const [x, y] = SPOTS[d.id];
      glowAt(x, y, 150, d.color, 0.35);
      c.save();
      c.translate(x, y);
      c.rotate((discs[i] * Math.PI) / 4);
      c.fillStyle = d.color;
      c.shadowColor = d.color; c.shadowBlur = 24;
      SHAPES[d.id](c, 230);
      c.restore();
    });
    if (solved) {
      glowAt(560, 335, 120, '#ffffff', 0.9);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#3b2a5c';
      c.font = '700 30px Quicksand, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(HATCH_CODE.split('').join('  '), 560, 338);
    }
    c.globalCompositeOperation = 'source-over';
  });
}

// "Biscuit on the moon": how the light should look
export function polaroidTexture() {
  return canvasTexture(400, 480, (c, w, h) => {
    c.fillStyle = '#fdfaf2'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#2a1d45'; c.fillRect(24, 24, w - 48, w - 48);
    const scale = (w - 48) / 1024;
    c.save();
    c.translate(24, 24 + ((w - 48) - 640 * scale) / 2);
    c.scale(scale, scale);
    c.globalCompositeOperation = 'lighter';
    DISCS.forEach((d) => {
      const [x, y] = SPOTS[d.id];
      c.save(); c.translate(x, y); c.rotate((d.target * Math.PI) / 4);
      c.fillStyle = d.color; c.shadowColor = d.color; c.shadowBlur = 30;
      SHAPES[d.id](c, 230);
      c.restore();
    });
    c.restore();
    c.fillStyle = '#3b2a5c'; c.font = '700 30px Quicksand, sans-serif'; c.textAlign = 'center';
    c.fillText('Biscuit on the moon', w / 2, h - 40);
  });
}

// ---------- The view from the lounge window ----------
// Three layers, front to back: the city and the sea (this texture, transparent sky), the sun
// (a glowing disc that sinks with the clock) and the sky (a gradient tinted as time passes).
export const VIEW = { width: 2048, height: 640, horizon: 400 };
const STORY = 30;
// Buildings left to right: [x, width, stories, part (marked) or null]
export const BUILDINGS = [
  [20, 120, 6, null], [150, 140, 7, 'drums'], [300, 100, 4, null], [410, 150, 9, 'bass'], [570, 90, 2, null],
  [670, 110, 5, null],
  [1340, 120, 4, null], [1470, 130, 3, 'keys'], [1610, 110, 8, null], [1730, 140, 5, 'vocal'], [1880, 150, 6, null],
];

export function viewTexture() {
  return canvasTexture(VIEW.width, VIEW.height, (c, w, h, night = 0) => {
    c.clearRect(0, 0, w, h);
    const hz = VIEW.horizon;
    // The sea, with the sun's path on it
    const sea = c.createLinearGradient(0, hz, 0, h);
    sea.addColorStop(0, night ? '#2b2350' : '#ff9a7a'); sea.addColorStop(1, night ? '#140f2a' : '#5b3f9e');
    c.fillStyle = sea; c.fillRect(0, hz, w, h - hz);
    c.fillStyle = night ? 'rgba(255,224,138,0.15)' : 'rgba(255,241,184,0.55)';
    for (let i = 0; i < 9; i++) c.fillRect(w / 2 - 140 + i * 9, hz + 8 + i * 22, 280 - i * 18, 4 + i);
    // The lighthouse on its rock, far out
    const lx = 820, ly = hz + 4;
    c.fillStyle = '#4a2f6e'; c.beginPath(); c.ellipse(lx, ly + 6, 40, 10, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fdf3e7'; c.fillRect(lx - 8, ly - 62, 16, 64);
    c.fillStyle = '#ff7eb6'; c.fillRect(lx - 8, ly - 40, 16, 10); c.fillRect(lx - 8, ly - 16, 16, 10);
    c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(lx, ly - 68, 8, 0, Math.PI * 2); c.fill();
    // The shore and the buildings
    c.fillStyle = '#3b2a5c'; c.fillRect(0, h - 40, 760, 40); c.fillRect(1320, h - 40, w - 1320, 40);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [x, bw, stories, part] of BUILDINGS) {
      const top = h - 40 - stories * STORY - 12;
      c.fillStyle = '#4a2f6e'; c.fillRect(x, top, bw, h - top);
      c.fillStyle = '#3b2a5c'; c.fillRect(x - 4, top - 6, bw + 8, 10); // the roof edge
      for (let s = 0; s < stories; s++) {
        const y = h - 40 - (s + 1) * STORY;
        c.fillStyle = 'rgba(30,15,50,0.7)'; c.fillRect(x, y + STORY - 3, bw, 3); // the floor line
        for (let wx = x + 10; wx < x + bw - 14; wx += 22) {
          c.fillStyle = rnd() < (night ? 0.75 : 0.45) ? '#ffd98a' : '#2d1f4a';
          c.fillRect(wx, y + 7, 12, 15);
        }
      }
      if (part) { // a lit sign on a pole above the roof: color and symbol
        const p = PARTS.find((q) => q.id === part);
        const cx = x + bw / 2;
        c.fillStyle = '#2d1f4a'; c.fillRect(cx - 2, top - 34, 4, 30);
        c.fillStyle = '#2d1f4a'; c.fillRect(cx - 24, top - 78, 48, 46);
        c.shadowColor = p.color; c.shadowBlur = 18;
        c.fillStyle = p.color; c.font = '700 36px Quicksand, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(p.symbol, cx, top - 54);
        c.shadowBlur = 0;
      }
    }
  });
}
// How many stories the marked buildings have: the mix (checked by a unit test)
export const markedStories = () => PARTS.map((p) => BUILDINGS.find((b) => b[3] === p.id)[2]);
if (markedStories().join() !== MIX.join()) console.warn('Golden Hour: the skyline does not match the mix');

export function skyTexture() {
  return canvasTexture(32, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5b3f9e'); g.addColorStop(0.45, '#ff7eb6'); g.addColorStop(0.8, '#ffb067'); g.addColorStop(1, '#ffd98a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}

export function sunTexture() {
  return canvasTexture(256, 256, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#fffbe8'); g.addColorStop(0.42, '#fff1b8'); g.addColorStop(0.5, 'rgba(255,200,120,0.6)'); g.addColorStop(1, 'rgba(255,150,100,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}

// ---------- The songbook page ----------
// A mess of red scribbles over six blue note names. Under the red ON AIR lamp the red
// disappears into the red paper and only the blue is left: G E A G C D.
export function drawSongbookPage(c, w, h, filtered) {
  c.fillStyle = filtered ? '#e8584f' : '#fbf4e4';
  c.fillRect(0, 0, w, h);
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const red = filtered ? '#e8584f' : '#e8584f';
  const blue = filtered ? '#2a1640' : '#4d6cff';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = filtered ? '#2a1640' : '#3b2a5c';
  c.font = `700 ${w * 0.05}px Quicksand, sans-serif`;
  c.fillText('Golden Hour: the right hand', w / 2, h * 0.07);
  // The real notes, in blue
  const notes = ['G', 'E', 'A', 'G', 'C', 'D'];
  c.font = `700 ${w * 0.13}px Righteous, sans-serif`;
  notes.forEach((n, i) => {
    const x = w * (0.18 + (i % 3) * 0.32), y = h * (0.32 + Math.floor(i / 3) * 0.33);
    c.fillStyle = blue;
    c.fillText(n, x + (rnd() - 0.5) * 20, y + (rnd() - 0.5) * 20);
  });
  // Red decoys and scribbles over everything (lost in the red light)
  c.strokeStyle = red; c.fillStyle = red;
  c.lineWidth = w * 0.012;
  c.font = `700 ${w * 0.12}px Righteous, sans-serif`;
  for (const n of ['F', 'B', 'D', 'A', 'E', 'C', 'B', 'F', 'G']) c.fillText(n, w * (0.1 + rnd() * 0.8), h * (0.18 + rnd() * 0.75));
  for (let i = 0; i < 46; i++) {
    c.beginPath();
    let x = rnd() * w, y = h * 0.14 + rnd() * h * 0.84;
    c.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * w * 0.25; y += (rnd() - 0.5) * h * 0.12; c.lineTo(x, y); }
    c.stroke();
  }
  // The mint triangle in the corner (Keys)
  c.fillStyle = filtered ? '#2a1640' : '#3fbf9e';
  c.beginPath(); c.moveTo(w * 0.86, h * 0.93); c.lineTo(w * 0.94, h * 0.93); c.lineTo(w * 0.9, h * 0.86); c.fill();
}

export function pawTexture() {
  return canvasTexture(64, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(80, 55, 40, 0.55)';
    c.beginPath(); c.ellipse(32, 40, 13, 11, 0, 0, Math.PI * 2); c.fill();
    for (const [x, y] of [[16, 22], [27, 14], [38, 14], [49, 22]]) { c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill(); }
  });
}

// A neon sign with text (the 4 7 2 1 in the lounge)
export function neonTexture(text) {
  const tex = canvasTexture(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.font = '120px Righteous, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 10; c.strokeStyle = '#ff7eb6'; c.strokeText(text, w / 2, h / 2);
    c.fillStyle = '#ffe1f0'; c.fillText(text, w / 2, h / 2);
    c.lineWidth = 6; c.strokeStyle = '#7cf2d6'; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 40); c.stroke();
  });
  document.fonts?.load('120px Righteous').then(() => tex.userData.redraw()).catch(() => {});
  return tex;
}

// The front of a record's sleeve: a bold little picture, the title and who's on it
export function sleeveTexture({ title, artist }, i) {
  const [paper, deep, light] = [['#ff7eb6', '#6b2a6a', '#ffe08a'], ['#7cf2d6', '#1d5a6b', '#fff6e0'], ['#c9a3ff', '#43287a', '#ffe08a'], ['#ffe08a', '#a8433a', '#fff6e0'], ['#6b8cff', '#1d2a66', '#ffd36b'], ['#ff8c6b', '#6b1f3f', '#ffe9b0']][i % 6];
  return canvasTexture(384, 384, (c, w, h) => {
    c.fillStyle = paper; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.rect(24, 24, w - 48, 236); c.clip(); c.fillStyle = deep; c.fillRect(0, 0, w, h);
    c.fillStyle = light; c.strokeStyle = paper; c.lineWidth = 9;
    if (i % 4 === 0) { c.beginPath(); c.arc(w / 2, 176, 74, 0, 7); c.fill(); for (let k = 0; k < 4; k++) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, 186 + k * 22 + Math.sin(x / 24 + k) * 6); c.stroke(); } }
    else if (i % 4 === 1) { for (let k = 0; k < 9; k++) { c.globalAlpha = 0.45 + (k % 3) * 0.25; c.fillRect(44 + k * 34, 260 - 60 - ((k * 47) % 120), 22, 220); } c.globalAlpha = 1; }
    else if (i % 4 === 2) { for (let k = 6; k > 0; k--) { c.fillStyle = k % 2 ? light : paper; c.beginPath(); c.arc(w / 2, 260, k * 32, 0, 7); c.fill(); } }
    else { for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(40 + k * 66, 250); c.lineTo(73 + k * 66, 70 + (k % 2) * 40); c.lineTo(106 + k * 66, 250); c.fill(); } }
    c.restore();
    c.fillStyle = deep; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const fit = (text, size, weight, y) => { do c.font = `${weight} ${size}px Quicksand, sans-serif`; while (c.measureText(text).width > w - 52 && --size > 10); c.fillText(text, 26, y); };
    fit(title, 38, 700, 312); fit(artist, 24, 600, 348);
  });
}
