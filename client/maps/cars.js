// Cars, as painted parts [geometry, color, position, rotation, scale] handed to put(). They face -x, stand on y 0 around
// x 0 and z 0, and are 3.9 m long and 1.6 m wide. Used by the parked cars of several maps; every map has its own kinds.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { dye, hose, turned } from './shapes.js';

const H = Math.PI / 2;
export const CHROME = '#d3d9da', RUBBER = '#26292d', GLASS = '#8fb6bc', LENS = '#fff0c4', RED = '#b8322c';
export const B = (w, h, d, r = 0) => (r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d)), Cy = (r, h, r2 = r, n = 28) => new THREE.CylinderGeometry(r2, r, h, n), S = (r, n = 22) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
export const bar = (a, b, r, n = 12) => hose(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, r, n); // a rod with round ends
// a side view, drawn with x along the car and y up, as wide as the car and with rounded edges
export const slab = (draw, wide, edge, fine = 1) => { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth: wide - edge * 2, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: fine ? 4 : 2, curveSegments: fine ? 14 : 7 }); return toCreasedNormals(g.translate(0, 0, edge - wide / 2), 0.6); };
// the bottom line of a car at height y, from its back to its front, with room for its wheels
export const arches = (s, y, r, wheels = [1.22, -1.22], hub = 0.34) => { const a = Math.asin((hub - y) / r); for (const x of wheels) { s.lineTo(x + Math.cos(a) * r, y); s.absarc(x, hub, r, -a, Math.PI + a, false); } };
// a side view from its corners [x, y, how round], beginning in front at the bottom, over the top, to the back at the bottom
export const outline = (pts, wheels = [], r = 0.3) => (s) => {
  const n = pts.length, near = (i, j) => { const a = pts[i], b = pts[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(a[2] ?? 0.04, l / 2) / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, turn = (i, j) => s.quadraticCurveTo(pts[i][0], pts[i][1], ...near(i, j));
  s.moveTo(...near(n - 1, 0)); if (wheels.length) arches(s, pts[0][1], r, wheels); s.lineTo(...near(0, n - 1)); turn(0, 1); for (let i = 1; i < n; i++) { s.lineTo(...near(i, i - 1)); turn(i, (i + 1) % n); }
};
// a flat pane with small round corners, d bigger all around than its points say
export const pane = (pts, thick, d = 0, r = 0.03) => {
  const n = pts.length, turn = pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * p[1], 0) > 0 ? 1 : -1, side = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { u, at: [p[0] + u[1] * d * turn, p[1] - u[0] * d * turn] }; });
  const corner = side.map((b, i) => { const a = side[(i + n - 1) % n], k = a.u[0] * b.u[1] - a.u[1] * b.u[0], t = ((b.at[0] - a.at[0]) * b.u[1] - (b.at[1] - a.at[1]) * b.u[0]) / k; return [a.at[0] + a.u[0] * t, a.at[1] + a.u[1] * t]; });
  const s = new THREE.Shape(); corner.forEach((c, i) => { const a = side[(i + n - 1) % n].u, b = side[i].u, p = [c[0] - a[0] * r, c[1] - a[1] * r]; if (i) s.lineTo(...p); else s.moveTo(...p); s.quadraticCurveTo(...c, c[0] + b[0] * r, c[1] + b[1] * r); });
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 4 });
};
// a window in a side wall that stands at z = half and at -half, with its frame
export const sideGlass = (put, pts, half, { glass = GLASS, frame = CHROME } = {}) => { for (const s of [-1, 1]) { put(pane(pts, 0.012, 0.017), frame, [0, 0, s > 0 ? half - 0.006 : -half - 0.006]); put(pane(pts, 0.012), glass, [0, 0, s > 0 ? half - 0.002 : -half - 0.01]); } };
// a windshield or a back window, w wide, on the slope from a to b (going the way the car goes back: the outside is to the left)
export const slopeGlass = (put, a, b, w, { glass = GLASS, frame = CHROME } = {}) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (const [k, c, d] of [[0.036, frame, -0.007], [0, glass, -0.003]]) put(B(l + k, 0.02, w + k), c, [mid[0] - Math.sin(t) * d, mid[1] + Math.cos(t) * d, 0], [0, 0, t]); };
// a wheel lying in its arch: the tire, a white ring if it's that kind of car, the rim and its cap. s: which side it looks to
export const wheel = (put, x, z, s, { r = 0.34, w = 0.2, white = null, rim = CHROME, cap = CHROME, small = 0.62, fine = 1 } = {}) => {
  const at = [x, r, z], rot = [s * H, 0, 0], n = fine ? 40 : 20;
  put(turned([[r * small, -w / 2], [r * 0.93, -w / 2], [r, -w / 2 + r * 0.09], [r, w / 2 - r * 0.09], [r * 0.93, w / 2], [r * small, w / 2]], n), RUBBER, at, rot); put(Cy(r * small + 0.004, w * 0.84, r * small + 0.004, n), rim, at, rot);
  if (white) put(turned([[r * 0.87, w / 2 - 0.004], [r * 0.85, w / 2 + 0.004], [r * 0.66, w / 2 + 0.004], [r * 0.64, w / 2 - 0.004]], n), white, at, rot);
  put(turned([[r * 0.36, 0], [r * 0.34, r * 0.07], [r * 0.24, r * 0.15], [r * 0.1, r * 0.19], [0, r * 0.195]], fine ? 28 : 12), cap, [x, r, z + s * w * 0.42], rot);
};

// ---------- Everyday cars ----------
// hull: the body's side view; cabin: the glass house on top of it (from the hood over the roof to the back), the pillars between
// its windows, and how wide both are; box: the open back of a pickup; tall: a van, whose windows are in the hull itself
const KINDS = {
  sedan: { hull: [[-1.95, 0.27, 0.08], [-1.95, 0.8, 0.12], [-0.98, 0.96, 0.2], [1.0, 0.98, 0.2], [1.94, 0.93, 0.12], [1.95, 0.27, 0.08]], cabin: [[-1.0, 0.95], [-0.42, 1.42], [0.62, 1.42], [1.18, 0.95]], pillars: [0.12] },
  hatch: { hull: [[-1.82, 0.27, 0.1], [-1.84, 0.78, 0.16], [-1.0, 0.98, 0.2], [1.62, 1.0, 0.1], [1.8, 0.9, 0.12], [1.8, 0.27, 0.08]], cabin: [[-1.12, 0.96], [-0.42, 1.5], [1.1, 1.5], [1.62, 0.96]], pillars: [0.2], wheels: [1.12, -1.18] },
  coupe: { hull: [[-1.97, 0.25, 0.06], [-1.98, 0.62, 0.1], [-0.72, 0.9, 0.3], [1.3, 0.96, 0.2], [1.92, 0.9, 0.08], [1.95, 0.25, 0.08]], cabin: [[-0.82, 0.86], [-0.02, 1.3], [0.7, 1.3], [1.56, 0.9]], pillars: [0.52] },
  pickup: { hull: [[-1.95, 0.34, 0.08], [-1.95, 0.9, 0.14], [-0.98, 1.02, 0.16], [0.42, 1.02, 0.06], [0.42, 0.62, 0.02], [1.95, 0.62, 0.02], [1.95, 0.34, 0.06]], cabin: [[-1.02, 1.0], [-0.52, 1.6], [0.24, 1.6], [0.38, 1.0]], pillars: [], box: [0.42, 1.95, 1.02] },
  van: { hull: [[-1.93, 0.27, 0.08], [-1.95, 0.88, 0.14], [-1.6, 1.02, 0.12], [-1.0, 1.84, 0.2], [1.86, 1.86, 0.14], [1.94, 0.27, 0.08]], tall: { front: [[-1.5195, 1.13], [-1.128, 1.665]], back: [[1.8701, 1.66], [1.8952, 1.16]], y: [1.1, 1.62], x: [-1.34, -0.95, 1.62], pillars: [-0.36, 0.66] } },
};
// (gives back where its headlights are: [x, y, half the distance between them], each 0.21 wide and 0.13 high)
export function car(put, { kind = 'sedan', body = '#8a9aa4', trim = CHROME, glass = '#3b4a55', frame = '#22272c', lens = LENS, rim = '#b9c0c4', stripe = null, fine = 1 } = {}) {
  const k = KINDS[kind], wheels = k.wheels ?? [1.22, -1.22], look = { glass, frame }, wide = 1.6, half = wide / 2, nose = Math.min(...k.hull.map((p) => p[0])), tail = Math.max(...k.hull.map((p) => p[0])), y0 = k.hull[0][1];
  put(slab(outline(k.hull, wheels, 0.32), wide, 0.06, fine), body); put(B(tail - nose - 0.9, 0.12, wide - 0.5), RUBBER, [(nose + tail) / 2, y0 - 0.02, 0]);
  const windows = (at, low, high, pillars) => { const cuts = [null, ...pillars, null]; for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], b = cuts[i + 1], f = (y) => (a === null ? at(0, y) : a + 0.04), e = (y) => (b === null ? at(1, y) : b - 0.04); sideGlass(put, [[f(low), low], [f(high), high], [e(high), high], [e(low), low]], k.tall ? half : half - 0.09, look); } };
  if (k.cabin) {
    const [bf, tf, tr, br] = k.cabin, w = wide - 0.18, on = (a, b, y) => a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), belt = Math.max(...k.hull.filter((p) => p[0] > bf[0] && p[0] < br[0]).map((p) => p[1]), bf[1]) + 0.05, top = tf[1] - 0.075;
    put(slab(outline([[on(bf, tf, bf[1] - 0.12), bf[1] - 0.12, 0.01], [...tf, 0.12], [...tr, 0.12], [on(tr, br, br[1] - 0.12), br[1] - 0.12, 0.01]]), w, 0.05, fine), body);
    const inset = (a, b, s) => 0.09 / Math.abs(Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))) * s; windows((i, y) => (i ? on(tr, br, y) - inset(tr, br, 1) : on(bf, tf, y) + inset(bf, tf, 1)), belt, top, k.pillars);
    slopeGlass(put, [on(bf, tf, belt), belt], [on(bf, tf, top), top], w - 0.2, look); slopeGlass(put, [on(tr, br, top), top], [on(tr, br, belt), belt], w - 0.2, look);
  } else { const t = k.tall; windows((i, y) => (i ? t.x[2] : t.x[0] + ((y - t.y[0]) / (t.y[1] - t.y[0])) * (t.x[1] - t.x[0])), t.y[0], t.y[1], t.pillars); slopeGlass(put, t.front[0], t.front[1], wide - 0.26, look); slopeGlass(put, t.back[0], t.back[1], wide - 0.4, look); }
  if (k.box) { const [x0, x1, y1] = k.box; for (const s of [-1, 1]) put(slab(outline([[x0, 0.34, 0.01], [x0, y1, 0.01], [x1, y1, 0.04], [x1, 0.34, 0.04]], [wheels[0]], 0.34), 0.12, 0.02, fine), body, [0, 0, s * (half - 0.06)]); put(B(0.08, y1 - 0.4, wide - 0.2), body, [x1 - 0.05, (y1 + 0.4) / 2, 0]); put(B(x1 - x0 - 0.1, 0.02, wide - 0.22), RUBBER, [(x0 + x1) / 2, 0.632, 0]); }
  const lamp = Math.min(k.hull[1][1] - 0.13, 0.7), face = (y) => { const [a, b] = k.hull; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); };
  put(B(0.03, 0.15, 1.0), RUBBER, [face(lamp) - 0.002, lamp, 0]); for (let i = 0; i < 3; i++) put(B(0.03, 0.012, 1.0), trim, [face(lamp) - 0.008, lamp - 0.045 + i * 0.045, 0]);
  for (const s of [-1, 1]) {
    put(B(0.03, 0.17, 0.25), trim, [face(lamp) - 0.004, lamp, s * 0.59]); put(B(0.03, 0.13, 0.21), lens, [face(lamp) - 0.012, lamp, s * 0.59]); put(B(0.03, 0.12, 0.2), RED, [tail - 0.006, Math.min(0.74, (k.box?.[2] ?? 0.9) - 0.16), s * 0.62]);
    for (const x of wheels) wheel(put, x, s * (half - 0.12), s, { rim, cap: rim, fine }); put(B(0.13, 0.024, 0.03), trim, [(k.pillars?.[0] ?? k.tall?.pillars[0] ?? 0.1) - 0.16, k.tall ? 0.98 : 0.885, s * (half + 0.006)]);
    put(B(0.09, 0.11, 0.17, 0.03), body, [(k.cabin ? k.cabin[0][0] : -1.34) + 0.3, k.tall ? 1.2 : k.cabin[0][1] + 0.12, s * (half + 0.04)]); put(B(0.05, 0.04, 0.12, 0.012), trim, [(k.cabin ? k.cabin[0][0] : -1.34) + 0.32, (k.tall ? 1.2 : k.cabin[0][1] + 0.12) - 0.03, s * (half - 0.035)]); /* mirrors, each on its little arm */ if (stripe) put(B(wheels[0] - wheels[1] - 0.86, 0.05, 0.012), stripe, [(wheels[0] + wheels[1]) / 2, 0.6, s * (half - 0.002)]);
  }
  put(B(0.12, 0.14, wide + 0.02, 0.04), trim, [nose - 0.05, 0.4, 0]); put(B(0.12, 0.14, wide + 0.02, 0.04), trim, [tail + 0.05, 0.4, 0]);
  return [face(lamp) - 0.027, lamp, 0.59];
}
// the same as one painted geometry, turned by ry and a little bigger, for a map that has no painted()
export function carGeometry(options, x, z, ry, y = 0, size = 1.1) {
  const parts = []; car((geo, color, pos, rot, scale) => { const g = dye(geo, color, pos ?? undefined, rot ?? undefined, scale ?? undefined); parts.push(g); }, options);
  const g = mergeGeometries(parts, false); for (const q of parts) q.dispose(); return g.scale(size, size, size).rotateY(ry).translate(x, y, z);
}
