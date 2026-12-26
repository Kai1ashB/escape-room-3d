// What makes the airplane look lived in: galley fronts, exit and lavatory doors, avionics racks, the
// hold's walls, the overhead switches, blankets, bottles and trays. Nothing here can be used, nothing
// has a clue on it, and whatever sticks out is above head height or part of something already solid.
import * as THREE from 'three';
import { NAVY, TANGERINE, CREAM, INK } from './textures.js';

const rr = (c, x, y, w, h, r, fill, line, lw = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } };
const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const word = (c, t, x, y, size, color = INK, max) => { c.fillStyle = color; c.font = `700 ${Math.round(size)}px 'Barlow Condensed', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };

// Under a galley counter: cart bays, a drawer stack, a waste flap (`bays` across)
// What's printed on the chart and on the key card (just the look of it: no answers)
export function drawChartFace(c, w, h) {
  c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2b3850'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20); c.beginPath(); for (const y of [0.13, 0.62, 0.74]) { c.moveTo(10, h * y); c.lineTo(w - 10, h * y); } c.stroke();
  c.fillStyle = '#2b3850'; c.fillRect(24, h * 0.05, w * 0.5, 12); c.fillRect(24, h * 0.085, w * 0.32, 7);
  c.fillStyle = '#d8e6ea'; c.fillRect(13, h * 0.13 + 2, w - 26, h * 0.49 - 4); c.fillStyle = '#e2ddc4'; c.beginPath(); c.ellipse(w * 0.42, h * 0.42, w * 0.26, h * 0.1, -0.3, 0, 7); c.fill();
  c.strokeStyle = '#2b3850'; c.lineWidth = 2; for (const r of [0.12, 0.21, 0.3]) { c.beginPath(); c.arc(w * 0.42, h * 0.42, w * r, 0, 7); c.stroke(); } c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.9, h * 0.3); c.lineTo(w * 0.42, h * 0.42); c.stroke(); c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(w * 0.42, h * 0.42); c.quadraticCurveTo(w * 0.1, h * 0.52, w * 0.22, h * 0.2); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.moveTo(w * 0.1, h * 0.65); c.lineTo(w * 0.5, h * 0.65); c.lineTo(w * 0.85, h * 0.72); c.stroke(); c.fillStyle = '#8b93a2'; for (let i = 0; i < 6; i++) c.fillRect(24, h * (0.78 + i * 0.03), w * (0.5 + ((i * 7) % 4) * 0.1), 6);
}
export function drawKeyCard(c, w, h) { c.fillStyle = '#f2f5fa'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b4a86'; c.fillRect(0, 0, w, h * 0.3); c.fillStyle = '#e8a23a'; c.beginPath(); c.moveTo(w * 0.08, h * 0.23); c.lineTo(w * 0.3, h * 0.06); c.lineTo(w * 0.22, h * 0.23); c.fill(); c.fillStyle = '#c9ced8'; c.fillRect(w * 0.07, h * 0.42, w * 0.2, h * 0.42); c.fillStyle = '#2b3850'; c.font = `700 ${h * 0.17}px sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('CREW', w * 0.34, h * 0.52); c.fillStyle = '#8b93a2'; c.fillRect(w * 0.34, h * 0.68, w * 0.5, h * 0.06); c.fillRect(w * 0.34, h * 0.79, w * 0.36, h * 0.06); }
// Two square meters of the holds' walls: quilted lining between riveted frames
export function drawHoldWall(c, w, h) {
  c.fillStyle = '#9aa3ad'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,70,82,0.28)'; c.lineWidth = 2.5; for (let i = -8; i <= 8; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8 + s * h, h); c.stroke(); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2 === 0) dot(c, i * w / 8, j * h / 8, 4, 'rgba(230,236,242,0.55)');
  for (const x of [0, w]) { c.fillStyle = '#868f9a'; c.fillRect(x - w * 0.035, 0, w * 0.07, h); } for (const y of [0, h * 0.94]) { c.fillStyle = '#868f9a'; c.fillRect(0, y, w, h * 0.06); } for (let k = 0; k < 12; k++) for (const [x, y] of [[w * 0.018, (k + 0.5) * h / 12], [w * 0.982, (k + 0.5) * h / 12], [(k + 0.5) * w / 12, h * 0.03], [(k + 0.5) * w / 12, h * 0.97]]) { dot(c, x, y + 1.5, 5, 'rgba(30,36,44,0.45)'); dot(c, x, y, 4.4, '#bcc4cd'); }
}
// The holds' floor: tread plate and roller tracks
export function drawHoldFloor(c, w, h) {
  c.fillStyle = '#5f666f'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const x = (i + 0.5) * w / 16, y = (j + 0.5) * h / 16, s = (i + j) % 2 ? 1 : -1; c.lineWidth = 6; c.strokeStyle = 'rgba(20,24,30,0.4)'; c.beginPath(); c.moveTo(x - 8, y - 8 * s + 2); c.lineTo(x + 8, y + 8 * s + 2); c.stroke(); c.strokeStyle = 'rgba(190,200,212,0.35)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 8, y - 8 * s); c.lineTo(x + 8, y + 8 * s); c.stroke(); }
  c.fillStyle = '#3f464f'; c.fillRect(w * 0.44, 0, w * 0.12, h); for (let j = 0; j < 8; j++) { rr(c, w * 0.455, (j + 0.2) * h / 8, w * 0.09, h * 0.055, 8, '#aab3bd', '#2a3038', 3); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(w * 0.462, (j + 0.27) * h / 8, w * 0.076, 4); }
}
// A rack of black boxes
export const drawRack = (cols) => (c, w, h) => {
  c.fillStyle = '#1c2128'; c.fillRect(0, 0, w, h); const names = ['FMC 1', 'ADIRU', 'VHF 3', 'TCAS', 'SATCOM', 'ACARS', 'XPDR', 'YAW DMP', 'CABIN', 'WXR', 'DME', 'SPARE'];
  for (let j = 0; j < 5; j++) for (let i = 0; i < cols; i++) { const x = (i + 0.03) * w / cols, y = (j + 0.05) * h / 5, a = w / cols * 0.94, b = h / 5 * 0.84, k = (i * 5 + j * 3) % 12; rr(c, x, y, a, b, 5, ['#3b424d', '#434b57', '#353c46'][(i + j) % 3], '#0f1318', 3); rr(c, x + a * 0.08, y + b * 0.1, a * 0.5, b * 0.18, 3, '#d8dde2'); word(c, names[k], x + a * 0.33, y + b * 0.2, b * 0.16, INK, a * 0.46); for (const [p, q] of [[0.05, 0.93], [0.95, 0.93], [0.95, 0.07]]) dot(c, x + a * p, y + b * q, 3.5, '#9aa3ad'); for (let v = 0; v < 5; v++) { c.fillStyle = '#14181e'; c.fillRect(x + a * 0.1, y + b * (0.42 + v * 0.085), a * 0.48, b * 0.04); } rr(c, x + a * 0.68, y + b * 0.38, a * 0.12, b * 0.46, 6, null, '#9aa3ad', 5); dot(c, x + a * 0.87, y + b * 0.3, 4.5, k % 3 ? '#4cff7a' : '#ffb000'); }
};
// The switches round the fuel panel over the pilots' heads (its own place left empty)
export function drawOverhead(c, w, h) {
  c.fillStyle = '#2f3641'; c.fillRect(0, 0, w, h); const groups = [[0.04, 0.05, 0.44, 0.27, 'HYDRAULIC'], [0.52, 0.05, 0.44, 0.27, 'ELECTRICAL'], [0.04, 0.35, 0.44, 0.22, 'AIR'], [0.52, 0.35, 0.44, 0.22, 'ANTI ICE'], [0.04, 0.6, 0.18, 0.36, 'LIGHTS'], [0.78, 0.6, 0.18, 0.36, 'WIPERS']];
  for (const [x, y, a, b, t] of groups) { rr(c, w * x, h * y, w * a, h * b, 8, '#39414d', '#8b95a3', 2); word(c, t, w * (x + a / 2), h * (y + 0.025), h * 0.022, '#cfd8e2', w * a * 0.9); const nx = Math.round(a / 0.07), ny = Math.max(2, Math.round((b - 0.06) / 0.075)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const px = w * (x + (i + 0.5) * a / nx), py = h * (y + 0.06 + (j + 0.5) * (b - 0.07) / ny); if ((i + j) % 3) { rr(c, px - w * 0.013, py - h * 0.013, w * 0.026, h * 0.026, 4, '#12161c', '#7b8593', 2); c.fillStyle = (i * 3 + j) % 4 ? '#24465e' : '#7a5a1c'; c.fillRect(px - w * 0.009, py - h * 0.007, w * 0.018, h * 0.006); } else { dot(c, px, py, w * 0.012, '#12161c'); c.strokeStyle = '#c9d2dc'; c.lineWidth = 4; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - h * 0.018); c.stroke(); } } }
}
// A meter of a freight crate
export function drawPlanks(c, w, h) {
  c.fillStyle = '#5e442c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const y = i * h / 6 + 3, b = h / 6 - 6; c.fillStyle = ['#9a7650', '#8d6b47', '#a27e57'][i % 3]; c.fillRect(0, y, w, b); c.strokeStyle = 'rgba(70,45,22,0.3)'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, y + b * (0.2 + k * 0.2)); c.bezierCurveTo(w * 0.3, y + b * (0.1 + k * 0.22), w * 0.7, y + b * (0.32 + k * 0.17), w, y + b * (0.2 + k * 0.2)); c.stroke(); } }
  for (const x of [0.04, 0.9]) { c.fillStyle = '#7c5c3b'; c.fillRect(w * x, 0, w * 0.06, h); for (let i = 0; i < 6; i++) dot(c, w * (x + 0.03), (i + 0.5) * h / 6, 4, '#d3d8dd'); }
}
const drawDreams = (c, w, h) => { c.fillStyle = NAVY; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) dot(c, w * ((i * 0.37) % 1), h * ((i * 0.61) % 0.7), 1.5 + (i % 3), CREAM); dot(c, w * 0.68, h * 0.3, h * 0.17, '#ffe6a6'); dot(c, w * 0.75, h * 0.26, h * 0.15, NAVY); word(c, 'REST WELL', w / 2, h * 0.72, h * 0.16, TANGERINE); word(c, 'THE SKY WILL WAIT', w / 2, h * 0.87, h * 0.085, CREAM, w * 0.9); c.strokeStyle = '#d9d4ca'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); };

export function furnish({ m, add, bk, bbox, pic, M, G, U, L, HATCH_FWD, HATCH_AFT, theo, PANE }) {
  const H = Math.PI / 2, GRAY = M('#8a929c', { roughness: 0.5, metalness: 0.3 }), YELLOW = M('#f2c230', { roughness: 0.5 });
  // ----- The two hatches: a lit shaft you can see down -----
  for (const [key, at, r] of [['holeFwd', HATCH_FWD, 0.48], ['holeAft', HATCH_AFT, 0.38]]) {
    const g = add(new THREE.Group()); g.position.set(at[0], 0, at[2]); const mat = M('#6d757f', { roughness: 0.7 }), edge = YELLOW;
    for (let k = 0; k < 4; k++) { const side = new THREE.Group(); side.rotation.y = k * H; const wall = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 0.35), mat); wall.position.set(0, -0.175, -r); const lip = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 0.05), edge); lip.position.set(0, -0.03, -r + 0.004); side.add(wall, lip); g.add(side); }
    m[key] = g; g.visible = false;
  }
  pic(0.62, 0.4, drawDreams, [1.55, U.floor + 1.72, -20.562], [0, Math.PI, 0], 512);
  // ----- The cockpit: overhead switches, side windows, seat pockets -----
  pic(1.96, 1.96, drawOverhead, [0, U.ceil - 0.044, -26.2], [H, 0, 0], 1024);
  for (const s of [-1, 1]) bbox([s * 0.62 - 0.19, U.floor + 0.66, -25.915], [s * 0.62 + 0.19, U.floor + 0.92, -25.895], M('#59616c', { roughness: 0.9 }));
  // ----- Below: racks, cable looms -----
  pic(1.3, 1.6, drawRack(4), [1.576, L.floor + 0.95, -24.9], [0, -H, 0], 1024); pic(1.7, 1.6, drawRack(5), [1.576, L.floor + 0.95, -23.1], [0, -H, 0], 1024);
  { const soot = pic(0.9, 0.7, (c, w, h) => { c.clearRect(0, 0, w, h); const g = c.createRadialGradient(w / 2, h * 0.6, 4, w / 2, h * 0.5, h * 0.5); g.addColorStop(0, 'rgba(12,10,8,0.95)'); g.addColorStop(0.5, 'rgba(20,16,12,0.75)'); g.addColorStop(1, 'rgba(20,16,12,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, [1.568, L.floor + 1.2, -24.9], [0, -H, 0], 256); soot.material.transparent = true; soot.material.emissiveIntensity = 0; soot.material.depthWrite = false; }
  // ----- People: Mags's jacket, badge and arms; Winnie's and Theo's hands -----
  const part = (g, geo, mat, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...scale); g.add(o); return o; };
  const arm = (g, from, to, r, mat, hand) => { const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a), o = part(g, new THREE.CapsuleGeometry(r, d.length(), 5, 12), mat, a.clone().add(b).multiplyScalar(0.5).toArray()); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); part(g, new THREE.SphereGeometry(r * 1.15, 16, 12), hand, b.clone().addScaledVector(d, r * 0.75).toArray()); };
  { const g = m.npcs.mags, h = 1.55, sleeve = M('#253a63', { roughness: 0.8 }), glove = M('#f0a678', { roughness: 0.6 }); arm(g, [-0.27, h - 0.62, 0], [-0.33, 0.62, -0.12], 0.055, sleeve, glove); arm(g, [0.27, h - 0.62, 0], [0.33, 0.94, -0.2], 0.055, sleeve, glove); for (let i = 0; i < 3; i++) part(g, new THREE.SphereGeometry(0.017, 8, 6), M('#e0b85a', { metalness: 0.6, roughness: 0.3 }), [0, 0.8 - i * 0.13, -0.289]); part(g, new THREE.TorusGeometry(0.297, 0.01, 6, 32), M(TANGERINE, { roughness: 0.7 }), [0, 0.22, 0], [H, 0, 0]); const hat = new THREE.Group(); hat.position.set(0.055, h - 0.035, 0.03); hat.rotation.set(0.1, 0, -0.2); g.add(hat); part(hat, new THREE.LatheGeometry([[0.152, 0], [0.158, 0.02], [0.152, 0.075], [0.135, 0.09], [0.001, 0.094]].map(([x, y]) => new THREE.Vector2(x, y)), 26), M('#1f3157', { roughness: 0.8 }), [0, 0, 0]); part(hat, new THREE.TorusGeometry(0.157, 0.009, 6, 28), M(TANGERINE, { roughness: 0.7 }), [0, 0.02, 0], [H, 0, 0]); part(hat, new THREE.BoxGeometry(0.06, 0.016, 0.008), M('#e0b85a', { metalness: 0.6, roughness: 0.3 }), [0, 0.052, -0.156]); }
  { const g = m.npcs.winnie, wool = M('#b98ac6', { roughness: 0.95 }), hand = M('#edb893', { roughness: 0.6 }); for (const s of [-1, 1]) arm(g, [s * 0.225, 0.84, 0], [s * 0.1, 0.68, -0.25], 0.045, wool, hand); part(g, new THREE.SphereGeometry(0.07, 14, 10), M(TANGERINE, { roughness: 1 }), [0, 0.63, -0.27]); for (const s of [-1, 1]) part(g, new THREE.CylinderGeometry(0.006, 0.006, 0.26, 6), GRAY, [s * 0.05, 0.74, -0.28], [0.3, 0, s * 0.55]); }
  { const g = theo, sleeve = M('#4f9a62', { roughness: 0.9 }), hand = M('#d79a6c', { roughness: 0.6 }); for (const s of [-1, 1]) arm(g, [-0.02, 0.72, s * 0.17], [-0.24, 0.68, s * 0.1], 0.036, sleeve, hand); }
}
