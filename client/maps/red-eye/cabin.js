// Red-Eye's cabin: the curved walls with their framed windows, the overhead bins, the vaulted ceiling
// with its mood light and little stars, the seats and the people asleep in them. Everything here is
// drawn only: what's solid, and what you can sit on, is in world.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAIN, UPPER, SEATS, BUSY, rowZ } from './data.js';
import { roundBox, cutBox, pulled, capAt, frame, paneOf, curtain } from './shapes.js';
import { lamp } from './light.js';
import { skyMaterial } from './sky.js';
import { NAVY, TANGERINE, INK, rng } from './textures.js';

const H = Math.PI / 2;
const font = (px, w = 700) => `${w} ${Math.round(px)}px 'Barlow Condensed', 'Oswald', sans-serif`;

// ---------- Pictures ----------
// 1.9 m of side wall, floor to bins: two molded panels, a vent along the foot, the airline's stripe
export function drawSidewall(c, w, h) {
  const y = (m) => h * (1 - m / 1.9), g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f3efe6'); g.addColorStop(0.55, '#efeae0'); g.addColorStop(1, '#d9d4c8');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (const x of [0, w / 2, w]) { // the seam between two panels, soft on both sides
    const s = c.createLinearGradient(x - w * 0.03, 0, x + w * 0.03, 0); s.addColorStop(0, 'rgba(60,64,80,0)'); s.addColorStop(0.42, 'rgba(60,64,80,0.16)'); s.addColorStop(0.5, 'rgba(24,28,44,0.6)'); s.addColorStop(0.58, 'rgba(255,255,255,0.5)'); s.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = s; c.fillRect(x - w * 0.03, 0, w * 0.06, h);
  }
  // each panel's shallow dish round its window
  for (const x of [w / 4, w * 0.75]) { const d = c.createRadialGradient(x, y(1.22), h * 0.1, x, y(1.22), h * 0.27); d.addColorStop(0, 'rgba(70,74,96,0.17)'); d.addColorStop(0.8, 'rgba(70,74,96,0.05)'); d.addColorStop(1, 'rgba(70,74,96,0)'); c.fillStyle = d; c.fillRect(x - w * 0.23, y(1.75), w * 0.46, h * 0.56); }
  c.fillStyle = NAVY; c.fillRect(0, y(0.80), w, h * 0.036); c.fillStyle = TANGERINE; c.fillRect(0, y(0.725), w, h * 0.009);
  // the vent
  c.fillStyle = '#c3beb2'; c.fillRect(0, y(0.34), w, h); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(0, y(0.34), w, 3);
  for (let i = 0; i < 76; i++) { const x = (i + 0.25) * w / 76; if (i % 38 > 34) continue; c.fillStyle = '#4a4c57'; c.fillRect(x, y(0.27), w / 152, h * 0.085); }
  for (const x of [0.02, 0.48, 0.52, 0.98]) for (const m of [0.92, 1.62]) { c.fillStyle = 'rgba(70,74,90,0.5)'; c.beginPath(); c.arc(w * x, y(m), 3.2, 0, 7); c.fill(); }
}
// 1.9 m of overhead bins: two doors, each with its latch
export function drawBins(c, w, h) {
  const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#cfcabd'); g.addColorStop(0.3, '#ece7dc'); g.addColorStop(0.75, '#f8f5ee'); g.addColorStop(1, '#dcd7ca');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i++) {
    const x = i * w / 2;
    c.strokeStyle = 'rgba(28,32,48,0.55)'; c.lineWidth = 5; c.beginPath(); c.roundRect(x + 6, h * 0.05, w / 2 - 12, h * 0.84, 26); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2; c.beginPath(); c.roundRect(x + 11, h * 0.05 + 5, w / 2 - 22, h * 0.84 - 10, 22); c.stroke();
    const mx = x + w / 4, my = h * 0.74;
    c.fillStyle = '#a9a496'; c.beginPath(); c.roundRect(mx - w * 0.06, my - h * 0.05, w * 0.12, h * 0.1, 12); c.fill();
    const l = c.createLinearGradient(0, my - h * 0.04, 0, my + h * 0.04); l.addColorStop(0, '#6f6b62'); l.addColorStop(0.35, '#8c887d'); l.addColorStop(1, '#efeae0');
    c.fillStyle = l; c.beginPath(); c.roundRect(mx - w * 0.05, my - h * 0.034, w * 0.1, h * 0.068, 9); c.fill();
  }
}
// The vaulted ceiling over the aisles: panels, and (its glowing half) a night sky of tiny lamps
export function drawVault(c, w, h) {
  c.fillStyle = '#e9e4da'; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(40,44,64,0.35)'; c.fillRect(0, 0, 4, h); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(4, 0, 3, h);
  for (const v of [0.14, 0.86]) { c.fillStyle = 'rgba(40,44,64,0.18)'; c.fillRect(0, h * v, w, 3); }
}
export function drawStars(c, w, h) {
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const r = rng(21);
  for (let i = 0; i < 46; i++) { const x = r() * w, y = h * (0.18 + r() * 0.64), s = 1.2 + r() * 1.9, g = c.createRadialGradient(x, y, 0, x, y, s * 2.4); g.addColorStop(0, ['#ffffff', '#cfe0ff', '#ffe6c4'][i % 3]); g.addColorStop(0.45, 'rgba(150,175,255,0.35)'); g.addColorStop(1, 'rgba(120,150,255,0)'); c.fillStyle = g; c.fillRect(x - 8, y - 8, 16, 16); }
}
// Under the bins: the little signs over every row
function drawSeatSigns(c, w, h) {
  c.fillStyle = '#15181f'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#ffb04a'; c.fillStyle = '#ffb04a'; c.lineWidth = h * 0.07; c.lineCap = 'round';
  // a buckle
  c.strokeRect(w * 0.12, h * 0.34, w * 0.16, h * 0.32); c.beginPath(); c.moveTo(w * 0.04, h * 0.5); c.lineTo(w * 0.12, h * 0.5); c.moveTo(w * 0.28, h * 0.5); c.lineTo(w * 0.42, h * 0.5); c.stroke();
  // and a cigarette, crossed out
  c.strokeStyle = '#ff5a4a'; c.beginPath(); c.arc(w * 0.74, h * 0.5, h * 0.32, 0, 7); c.stroke(); c.fillStyle = '#e8edf5'; c.fillRect(w * 0.64, h * 0.46, w * 0.2, h * 0.08); c.beginPath(); c.moveTo(w * 0.74 - h * 0.22, h * 0.28); c.lineTo(w * 0.74 + h * 0.22, h * 0.72); c.stroke();
}
// The rows' little plates, 10 to 40
function drawNumbers(c, w, h) {
  for (let i = 0; i < 32; i++) { const x = (i % 8) * w / 8, y = Math.floor(i / 8) * h / 4, a = w / 8, b = h / 4; c.fillStyle = NAVY; c.fillRect(x, y, a, b); c.fillStyle = TANGERINE; c.fillRect(x, y, a * 0.09, b); c.fillStyle = '#f4f0e6'; c.font = font(b * 0.78); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 10), x + a * 0.55, y + b * 0.55); }
}
// The airline's mark: a tail fin
export function drawFin(c, w, h) {
  c.clearRect(0, 0, w, h);
  c.save(); c.translate(w * 0.5, h * 0.42); const k = Math.min(w, h * 1.1) * 0.42;
  c.beginPath(); c.moveTo(-k, k * 0.8); c.quadraticCurveTo(-k * 0.2, k * 0.5, k * 0.25, -k * 0.8); c.lineTo(k * 0.95, -k * 0.8); c.lineTo(k * 0.7, k * 0.8); c.closePath(); c.fillStyle = NAVY; c.fill(); c.clip();
  c.strokeStyle = TANGERINE; c.lineWidth = k * 0.3; c.beginPath(); c.moveTo(-k * 0.9, k * 1.05); c.quadraticCurveTo(k * 0.3, k * 0.6, k * 0.75, -k * 0.9); c.stroke();
  c.strokeStyle = '#ffd9b8'; c.lineWidth = k * 0.05; c.beginPath(); c.moveTo(-k * 0.6, k * 1.1); c.quadraticCurveTo(k * 0.55, k * 0.7, k * 1.0, -k * 0.7); c.stroke();
  c.restore();
  c.fillStyle = NAVY; c.font = font(h * 0.13); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AURORA AIR', w / 2, h * 0.88, w * 0.86);
}
// What shiny things reflect: a dark cabin, blue light along the bins, a warm galley at one end
export function drawReflections(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a3150'); g.addColorStop(0.45, '#1b2036'); g.addColorStop(0.6, '#10121f'); g.addColorStop(1, '#0b1026');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const bar = (x, y, a, b, color, blur) => { c.save(); c.shadowColor = color; c.shadowBlur = blur; c.fillStyle = color; c.fillRect(x * w, y * h, a * w, b * h); c.restore(); };
  for (const x of [0.02, 0.27, 0.52, 0.77]) bar(x, 0.21, 0.21, 0.035, '#8ea6ff', 18);
  bar(0.44, 0.38, 0.12, 0.14, '#ffd9a0', 30); bar(0.94, 0.42, 0.06, 0.1, '#ffc27a', 22); bar(0, 0.42, 0.03, 0.1, '#ffc27a', 22);
  for (const x of [0.15, 0.25, 0.35, 0.65, 0.75, 0.85]) bar(x - 0.012, 0.44, 0.024, 0.07, '#5f78b8', 6);
  for (const x of [0.2, 0.7]) bar(x, 0.8, 0.12, 0.012, '#ff9a55', 14);
}

// ---------- The airplane's insides ----------
// Where the bins, walls and vault meet, for the right side (x is turned round for the left)
const BIN_UNDER = [[3.25, 1.86], [2.62, 1.9], [2.3, 1.915], [2.14, 1.93]];
const BIN_DOOR = [[2.14, 1.93], [2.05, 1.96], [2.0, 2.02], [1.985, 2.11], [1.99, 2.21], [2.02, 2.3], [2.07, 2.36], [2.15, 2.4]];
const MID_UNDER = [[-0.74, 1.94], [0, 1.94], [0.74, 1.94]];
const MID_DOOR = [[0.74, 1.94], [0.86, 1.96], [0.935, 2.01], [0.965, 2.1], [0.96, 2.21], [0.93, 2.3], [0.88, 2.36], [0.8, 2.4]];
const AISLE_VAULT = [[0.8, 2.4], [0.93, 2.43], [1.02, 2.5], [1.2, 2.57], [1.47, 2.6], [1.74, 2.57], [1.93, 2.5], [2.02, 2.43], [2.15, 2.4]];
const WIDE_VAULT = [[2.15, 2.4], [2.02, 2.43], [1.9, 2.5], [1.6, 2.58], [1.0, 2.63], [0, 2.65], [-1.0, 2.63], [-1.6, 2.58], [-1.9, 2.5], [-2.02, 2.43], [-2.15, 2.4]];
const WALL = [[3.25, 0], [3.205, 0.015], [3.205, 0.31], [3.235, 0.35], [3.25, 0.4], [3.25, 1.58], [3.235, 1.7], [3.205, 1.79], [3.16, 1.86]];
const FLAT = [[3.25, 0], [3.25, 2.45]];
const mirror = (pts, s) => (s > 0 ? pts : pts.map(([x, y]) => [-x, y]));
const ECON = { z0: -9.45, z1: 21.2, from: -8.575 }, BIZ = { z0: -22.6, z1: -17.0, from: -22.19 };
export const DOORS = [-23.9, -12.0, 22.6]; // the exits, both sides
const FRAME = frame([[0.19, 0.262, 0.105, 0], [0.183, 0.255, 0.1, 0.024], [0.16, 0.232, 0.085, 0.03], [0.137, 0.205, 0.072, 0.008]]), GLASS = paneOf(0.137, 0.205, 0.072);

export function buildCabin(kit) {
  const { put, M, tex, repeatTex, lamps } = kit;
  const PLASTIC = M('#e2dccf', { roughness: 0.5 }), DARK = M('#23272f', { roughness: 0.5 }), SKY = skyMaterial();
  const SIDE = M('#ffffff', { map: repeatTex(1024, 1024, drawSidewall), roughness: 0.55 }), BINS = M('#ffffff', { map: repeatTex(1024, 512, drawBins), roughness: 0.42 });
  kit.SIDE = SIDE;
  const VAULT = M('#ffffff', { map: repeatTex(512, 512, drawVault), roughness: 0.8, emissive: '#ffffff', emissiveMap: repeatTex(512, 512, drawStars), emissiveIntensity: 1.5 });
  const SIGNS = new THREE.MeshBasicMaterial({ map: tex(256, 96, drawSeatSigns), toneMapped: false });

  // ----- The side walls, straight behind the exits -----
  const spans = []; let z = MAIN.z0;
  for (const d of DOORS) { spans.push([z, d - 0.56, WALL], [d - 0.56, d + 0.56, FLAT]); z = d + 0.56; }
  spans.push([z, MAIN.z1, WALL]);
  for (const s of [-1, 1]) for (const [a, b, section] of spans) {
    const cuts = section === WALL && a < -17 && b > -17 ? [[a, -17], [-17, b]] : [[a, b]]; // (business's panels run in their own step)
    for (const [z0, z1] of cuts) {
      put(pulled(mirror(section, s), z0, z1, { room: [0, 1], from: z1 <= -17 ? BIZ.from : ECON.from, vy: [0, 1.9], step: 0.32 }), SIDE);
      // (above the wall, wherever there are no bins)
      if (section === WALL) for (const [u, v] of [[MAIN.z0, BIZ.z0 + 0.02], [BIZ.z1 - 0.02, ECON.z0 + 0.55], [ECON.z1 - 0.02, MAIN.z1]]) { const p = Math.max(u, z0), q = Math.min(v, z1); if (q - p > 0.01) put(pulled(mirror([[3.16, 1.86], [3.25, 1.9], [3.25, 2.45]], s), p, q, { room: [0, 1], from: ECON.from, vy: [0, 9] }), PLASTIC); }
    }
    // the molded wall's ends at each exit
    if (section === FLAT) for (const [e, face] of [[a, 1], [b, -1]]) for (const end of [[[3.255, 0], [3.205, 0.015], [3.205, 0.31], [3.235, 0.35], [3.255, 0.41]], [[3.255, 1.56], [3.235, 1.7], [3.205, 1.79], [3.16, 1.86], [3.255, 1.905]]]) put(capAt(s > 0 ? end : mirror(end, -1).reverse(), e, face), PLASTIC);
  }
  // ----- The windows: frames, the storm behind the glass, shades at every height -----
  const windows = [];
  for (let r = 10; r <= 40; r++) windows.push([rowZ(r) - 0.1, 0, 3.25, 1.22]);
  for (let i = 0; i < 6; i++) windows.push([-22.665 + i * 0.95, 0, 3.25, 1.22]);
  for (const w of [-13.2, -10.6]) windows.push([w, 0, 3.25, 1.22]);
  for (let u = -19.5; u < -10.5; u += 1.1) windows.push([u, UPPER.floor, 2.4, 1.2]);
  windows.forEach(([wz, floor, wx, wy], i) => {
    for (const s of [-1, 1]) {
      if (floor && s < 0 && wz > -14.4) continue; // (behind the bar)
      const at = [s * (wx - 0.001), floor + wy, wz], turn = [0, -s * H, 0];
      put(FRAME, PLASTIC, at, turn);
      put(GLASS, SKY, [s * (wx - 0.007), floor + wy, wz], turn);
      const drawn = [0, 0, 0.42, 0, 0.2, 0, 0, 0.3, 0, 0.55][(i * 7 + (s > 0 ? 3 : 0)) % 10];
      if (drawn && !floor) { const high = 0.41 * drawn; put(cutBox(0.004, high, 0.272, 0.2), M('#cfc8b8', { roughness: 0.7 }), [s * (wx - 0.0105), floor + wy + 0.205 - high / 2, wz]); put(roundBox(0.01, 0.014, 0.09, 0.004), PLASTIC, [s * (wx - 0.014), floor + wy + 0.212 - high, wz]); }
    }
  });
  // moonlight at the windows
  for (const s of [-1, 1]) { for (const [n, a, b] of [['economy', -8.5, 21], ['business', -22.8, -17.2]]) lamps.push(lamp(n, [s * 3.1, 1.3, a], '#7f9cff', 0.16, 1.1, { b: [s * 3.1, 1.3, b] })); lamps.push(lamp('lounge', [s * 2.3, 4.2, -20], '#7f9cff', 0.12, 1.0, { b: [s * 2.3, 4.2, -10.5] })); }

  // ----- Bins and vaults -----
  const strip = (x, y, a, b, c0, c1, w = 0.024) => { // a line of light, its color changing along the airplane
    const g = new THREE.BoxGeometry(w, 0.014, b - a, 1, 1, 12), p = g.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(c0), B = new THREE.Color(c1), q = new THREE.Color();
    for (let i = 0; i < p.count; i++) { q.copy(A).lerp(B, p.getZ(i) / (b - a) + 0.5).multiplyScalar(1.7); col.set([q.r, q.g, q.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); put(g, kit.STRIP, [x, y, (a + b) / 2]);
  };
  const BLUE = '#5b7dff', VIOLET = '#a06bff', ROSE = '#ff7ab8';
  for (const s of [-1, 1]) {
    for (const zone of [ECON, BIZ]) {
      const o = { room: [s * 1.5, 2.1], from: zone.from, step: 0.4 }, { z0, z1 } = zone, a = zone === ECON ? -8.95 : z0;
      put(pulled(mirror(BIN_UNDER, s), a, z1, { ...o, room: [s * 2.7, 1] }), PLASTIC); put(pulled(mirror(BIN_DOOR, s), a, z1, o), BINS);
      for (const [end, face] of [[a, -1], [z1, 1]]) put(capAt([...mirror(BIN_UNDER, s), ...mirror(BIN_DOOR, s).slice(1), [s * 2.15, 2.66], [s * 3.25, 2.66]], end, face), PLASTIC);
      strip(s * 2.03, 2.418, a + 0.02, z1 - 0.02, zone === BIZ ? '#ff9a6a' : BLUE, zone === BIZ ? VIOLET : ROSE);
      lamps.push(lamp(zone === ECON ? 'economy' : 'business', [s * 2.0, 2.44, a], zone === BIZ ? '#ff9a6a' : BLUE, 0.62, 1.5, { b: [s * 2.0, 2.44, z1], color2: zone === BIZ ? VIOLET : ROSE }));
    }
    put(pulled(mirror(MID_DOOR, s), -8.95, ECON.z1, { room: [s * 1.5, 2.1], from: ECON.from, step: 0.4 }), BINS);
    put(pulled(mirror(AISLE_VAULT, s), ECON.z0, 23.0, { room: [s * 1.47, 1], from: 0, step: 0.4 }), VAULT);
    strip(s * 0.93, 2.418, -8.93, ECON.z1 - 0.02, BLUE, ROSE);
    lamps.push(lamp('economy', [s * 0.96, 2.44, -8.95], BLUE, 0.62, 1.5, { b: [s * 0.96, 2.44, 21.2], color2: ROSE }));
  }
  put(pulled(MID_UNDER, -8.95, ECON.z1, { room: [0, 1], from: ECON.from, step: 0.4 }), PLASTIC);
  for (const [end, face] of [[-8.95, -1], [ECON.z1, 1]]) put(capAt([[-0.74, 1.94], [0.74, 1.94], ...MID_DOOR.slice(1), [0.8, 2.66], [-0.8, 2.66], ...mirror(MID_DOOR, -1).slice(1).reverse()], end, face), PLASTIC);
  put(pulled(WIDE_VAULT, BIZ.z0 - 0.4, BIZ.z1, { room: [0, 1], from: 0, step: 0.4 }), VAULT);
  // the frames between one ceiling and the next
  for (const hz of [-23.03, -17.03, -9.6, 23.0]) put(cutBox(6.5, 0.34, 0.07), PLASTIC, [0, 2.54, hz]);
  put(cutBox(6.5, 0.02, 0.64), PLASTIC, [0, 2.4, -9.26]); put(pulled([[-3.25, 2.4], [-2.15, 2.4]], ECON.z1, 23.0, { room: [-2, 1] }), PLASTIC); put(pulled([[3.25, 2.4], [2.15, 2.4]], ECON.z1, 23.0, { room: [2, 1] }), PLASTIC); for (const q of [-1, 1]) put(pulled([[q * 3.25, 2.4], [q * 2.15, 2.4]], -23.0, BIZ.z0, { room: [q * 2, 1] }), PLASTIC); put(pulled([[-0.8, 2.4], [0.8, 2.4]], ECON.z1, 23.0, { room: [0, 1] }), PLASTIC);

  // ----- Over every row: air nozzles, reading lamps, the signs -----
  const nozzle = new THREE.CylinderGeometry(0.02, 0.026, 0.02, 10), lens = new THREE.CylinderGeometry(0.02, 0.02, 0.012, 10), UNLIT = M('#6e7280', { roughness: 0.3 });
  const plate = new THREE.PlaneGeometry(0.17, 0.064);
  const overhead = (x, y, pz, seats, lean) => {
    put(roundBox(0.62, 0.022, 0.2, 0.01), PLASTIC, [x, y, pz], [0, 0, lean]);
    seats.forEach((dx, i) => { put(nozzle, DARK, [x + dx, y - 0.017 + dx * lean, pz + 0.05]); put(lens, UNLIT, [x + dx, y - 0.014 + dx * lean, pz - 0.045]); if (!i) put(plate, SIGNS, [x + dx + (seats.length > 1 ? (seats[1] - dx) / 2 : 0.1), y - 0.0125 + dx * lean, pz - 0.0], [H, 0, 0]); });
  };
  for (let r = 10; r <= 39; r++) { const pz = rowZ(r) - 0.16; for (const s of [-1, 1]) overhead(s * 2.62, 1.888, pz, [-0.2, 0.2], -s * 0.05); overhead(0, 1.93, pz, [-0.22, 0, 0.22], 0); }

  // ----- Row numbers along the bins, on both sides of each aisle -----
  const NUMBERS = M('#ffffff', { map: tex(1024, 512, drawNumbers), roughness: 0.6, emissive: '#ffffff', emissiveMap: tex(1024, 512, drawNumbers), emissiveIntensity: 0.25 });
  for (let r = 10; r <= 40; r++) { const i = r - 10, g = new THREE.PlaneGeometry(0.15, 0.078), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % 8) + uv.getX(k)) / 8, (3 - Math.floor(i / 8) + uv.getY(k)) / 4); for (const s of [-1, 1]) { put(g, NUMBERS, [s * 1.982, 2.115, rowZ(r) + 0.18], [0, -s * H, 0]); if (r < 40) put(g, NUMBERS, [s * 0.9685, 2.105, rowZ(r) + 0.18], [0, s * H, 0]); } }

  // ----- Exits: a real handle, a lamp in the floor's edge -----
  for (const d of DOORS) for (const s of [-1, 1]) lamps.push(lamp(d < -20 ? 'galley' : d < 0 ? 'stairs' : 'economy', [s * 3.05, 2.15, d], '#ffb27a', 0.5, 0.9));

  // ----- The curtains by the galley, in folds -----
  const CLOTH = M('#2c4576', { roughness: 0.95, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { put(curtain(0.62, 2.1, 6), CLOTH, [s * 2.4, 1.29, -23.02]); put(roundBox(0.66, 0.03, 0.05, 0.012), M('#aab1ba', { roughness: 0.4, metalness: 0.4 }), [s * 2.4, 2.36, -23.02]); }
}

// ---------- The seats ----------
const LEAN = 0.12;
export function buildSeats(kit) {
  const { put, M, glowMat } = kit;
  const CLOTH = kit.SEAT, LEATHER = M('#e6ddcb', { roughness: 0.6 }), SHELL = M('#46536e', { roughness: 0.45 }), PIPING = M(TANGERINE, { roughness: 0.55 }), LEG = M('#8d95a1', { roughness: 0.4, metalness: 0.45 });
  const GLOSS = M('#07090d', { roughness: 0.12 }), TRAY = M('#77839a', { roughness: 0.5 }), NET = M('#27375c', { roughness: 0.9 }), ARM = M('#c9c3b5', { roughness: 0.5 }), BELT = M('#3f4f70', { roughness: 0.8 }), BUCKLE = M('#c4cad2', { roughness: 0.25, metalness: 0.7 });
  const PAPERS = ['#f4f0e6', '#ffb27a', '#bfe0ff'].map((c) => M(c, { roughness: 0.7 })), LED = glowMat('#ff8a3a', 1.6);
  const box1 = new THREE.BoxGeometry(1, 1, 1);
  const bar = (x, y, z, w, h, d, mat, rot) => put(box1, mat, [x, y, z], rot, [w, h, d]);

  function coach(x, z, row, letter) {
    const back = (dy, dz) => [x, 0.86 + dy * Math.cos(LEAN) - dz * Math.sin(LEAN), z + 0.26 + dy * Math.sin(LEAN) + dz * Math.cos(LEAN)], tilt = [LEAN, 0, 0], busy = BUSY.includes(`${row}${letter}`), n = row * 7 + letter.charCodeAt(0);
    put(roundBox(0.485, 0.15, 0.5, 0.05), CLOTH, [x, 0.43, z - 0.005], [0.05, 0, 0]);
    put(roundBox(0.48, 0.82, 0.105, 0.045), CLOTH, back(0, 0), tilt);
    put(roundBox(0.465, 0.76, 0.05, 0.022), SHELL, back(-0.02, 0.05), tilt);
    put(roundBox(0.36, 0.185, 0.075, 0.034), LEATHER, back(0.285, -0.045), tilt);
    bar(...back(0.408, 0.008), 0.4, 0.02, 0.085, PIPING, tilt);
    // the seat's back: the screen (dead since the strike, only its standby lamp lit), table, pocket
    bar(...back(0.235, 0.077), 0.29, 0.185, 0.014, GLOSS, tilt); bar(...back(0.155, 0.0855), 0.012, 0.006, 0.004, LED, tilt);
    put(roundBox(0.39, 0.235, 0.022, 0.01), TRAY, back(-0.03, 0.082), tilt); bar(...back(0.075, 0.097), 0.055, 0.022, 0.012, PIPING, tilt);
    bar(...back(-0.265, 0.088), 0.36, 0.15, 0.03, NET, tilt); bar(...back(-0.18, 0.084), 0.13, 0.12, 0.006, PAPERS[n % 3], [LEAN, 0, 0.05 * ((n % 3) - 1)]); if (n % 2) bar(...back(-0.185, 0.0885), 0.09, 0.13, 0.004, PAPERS[(n + 1) % 3], [LEAN, 0, -0.08]);
    // arms, legs, and the belt lying across an empty seat
    for (const s of [-1, 1]) if (s < 0 || 'BEG'.includes(letter)) { put(roundBox(0.055, 0.045, 0.42, 0.018), ARM, [x + s * (letter === 'E' || letter === 'C' || letter === 'D' ? 0.3 : 0.29), 0.635, z + 0.03]); bar(x + s * 0.295, 0.5, z + 0.19, 0.032, 0.25, 0.07, SHELL); bar(x + s * 0.262, 0.42, z + 0.19, 0.05, 0.05, 0.05, SHELL); }
    for (const s of [-1, 1]) { bar(x + s * 0.17, 0.19, z - 0.13, 0.035, 0.38, 0.045, LEG, [0.14, 0, 0]); bar(x + s * 0.17, 0.19, z + 0.16, 0.035, 0.38, 0.045, LEG, [-0.16, 0, 0]); bar(x + s * 0.17, 0.012, z + 0.01, 0.045, 0.024, 0.46, LEG); }
    bar(x, 0.335, z, 0.5, 0.04, 0.4, LEG);
    if (!busy) { const k = (n % 5) * 0.12 - 0.24; bar(x - 0.13, 0.512, z + 0.02, 0.2, 0.008, 0.045, BELT, [0, k, 0.04]); bar(x + 0.13, 0.512, z + 0.03, 0.2, 0.008, 0.045, BELT, [0, -k * 0.6, -0.04]); bar(x + 0.02, 0.516, z + 0.025, 0.065, 0.014, 0.055, BUCKLE, [0, k * 0.4, 0]); }
  }
  // Business: a pod with a curved shell, a side table with a lamp, a wide seat
  const shell = (() => { const o = new THREE.Shape(), a = 0.362, t = 0.045, f = -0.36, b = 0.43, r = 0.16; o.moveTo(-a, f); o.lineTo(-a, b - r); o.quadraticCurveTo(-a, b, -a + r, b); o.lineTo(a - r, b); o.quadraticCurveTo(a, b, a, b - r); o.lineTo(a, f); o.lineTo(a - t, f); o.lineTo(a - t, b - r); o.quadraticCurveTo(a - t, b - t, a - r, b - t); o.lineTo(-a + r, b - t); o.quadraticCurveTo(-a + t, b - t, -a + t, b - r); o.lineTo(-a + t, f); o.closePath();
    const g = new THREE.ExtrudeGeometry(o, { depth: 1, steps: 3, bevelEnabled: false, curveSegments: 5 }); g.rotateX(H); g.translate(0, 1, 0); const n = g.index ? g.toNonIndexed() : g; const idx = Array.from({ length: n.attributes.position.count }, (_, i) => i); n.setIndex(idx); return n; })();
  function pod(x, z, row, letter) {
    const CREAMY = M('#ddd5c4', { roughness: 0.4 }), n = row * 7 + letter.charCodeAt(0);
    put(shell, CREAMY, [x, 0.0, z], [0, 0, 0], [1, 0.92, 1]);
    bar(x, 0.935, z + 0.408, 0.52, 0.03, 0.05, PIPING); for (const s of [-1, 1]) bar(x + s * 0.34, 0.93, z - 0.07, 0.05, 0.022, 0.58, PIPING);
    put(roundBox(0.6, 0.17, 0.6, 0.06), CLOTH, [x, 0.42, z - 0.03], [0.04, 0, 0]); bar(x, 0.17, z - 0.03, 0.56, 0.34, 0.5, SHELL);
    put(roundBox(0.6, 0.74, 0.15, 0.06), CLOTH, [x, 0.86, z + 0.29], [LEAN, 0, 0]); put(roundBox(0.46, 0.22, 0.09, 0.04), LEATHER, [x, 1.1, z + 0.255], [LEAN, 0, 0]);
    for (const s of [-1, 1]) put(roundBox(0.07, 0.06, 0.5, 0.025), LEATHER, [x + s * 0.29, 0.62, z - 0.02]);
    // on the shell's back: a screen, a tangerine line, a pocket
    put(roundBox(0.4, 0.25, 0.014, 0.006), GLOSS, [x, 0.7, z + 0.436]); bar(x, 0.6, z + 0.4445, 0.014, 0.006, 0.004, LED); bar(x, 0.5, z + 0.434, 0.56, 0.014, 0.01, PIPING); put(roundBox(0.46, 0.22, 0.03, 0.012), NET, [x, 0.27, z + 0.44]); bar(x - 0.05, 0.39, z + 0.442, 0.16, 0.1, 0.006, PAPERS[n % 3]);
    if (!BUSY.includes(`${row}${letter}`)) { put(roundBox(0.34, 0.24, 0.12, 0.055), PAPERS[0], [x, 0.63, z + 0.17], [LEAN + 0.15, 0, 0.1]); put(roundBox(0.4, 0.07, 0.28, 0.03), M('#c96a3a', { roughness: 0.95 }), [x, 0.53, z - 0.13]); }
  }
  for (const [id, s] of Object.entries(SEATS)) if (!s.pilot) (s.row <= 2 ? pod : coach)(s.at[0], rowZ(s.row), s.row, id.at(-1));
}

// ---------- The people ----------
const SHIRTS = ['#6b8fd6', '#d66b6b', '#5fcf98', '#e0bd62', '#a57be0', '#54acc2', '#ea8f58', '#9aa0b4', '#d47a9c', '#86b25e'];
const FLEECE = ['#ffc7a8', '#b8dcff', '#bfe8c9', '#f6d9ff', '#fff0a8'];
export const READERS = ['10G', '12B', '15B', '19C', '23D', '26A', '28F', '30C', '34D', '37G', '39A'].filter((id) => BUSY.includes(id));
export function buildPassengers(kit) {
  const { put, M, glowMat, lamps } = kit;
  const EYE = M(INK, { roughness: 0.25 }), MASK = M('#1e3557', { roughness: 0.7 }), HAND = M('#e9b58c', { roughness: 0.6 }), PAPER = M('#f7f2e6', { roughness: 0.8 }), METAL = M('#2a2f37', { roughness: 0.3, metalness: 0.3 });
  const ball = new THREE.SphereGeometry(1, 16, 12), lid = new THREE.TorusGeometry(0.03, 0.0065, 5, 10, Math.PI), band = new THREE.TorusGeometry(1, 0.05, 6, 24), hem = new THREE.TorusGeometry(0.232, 0.014, 8, 24), tuck = new THREE.LatheGeometry([[0.2, -0.02], [0.246, 0.02], [0.25, 0.14], [0.244, 0.27], [0.236, 0.318], [0.21, 0.33]].map(([x, y]) => new THREE.Vector2(x, y)), 20), collar = mergeGeometries([new THREE.TorusGeometry(1, 0.28, 8, 22, Math.PI * 1.55), ...[0, Math.PI * 1.55].map((q) => new THREE.SphereGeometry(0.28, 12, 8).translate(Math.cos(q), Math.sin(q), 0))]), box1 = new THREE.BoxGeometry(1, 1, 1);
  const bodies = new Map(), body = (h) => { if (!bodies.has(h)) bodies.set(h, new THREE.CapsuleGeometry(0.22, h - 0.44, 7, 20)); return bodies.get(h); };
  // one passenger, facing the nose; everything is placed from the seat they lean in
  function person(x, z, i, { reader = false, h = 0.78 } = {}) {
    const m = new THREE.Matrix4(), lean = reader ? 0 : [0, 0.09, -0.08, 0.05, 0, -0.12][i % 6], base = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.5, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(reader ? 0 : 0.05, 0, lean)), new THREE.Vector3(1, 1, 1));
    const on = (geo, mat, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => put(geo, mat, null, null, null, m.compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)).premultiply(base).clone());
    const color = SHIRTS[(i * 3 + (i >> 2)) % SHIRTS.length], masked = !reader && i % 4 === 0;
    on(body(h), M(color, { roughness: 0.42 }), [0, h / 2, 0]);
    if (masked) { on(roundBox(0.27, 0.085, 0.05, 0.02), MASK, [0, h - 0.13, -0.2], [0.12, 0, 0]); on(band, MASK, [0, h - 0.13, 0], [H, 0, 0], [0.213, 0.213, 0.24]); for (const s of [-1, 1]) on(lid, PAPER, [s * 0.066, h - 0.125, -0.228], [0.12, 0, Math.PI], [0.8, 0.8, 0.8]); }
    else for (const s of [-1, 1]) if (reader) on(ball, EYE, [s * 0.072, h - 0.14, -0.2], [0, 0, 0], [0.026, 0.026, 0.014]); else on(lid, EYE, [s * 0.072, h - 0.13, -0.205], [0, 0, Math.PI]);
    if (i % 3 === 0 && !reader) on(collar, M(FLEECE[i % 5], { roughness: 0.95 }), [0, h - 0.33, 0], [H, 0, -0.275 * Math.PI], [0.225, 0.225, 0.26]);
    if (i % 7 === 2) { on(band, METAL, [0, h - 0.13, 0], [0, 0, 0], [0.225, 0.2, 0.3]); for (const s of [-1, 1]) on(ball, METAL, [s * 0.215, h - 0.16, 0], [0, 0, 0], [0.035, 0.06, 0.06]); }
    if (i % 7 === 5) { const wool = M(['#d0503a', '#3a7a8a', '#e6c14a'][i % 3], { roughness: 0.95 }); on(new THREE.SphereGeometry(0.228, 18, 8, 0, Math.PI * 2, 0, H * 0.92), wool, [0, h - 0.19, 0.01], [0.06, 0, 0]); on(ball, PAPER, [0, h + 0.045, 0.02], [0, 0, 0], [0.045, 0.045, 0.045]); }
    if (i % 5 === 1 || i % 5 === 3) { const rug = M(['#4a6fb0', '#a84a5a', '#3f8a6a', '#b0793a'][i % 4], { roughness: 0.95 }); on(tuck, rug, [0, 0, 0]); on(ball, rug, [0, 0.1, -0.1], [0.1, 0, 0], [0.245, 0.17, 0.27]); on(roundBox(0.46, 0.22, 0.05, 0.022), rug, [0, -0.02, -0.265], [-0.06, 0, 0]); on(hem, PAPER, [0, 0.326, 0], [H, 0, 0]); }
    if (reader) {
      if (i % 2) { on(roundBox(0.2, 0.15, 0.012, 0.005), METAL, [0, 0.3, -0.36], [-0.5, 0, 0]); on(box1, glowMat('#9fd4ff', 0.9), [0, 0.3015, -0.352], [-0.5, 0, 0], [0.18, 0.13, 0.002]); lamps.push(lamp('economy', [x, 0.88, z - 0.3], '#8cc8ff', 0.8, 0.75)); }
      else for (const s of [-1, 1]) { on(box1, PAPER, [s * 0.062, 0.3, -0.35], [-0.6, s * 0.3, 0], [0.125, 0.17, 0.012]); on(box1, M(TANGERINE), [s * 0.063, 0.295, -0.359], [-0.6, s * 0.3, 0], [0.13, 0.176, 0.006]); }
      for (const s of [-1, 1]) on(ball, HAND, [s * 0.115, 0.27, -0.335], [0, 0, 0], [0.036, 0.036, 0.036]);
    }
  }
  BUSY.forEach((id, i) => { if (id !== '2A') person(SEATS[id].at[0], rowZ(SEATS[id].row) - 0.02, i * 7 + 3, { reader: READERS.includes(id), h: +(0.72 + ((i * 13) % 5) * 0.03).toFixed(2) }); });

  // ----- Reading lamps: a cone of warm light over whoever's awake -----
  const cone = (() => { const g = new THREE.CylinderGeometry(0.03, 0.36, 1.15, 24, 6, true), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = Math.pow(p.getY(i) / 1.15 + 0.5, 1.6); c.set([v, v * 0.82, v * 0.55], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })();
  const lens = new THREE.CylinderGeometry(0.022, 0.022, 0.014, 12), WARM = glowMat('#ffd9a0', 2.2);
  const over = (name, x, z, top) => { put(cone, kit.BEAM, [x, top - 0.585, z - 0.16]); put(lens, WARM, [x, top - 0.006, z - 0.16]); lamps.push(lamp(name, [x, top, z - 0.16], '#ffcf8e', 2.6, 2.0, { down: 0.9 }), lamp(name, [x, 0.75, z - 0.2], '#ffcf8e', 0.4, 0.95)); };
  for (const id of READERS) { const [x] = SEATS[id].at; over('economy', x, rowZ(SEATS[id].row), Math.abs(x) < 1 ? 1.915 : 1.87); }
  over('business', SEATS['2A'].at[0], rowZ(2), 1.88); over('business', SEATS['1C'].at[0], rowZ(1), 2.64);
}
