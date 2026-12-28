// Red-Eye's light. The cabin has far more lamps than a graphics card wants to work out for every
// dot: reading lights, the mood light along the bins, the path on the floor, a glow under each
// galley shelf. So when the airplane is built, the light each of them throws is worked out once for
// every corner of everything that stays put, and kept there (`bake`: the light that lands on it, and
// how much of the room's own light reaches it). Corners near a window also know how much of a
// lightning flash comes in on them (`win`), so a flash falls in from the windows.
import * as THREE from 'three';
import { MAIN, UPPER, LOWER, STAIR, WING_BOX } from './data.js';

// What changes while you play: the flash (0 to 1), and how bright the lamps are (they dip at a strike)
export const LIGHT = { uFlash: { value: 0 }, uLamp: { value: 1 } };

// The game's own lamps are for whoever walks about: these surfaces have theirs baked in, so working them
// out again for every dot would only cost time
const NO_LAMPS = THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_(POINT|DIR|SPOT)_LIGHTS > 0/g, 'NUM_$1_LIGHTS > 99');

// Makes a standard material use its baked light
const ready = new WeakSet();
export function lit(mat) {
  mat.userData.lit = true;
  ready.add(mat);
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, LIGHT);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 bake; attribute float win; varying vec4 vBake; varying float vWin;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake; vWin = win;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uFlash; uniform float uLamp; varying vec4 vBake; varying float vWin;\n#define ROOM 0.3')
      .replace('#include <lights_fragment_begin>', NO_LAMPS)
      // (at the edge of a sliver far away, what's worked out between corners can shoot past them: one such dot would glow across the whole screen)
      .replace('#include <opaque_fragment>', 'outgoingLight = clamp(outgoingLight, vec3(0.0), vec3(3.0));\n#include <opaque_fragment>')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        vec4 lamps = clamp(vBake, 0.0, 6.0);
        reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * lamps.a * ROOM * (1.0 - 0.7 * uFlash) + (lamps.rgb * uLamp + vec3(0.72, 0.82, 1.15) * (uFlash * clamp(vWin, 0.0, 1.5))) * material.diffuseColor;
        reflectedLight.indirectSpecular *= lamps.a * lamps.a * (0.35 + min(1.0, lamps.r + lamps.g + lamps.b));`);
  };
  mat.customProgramCacheKey = () => 'red-eye-lit';
  return mat;
}

// ----- The rooms: how light stays inside them, and which of their sides are walls (dark creases) -----
// sides: -x +x -y +y -z +z. glass: windows down both sides, or in front.
const room = (x0, x1, y0, y1, z0, z1, sides = '111111', glass = '') => ({ min: [x0, y0, z0], max: [x1, y1, z1], sides, glass });
const M = MAIN, U = UPPER, L = LOWER;
export const ROOMS = {
  galley: room(M.x0, M.x1, 0, M.ceil, -28, -23, '111110', 'side'),
  business: room(M.x0, M.x1, 0, M.ceil, -23, -17, '111100', 'side'),
  stairs: room(M.x0, M.x1, 0, 4.9, -17, -9.6, '111001', 'side'),
  economy: room(M.x0, M.x1, 0, M.ceil, -9.6, 23.4, '111110', 'side'),
  aft: room(M.x0, M.x1, 0, M.ceil, 23.4, 30, '111101'),
  lounge: room(U.x0, U.x1, U.floor - 0.02, U.ceil, -20.5, -10, '111111', 'side'),
  crewrest: room(U.x0, U.x1, U.floor, U.ceil, -24.6, -20.5),
  cockpit: room(U.x0, U.x1, U.floor, U.ceil, -28, -24.6, '111101', 'front'),
  bay: room(L.x0, L.x1, L.floor, L.ceil, -28, -22),
  fwdhold: room(L.x0, L.x1, L.floor, L.ceil, -22, WING_BOX.z0),
  afthold: room(L.x0, L.x1, L.floor, L.ceil, WING_BOX.z1, L.z1),
};
const LIST = Object.values(ROOMS);
// The rooms whose lamps reach a corner, its own first. A corner on a wall belongs to the room its face looks
// into. Upstairs everything is the lounge's, and in the stair's opening light goes both ways.
function roomsOf(p, n) {
  const at = [p.x + n.x * 0.09, p.y + n.y * 0.09, p.z + n.z * 0.09], { stairs, lounge } = ROOMS;
  const r = LIST.find((q) => at.every((v, k) => v >= q.min[k] - 0.012 && v <= q.max[k] + 0.012));
  if (r !== stairs) return r ? [r] : [];
  const up = at[1] > U.floor - 0.03 && at[2] < U.z1 + 0.012, open = Math.abs(at[0]) < STAIR.x1 + 0.06 && at[2] > STAIR.zTop - 0.03;
  return open ? (up ? [lounge, stairs] : [stairs, lounge]) : [up ? lounge : stairs];
}

// ----- The lamps -----
// { a, b?, color, color2?, k, r, room, down? }: from the spot a (or all along the line a to b, its color
// turning into color2), k bright close by, and nothing past r meters. down: the cosine of a cone's half angle.
export const lamp = (roomName, a, color, k, r, o = {}) => ({ room: ROOMS[roomName], a: new THREE.Vector3(...a), b: o.b ? new THREE.Vector3(...o.b) : null, color: new THREE.Color(color), color2: o.color2 ? new THREE.Color(o.color2) : null, k, r, down: o.down ?? null });

const near = new THREE.Vector3(), dir = new THREE.Vector3(), ab = new THREE.Vector3(), tint = new THREE.Color();
function add(l, p, n, out) {
  let along = 0;
  if (l.b) { ab.subVectors(l.b, l.a); along = THREE.MathUtils.clamp(dir.subVectors(p, l.a).dot(ab) / ab.lengthSq(), 0, 1); near.copy(l.a).addScaledVector(ab, along); } else near.copy(l.a);
  dir.subVectors(near, p); const d = dir.length();
  if (d >= l.r) return;
  if (d > 1e-4) dir.divideScalar(d);
  let f = (1 - (d / l.r) ** 2) ** 2;
  if (l.down != null) { const c = dir.y; f *= THREE.MathUtils.smoothstep(c, l.down - 0.04, Math.min(1, l.down + 0.14)); } else f /= 0.6 + (2.2 * d * d) / (l.r * l.r);
  f *= Math.max(0, (n.dot(dir) + 0.25) / 1.25) * l.k; // (a little round the edge, as light bounces)
  if (f <= 0) return;
  tint.copy(l.color); if (l.color2) tint.lerp(l.color2, along);
  out[0] += tint.r * f; out[1] += tint.g * f; out[2] += tint.b * f;
}
const AXES = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]];
function crease(r, p, n) {
  let ao = 1; const at = [p.x, p.y, p.z], face = [n.x, n.y, n.z];
  AXES.forEach(([k, far], i) => {
    if (r.sides[i] === '0' || Math.abs(face[k]) > 0.6) return;
    const d = Math.abs(at[k] - (far ? r.max[k] : r.min[k]));
    ao *= 1 - 0.42 * Math.exp(-d / 0.2) * (1 - Math.abs(face[k]));
  });
  return ao;
}
// How much of a flash outside lands here
function daylight(r, p, n) {
  if (r.glass === 'front') { const d = p.z - r.min[2]; return Math.max(0, (0.35 - n.z) / 1.35) * Math.exp(-d / 2.4) * 1.5; }
  if (r.glass !== 'side') return 0;
  let sum = 0; const mid = r.min[1] + 1.3;
  for (const s of [-1, 1]) { const dx = Math.max(0.05, s > 0 ? r.max[0] - p.x : p.x - r.min[0]), dy = mid - p.y, len = Math.hypot(dx, dy); sum += Math.max(0, (n.x * s * dx + n.y * dy) / len + 0.12) * Math.exp(-dx / 1.7); }
  return Math.min(1.4, sum * 1.15);
}

// Things you carry about (userData.carried) get the same soft light everywhere
function carried(o) { for (let p = o; p; p = p.parent) if (p.userData.carried) return true; return false; }

// Bakes the lamps into every mesh with a lit() material under root. shade(p, n): more shadow, for what
// only the map knows about (the floor under a seat). soft: a room's own faint light ([r, g, b] by room), a bit stronger from above. Things that can move keep the light of where they start.
export function bakeLight(root, lamps, shade = null, soft = new Map()) {
  root.updateMatrixWorld(true);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), turn = new THREE.Matrix3(), used = new Set(), sum = [0, 0, 0];
  // lamps by room and by the meter of the airplane they reach
  const byRoom = new Map(LIST.map((r) => [r, new Map()]));
  for (const l of lamps) {
    const z0 = Math.min(l.a.z, l.b?.z ?? l.a.z) - l.r, z1 = Math.max(l.a.z, l.b?.z ?? l.a.z) + l.r, cells = byRoom.get(l.room);
    for (let i = Math.floor(z0); i <= Math.floor(z1); i++) { if (!cells.has(i)) cells.set(i, []); cells.get(i).push(l); }
  }
  root.traverse((o) => {
    if (!o.isMesh || !o.material?.userData?.lit) return;
    if (used.has(o.geometry)) o.geometry = o.geometry.clone();
    used.add(o.geometry);
    const moves = carried(o);
    if (!ready.has(o.material)) lit(o.material); // (a sheet's back is a copy of its front)
    const { position: at, normal } = o.geometry.attributes, bake = new Float32Array(at.count * 4), win = new Float32Array(at.count);
    turn.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
      n.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize();
      const rooms = roomsOf(p, n), r = rooms[0];
      sum[0] = sum[1] = sum[2] = moves ? 0.42 : 0;
      let ao = 1;
      if (r && !moves) {
        const own = soft.get(r); if (own) for (let k = 0; k < 3; k++) sum[k] = own[k] * (0.85 + 0.15 * n.y);
        for (const q of rooms) for (const l of byRoom.get(q).get(Math.floor(p.z)) ?? []) add(l, p, n, sum);
        ao = crease(r, p, n) * (shade?.(p, n, r) ?? 1);
        win[i] = daylight(r, p, n) * (0.4 + 0.6 * ao);
      }
      const k = 0.35 + 0.65 * ao; // (lamps reach into corners a bit better than the room's light does)
      bake[i * 4] = sum[0] * k; bake[i * 4 + 1] = sum[1] * k; bake[i * 4 + 2] = sum[2] * k; bake[i * 4 + 3] = ao;
    }
    o.geometry.setAttribute('bake', new THREE.BufferAttribute(bake, 4));
    o.geometry.setAttribute('win', new THREE.BufferAttribute(win, 1));
  });
}
