// Sign Here's world: a fenced yard in the desert, a trailer, a generator, six old neon signs that matter and seven
// that don't, a gate with an arch over it, and a line of cars outside. The facts (where things are) come from data.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { builder, rnd } from '../build-kit.js';
import { person } from '../pill-cast.js';
import * as D from './data.js';
import * as X from './textures.js';
import { soft } from '../../soft-lamps.js';

const H = Math.PI / 2, { C } = X, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const SKY = '#4a1f5e';

export function buildWorld() {
  const root = new THREE.Group(), K = builder(root), { bb, block, solid, hit, mesh, group, pic, cyl, orb, rod, keep, deaf, M, W } = K;
  const m = { letters: [], rack: [], toppers: [], decor: {}, lights: {}, figures: [], knobs: [], valves: [] };
  const { x: YX, z: YZ, gate: GX } = D.YARD;

  // ---------- Materials ----------
  const lits = new Map();
  const lit = (color, k = 1.35) => { const id = `${color}|${k}`; if (!lits.has(id)) { const o = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false }); o.userData.noCast = true; lits.set(id, o); } return lits.get(id); };
  const GLASS = M('#8d84ad', { roughness: 0.35, metalness: 0.1 }), DIM = M('#5c5480', { roughness: 0.4 });
  const steel = M('#8d93b8', { metalness: 0.4, roughness: 0.4 }), ledge = M('#8d93b8', { metalness: 0.15, roughness: 0.7 }), dark = M('#241a3c', { roughness: 0.6 }), black = M('#150d26', { roughness: 0.6 }), pole = M('#544a76', { roughness: 0.55, metalness: 0.2 }), red = M('#c9302f', { roughness: 0.4 }), wood = M('#7a4a3e', { roughness: 0.85 }), cream = M('#efe6d0', { roughness: 0.6 }), rubber = M('#1d1730', { roughness: 0.95 });
  const dirt = W(512, 512, X.dirt), slab = W(512, 512, X.slab, { roughness: 0.55 }), tin = W(512, 256, X.tin, { roughness: 0.6, metalness: 0.15 }), rock = W(256, 256, X.rock);

  // Strokes [{ pts, closed, sharp }] made into one mesh of glass tube
  const tube = (strokes, r = 0.028) => mergeGeometries(strokes.map(({ pts, closed = false, sharp = false }) => {
    if (!sharp) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => V3(x, y, 0)), closed), Math.max(12, pts.length * 7), r, 7, closed); return closed ? g : mergeGeometries([g, ...[pts[0], pts.at(-1)].map(([x, y]) => new THREE.SphereGeometry(r, 8, 6).translate(x, y, 0))]); } // (round at both ends)
    // straight pieces with a ball on every corner, so the corners stay round
    const list = closed ? [...pts, pts[0]] : pts, geos = [];
    list.forEach(([x, y], i) => { geos.push(new THREE.SphereGeometry(r, 8, 6).translate(x, y, 0)); if (i) geos.push(K.rodGeo([...list[i - 1], 0], [x, y, 0], r, 7)); });
    return mergeGeometries(geos);
  }));
  // Points along a stroke, about every few centimeters
  const along = ({ pts, closed = false, sharp = false }) => {
    if (!sharp) return new THREE.CatmullRomCurve3(pts.map(([x, y]) => V3(x, y, 0)), closed).getPoints(pts.length * 8);
    const list = (closed ? [...pts, pts[0]] : pts).map(([x, y]) => V3(x, y, 0)); return list.slice(1).flatMap((q, i) => Array.from({ length: 12 }, (_, j) => list[i].clone().lerp(q, j / 11)));
  };
  // The thin wire that carries the tubes: whatever comes near one of the holds ([from, to]: a post, a ledge) is tied to it, and every
  // piece that's still loose to its nearest neighbor. Measured in the drawing's own size (k)
  const brace = (strokes, holds, r, k) => {
    const near = (p, [a, b]) => new THREE.Line3(a, b).closestPointToPoint(p, true, V3()), rods = [], tie = (p, q) => { if (p.distanceTo(q) > r) rods.push(K.rodGeo(p.toArray(), q.toArray(), 0.0085 / k, 5)); };
    const closest = (list, to) => { let best = [9]; for (const p of list) { const q = to(p), d = p.distanceTo(q); if (d < best[0]) best = [d, p, q]; } return best; }, toList = (list) => (p) => { let q = list[0]; for (const o of list) if (p.distanceTo(o) < p.distanceTo(q)) q = o; return q; };
    const parts = []; for (const o of strokes) { let one = along(o); for (let i = parts.length - 1; i >= 0; i--) if (closest(one, toList(parts[i]))[0] < 2.2 * r) one = [...one, ...parts.splice(i, 1)[0]]; parts.push(one); }
    const held = [], loose = []; for (const o of parts) { let any = false; for (const h of holds) { const [d, p, q] = closest(o, (v) => near(v, h)); if (d > 0.3 / k) continue; any = true; tie(p, q); const [d2, p2, q2] = closest(o.filter((v) => v.distanceTo(p) > 0.5 / k), (v) => near(v, h)); if (d2 < 0.3 / k) tie(p2, q2); } (any ? held : loose).push(o); }
    while (loose.length) { const all = held.flat(), [, p, q, o] = loose.map((l) => { const a = all.length ? closest(l, toList(all)) : [9], b = holds.map((h) => closest(l, (v) => near(v, h))).sort((c, e) => c[0] - e[0])[0]; return [...(a[0] < b[0] ? a : b), l]; }).sort((a, b) => a[0] - b[0])[0]; tie(p, q); held.push(o); loose.splice(loose.indexOf(o), 1); }
    return mergeGeometries(rods);
  };
  // Short pegs that hold tubes in front of a board, `deep` behind them
  const pegs = (strokes, deep, parent, z = 0) => { const o = mesh(mergeGeometries(strokes.flatMap((q) => { const list = along(q), n = Math.max(1, Math.round(list.reduce((a, p, i) => a + (i ? p.distanceTo(list[i - 1]) : 0), 0) / 0.75)); return Array.from({ length: n + 1 }, (_, i) => { const p = list[Math.round((0.06 + (i / n) * 0.88) * (list.length - 1))]; return K.rodGeo([p.x, p.y, z], [p.x, p.y, -deep], 0.011, 6); }); })), pole, [0, 0, 0], parent); o.castShadow = false; return o; };
  // A drawing in tubes: { color: strokes }. on(true) lights it. Each color is one mesh
  const drawing = (parent, shape, { at = [0, 0, 0], k = 1, r = 0.028, holds = null } = {}) => {
    const g = group(at, parent); g.scale.setScalar(k); if (holds) mesh(brace(Object.values(shape).flat(), holds, r, k), black, [0, 0, 0], g).castShadow = false;
    const parts = Object.entries(shape).map(([color, strokes]) => { const o = mesh(tube(strokes, r), GLASS, [0, 0, 0], g); o.castShadow = o.receiveShadow = false; o.userData.lit = lit(color); return o; });
    g.on = (v) => { for (const o of parts) o.material = v ? o.userData.lit : GLASS; };
    g.strokes = Object.values(shape).flat(); keep(g); deaf(g); return g;
  };
  const glow = (color, at, reach = 9) => { const l = soft(new THREE.PointLight(color, 0, reach, 1.4)); l.position.set(...at); root.add(l); return l; };

  // ---------- The desert ----------
  // (in pieces, and only around the yard: one giant sheet just under the concrete can show through it)
  { const e = 0.3, sheet = (x0, z0, x1, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.ceil((x1 - x0) / 20), Math.ceil((z1 - z0) / 20)).rotateX(-H).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5, -p.getZ(i) / 5); const o = mesh(g, dirt, [0, -0.02, 0]); o.castShadow = false; }; sheet(-120, -120, 120, -YZ + e); sheet(-120, YZ - e, 120, 120); sheet(-120, -YZ, -YX + e, YZ); sheet(YX - e, -YZ, 120, YZ); solid([-YX - 4, -0.6, -24], [YX + 4, 0, YZ + 4]); }
  { const s = mesh(new THREE.SphereGeometry(170, 40, 24), new THREE.MeshBasicMaterial({ map: K.tex(2048, 1024, X.sky), side: THREE.BackSide, fog: false, toneMapped: false }), [0, 0, 0]); s.castShadow = s.receiveShadow = false; s.rotation.y = -0.7; deaf(s); keep(s); m.sky = s; }
  { const o = mesh(new THREE.SphereGeometry(4.2, 28, 20), new THREE.MeshBasicMaterial({ color: '#ffeccb', fog: false }), [58, 56, -118]); o.castShadow = o.receiveShadow = false; deaf(o); }
  { const r = rnd(31); for (const [x, z, w, h] of [[-92, -70, 34, 17], [-58, -108, 22, 24], [-6, -132, 40, 14], [52, -112, 26, 20], [98, -58, 30, 26], [110, 30, 24, 15], [-112, 10, 26, 19], [-84, 74, 30, 14], [30, 122, 46, 16]]) { cyl(w * 0.5, h * 0.42, rock, [x, h * 0.21, z], [0, r() * 3, 0], w * 0.4, 9); cyl(w * 0.33, h * 0.6, rock, [x, h * 0.7, z], [0, r() * 3, 0], w * 0.3, 9); } }
  // power poles along the highway, and the highway
  for (let x = -120; x < 120; x += 20) bb([x, -0.015, -31], [x + 20, 0.004, -24.5], M('#332a4c', { roughness: 0.8 })); for (let x = -114; x < 116; x += 6) bb([x, 0.004, -27.85], [x + 2.6, 0.01, -27.65], M('#d9b54a'));
  for (let i = -3; i <= 3; i++) { const x = i * 22 + 9; cyl(0.14, 8, wood, [x, 4, -34]); bb([x - 1.1, 7.2, -34.07], [x + 1.1, 7.36, -33.93], wood); if (i < 3) for (const s of [-1, 1]) K.pipe([[x + s, 7.4, -34], [x + 11 + s, 6.5, -34], [x + 22 + s, 7.4, -34]], 0.018, black, 14); }
  const cactus = (x, z, h) => { const g = M('#3f6a55', { roughness: 0.9 }); cyl(0.17 * h, h * 0.9, g, [x, h * 0.45 - 0.05, z], undefined, 0.15 * h, 26); orb(0.15 * h, g, [x, h * 0.9, z], undefined, 26); for (const s of [-1, 1]) { const y = h * (s > 0 ? 0.42 : 0.56); K.pipe([[x, y, z], [x + s * 0.34 * h, y, z], [x + s * 0.4 * h, y + 0.12 * h, z], [x + s * 0.4 * h, y + 0.36 * h, z]], 0.085 * h, g, 22); orb(0.085 * h, g, [x + s * 0.4 * h, y + 0.36 * h, z], undefined, 22); } };
  for (const [x, z, h] of [[-21, -17, 3.4], [23, -19, 2.8], [-24, 6, 3], [22, 10, 3.6], [-9, 20, 2.6], [12, 22, 3.1], [-34, -38, 4], [36, -40, 4.2]]) cactus(x, z, h);

  // ---------- The yard ----------
  { const g = new THREE.PlaneGeometry(YX * 2, YZ * 2).rotateX(-H); g.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 6.5 : 7.5); }); const o = mesh(g, slab, [0, 0.002, 0]); o.castShadow = false; }
  const fence = (a, b) => { block(a, b, tin, 2.6); bb([a[0] - 0.04, b[1], a[2] - 0.04], [b[0] + 0.04, b[1] + 0.07, b[2] + 0.04], pole); };
  fence([-YX - 0.16, 0, -YZ], [-YX, 2.3, YZ]); fence([YX, 0, -YZ], [YX + 0.16, 2.3, YZ]); fence([-YX - 0.16, 0, YZ], [YX + 0.16, 2.3, YZ + 0.16]); fence([-YX - 0.16, 0, -YZ - 0.16], [-GX - 0.75, 2.3, -YZ]); fence([GX + 0.75, 0, -YZ - 0.16], [YX + 0.16, 2.3, -YZ]);
  const bounds = [{ min: [-YX - 1, 2.2, -YZ - 1], max: [-YX, 9, YZ + 1] }, { min: [YX, 2.2, -YZ - 1], max: [YX + 1, 9, YZ + 1] }, { min: [-YX - 1, 2.2, YZ], max: [YX + 1, 9, YZ + 1] }, { min: [-YX - 1, 2.2, -YZ - 1], max: [-GX, 9, -YZ] }, { min: [GX, 2.2, -YZ - 1], max: [YX + 1, 9, -YZ] }, { min: [-GX - 1.6, 0, -19], max: [-GX + 0.06, 9, -YZ - 0.16] }, { min: [GX - 0.06, 0, -19], max: [GX + 1.6, 9, -YZ - 0.16] }, { min: [-GX - 1.6, 0, -17], max: [GX + 1.6, 9, -16.4] }];

  // the gate, and the arch over it
  for (const s of [-1, 1]) { block([s * GX + (s > 0 ? 0 : -0.75), 0, -YZ - 0.55], [s * GX + (s > 0 ? 0.75 : 0), 5.4, -YZ + 0.2], dark); for (let i = 0; i < 9; i++) orb(0.055, lit('#ffd9a0', 0.62), [s * (GX + 0.375), 0.7 + i * 0.5, -YZ + 0.24]); }
  bb([-GX - 0.77, 4.1, -YZ - 0.5], [GX + 0.77, 6.1, -YZ + 0.14], black); bb([-GX - 0.85, 6.1, -YZ - 0.55], [GX + 0.85, 6.24, -YZ + 0.2], steel); bb([-GX - 0.85, 3.98, -YZ - 0.58], [GX + 0.85, 4.1, -YZ + 0.23], steel);
  const words = (str, y, h, z, color, spacing) => [...str].map((ch, i) => { if (ch === ' ') return null; const o = mesh(new THREE.PlaneGeometry(h * 0.8, h), new THREE.MeshBasicMaterial({ map: K.tex(160, 200, (c, a, b, v) => X.letter(c, a, b, v ?? { ch, color })), transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(0.75, 0.75, 0.75) }), [(i - (str.length - 1) / 2) * spacing, y, z]); o.castShadow = o.receiveShadow = false; o.userData.ch = ch; o.userData.color = color; deaf(o); keep(o); return o; }).filter(Boolean);
  m.arch = words('YOU MADE IT', 5.08, 0.94, -YZ + 0.17, '#ffb21f', 0.52); m.arch.forEach((o) => { o.visible = false; });
  { const o = pic(4.6, 0.62, (c, w, h) => { c.fillStyle = '#150d26'; c.fillRect(0, 0, w, h); X.text(c, 'DOT\'S SIGN YARD', w / 2, h * 0.55, X.UI(h * 0.74), '#f4ead2', { max: w * 0.96 }); }, [0, 6.62, -YZ + 0.1], [0, 0, 0], 768); keep(o); bb([-2.4, 6.24, -YZ - 0.05], [2.4, 6.98, -YZ + 0.085], dark); }
  m.archBulbs = [0, 1, 2].map((k) => { const list = []; for (let i = 0; i < 48; i++) if (i % 3 === k) { const u = i / 24, top = u < 1, x = -GX - 0.6 + ((u % 1) * (2 * GX + 1.2)); list.push(new THREE.SphereGeometry(0.05, 8, 6).translate(x, top ? 5.98 : 4.22, -YZ + 0.17)); } const o = mesh(mergeGeometries(list), DIM); o.castShadow = false; deaf(o); keep(o); return o; });
  m.gate = { leaves: [], solids: [], s: solid([-GX, 0, -YZ - 0.2], [GX, 3.4, -YZ - 0.02]) }; keep(m.gate.s); m.gate.s.userData.noDrop = true;
  for (const s of [-1, 1]) { const g = group([s * GX, 0, -YZ - 0.11]); const parts = []; const w = GX - 0.03; for (const y of [0.14, 1.75, 3.3]) parts.push([new THREE.BoxGeometry(w, 0.09, 0.07), '#8d93b8', [-s * w / 2, y, 0]]); for (let i = 0; i <= 7; i++) parts.push([new THREE.BoxGeometry(0.05, 3.2, 0.05), i % 7 ? '#544a76' : '#8d93b8', [-s * (0.03 + (i / 7) * (w - 0.06)), 1.72, 0]]); parts.push([new THREE.TorusGeometry(0.5, 0.04, 8, 30), '#ff3f8e', [-s * w * 0.5, 2.5, 0]]); g.add(K.painted(parts)); keep(g); m.gate.leaves.push(g); const o = solid([Math.min(0, -s * w), 0, -0.06], [Math.max(0, -s * w), 3.36, 0.06], g); o.userData.noDrop = true; m.gate.solids.push(o); }

  // the board that asks for the word, and the lever
  { const [x, , z] = D.BOARD; block([x - 0.75, 0, z - 0.28], [x + 0.75, 1.0, z + 0.08], dark); bb([x - 0.82, 1.0, z - 0.2], [x + 0.82, 2.06, z + 0.03], black); solid([x - 0.82, 1.0, z - 0.2], [x + 0.82, 2.06, z + 0.03]);
    m.board = pic(1.5, 0.94, (c, w, h, v) => X.board(c, w, h, v ?? {}), [x, 1.53, z + 0.045], [0, 0, 0], 640, root, { emissiveIntensity: 0.5 }); keep(m.board); hit([x - 0.8, 0.9, z - 0.15], [x + 0.8, 2.05, z + 0.16], 'board'); }
  { const [x, , z] = D.LEVER; block([x - 0.5, 0, z - 0.3], [x + 0.5, 1.15, z + 0.2], dark); bb([x - 0.5, 1.15, z - 0.3], [x + 0.5, 1.2, z + 0.2], steel); m.lever = group([x, 1.18, z - 0.05]); m.lever.add(K.painted([[new THREE.CylinderGeometry(0.035, 0.035, 0.7, 12), '#c7cbe2', [0, 0.35, 0]], [new THREE.CapsuleGeometry(0.06, 0.2, 6, 14), '#ff3b2f', [0, 0.74, 0], [0, 0, H]]])); m.lever.rotation.x = -0.75; keep(m.lever); mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 20), steel, [x, 1.18, z - 0.05], root, [0, 0, H]);
    solid([x - 0.2, 1.2, z - 0.66], [x + 0.2, 1.95, z + 0.54], root, false); m.leverLamp = mesh(new THREE.SphereGeometry(0.07, 16, 12), DIM, [x + 0.36, 1.27, z + 0.08]); keep(m.leverLamp); hit([x - 0.52, 0.5, z - 0.5], [x + 0.52, 2.15, z + 0.45], 'lever'); const s = pic(0.9, 0.34, (c, w, h) => X.tag(c, w, h, { t: 'OPEN THE GATE', edge: C.red }), [x, 0.72, z + 0.212], [0, 0, 0], 384); keep(s); }

  // ---------- The four word signs ----------
  D.SIGNS.forEach((s, n) => {
    const [x, z] = s.at, w = D.signWidth(n), g = group([x, 0, z], root, s.ry), box = K.painted([[new THREE.BoxGeometry(w, 1.24, 0.28), '#2b1f4a', [0, 2.02, -0.16]], [new THREE.BoxGeometry(w + 0.12, 0.08, 0.36), '#8d93b8', [0, 2.66, -0.16]], [new THREE.BoxGeometry(w + 0.12, 0.08, 0.36), '#8d93b8', [0, 1.38, -0.16]], ...[-1, 1].flatMap((k) => [[new THREE.BoxGeometry(0.08, 1.24, 0.36), '#8d93b8', [k * (w / 2 + 0.02), 2.02, -0.16]], [new THREE.CylinderGeometry(0.07, 0.07, 4.0, 12), '#544a76', [k * (w / 2 - 0.35), 2.0, -0.36]]]), [new THREE.BoxGeometry(w * 0.86, 0.5, 0.5), '#3a2f5c', [0, 0.25, -0.24]], [new THREE.BoxGeometry(w * 0.86 + 0.06, 0.06, 0.56), '#544a76', [0, 0.52, -0.24]], [new THREE.BoxGeometry(0.07, 0.84, 0.03), '#544a76', [0, 0.95, -0.04]], [new THREE.CylinderGeometry(0.3, 0.3, 0.022, 30), '#2b1f4a', [0, 0.98, -0.018], [H, 0, 0]]]);
    g.add(box); keep(g); deaf(box);
    const f = pic(w - 0.06, 1.16, (c, a, b) => X.face(c, a, b, { base: ['#4a1f4a', '#4a2f1e', '#15405e', '#24462a'][n], edge: s.color }), [0, 2.02, -0.012], [0, 0, 0], 512, g); deaf(f);
    // the letters
    m.letters[n] = [...s.word].map((ch, i) => { const o = mesh(new THREE.PlaneGeometry(D.LETTER.w, D.LETTER.h), new THREE.MeshBasicMaterial({ map: K.tex(160, 200, (c, a, b, v) => X.letter(c, a, b, v ?? { ch, color: s.color })), transparent: true, depthWrite: false, toneMapped: false }), [(i - (s.word.length - 1) / 2) * D.LETTER.w, D.LETTER.y, 0.012], g); o.castShadow = o.receiveShadow = false; deaf(o); return o; });
    // bulbs that chase each other round the edge
    const bulbs = [[], [], []]; const nx = Math.round(w / 0.19); let k = 0; for (let i = 0; i <= nx; i++) bulbs[k++ % 3].push([-w / 2 + (i / nx) * w, 2.66]); for (let i = nx; i >= 0; i--) bulbs[k++ % 3].push([-w / 2 + (i / nx) * w, 1.38]);
    const rows = bulbs.map((list) => { const o = mesh(mergeGeometries(list.map(([a, b]) => new THREE.SphereGeometry(0.036, 8, 6).translate(a, b, 0.045))), DIM, [0, 0, 0], g); o.castShadow = false; deaf(o); return o; });
    const top = drawing(g, X.PICTURES[s.word], { at: [0, 2.78, -0.1], k: 1.0, holds: [[V3(-w / 2, -0.09, 0), V3(w / 2, -0.09, 0)], ...[-1, 1].map((q) => [V3(q * (w / 2 - 0.35), 0, -0.26), V3(q * (w / 2 - 0.35), 1.2, -0.26)])] });
    const num = mesh(new THREE.CircleGeometry(0.27, 28), new THREE.MeshBasicMaterial({ map: K.tex(160, 160, (c, a, b, v) => X.disc(c, a, b, v ?? { t: '' })), transparent: true, color: '#e0e0e0' }), [0, 0.98, 0.0], g); num.castShadow = num.receiveShadow = false; deaf(num); num.visible = false;
    m.toppers[n] = { top, rows, num, color: s.color };
    // solid along the wall it stands at
    const c = Math.cos(s.ry), sn = Math.sin(s.ry), span = (u, v) => [x + c * u + sn * v, z - sn * u + c * v], A = span(-w / 2 - 0.06, -0.5), B = span(w / 2 + 0.06, 0.02), lo = [Math.min(A[0], B[0]), Math.min(A[1], B[1])], hi = [Math.max(A[0], B[0]), Math.max(A[1], B[1])];
    solid([lo[0], 0, lo[1]], [hi[0], 4.2, hi[1]]); const p = span(-w / 2, -0.1), q = span(w / 2, 0.12); hit([Math.min(p[0], q[0]), 0.6, Math.min(p[1], q[1])], [Math.max(p[0], q[0]), 2.8, Math.max(p[1], q[1])], 'sign', { sign: n });
    m.lights[n] = glow(s.color, [x + sn * 1.6, 2.5, z + c * 1.6], 9);
  });

  // ---------- The rack of loose letters ----------
  { const n = 6, x0 = D.RACK.x - 0.5, x1 = D.RACK.x + (n - 1) * D.RACK.step + 0.5, z = 12.3; block([x0, 0, z], [x1, 0.92, YZ - 0.05], wood); bb([x0 - 0.04, 0.92, z - 0.06], [x1 + 0.04, 0.98, YZ - 0.05], pole); bb([x0, 0.98, YZ - 0.18], [x1, 2.0, YZ - 0.06], dark); bb([x0 + 0.06, 0.98, z + 0.2], [x1 - 0.06, 1.016, z + 0.37], dark); bb([x0 + 0.06, 1.016, z + 0.33], [x1 - 0.06, 1.1, z + 0.37], dark); solid([x0, 0.92, z + 0.3], [x1, 2.0, YZ - 0.05]);
    const t = pic(2.6, 0.36, (c, w, h) => X.tag(c, w, h, { t: 'LOOSE LETTERS' }), [(x0 + x1) / 2, 2.22, YZ - 0.1], [0, Math.PI, 0], 512); keep(t); bb([(x0 + x1) / 2 - 1.32, 2, YZ - 0.094], [(x0 + x1) / 2 + 1.32, 2.42, YZ - 0.06], dark);
    for (let i = 0; i < n; i++) { const g = group([D.RACK.x + i * D.RACK.step, D.RACK.y, z + 0.27], root, Math.PI); g.add(K.painted([[new THREE.BoxGeometry(0.62, 0.78, 0.05), '#8f83b8', [0, 0, -0.03]]])); const f = mesh(new THREE.PlaneGeometry(0.6, 0.76), new THREE.MeshStandardMaterial({ map: K.tex(192, 240, (c, a, b, v) => X.plate(c, a, b, v ?? { ch: '' })), roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.25 }), [0, 0, 0.001], g); f.material.emissiveMap = f.material.map; f.castShadow = false; g.rotation.x = 0; keep(g); g.face = f; m.rack.push(g); hit([D.RACK.x + i * D.RACK.step - 0.36, 0.96, z - 0.02], [D.RACK.x + i * D.RACK.step + 0.36, 1.86, z + 0.42], 'letter', { letter: i }); } }

  // ---------- Big Red ----------
  { const { x, z } = D.ROOSTER, half = 2.35; block([-YX, 0, z - half], [x + 0.5, 0.62, z + half], dark); bb([-YX, 0.62, z - half - 0.03], [x + 0.53, 0.68, z + half + 0.03], ledge); solid([-YX, 0.62, z - half], [x + 0.1, 5.8, z + half]);
    bb([x - 0.26, 1.55, z - half], [x - 0.12, 5.75, z + half], M('#1b1234', { roughness: 0.7 })); for (const s of [-1, 1]) cyl(0.09, 5.75, pole, [x - 0.36, 2.88, z + s * (half - 0.25)]); bb([x - 0.28, 5.75, z - half - 0.05], [x - 0.1, 5.83, z + half + 0.05], steel); bb([x - 0.28, 1.5, z - half - 0.05], [x - 0.1, 1.56, z + half + 0.05], steel);
    const g = group([x - 0.02, 1.8, z], root, H); g.scale.setScalar(1.04); m.rooster = Object.fromEntries(D.PARTS.map((q, i) => { const o = mesh(tube(X.ROOSTER_SHAPE[q], 0.04), GLASS, [0, 0, i * 0.004], g); o.castShadow = o.receiveShadow = false; return [q, o]; })); m.legs = mesh(tube(X.LEGS, 0.034), GLASS, [0, 0, 0], g); m.legs.castShadow = false; pegs([...Object.values(X.ROOSTER_SHAPE).flat(), ...X.LEGS], 0.1, g); keep(g); deaf(g); m.roosterG = g;
    // the pipe with four valves
    rod([x + 0.62, 0.96, z - 2.1], [x + 0.62, 0.96, z + 2.1], 0.05, steel, 12); for (const s of [-1, 0, 1]) rod([x + 0.35, 0.68, z + s * 2], [x + 0.62, 0.96, z + s * 2], 0.04, steel, 10);
    for (let i = 0; i < 4; i++) { const [vx, , vz] = D.valveAt(i), w = group([vx - 0.02, 1.02, vz]); w.add(K.painted([[new THREE.TorusGeometry(0.15, 0.024, 8, 26), '#ff3f8e', [0, 0, 0], [0, H, 0]], ...[0, 1].map((k) => [new THREE.CylinderGeometry(0.014, 0.014, 0.29, 8), '#ff3f8e', [0, 0, 0], [k * H, 0, 0]]), [new THREE.SphereGeometry(0.035, 12, 8), '#f4ead2', [0.01, 0, 0]]])); keep(w); deaf(w);
      const t = pic(0.72, 0.36, (c, a, b, v) => X.tag(c, a, b, v ?? { t: '', sub: '' }), [vx + 0.0, 1.42, vz], [0, H, 0], 320, root, { emissiveIntensity: 0.4 }); keep(t); bb([vx - 0.05, 1.23, vz - 0.37], [vx - 0.012, 1.61, vz + 0.37], dark); rod([vx - 0.08, 0.96, vz], [vx - 0.03, 1.3, vz], 0.02, steel); m.valves.push({ wheel: w, tag: t }); hit([vx - 0.2, 0.72, vz - 0.42], [vx + 0.14, 1.66, vz + 0.42], 'valve', { part: i }); }
    solid([x + 0.5, 0, z - 2.2], [x + 0.74, 1.6, z + 2.2], root, false);
    m.lights.rooster = glow('#ff5a3c', [x + 2, 3.4, z], 12);
    const [cx, , cz] = D.NOTES.chart.at; cyl(0.05, 1.5, pole, [cx - 0.075, 0.75, cz]); bb([cx - 0.06, 1.0, cz - 0.52], [cx - 0.01, 2.1, cz + 0.52], dark); solid([cx - 0.1, 0, cz - 0.52], [cx, 2.1, cz + 0.52]); const o = pic(0.98, 1.04, (c, a, b) => X.gasChart(c, a, b, { gases: D.GASES }), [cx + 0.004, 1.55, cz], [0, H, 0], 512, root, { emissiveIntensity: 0.3 }); keep(o); hit([cx - 0.06, 0.95, cz - 0.56], [cx + 0.1, 2.12, cz + 0.56], 'note', { note: 'chart' }); }

  // ---------- Lola the diver ----------
  { const { x, z } = D.DIVER, half = 3.75; block([x - 0.5, 0, z - half], [YX, 0.62, z + half], dark); bb([x - 0.53, 0.62, z - half - 0.03], [YX, 0.68, z + half + 0.03], ledge); solid([x - 0.1, 0.62, z - half], [YX, 5.8, z + half]);
    bb([x + 0.12, 1.55, z - half], [x + 0.26, 5.85, z + half], M('#151a3c', { roughness: 0.7 })); for (const s of [-1, 0, 1]) cyl(0.09, 5.85, pole, [x + 0.36, 2.92, z + s * (half - 0.3)]); bb([x + 0.1, 5.85, z - half - 0.05], [x + 0.28, 5.93, z + half + 0.05], steel); bb([x + 0.1, 1.5, z - half - 0.05], [x + 0.28, 1.56, z + half + 0.05], steel);
    const G = group([x + 0.02, 3.05, z], root, -H); keep(G); deaf(G);
    X.LOLA.forEach((q, f) => { const g = group([(f - 2) * D.DIVER.step, q.y, 0], G), make = (strokes, color) => { if (!strokes.length) return null; const o = mesh(tube(strokes, 0.032), GLASS, [0, 0, 0], g); o.castShadow = o.receiveShadow = false; o.userData.lit = lit(color); return o; }; const parts = [make(q.suit.map((pts) => ({ pts })), '#ff3f8e'), make(q.skin, '#ffd3b0'), make(q.splash ?? [], '#19e3ff')].filter(Boolean); pegs([...q.suit.map((pts) => ({ pts })), ...q.skin, ...(q.splash ?? [])], 0.105, g);
      const d = mesh(new THREE.CircleGeometry(0.21, 24), new THREE.MeshBasicMaterial({ map: K.tex(128, 128, (c, a, b, v) => X.disc(c, a, b, v ?? { t: 1 })), transparent: true, color: '#dcdcdc' }), [(f - 2) * D.DIVER.step, -1.16, -0.09], G); d.castShadow = d.receiveShadow = false;
      m.figures.push({ g, num: d, on: (v) => { for (const o of parts) o.material = v ? o.userData.lit : GLASS; } }); });
    // the ladder and the water, always the same
    m.pool = [drawing(G, { '#f2ff2b': [{ pts: [[-3.5, -0.86], [-3.5, 1.0]] }, { pts: [[-3.2, -0.86], [-3.2, 0.7]] }, ...[-0.6, -0.2, 0.2, 0.6].map((y) => ({ pts: [[-3.5, y], [-3.2, y]] })), { pts: [[-3.5, 1.0], [-2.45, 1.0]] }] }, { k: 1 }), drawing(G, { '#19e3ff': [0, 1].map((k) => ({ pts: Array.from({ length: 21 }, (_, i) => [0.9 + i * 0.13, -0.62 - k * 0.2 + Math.sin(i * 1.25 + k) * 0.06]) })) }, { k: 1 })]; for (const o of m.pool) pegs(o.strokes, 0.105, o);
    for (let k = 0; k < 5; k++) { const [kx, , kz] = D.knobAt(k); bb([kx - 0.06, 0.68, kz - 0.2], [kx + 0.34, 1.14, kz + 0.2], M('#3a2f5c')); const b = mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.09, 24), red, [kx - 0.09, 0.86, kz], root, [0, 0, H]); keep(b); const t = pic(0.3, 0.13, (c, a, h) => X.tag(c, a, h, { t: `SWITCH ${k + 1}`, edge: C.blue }), [kx - 0.064, 1.065, kz], [0, -H, 0], 192); keep(t); m.knobs.push(b); hit([kx - 0.2, 0.66, kz - 0.3], [kx + 0.2, 1.26, kz + 0.3], 'knob', { knob: k }); }
    solid([D.knobAt(0)[0] - 0.06, 0, z - 2.15], [x - 0.5, 1.14, z + 2.15], root, false);
    m.lights.diver = glow('#5fd6ff', [x - 2, 3.4, z], 12);
    const [px, , pz] = D.NOTES.plaque.at; cyl(0.05, 1.05, pole, [px, 0.52, pz]); bb([px + 0.01, 1.05, pz - 0.44], [px + 0.06, 1.75, pz + 0.44], dark); solid([px, 0, pz - 0.44], [px + 0.1, 1.75, pz + 0.44]); const o = pic(0.82, 0.64, (c, a, b) => X.sheet(c, a, b, { title: 'LOLA THE DIVER', body: 'She climbs, jumps, tucks,\ndives and splashes.\n\nPress E to read', size: 0.085 }), [px + 0.002, 1.4, pz], [0, -H, 0], 420, root, { emissiveIntensity: 0.3 }); keep(o); hit([px - 0.1, 1.0, pz - 0.48], [px + 0.06, 1.8, pz + 0.48], 'note', { note: 'plaque' }); }

  // ---------- Dot's corner: the trailer, the generator, a chair ----------
  { const x0 = 6.4, x1 = 11.4, z0 = 8.7, z1 = 11.1, silver = M('#b9bdd6', { metalness: 0.35, roughness: 0.58 }), stripe = M('#19b7d6', { roughness: 0.4 });
    for (const x of [x0 + 1.1, x1 - 1.3]) for (const [z, s] of [[z0, -1], [z1, 1]]) { K.bake(new THREE.CircleGeometry(0.42, 30, 0.216, Math.PI - 0.432), black, [x, 0.34, z + s * 0.012], [0, s < 0 ? Math.PI : 0, 0]); cyl(0.34, 0.22, rubber, [x, 0.34, z - s * 0.08], [H, 0, 0], 0.34, 32); cyl(0.16, 0.26, steel, [x, 0.34, z - s * 0.085], [H, 0, 0], 0.16, 24); } // (each wheel under its arch)
    { const shape = new THREE.Shape(), r = 0.85, a = x0, b = x1, y0 = 0.42, y1 = 2.75; shape.moveTo(a + 0.3, y0); shape.lineTo(b - 0.3, y0); shape.quadraticCurveTo(b, y0, b, y0 + 0.3); shape.lineTo(b, y1 - r); shape.quadraticCurveTo(b, y1, b - r, y1); shape.lineTo(a + r, y1); shape.quadraticCurveTo(a, y1, a, y1 - r); shape.lineTo(a, y0 + 0.3); shape.quadraticCurveTo(a, y0, a + 0.3, y0); K.bake(new THREE.ExtrudeGeometry(shape, { depth: z1 - z0 - 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 10 }), silver, [0, 0, z0 + 0.06]); solid([x0 - 0.06, 0, z0 - 0.02], [x1 + 0.06, 2.8, z1 + 0.06]); }
    bb([x0 + 0.2, 1.02, z0 - 0.02], [x1 - 0.2, 1.16, z0 + 0.02], stripe); bb([8.75, 0.5, z0 - 0.05], [9.65, 2.4, z0 + 0.02], M('#8fd6d0', { roughness: 0.5 })); orb(0.04, steel, [9.52, 1.4, z0 - 0.07]); block([8.65, 0, z0 - 0.55], [9.75, 0.2, z0], steel);
    m.window = mesh(new THREE.PlaneGeometry(1.1, 0.6), lit('#ffcf8a', 0.85), [10.5, 1.72, z0 - 0.02], root, [0, Math.PI, 0]); m.window.castShadow = false; bb([9.88, 1.36, z0 - 0.05], [11.12, 1.42, z0 + 0.02], steel); bb([9.88, 2.02, z0 - 0.05], [11.12, 2.08, z0 + 0.02], steel); keep(m.window);
    const [px, , pz] = [D.NOTES.postcard.at[0], 0, z0]; bb([px - 0.62, 1.12, pz - 0.05], [px + 0.62, 2.0, pz - 0.005], M('#a9744f')); const o = pic(0.94, 0.66, X.postcard, [px, 1.56, pz - 0.058], [0, Math.PI, 0], 640, root, { emissiveIntensity: 0.25 }); keep(o); for (const s of [-1, 1]) orb(0.022, red, [px + s * 0.43, 1.87, pz - 0.065]); hit([px - 0.6, 1.1, pz - 0.16], [px + 0.6, 2.02, pz - 0.02], 'note', { note: 'postcard' });
    m.bulbTrailer = true; }
  { const [x, , z] = D.GENERATOR; block([x - 0.8, 0.12, z - 0.45], [x + 0.8, 1.0, z + 0.45], red); bb([x - 0.86, 0, z - 0.5], [x + 0.86, 0.12, z + 0.5], black); bb([x - 0.7, 1.0, z - 0.35], [x + 0.2, 1.12, z + 0.35], black); cyl(0.07, 0.4, steel, [x + 0.5, 1.2, z + 0.1]); for (let i = 0; i < 5; i++) bb([x - 0.68, 0.32 + i * 0.12, z - 0.458], [x - 0.1, 0.38 + i * 0.12, z - 0.45], black); cyl(0.17, 0.06, steel, [x + 0.34, 0.6, z - 0.47], [H, 0, 0], 0.17, 26);
    m.cord = group([x + 0.34, 0.6, z - 0.5]); m.cord.add(K.painted([[new THREE.CapsuleGeometry(0.032, 0.16, 6, 12), '#f2ff2b', [0, 0, -0.05], [0, 0, H]]])); keep(m.cord); m.rope = mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 6).translate(0, 0.5, 0).rotateX(-H), cream, [x + 0.34, 0.6, z - 0.5]); m.rope.scale.z = 0.05; keep(m.rope);
    m.genLamp = mesh(new THREE.SphereGeometry(0.05, 14, 10), DIM, [x + 0.62, 0.86, z - 0.46]); keep(m.genLamp); hit([x - 0.8, 0.1, z - 0.75], [x + 0.8, 1.15, z + 0.4], 'cord'); m.generator = m.genLamp; const t = pic(0.7, 0.2, (c, w, h) => X.tag(c, w, h, { t: 'PULL ME', edge: C.red }), [x + 0.1, 1.24, z - 0.36], [0, Math.PI, 0], 256, root, { emissiveIntensity: 0.4 }); keep(t); bb([x - 0.26, 1.12, z - 0.345], [x + 0.46, 1.35, z - 0.32], black); }
  { const [x, , z] = D.DOT; m.dot = person(K, root, [x, 0, z], -0.7, { skin: '#e3b08c', top: '#19b7d6', bottom: '#3c3566', trim: '#f2ff2b', hair: '#f4f0fa', hairStyle: 'beehive', glasses: '#ff3f8e', scarf: '#ff3f8e', tall: 1.52 }); solid([x - 0.24, 0, z - 0.24], [x + 0.24, 1.5, z + 0.24], root, false); hit([x - 0.32, 0, z - 0.32], [x + 0.32, 2.0, z + 0.32], 'dot');
    // a lawn chair, a cooler with a lamp on it
    const cx = x + 1.5, cz = z - 0.6; for (const s of [-1, 1]) { rod([cx + s * 0.3, 0, cz - 0.28], [cx + s * 0.3, 0.46, cz + 0.24], 0.018, steel); rod([cx + s * 0.3, 0, cz + 0.28], [cx + s * 0.3, 0.46, cz - 0.24], 0.018, steel); rod([cx + s * 0.3, 0.44, cz + 0.24], [cx + s * 0.3, 1.05, cz + 0.42], 0.018, steel); rod([cx + s * 0.3, 0.447, cz - 0.25], [cx + s * 0.3, 0.447, cz + 0.25], 0.014, steel); } for (let i = 0; i < 4; i++) { bb([cx - 0.3, 0.44, cz - 0.24 + i * 0.125], [cx + 0.3, 0.455, cz - 0.15 + i * 0.125], i % 2 ? M('#ff3f8e') : cream); } for (let i = 0; i < 4; i++) K.bake(new THREE.BoxGeometry(0.6, 0.1, 0.012), i % 2 ? M('#ff3f8e') : cream, [cx, 0.56 + i * 0.13, cz + 0.275 + i * 0.038], [0.28, 0, 0]); solid([cx - 0.32, 0, cz - 0.28], [cx + 0.32, 1.05, cz + 0.42], root, false); }
  // Fuse, a sausage dog
  { const [x, , z] = D.DOG, g = group([x, 0, z], root, -2.1), brown = '#8a4a2f', tan = '#d18f58'; g.add(K.painted([[new THREE.CapsuleGeometry(0.1, 0.42, 6, 18), brown, [0, 0.2, 0], [H, 0, 0]], ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => [new THREE.CapsuleGeometry(0.032, 0.06, 4, 10), tan, [a * 0.06, 0.06, b * 0.19]]), [new THREE.TorusGeometry(0.075, 0.017, 8, 20), '#f2ff2b', [0, 0.275, 0.27], [0.7, 0, 0]]]));
    m.dogHead = group([0, 0.34, 0.32], g); m.dogHead.add(K.painted([[new THREE.SphereGeometry(0.09, 16, 12), brown], [new THREE.CapsuleGeometry(0.042, 0.1, 5, 12), tan, [0, -0.02, 0.12], [H, 0, 0]], [new THREE.SphereGeometry(0.022, 10, 8), '#1a1028', [0, 0.005, 0.215]], ...[-1, 1].flatMap((s) => [[new THREE.SphereGeometry(0.013, 8, 6), '#1a1028', [s * 0.042, 0.03, 0.072]], [new THREE.SphereGeometry(0.05, 12, 8), '#6a3421', [s * 0.095, -0.03, -0.01], [0, 0, s * 0.2], [0.4, 1.4, 0.9]]])])); m.dogTail = group([0, 0.24, -0.3], g); m.dogTail.add(K.painted([[new THREE.CapsuleGeometry(0.016, 0.17, 4, 8), brown, [0, 0.07, -0.05], [-0.6, 0, 0]]])); keep(g); deaf(g); m.dog = g; hit([x - 0.4, 0, z - 0.4], [x + 0.4, 0.62, z + 0.4], 'dog'); solid([x - 0.2, 0, z - 0.24], [x + 0.2, 0.36, z + 0.24], root, false); }

  // ---------- The old signs that only want to be looked at ----------
  const old = (id, x, z, ry, y, k, base = true) => { const post = (px, y0, y1) => [V3(px / k, (y0 - y) / k, -0.12 / k), V3(px / k, (y1 - y) / k, -0.12 / k)], g = drawing(root, X.PICTURES[id], { at: [x, y, z], k, r: 0.032, holds: id === 'arrow' ? [-0.7, 0.7].map((q) => post(q, 2.7, 4.2)) : [post(0, 0.6, id === 'cactus' ? 3.8 : y + k * 1.2)] }); g.rotation.y = ry; m.decor[id] = g; if (!base) return; cyl(0.07, y + k * 1.2, pole, [x - Math.sin(ry) * 0.12, (y + k * 1.2) / 2, z - Math.cos(ry) * 0.12]); cyl(0.42, 0.16, black, [x - Math.sin(ry) * 0.12, 0.08, z - Math.cos(ry) * 0.12]); solid([x - 0.34, 0, z - 0.34], [x + 0.34, 2.4, z + 0.34], root, false); if (y < 1.9) { const q = new THREE.Box3().setFromObject(g); solid([q.min.x - 0.03, q.min.y - 0.03, q.min.z - 0.03], [q.max.x + 0.03, q.max.y, q.max.z + 0.03], root, false); } }; // (one that hangs low stops a head too)
  old('cactus', 0, -3.6, 0, 0.75, 0.98, false); { cyl(1.25, 0.5, M('#3a2f5c'), [0, 0.25, -3.6], undefined, 1.25, 56); cyl(1.32, 0.08, steel, [0, 0.52, -3.6], undefined, 1.32, 56); cyl(1.1, 0.06, dirt, [0, 0.55, -3.6], undefined, 1.1, 56); cyl(0.06, 3.4, pole, [0, 2.1, -3.72]); for (const [a, b] of [[1.25, 0.5], [0.9, 0.9], [0.5, 1.25]]) solid([-a, 0, -3.6 - b], [a, 0.56, -3.6 + b]); solid([-1.56, 0.56, -3.8], [1.56, 4.4, -3.5], root, false); for (const [a, b] of [[1.25, 0.5], [0.9, 0.9], [0.5, 1.25]]) solid([-a, 0.56, -3.6 - b], [a, 4.4, -3.6 + b], root, false); const r = rnd(3); for (let i = 0; i < 9; i++) { const a = r() * 6.3, q = 0.35 + r() * 0.6; orb(0.07 + r() * 0.08, i % 3 ? M('#8f6a78') : M('#5d9a74'), [Math.cos(a) * q, 0.62, -3.6 + Math.sin(a) * q]); } }
  old('star', -5.4, -7.6, 0.35, 2.5, 0.85); old('boot', 5.4, -7.6, -0.35, 1.5, 1.0); old('donut', -11.3, -8.6, 0.8, 2.2, 0.8); old('moon', 11.4, -8.9, -0.8, 2.3, 0.8); old('flamingo', -10.6, 9.2, 1.9, 0.7, 1.05); old('arrow', 9.0, 9.3, Math.PI, 3.1, 0.8, false); for (const s of [-1, 1]) cyl(0.035, 1.55, pole, [9 + s * 0.7, 3.425, 9.42]);

  // strings of bulbs from pole to pole
  { const poles = [[-6.5, 7.4], [-6.5, -1], [6.5, -1], [6.5, 6.6]], bulbs = [[], []]; for (const [x, z] of poles) { cyl(0.06, 4.4, pole, [x, 2.2, z]); cyl(0.3, 0.12, black, [x, 0.06, z]); solid([x - 0.09, 0, z - 0.09], [x + 0.09, 4.4, z + 0.09], root, false); }
    let n = 0; const line = ([x0, z0], [x1, z1], y0 = 4.35, y1 = 4.35) => { const pts = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 0.6, z0 + (z1 - z0) * u]; }); K.pipe(pts, 0.012, black, 26); for (let i = 1; i < 12; i++) bulbs[n++ % 2].push(new THREE.SphereGeometry(0.062, 10, 8).translate(pts[i][0], pts[i][1] - 0.075, pts[i][2])); };
    line(poles[0], poles[1]); line(poles[1], poles[2]); line(poles[2], poles[3]); line(poles[3], poles[0]); line(poles[0], poles[2]); line(poles[1], poles[3]);
    m.strings = bulbs.map((list) => { const o = mesh(mergeGeometries(list), DIM); o.castShadow = false; keep(o); deaf(o); return o; }); m.lights.strings = glow('#ffc37a', [0, 4.2, 4.6], 16); }

  // this and that: tires, a drum with a plant, crates of tubing, an old pump
  for (const [x, z, n] of [[-13.9, 9.4, 3], [13.9, 11.9, 2], [-13.9, -11.9, 3]]) { for (let i = 0; i < n; i++) { K.bake(new THREE.TorusGeometry(0.34, 0.13, 16, 40), rubber, [x, 0.13 + i * 0.25, z], [H, 0, 0]); } solid([x - 0.46, 0, z - 0.46], [x + 0.46, n * 0.25, z + 0.46]); }
  { block([-2.3, 0, 12.1], [-1.1, 0.6, 12.85], wood); for (let i = 0; i < 6; i++) rod([-2.1 + i * 0.18, 0.6, 12.5], [-2.0 + i * 0.16, 1.7 + (i % 3) * 0.15, 12.8], 0.022, [lit(C.pink, 0.4), GLASS, lit(C.blue, 0.35)][i % 3], 8); block([1.2, 0, 12.0], [2.2, 0.8, 12.85], M('#3f6f86', { roughness: 0.6 })); bb([1.2, 0.8, 11.98], [2.2, 0.88, 12.87], cream); const t = pic(0.7, 0.3, (c, w, h) => X.tag(c, w, h, { t: 'ICE', bg: '#0f2a3c', fg: '#bfefff', edge: C.blue }), [1.7, 0.42, 11.995], [0, Math.PI, 0], 256); keep(t); }

  // ---------- The line of cars ----------
  const car = (x, z, color, i) => { const g = group([x, 0, z]); const chrome = '#c7cbe2'; g.add(K.painted([[new THREE.BoxGeometry(1.86, 0.5, 4.3), color, [0, 0.62, 0]], [new THREE.BoxGeometry(1.78, 0.16, 4.1), color, [0, 0.94, 0]], [new THREE.BoxGeometry(1.5, 0.5, 1.9), '#171126', [0, 1.2, -0.25]], [new THREE.BoxGeometry(1.54, 0.09, 1.7), color, [0, 1.47, -0.25]], [new THREE.BoxGeometry(1.94, 0.13, 0.14), chrome, [0, 0.52, 2.18]], [new THREE.BoxGeometry(1.0, 0.2, 0.06), '#171126', [0, 0.72, 2.16]], ...[-1, 1].flatMap((s) => [1.35, -1.35].map((q) => [new THREE.CylinderGeometry(0.33, 0.33, 0.24, 20), '#171126', [s * 0.86, 0.33, q], [0, 0, H]]))])); for (const s of [-1, 1]) { const o = mesh(new THREE.CircleGeometry(0.14, 20), lit('#fff3cf', 1.25), [s * 0.68, 0.74, 2.2], g); o.castShadow = false; } keep(g); deaf(g); g.home = z; g.i = i; return g; };
  m.cars = [car(-0.4, -23.2, '#c9465a', 0), car(0.5, -28.6, '#2f9bb8', 1), car(-0.3, -34.2, '#e0a63a', 2), car(-6.6, -22.8, '#6f56b8', 3), car(6.8, -23, '#4f9a68', 4)];
  // the visitors, who get out when the gate opens
  const V = [['#e9b894', '#ff8f5c', '#3f4f86', '#5a3526', 'bob'], ['#8d5a3f', '#f2d24a', '#4a3a6e', '#20151a', 'short'], ['#f0c9a8', '#7bc86c', '#6b3f4e', '#c9793a', 'bun'], ['#c98b62', '#ff5f8f', '#2f4a5c', '#33231c', 'short'], ['#e3ab86', '#5fb8e0', '#54452f', '#d9d2c4', 'bun']];
  m.visitors = [-3.0, -1.7, 1.6, 2.7, 0.2].map((x, i) => { const [skin, top, bottom, hair, hairStyle] = V[i], g = person(K, root, [x, 0, -17 - (i % 2) * 0.7 - (i === 4 ? 1 : 0)], x * -0.06, { skin, top, bottom, hair, hairStyle, tall: 1.4 + (i % 3) * 0.12 }); g.visible = false; return g; });

  // ---------- Light ----------
  m.hemi = new THREE.HemisphereLight('#b9a2ff', '#6a3f5e', 1.95); root.add(m.hemi);
  const moon = m.moon = new THREE.DirectionalLight('#cfd6ff', 1.25); moon.position.set(12, 19, -15); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 60 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03; root.add(moon, moon.target);
  m.lights.arch = glow('#ffb84a', [0, 4.6, -YZ + 2.2], 14);
  m.lit = lit; m.GLASS = GLASS; m.DIM = DIM;
  m.motes = K.points(70, (i) => { const r = rnd(100 + i); return [(r() - 0.5) * 26, 0.6 + r() * 3.4, (r() - 0.5) * 24]; }, 0.035, { color: '#ffd9a0', opacity: 0.5 });
  K.finish(m);
  return { root, interactables: K.interactables, m, bounds };
}
