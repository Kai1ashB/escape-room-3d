// Tamarack High School, built from the numbers in school.js: the halls, two courtyards and the parking lot. What's in the
// rooms is in rooms.js, the people are in people.js. Everything solid is a box made by solid() or block(), so what you see
// is what stops you. Walls are as thick as a locker is deep, and every locker that opens is a real hole in one.
import * as THREE from 'three';
import { builder } from '../build-kit.js';
import * as S from './school.js';
import * as X from './textures.js';
import { furnish } from './rooms.js';
import { outside, CHAIRS } from './outside.js';
import { crowd, leon } from './people.js';
import { hose } from '../shapes.js';

const H = Math.PI / 2, { C } = X, { CEIL, ROOMS } = S;
export const SKY = '#f6d3a2', T = S.WALL, OUT = 0.3; // T: between a hall and a room; OUT: to the outside
export const DOOR = 0.62, WIDE = 0.86; // half an ordinary door, half a double one
export const SUN = new THREE.Vector3(-0.8, 0.47, -0.36).normalize(); // toward it: west by northwest, and low

export function buildWorld() {
  const root = new THREE.Group(); root.name = 'one-credit-short';
  const K = builder(root), { interactables, tag, deaf, M, W, bake, bb, cyl, orb, solid, hit, mesh, group, pic, tex, painted, mid } = K;
  const m = { notes: [], doors: {}, phones: {}, clocks: [], punches: {}, loose: [], hides: [], row: [], caps: [], pegs: {}, stands: [], tuners: [], cords: [], items: {}, lights: [], signs: {} };

  // ---------- Materials ----------
  const surf = (draw, o = {}, px = 512) => W(px, px, draw, o);
  const steel = M('#aeb6bb', { metalness: 0.55, roughness: 0.42 }), brass = M(C.brass, { metalness: 0.55, roughness: 0.4 }), white = M('#f7f3e6', { roughness: 0.7 }), dark = M('#262d33', { roughness: 0.6 }), green = M(C.locker, { roughness: 0.55 }), yellow = M(C.yellow, { roughness: 0.55 }), trimG = M('#2a5a48', { roughness: 0.6 }), oak = M('#b98149', { roughness: 0.6 }), oakDark = M('#8a5a30', { roughness: 0.62 }), stone = M('#d9ccb0', { roughness: 0.85 }), red = M(C.red, { roughness: 0.7 });
  const glass = new THREE.MeshStandardMaterial({ color: '#eaf4f2', transparent: true, opacity: 0.12, roughness: 0.08, depthWrite: false }); glass.userData.noCast = true;
  const block1 = surf(X.block('#f3ead3', '#d8cdb2'), { roughness: 0.8 }), block2 = surf(X.block('#dfd0ab', '#c6b68f'), { roughness: 0.62 });
  const brick = surf(X.brick, { roughness: 0.95 }), ceilingMat = surf(X.ceilingTile, { roughness: 1, emissive: '#fff4dc', emissiveIntensity: 0.16 }, 256), terr = surf(X.terrazzo('#dfd3b8', ['#b98a5a', '#8fa08c', '#f7efdb', '#a8604a', '#77837f', '#e8b94e']), { roughness: 0.52 }, 1024);
  const lamp = M('#fffaf0', { emissive: '#fff1d2', emissiveIntensity: 0.72 }), lampOff = M('#e9e2cf', { emissive: '#fff1d2', emissiveIntensity: 0.12 }); lamp.userData.noCast = lampOff.userData.noCast = true;
  const plain = (color, o = {}) => surf(X.plaster(color), { roughness: 0.92, ...o }, 256);
  // How a side of a wall is dressed: low up to h meters, high above it, a band between them, a skirting board
  const SKIN = {
    hall: { low: block2, high: block1, h: 1.26, band: trimG, foot: dark, t: 0.8 },
    out: { low: brick, high: brick, h: 0, out: true, t: 1.1 },
    lobby: { low: block2, high: block1, h: 1.26, band: trimG, foot: dark, t: 0.8 },
    office: { low: surf(X.wood(['#a9713e', '#b27a45', '#a06a38'], 4), { roughness: 0.55 }), high: plain('#e4ead8'), h: 1.0, band: oakDark, foot: oakDark, t: 1 },
    library: { low: surf(X.wood(['#8f5c33', '#97633a', '#87552e'], 4), { roughness: 0.55 }), high: plain('#f3e6c8'), h: 1.0, band: oakDark, foot: oakDark, t: 1 },
    history: { low: plain('#c99b62'), high: plain('#f1dfb8'), h: 1.1, band: oakDark, foot: oakDark, t: 1.2 },
    homeec: { low: plain('#e9a58e'), high: plain('#fdf0dc'), h: 1.1, band: white, foot: white, t: 1.2 },
    art: { low: plain('#e8e4da'), high: plain('#f8f5ec'), h: 1.0, band: M('#d8d2c2'), foot: dark, t: 1.2 },
    math: { low: plain('#7fa6c4'), high: plain('#e6eef0'), h: 1.1, band: white, foot: dark, t: 1.2 },
    band: { low: plain('#9c4a3a'), high: plain('#ecd6b4'), h: 1.3, band: oakDark, foot: dark, t: 1.2 },
    chem: { low: plain('#5fa39b'), high: plain('#e9f1e6'), h: 1.1, band: white, foot: dark, t: 1.2 },
    closet: { low: surf(X.block('#a9aaa2', '#8f9189'), { roughness: 0.9 }), high: surf(X.block('#bdbdb3', '#9fa198'), { roughness: 0.9 }), h: 1.2, band: yellow, foot: dark, t: 0.8 },
  };

  // ---------- Boxes whose pattern runs on from one to the next (they overlap by a hair, so no cracks show between them) ----------
  const wb = (a, b, mat, t = 1, faces = null) => { // faces: only these sides of the box (+x -x +y -y +z -z)
     const o = 0.0008, g = new THREE.BoxGeometry(b[0] - a[0] + o, b[1] - a[1] + o, b[2] - a[2] + o), p = g.attributes.position, uv = g.attributes.uv, c = mid(a, b); for (let i = 0; i < p.count; i++) { const f = Math.floor(i / 4), x = p.getX(i) + c[0], y = p.getY(i) + c[1], z = p.getZ(i) + c[2]; uv.setXY(i, (f < 2 ? z : x) / t, (f === 2 || f === 3 ? z : y) / t); } if (faces) g.setIndex(faces.flatMap((f) => [...g.index.array.slice(f * 6, f * 6 + 6)])); bake(g, mat, c);
  };
  const span = (axis, a, b, y0, y1, d0, d1) => (axis === 'x' ? [[a, y0, Math.min(d0, d1)], [b, y1, Math.max(d0, d1)]] : [[Math.min(d0, d1), y0, a], [Math.max(d0, d1), y1, b]]);
  // Soft shadows where something stands on the floor, and along the foot of every wall
  const soft = { p: [], n: [], u: [], c: [] }, SOFT = new THREE.MeshBasicMaterial({ color: '#2a1c10', transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, map: tex(64, 64, (c, w) => { const d = c.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const f = (v) => { const q = Math.min(1, Math.min(v, w - 1 - v) / (w / 2 - 1)); return q * q * (3 - 2 * q); }, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * f(x) * f(y); } c.putImageData(d, 0, 0); }) }); SOFT.userData.noCast = true;
  const flat = (x0, x1, z0, z1, u0, u1, v0, v1, k, y, down) => { const P = [[x0, z0, u0, v0], [x0, z1, u0, v1], [x1, z1, u1, v1], [x0, z0, u0, v0], [x1, z1, u1, v1], [x1, z0, u1, v0]]; if (down) P.reverse(); for (const [x, z, u, v] of P) { soft.p.push(x, y, z); soft.n.push(0, down ? -1 : 1, 0); soft.u.push(u, v); soft.c.push(1, 1, 1, k); } };
  const blob = (x0, z0, x1, z1, k = 1, y = 0.005, e = 0.16) => { const X_ = [x0 - e, Math.min(x0 + e, (x0 + x1) / 2), Math.max(x1 - e, (x0 + x1) / 2), x1 + e], Z_ = [z0 - e, Math.min(z0 + e, (z0 + z1) / 2), Math.max(z1 - e, (z0 + z1) / 2), z1 + e], U = [0, 0.5, 0.5, 1]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) flat(X_[i], X_[i + 1], Z_[j], Z_[j + 1], U[i], U[i + 1], U[j], U[j + 1], 0.42 * k, y); };
  const edge = (axis, a, b, at, side, k = 1, y = 0.004, wide = 0.42, down = false) => { const q = at + side * wide, lo = Math.min(at, q), hi = Math.max(at, q); if (axis === 'x') flat(a, b, lo, hi, 0.5, 0.5, side > 0 ? 0.5 : 1, side > 0 ? 1 : 0.5, 0.3 * k, y, down); else flat(lo, hi, a, b, side > 0 ? 0.5 : 1, side > 0 ? 1 : 0.5, 0.5, 0.5, 0.3 * k, y, down); };
  const outerTops = [], walls = [], caps = [];
  // What the end of a wall looks like: like the walls of whatever it faces (it would show both of the wall's own sides, brick and all, otherwise)
  const skinAt = (x, z) => (S.HALLS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1) ? SKIN.hall : SKIN[Object.keys(ROOMS).find((k) => { const r = ROOMS[k]; return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1; })] ?? SKIN.out);
  // A wall. Its near face is on `line`, the far one t further toward dir. holes: [from, to, y0, y1, 'door' | 'window' | 'open' | 'back' | null]
  function wall(axis, line, dir, from, to, near, far, holes = [], { t = T, top = CEIL } = {}) {
    const me = (x, z) => { const u = axis === 'x' ? x : z, d = ((axis === 'x' ? z : x) - line) * dir; return u > from && u < to && d > 0 && d < t; }; walls.push(me);
    // Where it ends to the eye: an end that runs through another wall, to its far side, stays 3 mm back there, or its edge would show as a line on that wall
    const tip = (u, s) => { const w = line + (dir * t) / 2, walled = (v) => walls.some((inside) => inside !== me && inside(...(axis === 'x' ? [v, w] : [w, v]))); return walled(u - s * 0.01) && !walled(u + s * 0.05) ? u - s * 0.003 : u; };
    const D = (d) => line + dir * d, P = (a, b, y0, y1, d0, d1) => span(axis, a, b, y0, y1, D(d0), D(d1));
    const ends = { [-1]: axis === 'x' ? 1 : 5, 1: axis === 'x' ? 0 : 4 }; // the box's side at each end
    // An end: one plain side over the wall's whole thickness, with the trim running round the corner
    const cap = (to_, s, y0, y1) => {
      const u = tip(to_, s), at = to_ + s * 0.05, over = line + (dir * t) / 2, spot = axis === 'x' ? [at, over] : [over, at], k = skinAt(...spot), up = k.out && top === CEIL ? 3.95 : y1, cut = Math.min(Math.max(k.h, y0), y1), side = [ends[s]];
      const buried = (d) => { const q = line + dir * d, c = axis === 'x' ? [at, q] : [q, at]; return walls.some((inside) => inside(...c)); }, d0 = buried(0.004) ? 0.003 : 0, d1 = buried(t - 0.004) ? t - 0.003 : t, Q = (v, w, e0) => P(Math.min(u, e0), Math.max(u, e0), v, w, d0, d1); // (inside another wall its edge stays back, or it would peep out)
      if (cut > y0) wb(...Q(y0, cut, u - s * 0.02), k.low, k.t, side); if (up > cut) wb(...Q(cut, up, u - s * 0.02), k.high, k.t, side);
      if (u !== to_ || walls.some((inside) => inside(...spot))) return; // it ends against another wall, or in one
      const lo = Math.min(line, line + dir * t), hi = Math.max(line, line + dir * t), across = axis === 'x' ? 'z' : 'x'; if (y0 === 0) edge(across, lo, hi, u, s, k.out ? 1.2 : 1); if (y1 >= CEIL && !k.out) edge(across, lo, hi, u, s, 0.8, CEIL - 0.004, 0.5, true);
      const strip = (v, w, d, mat) => { if (mat) bb(...P(Math.min(u - s * 0.004, u + s * d), Math.max(u - s * 0.004, u + s * d), v, w, near === k ? -d : -0.003, far === k ? t + d : t + 0.003), mat); }; if (!k.out) { strip(0, 0.11, 0.018, k.foot); strip(k.h - 0.045, k.h + 0.045, 0.014, k.band); }
      if (k.out && top === CEIL) outerTops.push([P(Math.min(u - s * 0.06, u + s * 0.06), Math.max(u - s * 0.06, u + s * 0.06), 3.95, 4.049, -0.05, t + 0.05)]);
    };
    const bit = (a, b, y0, y1) => { if (b - a < 0.004 || y1 - y0 < 0.004) return; solid(...P(a, b, y0, y1, 0, t)); caps.push(() => draw(a, b, y0, y1)); }; // (once all the walls are up)
    const draw = (a, b, y0, y1) => {
      const faces = [0, 1, 2, 3, 4, 5].filter((f) => !(a === from && f === ends[-1]) && !(b === to && f === ends[1])); if (a === from) { cap(a, -1, y0, y1); a = tip(a, -1); } if (b === to) { cap(b, 1, y0, y1); b = tip(b, 1); }
      for (const [k, d0, d1, e] of [[near, 0, t / 2, 0], [far, t / 2, t, 1]]) {
        const seen = faces.filter((f) => f !== (axis === 'x' ? 4 : 0) + ((dir > 0) === !e ? 0 : 1)), cut = Math.min(Math.max(k.h, y0), y1); if (cut > y0) wb(...P(a, b, y0, cut, d0, d1), k.low, k.t, seen); if (y1 > cut) wb(...P(a, b, cut, y1, d0, d1), k.high, k.t, seen); // (not the sides inside the wall)
        if (y0 === 0) edge(axis, a, b, D(e ? t : 0), e ? dir : -dir, k.out ? 1.2 : 1); if (y1 >= CEIL && !k.out) edge(axis, a, b, D(e ? t : 0), e ? dir : -dir, 0.8, CEIL - 0.004, 0.5, true);
        const strip = (u, v, d, mat) => { if (mat && u >= y0 - 0.001 && v <= y1 + 0.001) bb(...P(a, b, u, v, e ? t : -d, e ? t + d : 0), mat); }; if (!k.out) { if (y0 === 0) strip(0, Math.min(0.11, y1), 0.018, k.foot); strip(k.h - 0.045, k.h + 0.045, 0.014, k.band); }
      }
    };
    let c = from; for (const [a, b, y0, y1, kind] of [...holes].sort((p, q) => p[0] - q[0])) {
      bit(c, a, 0, top); bit(a, b, 0, y0); bit(a, b, y1, top); c = b; if (!kind) continue;
      if (kind === 'back') { // a locker in the wall: the room behind it only sees its wall
        const k = far, d = [t - 0.03, t], cut = Math.min(Math.max(k.h, y0), y1); if (cut > y0) wb(...P(a, b, y0, cut, ...d), k.low, k.t); if (y1 > cut) wb(...P(a, b, cut, y1, ...d), k.high, k.t); // flush with the wall around it
        if (!k.out) { bb(...P(a, b, 0, 0.11, t, t + 0.018), k.foot); if (k.band) bb(...P(a, b, k.h - 0.045, k.h + 0.045, t, t + 0.014), k.band); } solid(...P(a, b, 0, y1, t - 0.05, t)); continue;
      }
      const f = 0.075, mat = kind === 'window' ? white : trimG, jut = 0.03;
      for (const [p, q, u, v] of [[a - f, a + 0.015, y0 ? y0 - f : 0, y1 + f], [b - 0.015, b + f, y0 ? y0 - f : 0, y1 + f], [a + 0.015, b - 0.015, y1 - 0.015, y1 + f], ...(y0 ? [[a + 0.015, b - 0.015, y0 - f, y0 + 0.015]] : [])]) bb(...P(p, q, u, v, -jut, t + jut), mat);
      if (kind === 'window') {
        const n = Math.max(1, Math.round((b - a) / 0.8)), g = t / 2; if (y0 > 0.3) bb(...P(a - 0.1, b + 0.1, y0 - f - 0.035, y0 - f, -0.1, t + 0.09), stone);
        for (let i = 1; i < n; i++) bb(...P(a + ((b - a) * i) / n - 0.02, a + ((b - a) * i) / n + 0.02, y0, y1, g - 0.03, g + 0.03), white); bb(...P(a, b, y0 + (y1 - y0) * 0.64 - 0.018, y0 + (y1 - y0) * 0.64 + 0.018, g - 0.025, g + 0.025), white);
        bb(...P(a, b, y0, y1, g - 0.004, g + 0.004), glass); solid(...P(a, b, y0, y1, 0.03, t - 0.03));
      }
    }
    bit(c, to, 0, top);
    for (const [k, d0, d1] of [[near, -0.0, t / 2], [far, t / 2, t]]) if (k.out && top === CEIL) { wb(...P(from, to, CEIL, 3.95, d0 === 0 ? 0 : t / 2, d1), brick, 1.1); outerTops.push([P(from, to, 3.95, 4.05, d0 === 0 ? -0.06 : t / 2 - 0.05, d0 === 0 ? t / 2 + 0.05 : t + 0.06)]); }
  }
  const window_ = (a, b, y0 = 1.02, y1 = 2.62) => [a, b, y0, y1, 'window'];

  // ---------- Floors, ceilings, the ground ----------
  solid([-60, -0.5, -60], [90, 0, 90]);
  const floor = (x0, x1, z0, z1, mat, t) => wb([x0, -0.12, z0], [x1, 0, z1], mat, t), roof = (x0, x1, z0, z1) => { wb([x0, CEIL, z0], [x1, CEIL + 0.3, z1], ceilingMat, 0.6); solid([x0, CEIL, z0], [x1, CEIL + 0.3, z1], root, false); };
  const FLOORS = {
    lobby: [terr, 2], office: [surf(X.carpet('#6f8a78', ['#7f9a88', '#5f7a68', '#a9b89a']), { roughness: 1 }), 1.6], library: [surf(X.carpet('#7a4a3a', ['#8a5a46', '#6a3c2e', '#a87a5a']), { roughness: 1 }), 1.6],
    history: [surf(X.wood(['#b57f48', '#bd874f', '#ad7640', '#b8824b', '#a97240'], 5), { roughness: 0.6 }), 1.4], homeec: [surf(X.vinyl('#f3e2b4', '#f8f1dc'), { roughness: 0.55 }), 1.2], art: [surf(X.terrazzo('#cfcabd', ['#b8322a', '#2f5f9e', '#f0bb3c', '#2f6b54', '#ffffff', '#7a4aa0', '#e8e4d8', '#bdb7a8', '#bdb7a8']), { roughness: 0.6 }, 1024), 2.4],
    math: [surf(X.vinyl('#b9cfdb', '#dbe6ea'), { roughness: 0.55 }), 1.2], band: [surf(X.carpet('#5a3a3f', ['#6a464b', '#4c3035', '#8a5a4a']), { roughness: 1 }), 1.6], chem: [surf(X.vinyl('#a9cbc0', '#dce9e0'), { roughness: 0.55 }), 1.2], closet: [surf(X.plaster('#a9a598'), { roughness: 0.9 }, 256), 1.6],
  };
  floor(-20.2, 20.2, 8, 12.2, terr, 2); floor(-20.2, 20.2, -12.2, -8, terr, 2); for (const x of [-18, 0, 18]) floor(x - 2.2, x + 2.2, -8, 8, terr, 2);
  roof(-20.35, 20.35, 7.65, 12.35); roof(-20.35, 20.35, -12.35, -7.65); for (const x of [-18, 0, 18]) roof(x - 2.35, x + 2.35, -7.65, 7.65); // a little short of the walls' outsides, which run past them
  for (const [k, [mat, t]] of Object.entries(FLOORS)) { const r = ROOMS[k], x = r.along === 'x', south = r.door[1] > 0, east = r.door[0] > 0; const q = x ? [r.x0, r.x1, south ? 12.2 : r.z0, south ? r.z1 : -12.2] : [east ? 20.2 : r.x0, east ? r.x1 : -20.2, r.z0, r.z1]; floor(...q, mat, t); const c = x ? [r.x0 - 0.25, r.x1 + 0.25, south ? 12.35 : r.z0 - 0.25, south ? r.z1 + 0.25 : -12.35] : [east ? 20.35 : r.x0 - 0.25, east ? r.x1 + 0.25 : -20.35, r.z0 - 0.25, r.z1 + 0.25]; ROOF[k] ? roof(...ROOF[k]) : roof(...c); }

  // ---------- The holes in the walls: doors, lockers, windows ----------
  const doorHole = (k) => { const r = ROOMS[k], c = r.along === 'x' ? r.door[0] : r.door[1]; return [c - DOOR, c + DOOR, 0, 2.2, 'door']; }, wideHole = (c) => [c - WIDE, c + WIDE, 0, 2.3, 'door'];
  const looseHole = (i) => { const l = S.LOOSE[i], c = l.out[0] ? l.z : l.x; return [c - 0.21, c + 0.21, 0.1, 1.94, 'back']; }, hideHole = (i) => { const l = S.HIDES[i], c = l.out[0] ? l.z : l.x; return [c - 0.45, c + 0.45, 0, 2.06, null]; };
  const { hall, out } = SKIN;
  // the south hall
  wall('x', 12, 1, -20, -10, hall, SKIN.band, [looseHole(5), hideHole(0), doorHole('band'), looseHole(4)]); wall('x', 12, 1, -10, -4.5, hall, SKIN.office, [doorHole('office')]);
  wall('x', 12, 1, -4.5, 4.5, hall, SKIN.lobby, [[-3, 3, 0, 2.75, 'open']]); wall('x', 12, 1, 4.5, 18, hall, SKIN.library, [looseHole(2), doorHole('library'), looseHole(1), hideHole(1)]); wall('x', 12, 1, 18, 20, hall, out);
  // the north hall
  wall('x', -12, -1, -20, -9.5, hall, SKIN.homeec, [looseHole(8), doorHole('homeec'), looseHole(9)]); wall('x', -12, -1, -9.5, 1, hall, SKIN.chem, [doorHole('chem'), looseHole(10)]); wall('x', -12, -1, 1, 6, hall, out, [hideHole(4), looseHole(11)]);
  wall('x', -12, -1, 6, 20, hall, SKIN.art, [looseHole(12), doorHole('art'), hideHole(3), looseHole(13)]);
  // the west and the east hall
  wall('z', -20, -1, -12.4, -6, hall, out, [hideHole(2), window_(-8.3, -6.6)]); wall('z', -20, -1, -6, 6, hall, SKIN.history, [looseHole(7), doorHole('history'), looseHole(6)]); wall('z', -20, -1, 6, 12.4, hall, out, [window_(6.4, 7.9), hideHole(5), window_(9.6, 11.4)]);
  const z0 = S.ROW.z0, rowHole = [z0, z0 + 6, 0.1, 1.94, 'back'], hole13 = [S.Z13 - 0.25, S.Z13 + 0.25, 0.1, 1.94, 'back'];
  wall('z', 20, 1, -12.4, -10.5, hall, out); wall('z', 20, 1, -10.5, 3.5, hall, SKIN.math, [rowHole, hole13, doorHole('math'), looseHole(15)]); wall('z', 20, 1, 3.5, 8, hall, SKIN.closet, [doorHole('closet'), looseHole(0)]); wall('z', 20, 1, 8, 12.4, hall, out, [wideHole(10)]);
  // around the courtyards
  const low = (a, b) => window_(a, b, 0.62, 2.62);
  wall('x', 8, -1, -16, -2, hall, out, [low(-15.3, -12.9), low(-12.3, -9.9), low(-7.3, -4.4), looseHole(3)]); wall('x', -8, 1, -16, -2, hall, out, [low(-14.2, -11.4), low(-10.4, -7.6), low(-6.6, -3.8)]);
  wall('z', -16, 1, -7.6, 7.6, hall, out, [low(-6.6, -4.2), low(-3.6, -1.8), wideHole(0), low(1.8, 3.6), low(4.2, 6.6)]); wall('z', -2, -1, -7.6, 7.6, hall, out, [low(-6.6, -4.2), low(-3.6, -1.8), wideHole(0), low(1.8, 3.6), low(4.2, 6.6)]);
  wall('x', 8, -1, 2, 16, hall, out, [low(2.8, 5.6), low(6.4, 9.2), low(10, 12.8), low(13.4, 15.2)]); wall('x', -8, 1, 2, 16, hall, out, [low(3, 5.8), low(7.4, 10.6), low(11.6, 14.4)]);
  wall('z', 2, 1, -7.6, 7.6, hall, out, [low(-6.6, -4.2), low(-3.6, -1.8), wideHole(0), low(1.8, 3.6), low(4.2, 6.6)]); wall('z', 16, -1, -7.6, 7.6, hall, out, [low(-4.9, -1.8), looseHole(14), wideHole(0), low(1.8, 3.7), low(4.4, 6.6)]);
  // the rooms' other walls
  const o3 = { t: OUT }, p2 = { t: 0.2 }, w3 = window_;
  wall('x', 12, 1, -24, -20.4, out, SKIN.band); wall('z', -24, -1, 12, 21.3, SKIN.band, out, [w3(16, 18.4)], o3); wall('x', 21, 1, -24, -9.9, SKIN.band, out, [w3(-21.6, -19.2, 1.7), w3(-15, -12.6, 1.7)], o3); wall('z', -10.1, 1, 12.4, 19.3, SKIN.band, SKIN.office, [], p2); wall('z', -10.1, 1, 19.3, 21, SKIN.band, out, [], p2);
  wall('x', 19, 1, -9.9, -4.6, SKIN.office, out, [w3(-9.4, -7.4, 1.32), w3(-6.8, -5.2, 1.32)], o3); wall('z', -4.6, 1, 12.4, 19.3, SKIN.office, SKIN.lobby, [], p2); wall('x', 19, 1, -4.4, 4.4, SKIN.lobby, out, [w3(-3.9, -2.1, 0.5, 2.5), [-1.3, 1.3, 0, 2.5, 'open'], w3(2.1, 3.9, 0.5, 2.5)], o3); wall('z', 4.4, 1, 12.4, 19.3, SKIN.lobby, SKIN.library, [], p2); wall('z', 4.4, 1, 19.3, 21, out, SKIN.library, [], p2);
  wall('x', 21, 1, 4.4, 18, SKIN.library, out, [w3(9.4, 11.6), w3(12.4, 14.6), w3(15.2, 17.2)], o3); wall('z', 18, 1, 12.4, 21.3, SKIN.library, out, [w3(18.2, 20.2)], o3);
  wall('x', -12, -1, -24, -20.4, out, SKIN.homeec); wall('z', -24, -1, -21.3, -12, SKIN.homeec, out, [w3(-20.0, -17.6), w3(-16.4, -14.0)], o3); wall('x', -21, -1, -24, -9.4, SKIN.homeec, out, [w3(-19.4, -17.0, 1.3), w3(-14.6, -12.2, 1.3)], o3); wall('z', -9.6, 1, -21, -12.4, SKIN.homeec, SKIN.chem, [], p2);
  wall('x', -21, -1, -9.4, 1, SKIN.chem, out, [], o3); wall('z', 1, 1, -21.3, -12.4, SKIN.chem, out, [w3(-16.2, -13.8)], o3);
  wall('z', 6, -1, -21.3, -12.4, SKIN.art, out, [w3(-17.4, -15.2), w3(-14.6, -12.9)], o3); wall('x', -21, -1, 6, 20, SKIN.art, out, [], o3); wall('z', 20, 1, -21.3, -12.4, SKIN.art, out, [], o3);
  wall('x', -10.5, -1, 20.4, 29, SKIN.math, out, [], o3); wall('z', 29, 1, -10.8, 3.8, SKIN.math, out, [w3(-9.6, -7.2), w3(-6.6, -4.6), w3(-1.4, 1.0)], o3); wall('x', 3.4, 1, 20.4, 25.3, SKIN.math, SKIN.closet, [], p2); wall('x', 3.4, 1, 25.3, 29, SKIN.math, out, [], { t: 0.4 });
  wall('z', 25, 1, 3.6, 8.3, SKIN.closet, out, [], o3); wall('x', 8, 1, 20.4, 25, SKIN.closet, out, [], o3);
  wall('z', -29, -1, -6.3, 6.3, SKIN.history, out, [], o3); wall('x', -6, -1, -29, -20.4, SKIN.history, out, [], o3); wall('x', 6, 1, -29, -20.4, SKIN.history, out, [w3(-28, -25.6), w3(-24.4, -22)], o3);
  for (const add of caps) add();
  for (const [[a, b]] of outerTops) bb(a, b, stone);

  // ---------- Doors ----------
  // A leaf, its hinge at x = 0, to the right of it; pane: a tall narrow window, or a large one with a push bar
  const leafOf = (w, h, color, bar) => {
    const g = new THREE.Group(), parts = [], a = bar ? 0.13 : 0.16, y0 = bar ? 0.98 : 1.12, y1 = h - 0.2, side = bar ? a : w - 0.36, put = (x0, x1, u, v, c = color, t = 0.046) => parts.push([new THREE.BoxGeometry(x1 - x0, v - u, t), c, [(x0 + x1) / 2, (u + v) / 2, 0]]);
    put(0.008, side, 0.012, h - 0.012); put(w - a, w - 0.008, 0.012, h - 0.012); put(side, w - a, 0.012, y0); put(side, w - a, y1, h - 0.012); put(0.03, w - 0.03, 0.04, 0.26, '#b9bfc2', 0.054);
    const body = painted(parts); deaf(body); g.add(body); const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - a - side, y1 - y0), glass); pane.position.set((side + w - a) / 2, (y0 + y1) / 2, 0); deaf(pane); g.add(pane); const back = pane.clone(); back.rotation.y = Math.PI; deaf(back); g.add(back);
    const metal = []; for (const s of [-1, 1]) { if (bar) { metal.push([new THREE.BoxGeometry(w - 0.16, 0.07, 0.035), '#c4cacd', [w / 2, 0.98, s * 0.062]]); for (const x of [0.12, w - 0.12]) metal.push([new THREE.BoxGeometry(0.05, 0.1, 0.05), '#8d979c', [x, 0.98, s * 0.045]]); } else { metal.push([new THREE.CylinderGeometry(0.028, 0.028, 0.02, 14), '#c99a48', [w - 0.085, 1.02, s * 0.032], [H, 0, 0]]); metal.push([new THREE.SphereGeometry(0.032, 14, 10), '#c99a48', [w - 0.085, 1.02, s * 0.072], [0, 0, 0], [1, 1, 0.8]]); } }
    const met = painted(metal, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.42 })); deaf(met); g.add(met); return g;
  };
  // Local axes of a door: +z out into the hall, x along the wall
  const frameAt = ([x, z], [ox, oz], y = 0, parent = root) => { const g = group([x, y, z], parent, Math.atan2(ox, oz)); return g; };
  const solidAt = (g, a, b, aim = true) => { g.updateWorldMatrix(true, false); const p = new THREE.Vector3(...a).applyMatrix4(g.matrixWorld), q = new THREE.Vector3(...b).applyMatrix4(g.matrixWorld); return solid([Math.min(p.x, q.x), Math.min(p.y, q.y), Math.min(p.z, q.z)], [Math.max(p.x, q.x), Math.max(p.y, q.y), Math.max(p.z, q.z)], root, aim); };
  const COLOR = { office: '#8a5a30', library: '#8a5a30', history: '#9a6636', homeec: '#c9705c', art: '#d9a53c', math: '#3f6f9a', closet: '#6f756f', band: '#8a4032', chem: '#3f8278' };
  for (const [k, color] of Object.entries(COLOR)) {
    const r = ROOMS[k], o = S.outward(k), g = frameAt(r.door, o), ph = S.phoneAt(k), h = k === 'closet' ? -1 : -Math.sign((ph.wall[0] - r.door[0]) * o[1] - (ph.wall[1] - r.door[1]) * o[0]) || 1; // the hinge is on the side without the telephone
    const lf = leafOf(DOOR * 2 - 0.05, 2.17, color, false), hinge = group([h * (DOOR - 0.025), 0, -T - 0.055], g); if (h > 0) lf.rotation.y = Math.PI; hinge.add(lf); // closed: the leaf lies across the opening, just inside the room
    const d = m.doors[k] = { k, at: r.door, hinge, h, wide: false, open: r.open ? 1 : 0, out: o, room: k };
    d.shut = solidAt(g, [-DOOR, 0, -T - 0.09], [DOOR, 2.2, -T - 0.02]); d.back = solidAt(g, [h * DOOR, 0, -T - 0.1], [h * (DOOR + 1.16), 2.17, -T - 0.02], false); d.swing = -h * 3.09; // open: flat against the wall inside
    d.hit = hit([0, 0, 0], [0.01, 0.01, 0.01], 'door', { door: k }, g); d.hit.geometry = new THREE.BoxGeometry(DOOR * 2, 2.2, 0.1); d.hit.position.set(0, 1.1, -T - 0.055);
    if (r.open) { hinge.rotation.y = d.swing; d.shut.userData.collider = d.shut.visible = false; d.hit.visible = false; }
    const sign = pic(1.24, 0.3, X.roomSign(r.name.replace("Leon's closet", 'Custodian'), { office: 'Room 1', library: 'Room 2', history: 'Room 12', homeec: 'Room 9', art: 'Room 7', math: 'Room 4', closet: 'R. 0', band: 'Room 14', chem: 'Room 8' }[k]), [0, 2.46, 0.035], [0, 0, 0], 512, g); sign.castShadow = false; bake(new THREE.BoxGeometry(1.28, 0.34, 0.032), trimG, frameXYZ(g, [0, 2.46, 0.016]), [0, g.rotation.y, 0]);
  }
  const DOUBLE = { quadW: [[-16, 0], [-1, 0], 'quad'], quadE: [[-2, 0], [1, 0], 'quad'], gardenW: [[2, 0], [-1, 0], 'garden'], gardenE: [[16, 0], [1, 0], 'garden'], lot: [[20, 10], [-1, 0], 'lot'] };
  for (const [k, [at, o, room]] of Object.entries(DOUBLE)) {
    const g = frameAt(at, o), d = m.doors[k] = { k, at, out: o, room, wide: true, open: 0, leaves: [] };
    for (const h of [-1, 1]) { const lf = leafOf(WIDE - 0.02, 2.27, room === 'lot' ? '#2f6b54' : '#b98149', true), hinge = group([h * (WIDE - 0.012), 0, -T / 2], g); if (h > 0) lf.rotation.y = Math.PI; else { const slit = painted([-1, 1].map((s) => [new THREE.BoxGeometry(0.05, 2.24, 0.006), room === 'lot' ? '#2f6b54' : '#b98149', [WIDE - 0.012, 1.135, s * 0.026]])); lf.add(deaf(slit)); } hinge.add(lf); d.leaves.push({ hinge, swing: -h * 1.66 }); }
    d.shut = solidAt(g, [-WIDE, 0, -T / 2 - 0.04], [WIDE, 2.3, -T / 2 + 0.04]); d.backs = [-1, 1].map((h) => solidAt(g, [h * (WIDE - 0.06), 0, -T / 2 - 0.86], [h * (WIDE + 0.02), 2.27, -T / 2], false)); for (const b of d.backs) b.userData.collider = b.visible = false;
    d.hit = hit([0, 0, 0], [0.01, 0.01, 0.01], 'door', { door: k }, g); d.hit.geometry = new THREE.BoxGeometry(WIDE * 2, 2.3, 0.14); d.hit.position.set(0, 1.15, -T / 2);
    pic(1.3, 0.3, X.roomSign(room === 'quad' ? 'The Quad' : room === 'garden' ? 'Garden' : 'Parking lot'), [0, 2.5, 0.035], [0, 0, 0], 512, g).castShadow = false; bake(new THREE.BoxGeometry(1.34, 0.34, 0.032), trimG, frameXYZ(g, [0, 2.5, 0.016]), [0, g.rotation.y, 0]);
    if (room !== 'lot') { const p = pic(0.62, 0.44, X.plaque, [1.24, 1.52, 0.022], [0, 0, 0], 512, g); tag(p, 'note', { note: 'rule' }); m.notes.push(p); }
  }

  // ---------- Lockers ----------
  const banks = {}; for (const [k, from, color] of [['green', 201, C.locker], ['yellow', 301, '#e6b035']]) { const t = tex(2048, 600, X.lockers(color, from)); t.wrapS = THREE.RepeatWrapping; banks[k] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.08 }); }
  const LW = 0.42, LH = 1.84;
  // n doors along a hall's wall, from `at` on (at: the lower coordinate), showing numbers first .. first + n - 1
  const bank = (axis, line, side, at, n, color, first) => {
    const w = n * LW, face = new THREE.PlaneGeometry(w, LH), uv = face.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, first / 16 + (uv.getX(i) * n) / 16);
    const c = at + w / 2, d = 0.045, body = color === 'green' ? green : yellow, ry = axis === 'x' ? (side > 0 ? 0 : Math.PI) : side * H, q = line + side * (d + 0.004); bake(face, banks[color], axis === 'x' ? [c, 0.1 + LH / 2, q] : [q, 0.1 + LH / 2, c], [0, ry, 0]);
    bb(...span(axis, at, at + w, 0.1, 0.1 + LH, line, line + side * d), body); bb(...span(axis, at - 0.01, at + w + 0.01, 0, 0.1, line, line + side * 0.05), dark); bb(...span(axis, at - 0.02, at + w + 0.02, 0.1 + LH, 0.1 + LH + 0.045, line, line + side * 0.07), body);
  };
  bank('x', 12, -1, -13.0, 3, 'green', 0); bank('x', 12, -1, -11.1, 7, 'green', 3); bank('x', 12, -1, -6.1, 5, 'yellow', 0); bank('x', 12, -1, 3.2, 7, 'yellow', 5); bank('x', 12, -1, 6.7, 3, 'yellow', 13); bank('x', 12, -1, 10.85, 9, 'green', 4); bank('x', 12, -1, 15.3, 2, 'green', 13); bank('x', 12, -1, 17.55, 5, 'yellow', 2);
  bank('x', -12, 1, -17.6, 6, 'yellow', 1); bank('x', -12, 1, -10.9, 10, 'green', 0); bank('x', -12, 1, -3.3, 2, 'yellow', 7); bank('x', -12, 1, 1.0, 2, 'yellow', 10); bank('x', -12, 1, 4.5, 10, 'yellow', 4); bank('x', -12, 1, 9.5, 4, 'green', 9); bank('x', -12, 1, 13.7, 6, 'green', 2);
  bank('z', -20, 1, -6.36, 4, 'green', 0); bank('z', -20, 1, -4.13, 6, 'green', 8); bank('z', -20, 1, 0.8, 8, 'yellow', 0); bank('z', -20, 1, 4.9, 3, 'yellow', 8);
  bank('z', 20, -1, 0.8, 3, 'yellow', 12); bank('z', 20, -1, 2.7, 5, 'yellow', 3); bank('x', 8, 1, -4.3, 2, 'green', 14); bank('x', 8, 1, -2.95, 2, 'green', 6);
  const inside = M('#3a4148', { roughness: 0.9 }); inside.userData.noCast = true;
  // Something still inside a locker: baked with all the others, so sixty dark lockers are one thing to draw
  const fixed = (g, w, h, d, p, mat = inside) => bake(new THREE.BoxGeometry(w, h, d), mat, frameXYZ(g, p), [0, g.rotation.y, 0]);
  // A hole in the wall, lined; w wide, deep into the wall; its frame's +z points out into the hall
  const lined = (g, w, y0, y1, deep) => { const put = (a, b) => fixed(g, b[0] - a[0], b[1] - a[1], b[2] - a[2], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); const h = w / 2; put([-h, y0, -deep], [h, y1, -deep + 0.02]); put([-h, y0, -deep], [-h + 0.012, y1, 0]); put([h - 0.012, y0, -deep], [h, y1, 0]); put([-h, y0, -deep], [h, y0 + 0.015, 0]); put([-h, y1 - 0.015, -deep], [h, y1, 0]); };
  // One door that swings: hinge on the left as you look at it
  const swingDoor = (g, w, h, y, draw, color, px = 128) => { const hinge = group([-w / 2, y, 0.012], g), t = tex(px, Math.round((px * h) / w), draw), front = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.012, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.06 })), body = new THREE.Mesh(new THREE.BoxGeometry(w - 0.012, h, 0.02), color); front.position.set(w / 2, h / 2, 0.024); body.position.set(w / 2, h / 2, 0.01); front.castShadow = false; body.castShadow = front.receiveShadow = body.receiveShadow = true; deaf(body); hinge.add(body, front); front.userData.tex = t; return { hinge, front }; };
  S.LOOSE.forEach((l, i) => {
    const g = frameAt([l.x, l.z], l.out), color = [0, 2, 6, 8, 11, 14, 15].includes(i) ? '#e6b035' : C.locker; lined(g, 0.42, 0.1, 1.94, 0.37);
    for (const [a, b] of [[0.38, 0.4], [1.5, 1.52]]) fixed(g, 0.4, b - a, 0.33, [0, (a + b) / 2, -0.19]);
    const books = painted(['#b8322a', '#2f5f9e', '#f0bb3c', '#7a4aa0', '#1f5c46'].slice(0, 3 + (i % 3)).map((c, j) => [new THREE.BoxGeometry(0.045, 0.22 + ((i + j) % 3) * 0.03, 0.18), c, [-0.14 + j * 0.055, 0.51 + ((i + j) % 3) * 0.015, -0.2]])); deaf(books); g.add(books);
    const face = pic(0.3, 0.42, (c, w, h, d) => { c.fillStyle = '#3a4148'; c.fillRect(0, 0, w, h); if (d?.k !== undefined) X.picture(d.k)(c, w, h); }, [0, 1.17, -0.345], [0, 0, 0], 384, g), d = swingDoor(g, 0.42, 1.84, 0.1, X.lockerDoor({ color, n: 400 + i, dot: true }), color === C.locker ? green : yellow);
    const o = m.loose[i] = { g, hinge: d.hinge, face, k: 0, at: [l.x, l.z] }; o.hit = hit([-0.21, 0.1, -0.06], [0.21, 1.94, 0.05], 'loose', { n: i }, g); o.leaf = solidAt(g, [-0.225, 0.1, 0.02], [-0.185, 1.94, 0.42], false); o.leaf.userData.collider = o.leaf.visible = false;
    solidAt(g, [-0.21, 0.1, -0.05], [0.21, 1.94, 0], false);
  });
  S.HIDES.forEach((l, i) => {
    const g = frameAt([l.x, l.z], l.out), deep = 0.82; lined(g, 0.9, 0, 2.06, deep); // it reaches back beyond the wall
    const o = m.hides[i] = { g, at: [l.x, l.z], k: 0 }, hinge = o.hinge = group([-0.45, 0, 0.012], g), t = tex(256, 586, (c, w, h) => { c.clearRect(0, 0, w, h); X.louver('#8a939a')(c, w, h); c.save(); c.globalCompositeOperation = 'destination-out'; for (let j = 0; j < 26; j++) c.fillRect(w * 0.1, (h * (j + 0.62)) / 26, w * 0.8, h * 0.014); c.restore(); }), mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.15 }), leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.89, 2.04), mat);
    leaf.position.set(0.45, 1.03, 0.012); leaf.castShadow = leaf.receiveShadow = true; hinge.add(leaf); const sign = pic(0.5, 0.2, (c, w, h) => { c.fillStyle = '#fff8d8'; c.fillRect(0, 0, w, h); c.strokeStyle = C.red; c.lineWidth = h / 14; c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88); X.line(c, 'OUT OF ORDER', w / 2, h * 0.52, h * 0.42, w * 0.84, { font: X.HAND, color: C.red }); }, [0.45, 1.52, 0.02], [0, 0, -0.05], 320, hinge); sign.castShadow = false;
    for (const x of [-0.4725, 0.4725]) bake(new THREE.BoxGeometry(0.055, 2.1, 0.06), steel, frameXYZ(g, [x, 1.05, 0.02]), [0, g.rotation.y, 0]); bake(new THREE.BoxGeometry(1, 0.056, 0.06), steel, frameXYZ(g, [0, 2.082, 0.02]), [0, g.rotation.y, 0]);
    o.hit = hit([-0.45, 0, -0.08], [0.45, 2.06, 0.05], 'hide', { i }, g); solidAt(g, [-0.45, 0, -0.05], [0.45, 2.06, 0], false);
    // the part that sticks out into the room behind
    const toHall = l.out[0] ? (l.out[0] > 0 ? 0 : 1) : l.out[1] > 0 ? 4 : 5; // (open toward the hall: you see right to the back of the locker, and whoever hides in it)
    const back = { 0: SKIN.band, 1: SKIN.library, 3: SKIN.art }[i], a = [-0.5, 0, -deep - 0.04], b = [0.5, 2.12, -T]; if (back) { /* boxed in, and dressed like the room's walls: wainscot, rail, skirting board, and a board on top */ const s = solidAt(g, a, b), c = s.position, q = s.geometry.parameters, part = (y0, y1, d) => [[c.x - q.width / 2 - d, y0, c.z - q.depth / 2 - d], [c.x + q.width / 2 + d, y1, c.z + q.depth / 2 + d]]; const sides = [0, 1, 4, 5].filter((f) => f !== toHall); wb(...part(0, back.h, 0), back.low, back.t, sides); wb(...part(back.h, 2.12, 0), back.high, back.t, sides); for (const f of sides) for (const [y0, y1, d, mat] of [[back.h - 0.045, back.h + 0.045, 0.014, back.band], [0, 0.11, 0.018, back.foot]]) { const [lo, hi] = part(y0, y1, d), n = f < 2 ? 0 : 2, up = f === 0 || f === 4; if (up) lo[n] = hi[n] - d; else hi[n] = lo[n] + d; bb(lo, hi, mat); } bb(...part(2.12, 2.15, 0.02), back.band); blob(...part(0, 0, 0).flatMap(([x, , z]) => [x, z])); } else { const s = solidAt(g, a, b), c = s.position, q = s.geometry.parameters; wb([c.x - q.width / 2, c.y - q.height / 2, c.z - q.depth / 2], [c.x + q.width / 2, c.y + q.height / 2, c.z + q.depth / 2], brick, 1.1, [0, 1, 2, 4, 5].filter((f) => f !== toHall)); }
  });
  function frameXYZ(g, p) { g.updateWorldMatrix(true, false); return new THREE.Vector3(...p).applyMatrix4(g.matrixWorld).toArray(); }
  // The Math Club's twelve, and 13
  for (let i = 0; i <= 12; i++) {
    const z = i < 12 ? S.rowZ(i) : S.Z13, g = frameAt([20, z], [-1, 0]), color = i < 12 ? '#e6b035' : '#b8322a'; lined(g, 0.5, 0.1, 1.94, 0.37);
    const d = swingDoor(g, 0.49, 1.84, 0.1, X.lockerDoor({ color, n: i + 1, big: true, ...(i === 12 && { sign: 'Welded shut since 1958, ha' }) }), i < 12 ? yellow : red, 192), o = { g, hinge: d.hinge, k: 0, at: [20, z], leaf: solidAt(g, [-0.265, 0.1, 0.02], [-0.225, 1.94, 0.49], false) }; o.leaf.userData.collider = o.leaf.visible = false; if (i < 12) m.row[i] = o; else m.thirteen = o;
    o.hit = hit([-0.245, 0.1, -0.06], [0.245, 1.94, 0.05], i < 12 ? 'row' : 'thirteen', { i }, g); if (i < 12) fixed(g, 0.47, 0.018, 0.33, [0, 1.5, -0.19]);
  }
  solid([20, 0.1, z0], [20.05, 1.94, z0 + 6], root, false); solid([20, 0.1, S.Z13 - 0.25], [20.05, 1.94, S.Z13 + 0.25], root, false); bb([19.93, 1.94, z0 - 0.04], [20, 1.985, z0 + 6.04], yellow); bb([19.95, 0, z0 - 0.04], [20, 0.1, z0 + 6.04], dark); bb([19.95, 0, S.Z13 - 0.27], [20, 0.1, S.Z13 + 0.27], dark); for (const z of [S.Z13 - 0.255, S.Z13 + 0.255]) { const seam = M('#8d979c', { metalness: 0.5, roughness: 0.5 }); for (let y = 0.2; y < 1.9; y += 0.12) orb(0.012, seam, [19.965, y, z], [1, 1.6, 1], 6); }
  // six caps in 13, one on every shelf, biggest at the bottom; square to the shelf, so no corner pokes out
  { const g = m.thirteen.g; for (let i = 0; i < 6; i++) { const y = 1.62 - i * 0.27; fixed(g, 0.47, 0.014, 0.33, [0, y, -0.19]); const c = m.caps[i] = group([0, y + 0.012, -0.19], g); c.add(capModel(0.215 + i * 0.012)); c.rotation.y = H / 2; const tag_ = pic(0.15, 0.062, X.capSize(i), [0, y - 0.034, -0.02], [0, 0, 0], 160, g); tag_.castShadow = false; hit([-0.235, y - 0.06, -0.36], [0.235, y + 0.2, 0.0], 'cap', { i }, g); } }
  // A moose's antler: a beam, a broad palm, eight points
  const antlerGeo = (k = 1) => { const s = new THREE.Shape(), pts = [[0, 0], [0.12, -0.01], [0.24, -0.03], [0.33, -0.15], [0.365, -0.14], [0.35, 0], [0.52, 0.02], [0.74, -0.06], [0.765, -0.03], [0.64, 0.1], [0.9, 0.09], [0.915, 0.125], [0.7, 0.21], [0.97, 0.28], [0.97, 0.315], [0.71, 0.32], [0.95, 0.5], [0.93, 0.53], [0.66, 0.43], [0.84, 0.7], [0.81, 0.715], [0.57, 0.5], [0.66, 0.82], [0.625, 0.825], [0.46, 0.51], [0.45, 0.8], [0.415, 0.8], [0.36, 0.42], [0.25, 0.27], [0.13, 0.14], [0, 0.09]]; pts.forEach(([x, y], i) => (i ? s.lineTo(x * k, y * k) : s.moveTo(x * k, y * k))); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 2 }); };
  // A mortarboard, seen from anywhere: its board, the cap under it and the tassel
  function capModel(s, color = '#1f5c46') { const o = painted([[new THREE.CylinderGeometry(s * 0.42, s * 0.45, s * 0.36, 22), color, [0, s * 0.2, 0]], [new THREE.BoxGeometry(s * 1.28, 0.012, s * 1.28), color, [0, s * 0.4, 0], [0, Math.PI / 4, 0]], [new THREE.CylinderGeometry(0.01, 0.01, 0.012, 10), '#f2b632', [0, s * 0.4 + 0.012, 0]], [new THREE.BoxGeometry(s * 0.8, 0.005, 0.005), '#f2b632', [s * 0.38, s * 0.4 + 0.01, 0.02], [0, -0.1, 0]], [new THREE.CylinderGeometry(0.006, 0.012, 0.085, 8), '#f2b632', [s * 0.77, s * 0.4 - 0.036, 0.055]]]); deaf(o); return o; }

  // ---------- Things in the halls ----------
  const lights = (x0, x1, z0, z1, n, along, every = 2) => { for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = along === 'x' ? x0 + (x1 - x0) * k : (x0 + x1) / 2, z = along === 'x' ? (z0 + z1) / 2 : z0 + (z1 - z0) * k, a = along === 'x' ? 0.6 : 0.3, b = along === 'x' ? 0.3 : 0.6; bb([x - a, CEIL - 0.022, z - b], [x + a, CEIL + 0.01, z + b], i % every ? lampOff : lamp); for (const [p, q, r, s] of [[-a - 0.03, -a, -b - 0.03, b + 0.03], [a, a + 0.03, -b - 0.03, b + 0.03], [-a, a, -b - 0.03, -b], [-a, a, b, b + 0.03]]) bb([x + p, CEIL - 0.03, z + r], [x + q, CEIL + 0.01, z + s], white); } };
  lights(-20, 20, 8, 12, 10, 'x'); lights(-20, 20, -12, -8, 10, 'x'); for (const x of [-18, 0, 18]) lights(x - 2, x + 2, -8, 8, 4, 'z');
  // A wall clock: hands[0] hours, hands[1] minutes
  const clock = (at, out_, r = 0.17) => { const g = frameAt([at[0], at[2]], out_, at[1]), rim = mesh(new THREE.CylinderGeometry(r, r, 0.05, 36), dark, [0, 0, 0.025], g, [H, 0, 0]); deaf(rim); const f = pic(r * 1.84, r * 1.84, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#fdfcf5'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill(); for (let i = 0; i < 60; i++) { c.save(); c.translate(w / 2, w / 2); c.rotate((i * Math.PI) / 30); c.fillStyle = C.ink; c.fillRect(-w * (i % 5 ? 0.003 : 0.009), -w * 0.47, w * (i % 5 ? 0.006 : 0.018), w * (i % 5 ? 0.025 : 0.05)); c.restore(); } for (let i = 1; i <= 12; i++) X.line(c, String(i), w / 2 + Math.sin((i * Math.PI) / 6) * w * 0.355, w / 2 - Math.cos((i * Math.PI) / 6) * w * 0.355, w * 0.115, w * 0.2); }, [0, 0, 0.0525], [0, 0, 0], 256, g, { transparent: true }); f.castShadow = false; const hands = [[r * 0.52, 0.022, 0.058], [r * 0.78, 0.014, 0.062]].map(([l, w, z]) => { const h = group([0, 0, z], g), b = new THREE.Mesh(new THREE.BoxGeometry(w * (r / 0.17), l, 0.003), new THREE.MeshBasicMaterial({ color: '#1f2a37' })); b.position.y = l * 0.42; deaf(b); h.add(b); return h; }); m.clocks.push(hands); return g; };
  clock([0, 2.62, -12], [0, 1], 0.4); clock([-20, 2.72, -1.9], [1, 0]); clock([20, 2.72, 1.75], [-1, 0]); clock([3.7, 2.72, 12], [0, -1]);
  // The punch clocks, one at each classroom's door
  S.CLASSES.forEach((k) => {
    const { at, out: o } = S.clockAt(k), g = frameAt(at, o, 0.98), body = painted([[new THREE.BoxGeometry(0.36, 0.56, 0.2), '#8a5a30', [0, 0.28, 0.1]], [new THREE.BoxGeometry(0.4, 0.05, 0.24), '#6f4522', [0, 0.575, 0.11]], [new THREE.BoxGeometry(0.4, 0.05, 0.24), '#6f4522', [0, 0.0, 0.11]], [new THREE.BoxGeometry(0.2, 0.1, 0.05), '#c4cacd', [0, 0.1, 0.215]], [new THREE.BoxGeometry(0.12, 0.018, 0.012), '#12181d', [0, 0.115, 0.243]]]); deaf(body); g.add(body);
    const f = pic(0.25, 0.25, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#fdf6df'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill(); c.strokeStyle = '#c99a48'; c.lineWidth = w / 16; c.beginPath(); c.arc(w / 2, w / 2, w * 0.47, 0, 7); c.stroke(); for (let i = 1; i <= 12; i++) X.line(c, String(i), w / 2 + Math.sin((i * Math.PI) / 6) * w * 0.34, w / 2 - Math.cos((i * Math.PI) / 6) * w * 0.34, w * 0.13, w * 0.2); }, [0, 0.375, 0.2045], [0, 0, 0], 192, g, { transparent: true }); f.castShadow = false;
    const hands = [[0.06, 0.012, 0.208], [0.09, 0.008, 0.211]].map(([l, w, z]) => { const h = group([0, 0.375, z], g), b = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.002), new THREE.MeshBasicMaterial({ color: '#1f2a37' })); b.position.y = l * 0.42; deaf(b); h.add(b); return h; }); m.clocks.push(hands);
    const p = pic(0.3, 0.066, X.sideSign(S.CLASS_NAME[k].toUpperCase(), { bg: '#fdf6df' }), [0, 0.2, 0.2045], [0, 0, 0], 256, g); p.castShadow = false; const bulb = mesh(new THREE.SphereGeometry(0.022, 12, 8), new THREE.MeshStandardMaterial({ color: '#7a2a20', emissive: '#ff5a36', emissiveIntensity: 0 }), [0.14, 0.1, 0.205], g); deaf(bulb); bulb.castShadow = false; m.punches[k] = { g, lamp: bulb };
    hit([-0.2, -0.03, 0], [0.2, 0.61, 0.26], 'punch', { k }, g); solidAt(g, [-0.19, -0.02, 0], [0.19, 0.6, 0.21], false);
  });
  // The telephones
  for (const k of S.PHONES) {
    const { wall: at } = S.phoneAt(k), o = S.outward(k), g = frameAt([at[0], at[1]], [-o[0], -o[1]], 1.22), base = painted([[new THREE.BoxGeometry(0.2, 0.3, 0.05), '#e9dfc6', [0, 0.15, 0.025]], [new THREE.BoxGeometry(0.19, 0.085, 0.045), '#dfd3b6', [0, 0.252, 0.065]], [new THREE.BoxGeometry(0.13, 0.13, 0.012), '#2a3138', [0, 0.12, 0.053]], ...Array.from({ length: 12 }, (_, i) => [new THREE.BoxGeometry(0.027, 0.022, 0.012), '#f7f3e6', [-0.038 + (i % 3) * 0.038, 0.166 - Math.floor(i / 3) * 0.032, 0.06]]), [new THREE.BoxGeometry(0.03, 0.02, 0.04), '#c9bd9e', [-0.05, 0.225, 0.09]], [new THREE.BoxGeometry(0.03, 0.02, 0.04), '#c9bd9e', [0.05, 0.225, 0.09]]]); deaf(base); g.add(base);
    const hs = group([0, 0.262, 0.105], g), hp = painted([[new THREE.CapsuleGeometry(0.018, 0.16, 6, 12), '#efe6cf', [0, 0, 0.018], [0, 0, H]], [new THREE.CylinderGeometry(0.032, 0.032, 0.036, 16), '#efe6cf', [-0.09, 0, -0.002], [H, 0, 0]], [new THREE.CylinderGeometry(0.032, 0.032, 0.036, 16), '#efe6cf', [0.09, 0, -0.002], [H, 0, 0]]]); deaf(hp); hs.add(hp);
    const bulb = mesh(new THREE.SphereGeometry(0.016, 12, 8), new THREE.MeshStandardMaterial({ color: '#7a2a20', emissive: '#ff4a2c', emissiveIntensity: 0 }), [0.075, 0.275, 0.052], g); deaf(bulb); bulb.castShadow = false; const cord = []; for (let i = 0; i <= 60; i++) { const q = i / 60, a = q * Math.PI * 26; cord.push(new THREE.Vector3(-0.085 + Math.sin(q * Math.PI) * 0.02 + Math.cos(a) * 0.008, 0.02 - Math.sin(q * Math.PI) * 0.26 + q * 0.05, 0.05 + Math.sin(a) * 0.008)); } const cd = mesh(hose(new THREE.CatmullRomCurve3(cord), 160, 0.0032, 5), M('#d8ccb0'), [0, 0, 0], g); cd.castShadow = false; deaf(cd);
    m.phones[k] = { g, hs, lamp: bulb, at: [at[0], 1.4, at[1]] }; hit([-0.17, -0.08, 0], [0.17, 0.36, 0.16], 'phone', { room: k }, g);
  }
  // Posters and corkboards
  const poster = (k, at, o, w = 0.62, h = 0.86) => { const p = pic(w, h, X.poster(X.POSTERS[k]), [0, 0, 0.022], [0, 0, 0], 384, frameAt([at[0], at[2]], o, at[1])); p.castShadow = false; return p; };
  const cork = (seed, at, o, w = 1.7, h = 1.05) => { const g = frameAt([at[0], at[2]], o, at[1]), p = pic(w, h, X.corkboard(seed), [0, 0, 0.022], [0, 0, 0], 1024, g); p.castShadow = false; for (const [x, y, a, b] of [[0, h / 2 + 0.02, w + 0.085, 0.045], [0, -h / 2 - 0.02, w + 0.085, 0.045], [-w / 2 - 0.02, 0, 0.045, h], [w / 2 + 0.02, 0, 0.045, h]]) bake(new THREE.BoxGeometry(a, b, 0.045), oak, frameXYZ(g, [x, y, 0.0225]), [0, g.rotation.y, 0]); return p; };
  // A paper on a wall that can be read: E opens the real thing
  const note = (id, at, o, w, h, draw = X.note(id), px = 512) => { const p = pic(w, h, draw, [0, 0, 0.024], [0, 0, 0], px, frameAt([at[0], at[2]], o, at[1])); p.castShadow = false; p.userData.tex.userData.redraw({ g: {} }); tag(p, 'note', { note: id }); m.notes.push(p); return p; };
  poster(1, [-7.92, 1.74, 8], [0, 1]); poster(4, [-9.42, 1.8, 8], [0, 1], 0.5, 0.7); poster(9, [6, 1.8, 8], [0, 1], 0.5, 0.7); poster(7, [9.6, 1.8, 8], [0, 1], 0.5, 0.7); poster(2, [-10.9, 1.8, -8], [0, -1], 0.56, 0.78); poster(8, [-7.1, 1.8, -8], [0, -1], 0.56, 0.78); poster(3, [6.6, 1.74, -8], [0, -1]); poster(5, [11.1, 1.8, -8], [0, -1], 0.56, 0.78); poster(6, [16, 1.74, -6.95], [1, 0]); poster(0, [-3.55, 1.74, 12], [0, -1]); poster(0, [20, 1.74, -10.6], [-1, 0], 0.5, 0.7);
  cork(3, [-0.45, 1.58, -12], [0, 1]); cork(6, [15.2, 1.6, -8], [0, -1], 1.1, 0.9); cork(4, [-2.85, 1.6, -8], [0, -1], 1.2, 0.95); note('club', [20, 1.58, -2.1], [-1, 0], 0.42, 0.56, X.note('club', { tint: '#fff6cf' }));
  { const g = frameAt([0, 12], [0, -1], 2.955); pic(5.7, 0.36, (c, w, h) => { c.fillStyle = C.green; c.fillRect(0, 0, w, h); X.line(c, 'CONGRATULATIONS, CLASS OF 2012', w / 2, h * 0.54, h * 0.66, w * 0.9, { font: X.HAND, color: '#fff3c9' }); }, [0, 0, 0.02], [0, 0, 0], 2048, g).castShadow = false; }

  // Heaters under the courtyards' windows, a drinking fountain, a fern, bins
  const grille = surf((c, w, h) => { c.fillStyle = '#d8d0ba'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = '#8f8872'; c.fillRect((i * w) / 16, h * 0.12, w / 34, h * 0.76); } }, { roughness: 0.6 }, 256);
  const heater = (axis, line, side, a, b) => { const [p, q] = span(axis, a, b, 0.09, 0.5, line, line + side * 0.13); bb(p, q, grille, 0.6); bb(...span(axis, a - 0.02, b + 0.02, 0.5, 0.53, line, line + side * 0.15), white); solid(...span(axis, a - 0.02, b + 0.02, 0, 0.53, line, line + side * 0.15)); };
  for (const [a, b] of [[-15.1, -13.1], [-12.1, -10.1], [-7.1, -4.6], [3, 5.4], [6.6, 9], [10.2, 12.6]]) heater('x', 8, 1, a, b); for (const [a, b] of [[-14, -11.6], [-10.2, -7.8], [-6.4, -4], [3.2, 5.6], [11.8, 14.2]]) heater('x', -8, -1, a, b);
  for (const [line, side] of [[-16, -1], [-2, 1], [2, -1], [16, 1]]) for (const [a, b] of line === 16 ? [[4.6, 6.4]] : [[-6.4, -4.4], [4.4, 6.4]]) heater('z', line, side, a, b);
  { const g = frameAt([-8.6, 8], [0, 1]), o = painted([[new THREE.BoxGeometry(0.46, 0.5, 0.34), '#b9c1c6', [0, 0.72, 0.17]], [new THREE.BoxGeometry(0.5, 0.05, 0.4), '#d6dcdf', [0, 0.985, 0.2]], [new THREE.CylinderGeometry(0.13, 0.13, 0.012, 24), '#8d979c', [0, 1.012, 0.2]], [new THREE.CylinderGeometry(0.014, 0.018, 0.075, 12), '#e6ebee', [-0.15, 1.045, 0.1], [0, 0, -0.35]], [new THREE.BoxGeometry(0.1, 0.045, 0.03), '#7c868c', [0, 0.86, 0.35]]], new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.4 })); g.add(o); solidAt(g, [-0.25, 0, 0], [0.25, 1.01, 0.4]); }
  cyl(0.2, 0.34, M('#b5603f'), [-15.4, 0.17, -8.36], null, 0.25, 20); cyl(0.235, 0.02, M('#4a3324'), [-15.4, 0.335, -8.36], null, 0.235, 20); solid([-15.65, 0, -8.61], [-15.15, 0.9, -8.11]);
  { const leaf = new THREE.PlaneGeometry(0.11, 0.62, 1, 6), p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + 0.31) / 0.62; p.setXYZ(i, p.getX(i) * Math.sin(Math.PI * (0.12 + v * 0.86)), v * 0.62, Math.sin(v * 2.2) * 0.2 * v); } leaf.computeVertexNormals(); const mat = new THREE.MeshStandardMaterial({ color: '#4f8a4a', roughness: 0.85, side: THREE.DoubleSide }), r = X.R(12); for (let i = 0; i < 30; i++) bake(leaf, mat, [-15.4, 0.34, -8.36], [0.12 + r() * 0.62, (i / 30) * Math.PI * 2 + r() * 0.2, 0], [1, 0.75 + r() * 0.5, 1]); }
  for (const [x, z] of [[-15.72, 11.72], [3.35, 8.28], [15.7, -11.72], [2.28, -9.4]]) { cyl(0.2, 0.68, M('#4d6a5c', { roughness: 0.6 }), [x, 0.34, z], null, 0.22, 22); cyl(0.225, 0.03, dark, [x, 0.69, z], null, 0.225, 22); solid([x - 0.21, 0, z - 0.21], [x + 0.21, 0.72, z + 0.21]); }

  const Q = { ...K, K, m, root, T, antlerGeo, SKIN, blob, edge, wb, span, wall, frameAt, frameXYZ, solidAt, lights, clock, poster, cork, note, capModel, surf, plain, mats: { steel, brass, white, dark, green, yellow, trimG, oak, oakDark, stone, red, glass, brick, lamp, lampOff, inside, terr } };
  furnish(Q); outside(Q);
  m.leon = leon(K); m.crowd = crowd(K, CHAIRS.map(([x, z]) => [x, 0, z + 0.47]));
  { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', soft.p, 3], ['normal', soft.n, 3], ['uv', soft.u, 2], ['color', soft.c, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); const o = new THREE.Mesh(g, SOFT); o.renderOrder = 1; deaf(o); K.keep(o); root.add(o); }
  K.finish(m);
  return { root, interactables, m, bounds: [], SKY, K };
}
// Roofs that aren't simply the room and its walls
const ROOF = { office: [-10.1, -4.6, 12.35, 19.25], lobby: [-4.6, 4.6, 12.35, 19.25], library: [4.6, 18.25, 12.35, 21.25], band: [-24.25, -10.1, 12.35, 21.25], homeec: [-24.25, -9.5, -21.25, -12.35], chem: [-9.5, 1.25, -21.25, -12.35], math: [20.35, 29.25, -10.75, 3.5], closet: [20.35, 25.25, 3.5, 8.25] };
