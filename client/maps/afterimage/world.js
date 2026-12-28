// Afterimage's world: a noodle bar on a roof, a bridge of light, a tower hall full of eyes, the works on floor 60,
// the impound on floor 88, and a crosswalk in the sky. The city is in city.js, the floors above in floors.js.
// Everything solid is a box made by solid() or block(), so what you see is what stops you. The facts (where
// things are) come from data.js. Each place is a group of its own; the client draws only the ones you can see.
import * as THREE from 'three';
import { builder } from '../build-kit.js';
import { inside } from '../shapes.js';
import { buildCity, SKY } from './city.js';
import { buildWorks, buildImpound } from './floors.js';
import * as D from './data.js';
import * as X from './textures.js';
import { soft } from '../../soft-lamps.js';

const H = Math.PI / 2, TAU = Math.PI * 2, { C } = X;
export { SKY };

// ---------- Materials every place shares ----------
function materials(K) {
  const lights = new Map(), noCast = (m) => { m.userData.noCast = true; return m; };
  return {
    // unlit, and a little brighter than white can be, so it glows
    lit: (color, k = 1.4) => { const id = `${color}|${k}`; if (!lights.has(id)) { const o = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false }); noCast(o); lights.set(id, o); } return lights.get(id); },
    // the same, but one of its own, for something that changes color
    lamp: (color, k = 1.4) => { const o = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false }); o.userData.k = k; return o; },
    steel: K.M('#8d93b8', { metalness: 0.35, roughness: 0.42 }), dark: K.M('#231a38', { roughness: 0.6 }), black: K.M('#120b20', { roughness: 0.55 }), white: K.M('#e8ecfb', { roughness: 0.5 }), acid: K.M('#e9f52a', { roughness: 0.5 }), seat: K.M('#a3ad24', { roughness: 0.65 }), pink: K.M('#ff2e88', { roughness: 0.45 }), paper: K.M('#ff2e88', { roughness: 0.95 }), blue: K.M('#17b9d6', { roughness: 0.45 }), violet: K.M('#5a35b8', { roughness: 0.5 }), wood: K.M('#8a4b32', { roughness: 0.7 }), rubber: K.M('#2c2346', { roughness: 0.95 }),
    roof: K.W(1024, 1024, X.wetRoof, { roughness: 0.38, metalness: 0.1 }), hall: K.W(512, 512, X.hallFloor, { roughness: 0.46, metalness: 0.12 }), wall: K.W(256, 256, X.smoothWall, { roughness: 0.55 }), deck: K.W(256, 256, X.plateFloor, { roughness: 0.6 }), works: K.W(512, 512, X.worksWall, { roughness: 0.75 }), hazard: K.W(128, 128, X.hazard, { roughness: 0.6 }), shutter: K.W(256, 256, X.shutter, { roughness: 0.6 }), pound: K.W(512, 512, X.impoundFloor, { roughness: 0.55 }),
    ceiling: noCast(K.M('#2b2444', { roughness: 0.9 })), pale: noCast(K.M('#4a5078', { roughness: 0.8 })), slab: noCast(K.W(256, 256, X.plateFloor, { roughness: 0.6 })),
    glass: new THREE.MeshBasicMaterial({ color: '#8fb8e6', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), // unlit, so the lamps don't glare in it
    ray: (color, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }),
  };
}

// ---------- Pieces every place uses ----------
function pieces(K, S, m) {
  const { bb, solid, mesh, hit, group, cyl, rod, pic, block, deaf, keep } = K;
  // What's left of a wall (u0..u1, y0..y1) after its openings [u0, u1, y0, y1] are cut out
  const cut = (u0, u1, y0, y1, holes = []) => { const out = [], put = (a, b, c, d) => { if (b - a > 0.001 && d - c > 0.001) out.push([a, b, c, d]); }; let at = u0; for (const [a, b, c, d] of [...holes].sort((p, q) => p[0] - q[0])) { put(at, a, y0, y1); put(a, b, y0, c); put(a, b, d, y1); at = b; } put(at, u1, y0, y1); return out; };
  const wallX = (z0, z1, x0, x1, y0, y1, holes, mat, t = 3) => cut(x0, x1, y0, y1, holes).forEach(([a, b, c, d]) => block([a, c, z0], [b, d, z1], mat, t)); // runs along x
  const wallZ = (x0, x1, z0, z1, y0, y1, holes, mat, t = 3) => cut(z0, z1, y0, y1, holes).forEach(([a, b, c, d]) => block([x0, c, a], [x1, d, b], mat, t));
  const unseen = (a, b) => solid(a, b, K.root, false); // an invisible wall: it stops you, not your aim
  // a note: a card on a wall (ry), or lying down (flat)
  const note = (id, pos, ry = 0, { flat = false, nana = false, w = 0.42, h = 0.56 } = {}) => { const o = pic(w, h, (c, a, b) => X.note(c, a, b, { title: D.NOTES[id].title, nana }), pos, flat ? [-H, ry, 0] : [0, ry, 0], 256, K.root, { emissiveIntensity: 0.35 }); keep(o); const g = hit([-w / 2 - 0.08, -h / 2 - 0.08, -0.06], [w / 2 + 0.08, h / 2 + 0.08, 0.06], 'note', { note: id }); g.position.set(...pos); g.rotation.copy(o.rotation); (m.notes ??= {})[id] = o; return o; };
  // a lit letter sign: unlit pixels are see-through
  const neon = (t, w, h, pos, ry, color, o = {}) => { const px = Math.min(1024, Math.round(256 * (w / h))), q = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: K.tex(px, Math.round((px * h) / w), (c, a, b) => X.neon(c, a, b, { t, color, ...o })), transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(1.35, 1.35, 1.35) }), pos, K.root, [0, ry, 0]); q.castShadow = q.receiveShadow = false; return deaf(q); };
  const sticker = (t, w, h, pos, ry, bg, fg) => { const o = pic(w, h, (c, a, b) => X.sticker(c, a, b, { t, bg, fg }), pos, [0, ry, 0], 256, K.root, { emissiveIntensity: 0.3 }); return o; };
  const screen = (w, h, pos, rot, px, o) => { const q = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: K.tex(px, Math.round((px * h) / w), (c, a, b, v) => (v ?? o).draw(c, a, b, v ?? o)), color: '#dcdcdc' }), pos, K.root, rot); q.castShadow = q.receiveShadow = false; q.userData.show = (v) => q.material.map.userData.redraw({ ...o, ...v }); keep(q); return q; };
  const tubes = (pts, r, color, k = 1.5, closed = false) => K.pipe(pts, r, S.lit(color, k), 60, closed);

  // An elevator, one floor of it. side: which way its doors face (-1 west, 1 east); glass: you can see out
  const cab = (c, floor, q, side, glass, skin = 0.2) => { // skin: how thick the room's own wall is, in front of it
    const { x0, x1, z, h } = q, face = side < 0 ? x0 : x1, inner = face - side * 0.16, back = side < 0 ? x1 : x0;
    block([x0, -0.3, -z], [x1, 0, z], S.deck, 1); bb([x0, h, -z], [x1, h + 0.12, z], S.ceiling); solid([x0, h, -z], [x1, h + 0.3, z]);
    wallZ(Math.min(face, inner), Math.max(face, inner), -z, z, 0, h, [[-1.3, 1.3, 0, 2.6]], S.wall, 1.5);
    for (const s of [-1, 1]) { const a = [x0, 0, s > 0 ? z - 0.08 : -z], b = [x1, h, s > 0 ? z : -z + 0.08]; if (glass) { solid(a, b, K.root, false); const p = mesh(K.boxGeo(x1 - x0, h, 0.03), S.glass, [(x0 + x1) / 2, h / 2, s * (z - 0.04)]); deaf(p); bb([x0, 0, a[2]], [x1, 0.12, b[2]], S.steel); bb([x0, 1.0, a[2]], [x1, 1.06, b[2]], S.steel); bb([x0, h - 0.1, a[2]], [x1, h, b[2]], S.steel); } else block(a, b, S.works, 1.5); }
    { const a = [Math.min(back, back + side * 0.08), 0, -z], b = [Math.max(back, back + side * 0.08), h, z]; if (glass) { solid(a, b, K.root, false); const p = mesh(K.boxGeo(0.03, h, 2 * z), S.glass, [back + side * 0.04, h / 2, 0]); deaf(p); bb([a[0], 0, -z], [b[0], 0.12, z], S.steel); bb([a[0], 1.0, -z], [b[0], 1.06, z], S.steel); bb([a[0], h - 0.1, -z], [b[0], h, z], S.steel); for (const zz of [-z, z - 0.1]) bb([a[0], 0, zz], [b[0], h, zz + 0.1], S.steel); } else block(a, b, S.works, 1.5); }
    bb([x0 + 0.5, h - 0.03, -0.5], [x1 - 0.5, h, 0.5], S.lit('#dff4ff', 1.1));
    const out = { c, floor, face, side, doors: [], x: (x0 + x1) / 2 };
    // the doors: two leaves that slide apart, and one unseen box that's there while they're shut
    for (const s of [-1, 1]) { const g = group([face - side * 0.08, 0, 0]), leaf = K.painted([[new THREE.BoxGeometry(0.09, 2.6, 1.3), glass ? '#7f8ab8' : '#d8b21c', [0, 1.3, s * 0.65]], [new THREE.BoxGeometry(0.1, 0.1, 1.292), '#231a38', [0, 1.05, s * 0.65]], [new THREE.BoxGeometry(0.1, 2.6, 0.05), '#231a38', [0, 1.3, s * 0.03]]]); g.add(leaf); keep(g); g.s = s; out.doors.push(g); }
    out.solid = solid([face - side * 0.08 - 0.09, 0, -1.3], [face - side * 0.08 + 0.09, 2.6, 1.3]); keep(out.solid);
    out.panel = screen(0.3, 0.42, [inner - side * 0.012, 1.4, 1.62], [0, side < 0 ? H : -H, 0], 256, { draw: X.screen, lines: ['E'], color: C.acid, size: 0.4, foot: floor ? 'GO DOWN' : 'GO UP' }); hit([Math.min(inner - side * 0.09, inner), 1.1, 1.38], [Math.max(inner - side * 0.09, inner), 1.72, 1.86], 'cab', { c });
    out.count = screen(1.1, 0.3, [inner - side * 0.012, 2.8, 0], [0, side < 0 ? H : -H, 0], 256, { draw: X.screen, lines: [''], color: C.acid, size: 0.7 });
    out.call = screen(0.3, 0.42, [face + side * (skin + 0.012), 1.4, -1.68], [0, side < 0 ? -H : H, 0], 256, { draw: X.screen, lines: ['E'], color: C.blue, size: 0.4, foot: 'CALL' }); hit([face + side * skin + Math.min(0, side * 0.09), 1.1, -1.94], [face + side * skin + Math.max(0, side * 0.09), 1.72, -1.42], 'call', { c, floor });
    m.cabs[c][floor] = out;
    return out;
  };
  return { cut, wallX, wallZ, unseen, note, neon, sticker, screen, tubes, cab, S, m };
}

export function buildWorld() {
  const root = new THREE.Group(); root.name = 'afterimage';
  const place = (name, y = 0) => { const g = new THREE.Group(); g.name = name; g.position.y = y; root.add(g); return g; };
  const zones = { city: place('city'), street: place('street'), hall: place('hall'), works: place('works', D.Y60), impound: place('impound', D.Y88) };
  const kits = Object.fromEntries(Object.entries(zones).map(([k, g]) => [k, builder(g)])), S = materials(kits.street);
  const m = { zones, cabs: [[], []], notes: {}, letters: [], plates: [], eyes: [], levers: [], dials: [], drones: [], cargo: [], gates: [], booths: [], ring: [], handles: [], bells: [], lanes: [], robots: [], toys: [] };
  buildCity(kits.city, S, m);
  buildStreet(kits.street, pieces(kits.street, S, m));
  buildHall(kits.hall, pieces(kits.hall, S, m));
  buildWorks(kits.works, pieces(kits.works, S, m));
  buildImpound(kits.impound, pieces(kits.impound, S, m));

  // ---------- Light: one soft sky, one lamp with shadows that follows you, and ten that move to wherever you are ----------
  m.hemi = new THREE.HemisphereLight('#c9b8ff', '#4a2a6e', 1.6); root.add(m.hemi);
  const key = m.key = new THREE.DirectionalLight('#f0e6ff', 1.3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 0.5, far: 40 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.04; root.add(key, key.target);
  m.lights = Array.from({ length: 10 }, () => { const l = soft(new THREE.PointLight('#ffffff', 0, 14, 1.3)); root.add(l); return l; });

  // ---------- Rain, and what's in the air ----------
  const drops = 620, pos = new Float32Array(drops * 6), col = new Float32Array(drops * 6); const tints = ['#ffb3d6', '#b8f6ff', '#f1ffb0', '#d9ccff'].map((c) => new THREE.Color(c)); for (let i = 0; i < drops; i++) for (let k = 0; k < 2; k++) tints[i % 4].clone().multiplyScalar(k ? 0.25 : 1).toArray(col, i * 6 + k * 3);
  m.rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3)), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false })); m.rain.frustumCulled = false; m.rain.raycast = () => {}; m.rain.userData.keep = true; root.add(m.rain);
  m.sparks = kits.street.points(90, () => [0, -80, 0], 0.09, { color: '#ffffff', toneMapped: false }); root.add(m.sparks);

  for (const K of Object.values(kits)) K.finish(m);
  return { root, m, S, SKY, bounds: [], interactables: Object.values(kits).flatMap((K) => K.interactables) };
}

// ---------------------------------------------------------------- The roof ----------------------------------------------------------------
function buildStreet(K, P) {
  const { bb, cyl, orb, rod, lathe, pipe, bake, solid, block, hit, mesh, group, pic, painted, tag, keep, deaf } = K, { S, m, wallX, wallZ, unseen, note, neon, sticker, screen, tubes } = P;
  const R = D.ROOF, B = D.BAR, G = D.GAP, L = D.LEDGE, HIGH = 9, PH = 1.0;
  block([R.x0, -0.42, R.z0], [R.x1, 0, R.z1], S.roof, 8);
  // the parapet, with a lit edge, and nothing but air above it that you could climb through
  const rail = (a, b, color) => { block([a[0], 0, a[1]], [b[0], PH, b[1]], S.works, 2); bb([a[0] - 0.03, PH, a[1] - 0.03], [b[0] + 0.03, PH + 0.06, b[1] + 0.03], S.dark); const w = b[0] - a[0] > b[1] - a[1]; bb(w ? [a[0], PH + 0.06, (a[1] + b[1]) / 2 - 0.03] : [(a[0] + b[0]) / 2 - 0.03, PH + 0.06, a[1]], w ? [b[0], PH + 0.1, (a[1] + b[1]) / 2 + 0.03] : [(a[0] + b[0]) / 2 + 0.03, PH + 0.1, b[1]], S.lit(color, 1.5)); unseen([a[0], PH, a[1]], [b[0], HIGH, b[1]]); };
  rail([B.x1, R.z0], [R.x1, R.z0 + 0.28], C.pink); rail([R.x0, R.z1 - 0.28], [R.x1, R.z1], C.blue); rail([R.x0, B.z1], [R.x0 + 0.28, R.z1 - 0.28], C.violet); rail([R.x1 - 0.28, R.z0 + 0.28], [R.x1, -G.z - 0.1], C.acid); rail([R.x1 - 0.28, G.z + 0.1], [R.x1, R.z1 - 0.28], C.acid);

  // ---------- Moth Tea ----------
  { const { x0, x1, z0, z1, h, door } = B, W = 0.2, win = [-13.3, -11.3, 1.0, 2.3];
    wallX(z0, z0 + W, x0, x1, 0, h, [], S.works, 2.4); wallZ(x0, x0 + W, z0 + W, z1 - W, 0, h, [], S.works, 2.4); wallZ(x1 - W, x1, z0 + W, z1 - W, 0, h, [], S.works, 2.4);
    wallX(z1 - W, z1, x0, x1, 0, h, [[...door, 0, 2.4], win], S.works, 2.4); solid([win[0], win[2], z1 - 0.14], [win[1], win[3], z1 - 0.06], K.root, false); deaf(mesh(K.boxGeo(2, 1.3, 0.02), S.glass, [-12.3, 1.65, z1 - 0.1]));
    bb([x0, h, z0], [x1, h + 0.2, z1], S.ceiling); solid([x0, h, z0], [x1, HIGH, z1], K.root, false); bb([x0 - 0.05, h + 0.2, z0 - 0.05], [x1 + 0.25, h + 0.3, z1 + 0.25], S.dark); for (const [a, b, c] of [[[x0, h + 0.05, z1 + 0.16], [x1 + 0.2, h + 0.13, z1 + 0.22], C.pink], [[x1 + 0.16, h + 0.05, z0], [x1 + 0.22, h + 0.13, z1 + 0.16], C.pink]]) bb(a, b, S.lit(c, 1.6));
    bb([win[0] - 0.08, 0.92, z1], [win[1] + 0.08, 1.0, z1 + 0.3], S.wood); solid([win[0] - 0.08, 0.9, z1], [win[1] + 0.08, 1.0, z1 + 0.3]); bb([win[0] - 0.08, 2.3, z1], [win[1] + 0.08, 2.4, z1 + 0.04], S.dark);
    bb([x0 + W, -0.001, z0 + W], [x1 - W, 0.012, z1 - W], K.W(256, 256, (c, w, q) => { c.fillStyle = '#3a1f3f'; c.fillRect(0, 0, w, q); c.fillStyle = '#4a2850'; c.fillRect(0, 0, w / 2, q / 2); c.fillRect(w / 2, q / 2, w / 2, q / 2); }, { roughness: 0.5 }), 1.2);
    // the counter, Nana's pots, and a shelf of bowls
    block([x0 + W, 0, -7.35], [x1 - W, 0.98, -6.75], S.pink); bb([x0 + W, 0.98, -7.45], [x1 - W, 1.05, -6.6], S.wood); solid([x0 + W, 0.98, -7.45], [x1 - W, 1.05, -6.6]); bb([x0 + W, 0.42, -6.76], [x1 - W, 0.5, -6.73], S.lit(C.acid, 1.4)); solid([x0 + W, 1.05, z0 + W], [x1 - W, h, -7.35], K.root, false); solid([x0 + W, 0, z0 + W], [x1 - W, 1.0, -7.45], K.root, false);
    block([-13.7, 0, -8.75], [-8.2, 0.9, -8.2], S.steel); m.pots = [-12.4, -11.2, -9.6].map((x, i) => { lathe([[0, 0], [0.28, 0], [0.3, 0.06], [0.3, 0.4], [0.33, 0.42], [0.33, 0.45], [0, 0.45]], S.steel, [x, 0.9, -8.45]); cyl(0.26, 0.02, S.lit(['#ff9a3c', '#ffcf70', '#ff6a55'][i], 0.9), [x, 1.36, -8.45]); return [x, 1.4, -8.45]; });
    for (const y of [1.8, 2.25]) { bb([-13.4, y, -8.8], [-8.0, y + 0.04, -8.5], S.wood); for (let i = 0; i < 13; i++) lathe([[0, 0], [0.05, 0], [0.1, 0.07], [0.085, 0.07], [0.04, 0.015], [0, 0.015]], [S.pink, S.white, S.blue, S.acid][(i * 7 + (y > 2 ? 2 : 0)) % 4], [-13.2 + i * 0.41, y + 0.04, -8.65]); }
    for (const x of [-12.1, -11.0, -9.9, -8.8]) { cyl(0.2, 0.09, S.seat, [x, 0.66, -5.95]); cyl(0.03, 0.62, S.steel, [x, 0.31, -5.95]); cyl(0.17, 0.03, S.steel, [x, 0.015, -5.95]); solid([x - 0.18, 0, -6.13], [x + 0.18, 0.7, -5.77]); }
    for (const [x, z, c] of [[-12.5, -5.2, '#ff7a3c'], [-10.4, -5.2, '#ff4f8a'], [-8.4, -5.2, '#ffc23c']]) { rod([x, 3, z], [x, 2.62, z], 0.01, S.black, 5); orb(0.17, S.lit(c, 1.15), [x, 2.46, z], [1, 1.15, 1], 14); cyl(0.07, 0.03, S.black, [x, 2.65, z]); }
    note('job', [-10.4, 1.056, -6.95], 0.15, { flat: true, nana: true }); note('tower', [x1 - W - 0.012, 1.6, -5.4], -H, { nana: true });
    neon('MOTH TEA', 4.4, 1.1, [-10.3, 3.85, z1 + 0.12], 0, C.pink); bb([-12.4, 3.35, z1 - 0.1], [-8.2, 3.42, z1 + 0.02], S.steel); neon('MOTH TEA', 4.0, 1.0, [x1 + 0.12, 3.85, -5.7], H, C.lime); bb([x1 - 0.02, 3.35, -7.7], [x1 + 0.1, 3.42, -3.7], S.steel);
    sticker('OPEN LATE', 0.9, 0.24, [-8.4, 1.75, z1 + 0.012], 0, C.acid); sticker('DRY SOCKS SOLD HERE', 1.0, 0.24, [-8.4, 1.42, z1 + 0.012], 0, C.pink, '#fff'); sticker('NO TOWER TALK AT TABLES', 1.1, 0.26, [x1 + 0.012, 1.7, -4.2], H, C.blue);
    // the breaker box for the whole street, with a big handle
    { const [, z] = [D.ROOF.x0, -5.6], x = x0 + W; bb([x, 0.85, z - 0.62], [x + 0.14, 2.0, z + 0.62], S.steel); solid([x, 0.8, z - 0.66], [x + 0.2, 2.05, z + 0.66], K.root, false); m.board = pic(1.12, 1.05, (c, w, q, o) => X.breakerDoor(c, w, q, o ?? { off: [] }), [x + 0.146, 1.42, z], [0, H, 0], 512, K.root, { emissiveIntensity: 0.6 }); keep(m.board); hit([x, 0.88, z - 0.6], [x + 0.2, 1.97, z + 0.6], 'board', {});
      const g = m.handle = group([x + 0.1, 1.45, z + 1.05]); g.add(painted([[new THREE.BoxGeometry(0.14, 0.5, 0.26), '#231a38'], [new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10).rotateZ(-H).translate(0.21, 0, 0), '#c9cde6', [0.02, 0.1, 0]], [new THREE.SphereGeometry(0.075, 14, 10), '#ff2e88', [0.46, 0.1, 0]]])); keep(g); hit([x, 1.12, z + 0.8], [x + 0.62, 1.85, z + 1.3], 'handle', {}); solid([x, 1.15, z + 0.92], [x + 0.55, 1.75, z + 1.18], K.root, false); note('breakers', [x + 0.012, 1.55, z - 1.05], H, { nana: true, w: 0.36, h: 0.48 }); }
  }

  // ---------- Fifteen plates, and Nana's word about them ----------
  for (let i = 0; i < 15; i++) { const [x, z] = D.plateAt(i), o = pic(1.62, 1.62, (c, w, h, q) => X.plate(c, w, h, q ?? {}), [x, 0.022, z], [-H, 0, 0], 256, K.root, { emissiveIntensity: 0.85, roughness: 0.6 }); keep(o); deaf(o); bb([x - 0.86, 0, z - 0.86], [x + 0.86, 0.016, z + 0.86], S.black); m.plates.push(o); }
  { cyl(0.045, 1.9, S.steel, [-6.6, 0.95, 3.4]); bb([-6.95, 1.05, 3.36], [-6.25, 1.95, 3.44], S.dark); solid([-6.7, 0, 3.3], [-6.5, 1.95, 3.5]); solid([-6.95, 1.0, 3.34], [-6.25, 1.95, 3.46]); note('rig', [-6.6, 1.5, 3.455], 0, { nana: true }); note('rig', [-6.6, 1.5, 3.345], Math.PI, { nana: true }); }
  m.bridgeSign = screen(1.7, 0.62, [7.68, 2.05, 3.0], [0, -H, 0], 512, { draw: X.screen, lines: ['BRIDGE', 'OFF'], color: C.red, size: 0.32 }); bb([7.7, 1.0, 2.1], [7.78, 2.42, 3.9], S.dark);

  // ---------- What collects on a roof ----------
  for (const [x, z, t, c, sub] of [[-13.2, 1.2, 'HOT SOUP', C.pink, 'one coin'], [-13.2, 2.6, 'DRY SOCKS', C.blue, 'two coins']]) { block([x - 0.5, 0, z - 0.6], [x + 0.42, 2.0, z + 0.6], t === 'HOT SOUP' ? S.pink : S.blue); const o = pic(1.05, 1.75, (g, w, h) => X.poster(g, w, h, { t, sub, bg: c, fg: C.ink, art: t === 'HOT SOUP' ? X.bowl : X.socks }), [x + 0.428, 1.05, z], [0, H, 0], 256, K.root, { emissiveIntensity: 0.9 }); deaf(o); hit([x + 0.3, 0.2, z - 0.55], [x + 0.5, 1.95, z + 0.55], 'vend', { sells: t }); }
  { const x = -12, z = 6.9; cyl(1.15, 1.7, S.steel, [x, 1.75, z], undefined, 1.15, 26); lathe([[1.24, 0], [0.1, 0.5], [0, 0.5]], S.violet, [x, 2.555, z], 26); lathe([[1.1, 0], [1.24, 0]], S.violet, [x, 2.555, z], 26); for (const a of [0.78, 2.36, 3.93, 5.5]) rod([x + Math.cos(a) * 0.95, 0, z + Math.sin(a) * 0.95], [x + Math.cos(a) * 0.95, 0.95, z + Math.sin(a) * 0.95], 0.06, S.steel); solid([x - 1.05, 0, z - 1.05], [x + 1.05, 3.1, z + 1.05]); const o = sticker('SOUP WATER. DO NOT SWIM.', 1.3, 0.3, [x, 1.8, z], 0, C.acid); o.geometry.dispose(); o.geometry = new THREE.CylinderGeometry(1.162, 1.162, 0.3, 24, 1, true, Math.PI - 0.56, 1.12); } /* (the sign goes round the tank) */
  for (const [x, z, s] of [[5.9, -7.6, 1], [4.4, -7.9, 0.8], [6.9, 5.4, 0.9], [-9.2, 7.9, 0.75]]) { block([x - 0.55 * s, 0, z - 0.5 * s], [x + 0.55 * s, 0.95 * s, z + 0.5 * s], S.white); cyl(0.36 * s, 0.03, S.dark, [x, 0.97 * s, z], undefined, 0.36 * s, 20); for (let i = 0; i < 4; i++) bb([x - 0.5 * s, (0.2 + i * 0.16) * s, z + 0.5 * s], [x + 0.5 * s, (0.26 + i * 0.16) * s, z + 0.515 * s], S.dark); }
  for (const [a, b, mat, t, w, bg] of [[[-6.0, 0, -8.3], [-5.0, 0.7, -7.5], S.wood, 'NOODLES, LONG', 0.62, C.acid], [[-4.9, 0, -8.4], [-4.1, 0.55, -7.6], S.violet, 'SOCKS, LEFT', 0.5, C.blue], [[-5.7, 0.7, -8.2], [-5.05, 1.15, -7.6], S.acid, 'FRAGILE-ISH', 0.42, C.pink]]) { // crates: a lid, two straps and a label
    block(a, b, mat); bb([a[0] - 0.02, b[1] - 0.07, a[2] - 0.02], [b[0] + 0.02, b[1] + 0.012, b[2] + 0.02], mat); for (const k of [0.16, 0.84]) { const x = a[0] + (b[0] - a[0]) * k; bb([x - 0.035, a[1], a[2] - 0.03], [x + 0.035, b[1] + 0.022, b[2] + 0.03], S.dark); }
    sticker(t, w, w * 0.3, [(a[0] + b[0]) / 2, a[1] + (b[1] - a[1]) * 0.42, b[2] + 0.013], 0, bg);
  }
  // a paper umbrella over two seats, and a string of lamps across the roof
  { const x = -9.6, z = 1.0; cyl(0.03, 2.47, S.steel, [x, 1.235, z]); lathe([[1.15, 0], [0.55, 0.3], [0, 0.42]], S.paper, [x, 2.0, z], 12); bake(inside(new THREE.LatheGeometry([[1.15, 0], [0.55, 0.29], [0, 0.41]].map((p) => new THREE.Vector2(...p)), 12)), S.paper, [x, 2.0, z]); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, q = (r, y) => [x + Math.sin(a) * r, 2 + y, z + Math.cos(a) * r]; rod(q(1.12, 0.006), q(0.55, 0.283), 0.009, S.wood, 5); rod(q(0.55, 0.283), q(0.03, 0.4), 0.009, S.wood, 5); } orb(0.045, S.wood, [x, 2.45, z]); /* (its ribs and its lining show from below) */ solid([x - 0.95, 1.97, z - 0.95], [x + 0.95, 2.42, z + 0.95], K.root, false); cyl(0.42, 0.04, S.white, [x, 0.72, z], undefined, 0.42, 22); solid([x - 0.36, 0, z - 0.36], [x + 0.36, 0.76, z + 0.36]); solid([x - 0.05, 0.76, z - 0.05], [x + 0.05, 2.3, z + 0.05], K.root, false); for (const s of [-1, 1]) { cyl(0.2, 0.42, S.blue, [x + s * 0.9, 0.21, z]); solid([x + s * 0.9 - 0.18, 0, z - 0.18], [x + s * 0.9 + 0.18, 0.42, z + 0.18]); } }
  for (const [a, b, sag] of [[[-7.3, 3.2, -2.5], [7.8, 3.6, 8.8], 0.5], [[-7.3, 3.2, -8.8], [7.8, 3.6, -8.8], 0.45], [[-13.8, 3.0, 8.8], [7.8, 3.6, 8.8], 0.5]]) { const at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k]; pipe([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.012, S.black, 24); for (let i = 1; i < 14; i++) { const p = at(i / 14); orb(0.07, S.lit([C.pink, C.amber, C.blue, C.lime][i % 4], 1.5), [p[0], p[1] - 0.09, p[2]], null, 8); } }
  for (const [x, z] of [[7.86, 8.86], [7.86, -8.86], [-13.86, 8.86]]) cyl(0.05, 2.8, S.steel, [x, 2.3, z]);
  { rod([7.2, 0, -8.2], [7.2, 5.2, -8.2], 0.05, S.steel); solid([7.1, 0, -8.3], [7.3, 5, -8.1]); for (const [y, w] of [[3.6, 0.9], [4.2, 0.65], [4.8, 0.4]]) rod([7.2 - w, y, -8.2], [7.2 + w, y, -8.2], 0.02, S.steel, 5); orb(0.09, S.lit(C.red, 2), [7.2, 5.25, -8.2]); }
  // the duck. It's in no hurry
  m.duck = duckling(K, [2.6, 0, -6.6], 2.4); solid([2.4, 0, -6.85], [2.8, 0.55, -6.35], K.root, false); hit([2.3, 0, -6.95], [2.95, 0.6, -6.25], 'duck', {});

  // ---------- The street across the way: eight signs, one breaker for each letter ----------
  bb([-9.6, -45, -30], [14.4, 13, -16.02], S.works, 4); bb([-9.7, 13, -30], [14.5, 13.3, -15.9], S.dark);
  { const LH = 1.42, STEP = 1.28, mats = new Map(), geo = new THREE.PlaneGeometry(1.5, 1.5), glyph = (c) => { if (!mats.has(c)) mats.set(c, K.tex(256, 256, (g, w, h) => X.letter(g, w, h, { c }))); return mats.get(c); };
    D.SIGNS.forEach((s, i) => {
      const x0 = i % 2 ? 3.7 : -7.5, y = 10.6 - Math.floor(i / 2) * 2.75, w = s.word.length * STEP + 0.5, color = [C.pink, C.blue, C.acid, C.lime, C.amber, '#b98cff', C.blue, C.pink][i];
      bb([x0 - 0.1, y - 0.95, -16.02], [x0 + w + 0.1, y + 0.95, -15.86], S.black); for (const yy of [y - 0.956, y + 0.906]) bb([x0 - 0.106, yy, -15.9], [x0 + w + 0.106, yy + 0.05, -15.82], S.steel); sticker(s.sells, w * 0.8, 0.34, [x0 + w / 2, y - 1.2, -15.84], 0, '#2a1d47', '#e9ddff');
      [...s.word].forEach((c, k) => { const mat = new THREE.MeshBasicMaterial({ map: glyph(c), transparent: true, depthWrite: false, toneMapped: false }), o = mesh(geo, mat, [x0 + 0.25 + STEP * (k + 0.5), y, -15.83]); o.scale.setScalar(LH / 1.5); o.castShadow = o.receiveShadow = false; deaf(o); keep(o); m.letters.push({ c, mat, on: new THREE.Color(color).multiplyScalar(1.7), off: new THREE.Color('#3a2c58') }); });
      for (let k = 0; k < 2; k++) if (i > 5) bb([x0 + k * 4.4 - 0.2, -2.2, -16.0], [x0 + k * 4.4 + 2.6, 0.2, -15.94], S.shutter, 2);
    });
    neon('HALIDE ST.', 5, 0.9, [2.6, 12.45, -15.9], 0, '#ffffff'); }

  // ---------- The bridge of light, the ledge, and the way in ----------
  { const g = m.bridge = group(); keep(g); const o = mesh(new THREE.PlaneGeometry(G.x1 - G.x0, G.z * 2), new THREE.MeshBasicMaterial({ map: K.tile(256, 256, X.lightDeck), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), [14, -0.004, 0], g, [-H, 0, 0]); o.material.map.repeat.set(7, 2); deaf(o); for (const z of [-G.z, G.z]) { deaf(mesh(K.boxGeo(12, 0.05, 0.05), S.lit(C.blue, 1.7), [14, 1.0, z], g)); deaf(mesh(K.boxGeo(12, 0.08, 0.08), S.lit(C.blue, 1.7), [14, 0.0, z], g)); deaf(mesh(K.boxGeo(12, 0.96, 0.01), S.ray(C.blue, 0.12), [14, 0.5, z], g)); }
    m.bridgeSolid = [solid([G.x0, -0.3, -G.z], [G.x1, 0, G.z], K.root, false), solid([G.x0, 0, -G.z - 0.1], [G.x1, HIGH, -G.z], K.root, false), solid([G.x0, 0, G.z], [G.x1, HIGH, G.z + 0.1], K.root, false)]; m.bridgeSolid.forEach(keep);
    // a barrier at the roof's end while it's off
    const b = m.boom = group([7.86, 0, -1.72]); b.add(painted([[new THREE.BoxGeometry(0.1, 0.16, 3.4), '#c0ca2a', [0, 0.95, 1.72]], ...[0, 1, 2, 3, 4].map((i) => [new THREE.BoxGeometry(0.105, 0.165, 0.32), '#17102a', [0, 0.95, 0.4 + i * 0.68]]), [new THREE.CylinderGeometry(0.09, 0.09, 0.3, 14).rotateZ(H), '#ff2e88', [0, 0.95, 0]]])); keep(b); cyl(0.07, 1.0, S.steel, [7.86, 0.5, -1.72]); m.boomSolid = solid([7.76, 0, -1.7], [7.96, HIGH, 1.7], K.root, false); keep(m.boomSolid); }
  block([L.x0, -0.42, -L.z], [L.x1, 0, L.z], S.slab, 2); bb([L.x0, -1.2, -L.z], [L.x0 + 0.3, -0.42, L.z], S.dark);
  rail([L.x0, -L.z], [L.x1 - 0.3, -L.z + 0.25], C.blue); rail([L.x0, L.z - 0.25], [L.x1 - 0.3, L.z], C.blue); rail([L.x0, -L.z + 0.25], [L.x0 + 0.25, -G.z - 0.1], C.blue); rail([L.x0, G.z + 0.1], [L.x0 + 0.25, L.z - 0.25], C.blue);
  D.LEVERS.forEach(([x, z], i) => { const s = Math.sign(z); block([x - 0.28, 0, z - 0.2], [x + 0.28, 0.95, z + 0.2], S.dark); bb([x - 0.3, 0.95, z - 0.22], [x + 0.3, 1.0, z + 0.22], S.lit(C.acid, 0.7)); const g = group([x, 1.0, z]); g.add(painted([[new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10), '#c9cde6', [0, 0.25, 0]], [new THREE.SphereGeometry(0.085, 14, 10), '#ff2e88', [0, 0.52, 0]]])); g.rotation.z = 0.6; keep(g); m.levers.push(g); solid([x - 0.3, 1.0, z - 0.1], [x + 0.3, 1.55, z + 0.1], K.root, false); hit([x - 0.34, 0.5, z - 0.3], [x + 0.34, 1.7, z + 0.3], 'lever', { i }); void s; });
  { block([23.1, 0, -4.55], [23.5, 1.1, -4.15], S.acid); mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 20), S.pink, [23.3, 1.12, -4.35]); sticker('DRONE, PLEASE', 0.38, 0.14, [23.3, 0.8, -4.144], 0, C.ink, C.acid); hit([23.05, 0.6, -4.6], [23.55, 1.3, -4.1], 'drone', {}); }
  // the tower's front: cladding round the door, two sliding doors, and a very big eye above
  { const wall = (z0, z1, y0, y1) => block([23.7, y0, z0], [24, y1, z1], S.wall, 3); wall(-5, -1.6, 0, 4.2); wall(1.6, 5, 0, 4.2); wall(-1.6, 1.6, 2.8, 4.2); bb([23.62, 4.2, -5], [24, 4.4, 5], S.lit('#e9f6ff', 1.2)); unseen([23.7, 4.2, -5], [24, HIGH, 5]);
    for (const z of [-1.66, 1.59]) bb([23.64, 0, z], [23.72, 2.86, z + 0.07], S.lit(C.blue, 1.5)); bb([23.64, 2.79, -1.66], [23.72, 2.86, 1.66], S.lit(C.blue, 1.5)); neon('EVERYTHING IS GOING SMOOTHLY', 6.6, 0.55, [23.6, 3.4, 0], -H, '#e9f6ff', { size: 0.62 });
    m.front = [-1, 1].map((s) => { const g = group([23.85, 0, 0]); g.add(painted([[new THREE.BoxGeometry(0.08, 2.8, 1.594), '#b9c4ee', [0, 1.4, s * 0.803]], [new THREE.BoxGeometry(0.09, 2.8, 0.06), '#2a3360', [0, 1.4, s * 0.03]], [new THREE.BoxGeometry(0.09, 0.5, 0.06), '#2a3360', [0, 1.2, s * 0.22]]])); g.s = s; keep(g); return g; }); m.frontSolid = solid([23.76, 0, -1.6], [23.94, 2.8, 1.6]); keep(m.frontSolid);
    const e = m.bigEye = group([22.9, 17, 0]); keep(e); m.bigBall = group([0, 0, 0], e); m.bigBall.add(new THREE.Mesh(new THREE.SphereGeometry(3.1, 36, 24), new THREE.MeshStandardMaterial({ color: '#f3f6ff', roughness: 0.3, emissive: '#aeb9ff', emissiveIntensity: 0.4 }))); const eye = new THREE.Mesh(cap(3.14, 0.72), new THREE.MeshBasicMaterial({ map: K.tex(512, 512, (c, w, h) => X.iris(c, w, h, { kind: 'cross' })), color: '#e8e8e8' })); eye.rotation.set(0, 0, 0); m.bigBall.add(eye); m.bigBall.rotation.y = 0;
    m.lids = [1, -1].map((s) => { const g = group([0, 0, 0], e), o = new THREE.Mesh(new THREE.SphereGeometry(3.32, 36, 16, 0, TAU, 0, H), new THREE.MeshStandardMaterial({ color: '#39406b', roughness: 0.45, side: THREE.DoubleSide })); if (s < 0) o.rotation.x = Math.PI; g.add(o); g.s = s; return g; });
    e.traverse((o) => { o.raycast = () => {}; o.userData.noCeiling = true; if (o.isMesh) o.castShadow = false; }); bake(new THREE.TorusGeometry(3.6, 0.35, 12, 44), S.wall, [23.6, 17, 0], [0, H, 0]); bake(new THREE.TorusGeometry(4.0, 0.09, 8, 44), S.lit(C.blue, 1.5), [23.8, 17, 0], [0, H, 0]); }
}
// A piece of a sphere around -z with its picture seen straight on
export function cap(r, a) { const g = new THREE.SphereGeometry(r, 40, 12, 0, TAU, 0, a), p = g.attributes.position, uv = g.attributes.uv, w = r * Math.sin(a) * 2; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 - p.getX(i) / w * -1, 0.5 - p.getZ(i) / w); return g.rotateX(-H); }
export function duckling(K, pos, k = 1) { const g = K.group(pos), y = '#ffd21f'; const o = K.painted([[new THREE.SphereGeometry(0.1, 16, 12), y, [0, 0.085, 0.01], [0, 0, 0], [0.85, 0.75, 1.15]], [new THREE.SphereGeometry(0.062, 14, 10), y, [0, 0.185, -0.075]], [new THREE.ConeGeometry(0.03, 0.06, 10).rotateX(-H), '#ff8a2a', [0, 0.178, -0.15], [0, 0, 0], [1.2, 0.5, 1]], [new THREE.SphereGeometry(0.01, 8, 6), '#17102a', [0.034, 0.2, -0.123]], [new THREE.SphereGeometry(0.01, 8, 6), '#17102a', [-0.034, 0.2, -0.123]], [new THREE.ConeGeometry(0.035, 0.08, 8).rotateX(0.9), y, [0, 0.125, 0.125]], [new THREE.SphereGeometry(0.06, 12, 8), '#f2b80c', [0.075, 0.095, 0.02], [0, 0, 0], [0.3, 0.6, 1.1]], [new THREE.SphereGeometry(0.06, 12, 8), '#f2b80c', [-0.075, 0.095, 0.02], [0, 0, 0], [0.3, 0.6, 1.1]]]); g.add(o); g.scale.setScalar(k); K.keep(g); return g; }

// ---------------------------------------------------------------- The Hall of Eyes ----------------------------------------------------------------
function buildHall(K, P) {
  const { bb, cyl, solid, block, hit, mesh, group, painted, keep, deaf, pic } = K, { S, m, wallX, wallZ, note, neon, screen, cab } = P, A = D.HALL;
  block([A.x0, -0.3, -A.z], [A.x1, 0, A.z], S.hall, 2); bb([A.x0, A.h, -A.z], [A.x1, A.h + 0.2, A.z], S.pale); solid([A.x0, A.h, -A.z], [A.x1, A.h + 0.3, A.z]);
  for (const s of [-1, 1]) wallX(s > 0 ? A.z : -A.z - 0.3, s > 0 ? A.z + 0.3 : -A.z, A.x0, A.x1, 0, A.h, [], S.wall, 3);
  wallZ(A.x0, A.x0 + 0.25, -A.z, A.z, 0, A.h, [[-A.door, A.door, 0, 2.8]], S.wall, 3); wallZ(A.x1 - 0.3, A.x1, -A.z, A.z, 0, A.h, [[-1.3, 1.3, 0, 2.6]], S.wall, 3);
  // light: long strips overhead and round the foot of the walls
  for (const z of [-9.5, -3.2, 3.2, 9.5]) bb([26, A.h - 0.06, z - 0.12], [50, A.h, z + 0.12], S.lit('#dff0ff', 1.15)); for (const s of [-1, 1]) { bb([A.x0 + 0.3, 0.08, s * A.z - s * 0.03 - 0.02], [A.x1 - 0.3, 0.14, s * A.z - s * 0.03 + 0.02], S.lit(C.blue, 1.3)); bb([A.x0 + 0.3, 4.4, s * A.z - s * 0.05 - 0.04], [A.x1 - 0.3, 4.5, s * A.z - s * 0.05 + 0.04], S.lit(s > 0 ? C.pink : C.violet, 1.3)); }
  for (const [x, z] of [[26.2, -11.6], [26.2, 11.6], [49.8, -11.6], [49.8, 11.6]]) { block([x - 0.4, 0, z - 0.4], [x + 0.4, A.h, z + 0.4], S.white); for (const y of [1.2, 3.4, 5.6]) bb([x - 0.42, y, z - 0.42], [x + 0.42, y + 0.06, z + 0.42], S.lit(C.blue, 1.2)); }
  neon('YOU ARE BEING LOOKED AFTER', 17, 1.5, [38, 6.4, -A.z + 0.06], 0, '#e9f6ff', { size: 0.62 }); neon('PLEASE DO NOT STAND OUT', 15, 1.5, [38, 6.4, A.z - 0.06], Math.PI, '#ffd4e7', { size: 0.62 }); neon('UP', 1.6, 0.9, [A.x1 - 0.32, 3.4, 0], -H, C.acid);
  // the doorman's desk, and his chair (he's on a break, since 2081)
  block([25.4, 0, -5.9], [26.1, 1.02, -4.0], S.white); bb([25.3, 1.02, -6.0], [26.2, 1.08, -3.9], S.dark); solid([25.3, 1.0, -6.0], [26.2, 1.08, -3.9]); bb([26.1, 0.3, -5.9], [26.12, 0.36, -4.0], S.lit(C.blue, 1.4)); note('doorman', [25.75, 1.09, -4.75], H, { flat: true }); pic(0.5, 0.22, (c, w, h) => X.sticker(c, w, h, { t: 'BACK IN 5', bg: C.acid }), [25.8, 1.2, -5.5], [-0.35, H, 0], 256, K.root, { emissiveIntensity: 0.4 });
  { const x = 24.9, z = -4.95; cyl(0.24, 0.07, S.violet, [x, 0.5, z]); cyl(0.03, 0.46, S.steel, [x, 0.24, z]); cyl(0.2, 0.03, S.steel, [x, 0.015, z]); solid([x - 0.22, 0, z - 0.22], [x + 0.22, 0.54, z + 0.22]); }
  for (const [x0, z] of [[33, -12.3], [41, -12.3], [33, 12.3], [41, 12.3]]) if (Math.abs(z) > 1) { block([x0, 0, z - 0.35], [x0 + 2.4, 0.44, z + 0.35], S.violet); bb([x0 + 0.1, 0.02, z - 0.37], [x0 + 2.3, 0.08, z + 0.37], S.lit(C.pink, 1.2)); }

  // six eyes, each on a stalk, and what each one guards
  D.EYES.forEach((e, i) => {
    const [x, z] = e.at, k = D.KINDS[e.kind], y = D.EYE_Y; cyl(0.1, A.h - y - 0.7, S.steel, [x, (A.h + y + 0.7) / 2, z]); cyl(0.42, 0.14, S.dark, [x, y + 0.76, z]); K.bake(new THREE.TorusGeometry(0.78, 0.055, 8, 30), S.lit(k.color, 1.5), [x, y + 0.02, z], [H, 0, 0]);
    const g = group([x, y, z]); keep(g); const ball = group([0, 0, 0], g); ball.add(new THREE.Mesh(new THREE.SphereGeometry(0.64, 26, 18), new THREE.MeshStandardMaterial({ color: '#f3f6ff', roughness: 0.3, emissive: '#b9c4ff', emissiveIntensity: 0.35 })), new THREE.Mesh(cap(0.655, 0.8), new THREE.MeshBasicMaterial({ map: K.tex(256, 256, (c, w, h) => X.iris(c, w, h, { kind: e.kind })), color: '#eaeaea' })));
    const lid = group([0, 0, 0], g); lid.add(new THREE.Mesh(new THREE.SphereGeometry(0.69, 26, 12, 0, TAU, 0, H), new THREE.MeshStandardMaterial({ color: '#39406b', roughness: 0.45, side: THREE.DoubleSide })));
    const spot = mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: K.tex(256, 256, (c, w, h) => X.ring(c, w, h, { color: k.color })), transparent: true, depthWrite: false, toneMapped: false }), [x, 0.045 + i * 0.003, z], K.root, [-H, 0, 0]), beam = mesh(new THREE.CylinderGeometry(0.16, 1.05, 1, 28, 1, true).translate(0, -0.5, 0), S.ray(k.color, 0.1), [x, y, z]);
    const sight = mesh(new THREE.PlaneGeometry(D.SIGHT * 2, D.SIGHT * 2), new THREE.MeshBasicMaterial({ map: K.tex(1024, 1024, (c, w, h) => X.dashed(c, w, h, { color: k.color })), transparent: true, opacity: 0.5, depthWrite: false }), [x, 0.012 + i * 0.004, z], K.root, [-H, 0, 0]);
    for (const o of [spot, beam, sight]) { keep(o); deaf(o); o.castShadow = o.receiveShadow = false; } g.traverse((o) => { o.raycast = () => {}; if (o.isMesh) o.castShadow = false; });
    const plate = mesh(new THREE.PlaneGeometry(2.3, 0.52), new THREE.MeshBasicMaterial({ map: K.tex(512, 116, (c, w, h) => X.eyeTag(c, w, h, { kind: e.kind })) }), [x, y + 1.35, z]); deaf(plate); keep(plate); plate.castShadow = false; // it turns to face whoever's reading it
    // its console: a slope with a hand on it, facing the eye
    const [cx, cz] = e.console, ry = Math.atan2(x - cx, z - cz), c = group([cx, 0, cz], K.root, ry); const stand = new THREE.BoxGeometry(0.62, 0.9, 0.36), sp = stand.attributes.position; for (let n = 0; n < sp.count; n++) if (sp.getY(n) > 0) sp.setY(n, sp.getZ(n) > 0 ? 0.36 : 0.67); stand.computeVertexNormals(); /* (its top slopes like the hand panel it carries) */ c.add(painted([[stand, '#e8ecfb', [0, 0.45, 0]], [new THREE.BoxGeometry(0.76, 0.07, 0.5), '#39406b', [0, 0.035, 0]]])); const pad = mesh(new THREE.PlaneGeometry(0.62, 0.5), new THREE.MeshBasicMaterial({ map: K.tex(256, 206, (g2, w, h, o) => X.console_(g2, w, h, o ?? { n: i, state: 'asleep' })), color: '#e6e6e6' }), [0, 1.0, 0.03], c, [-0.85, 0, 0]); c.add(painted([[new THREE.BoxGeometry(0.66, 0.05, 0.54), '#39406b', [0, 0.975, 0.01], [H - 0.85, 0, 0]]])); keep(c); pad.castShadow = false;
    solid([cx - 0.36, 0, cz - 0.36], [cx + 0.36, 1.05, cz + 0.36], K.root, false); hit([cx - 0.48, 0.5, cz - 0.48], [cx + 0.48, 1.5, cz + 0.48], 'console', { i }); m.eyes.push({ g, ball, lid, spot, beam, sight, pad, plate, at: [cx, cz] });
  });
  m.hallSign = screen(3.4, 0.62, [51.68, 4.25, 0], [0, -H, 0], 512, { draw: X.screen, lines: ['0 OF 4 CONSOLES HELD'], color: C.blue, size: 0.42 });
  cab(0, 0, D.CAB1, -1, true, 0.3);
}
