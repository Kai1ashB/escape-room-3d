// The neighbors' farm across the road: a white farmhouse with a porch, a red barn with a broken-backed roof and a weathervane,
// and the silo beside it. Seen from the meadow, thirty meters off and more. Gives back their outlines for the painted shadows.
import * as THREE from 'three';
import { turned } from '../shapes.js';

const H = Math.PI / 2;

export function farm({ bake, bb, rod, orb, cyl, boxGeo, M }, wash, ROOF) {
  const flat = (o) => { o.userData.noCast = true; return o; }, paint = (color, o = {}) => flat(M(color, { roughness: 0.9, name: 'farm', ...o }));
  const CLAP = flat(wash('#fbf8ee', { boards: 9, across: true, seed: 40 })), RED = flat(wash('#b8503f', { boards: 9, seed: 41 })), DARK = flat(wash('#96402f', { boards: 9, seed: 42 })), TOP = flat(ROOF.clone());
  const white = paint('#fffdf6'), pane = paint('#7fa9b8', { roughness: 0.5 }), teal = paint('#4f8f97'), stone = paint('#a59f92'), brick = paint('#a8604c'), boards = paint('#b9b3a2'), night = paint('#4a3a34'), tin = paint('#c9d2d4', { metalness: 0.35, roughness: 0.45 }), iron = paint('#4b5458');
  // A slab from line a to line b (each [z, y], a first), lying on that line
  const slab = (x0, x1, a, b, t, mat, tile = 2.6) => { const dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy), up = t / 2; bake(boxGeo(x1 - x0, t, l + 0.02, mat.map ? tile : 0), mat, [(x0 + x1) / 2, (a[1] + b[1]) / 2 + (dz / l) * up, (a[0] + b[0]) / 2 - (dy / l) * up], [Math.atan2(-dy, dz), 0, 0]); };
  // An end wall drawn in one piece: points [z, y], facing +x (s 1) or −x (s −1)
  const end = (x, s, pts, mat, tile = 2.4) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-s * z, y)))), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile); bake(g, mat, [x, 0, 0], [0, s * H, 0]); };
  // A window: on a wall facing −z (at z), or facing −x (side: at x, with u along z)
  const win = (u, y, w, h, at, side, shut = true) => {
    const put = (u0, y0, u1, y1, near, far, mat) => (side ? bb([at - far, y0, u0], [at - near, y1, u1], mat) : bb([u0, y0, at - far], [u1, y1, at - near], mat));
    put(u - w / 2 - 0.1, y - 0.1, u + w / 2 + 0.1, y + h + 0.12, 0, 0.05, white); put(u - w / 2 - 0.16, y - 0.16, u + w / 2 + 0.16, y - 0.08, 0, 0.11, white); put(u - w / 2, y, u + w / 2, y + h, 0.05, 0.06, pane);
    put(u - w / 2, y + h / 2 - 0.03, u + w / 2, y + h / 2 + 0.03, 0.05, 0.08, white); put(u - 0.025, y, u + 0.025, y + h, 0.05, 0.075, white);
    if (shut) for (const s of [-1, 1]) put(u + s * (w / 2 + 0.31) - 0.19, y - 0.06, u + s * (w / 2 + 0.31) + 0.19, y + h + 0.08, 0, 0.055, teal);
  };

  // ----- The house: x 36 to 46, z 84 to 91, its front to the road -----
  { const [x0, x1, z0, z1] = [36, 46, 84, 91], mid = (z0 + z1) / 2, eave = 5.5, ridge = 8.6, k = (ridge - eave) / (mid - z0), out = 0.5;
    bb([x0 - 0.06, 0, z0 - 0.06], [x1 + 0.06, 0.45, z1 + 0.06], stone); bb([x0, 0.45, z0], [x1, eave, z1], CLAP, 2.4);
    for (const s of [-1, 1]) { const x = s < 0 ? x0 - 0.012 : x1 + 0.012; end(x, s, [[z0, 0.45], [z1, 0.45], [z1, eave], [mid, ridge], [z0, eave]], CLAP); }
    slab(x0 - 0.45, x1 + 0.45, [z0 - out, eave - k * out], [mid + 0.06, ridge + 0.06 * k], 0.16, TOP); slab(x0 - 0.45, x1 + 0.45, [mid - 0.06, ridge + 0.06 * k], [z1 + out, eave - k * out], 0.16, TOP);
    for (const x of [x0 - 0.42, x1 + 0.32]) { slab(x, x + 0.1, [z0 - out, eave - k * out - 0.24], [mid, ridge - 0.24], 0.23, white); slab(x, x + 0.1, [mid, ridge - 0.24], [z1 + out, eave - k * out - 0.24], 0.23, white); }
    bb([x0 - 0.42, eave - k * out - 0.26, z0 - out], [x1 + 0.42, eave - k * out - 0.02, z0 - out + 0.06], white); bb([x0 - 0.1, ridge + 0.1, mid - 0.13], [x1 + 0.1, ridge + 0.24, mid + 0.13], iron);
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1]]) bb([x - 0.05, 0.45, z - 0.05], [x + 0.14, eave - 0.2, z + 0.14], white);
    for (const x of [38, 41, 44]) win(x, 3.98, 0.95, 1.15, z0); for (const x of [38, 44]) win(x, 1.25, 1.0, 1.4, z0); for (const z of [85.8, 89.2]) { win(z, 1.25, 1.0, 1.4, x0, true); win(z, 3.98, 0.95, 1.15, x0, true); } win(mid, 6.35, 0.7, 0.85, x0, true, false);
    bb([40.36, 0.45, z0 - 0.06], [41.64, 2.82, z0], white); bb([40.5, 0.45, z0 - 0.1], [41.5, 2.68, z0 - 0.05], teal); bb([40.68, 1.6, z0 - 0.12], [41.32, 2.5, z0 - 0.09], pane); orb(0.05, tin, [41.38, 1.45, z0 - 0.14], undefined, 8);
    // the porch, its steps and its rail
    const [p0, p1, q] = [36.9, 45.1, 81.9]; bb([p0, 0, q], [p1, 0.45, z0 - 0.06], boards); for (const y of [0, 0.15, 0.3]) bb([40.2, 0, q - 0.9 + y * 2], [41.8, y + 0.15 - 0.01, q], boards);
    for (const x of [p0 + 0.15, 39.7, 42.3, p1 - 0.15]) { bb([x - 0.08, 0.45, q + 0.08], [x + 0.08, 2.9, q + 0.24], white); bb([x - 0.13, 2.76, q + 0.03], [x + 0.13, 2.9, q + 0.29], white); }
    bb([p0, 2.9, q + 0.05], [p1, 3.12, q + 0.27], white); slab(p0 - 0.25, p1 + 0.25, [q - 0.25, 3.03], [z0, 3.72], 0.12, TOP); for (const [a, b] of [[p0 + 0.15, 39.7], [42.3, p1 - 0.15]]) { for (const y of [0.62, 1.32]) bb([a, y, q + 0.12], [b, y + 0.07, q + 0.2], white); for (let i = 1; i < 12; i++) { const x = a + ((b - a) * i) / 12; bb([x - 0.02, 0.66, q + 0.14], [x + 0.02, 1.36, q + 0.18], white); } }
    bb([43.1, 7.2, 86.5], [43.9, 9.5, 87.2], brick); bb([43.0, 9.5, 86.4], [44.0, 9.66, 87.3], stone); for (const x of [43.3, 43.7]) cyl(0.12, 0.34, brick, [x, 9.8, 86.85], undefined, 0.1, 14); }

  // ----- The barn: x −52 to −40, z 64 to 72, its doors to the meadow -----
  { const [x0, x1, z0, z1] = [-52, -40, 64, 72], mid = (z0 + z1) / 2, eave = 4.4, knee = [1.4, 7.1], ridge = 8.7, X = x1 + 0.012, trim = (z, y, w, h, far = 0.07) => bb([X, y, z], [X + far, y + h, z + w], white);
    bb([x0, 0, z0], [x1, eave, z1], RED, 2.4); const wall = [[z0, 0], [z1, 0], [z1, eave], [z1 - knee[0], knee[1]], [mid, ridge], [z0 + knee[0], knee[1]], [z0, eave]]; end(X, 1, wall, RED); end(x0 - 0.012, -1, wall, RED);
    const low = [z0 - 0.3, eave - 0.58], turn = [z0 + knee[0], knee[1]]; slab(x0 - 0.4, x1 + 0.5, low, [turn[0] + 0.03, turn[1] + 0.05], 0.15, TOP); slab(x0 - 0.4, x1 + 0.5, turn, [mid + 0.05, ridge + 0.03], 0.15, TOP); slab(x0 - 0.4, x1 + 0.5, [mid - 0.05, ridge + 0.03], [z1 - knee[0], knee[1]], 0.15, TOP); slab(x0 - 0.4, x1 + 0.5, [z1 - knee[0] - 0.03, knee[1] + 0.05], [z1 + 0.3, eave - 0.58], 0.15, TOP);
    for (const [a, b] of [[low, turn], [turn, [mid, ridge]], [[mid, ridge], [z1 - knee[0], knee[1]]], [[z1 - knee[0], knee[1]], [z1 + 0.3, eave - 0.58]]]) { const dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy), n = [(dy / l) * 0.24, (-dz / l) * 0.24]; slab(X + 0.36, X + 0.46, [a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], 0.23, white); }
    for (const z of [z0 - 0.02, z1 - 0.2]) trim(z, 0, 0.22, eave - 0.1); trim(z0 + 0.1, eave - 0.05, z1 - z0 - 0.2, 0.2);
    // two doors with a cross on each, the hay door over them, a window either side
    const door = (a, b, y0, y1) => { bb([X, y0, a], [X + 0.05, y1, b], DARK, 2.4); const w = 0.15; bb([X + 0.05, y0, a], [X + 0.1, y1, a + w], white); bb([X + 0.05, y0, b - w], [X + 0.1, y1, b], white); bb([X + 0.05, y0, a + w], [X + 0.1, y0 + w, b - w], white); bb([X + 0.05, y1 - w, a + w], [X + 0.1, y1, b - w], white); const p = b - a - 2 * w, q = y1 - y0 - 2 * w, l = Math.hypot(p, q), tilt = Math.atan2(p, q); for (const s of [-1, 1]) bake(new THREE.BoxGeometry(0.04, l - 0.12, 0.13), white, [X + 0.072, (y0 + y1) / 2, (a + b) / 2], [s * tilt, 0, 0]); };
    door(mid - 1.75, mid - 0.02, 0.06, 3.5); door(mid + 0.02, mid + 1.75, 0.06, 3.5); trim(mid - 1.95, 3.5, 3.9, 0.2, 0.12); for (const z of [mid - 1.95, mid + 1.77]) trim(z, 0, 0.18, 3.5, 0.09);
    door(mid - 0.75, mid + 0.75, 5.0, 6.6); trim(mid - 0.9, 6.6, 1.8, 0.16, 0.12); bb([X, 7.75, mid - 0.07], [X + 1.3, 7.93, mid + 0.07], night); rod([X + 1.18, 7.8, mid], [X + 1.18, 7.2, mid], 0.02, iron); bake(new THREE.TorusGeometry(0.09, 0.022, 8, 14, 4.4), iron, [X + 1.18, 7.11, mid], [0, H, 0]);
    for (const z of [mid - 3.0, mid + 3.0]) { trim(z - 0.5, 1.5, 1.0, 1.2, 0.05); bb([X + 0.05, 1.6, z - 0.4], [X + 0.06, 2.6, z + 0.4], night); bb([X + 0.05, 2.07, z - 0.4], [X + 0.085, 2.13, z + 0.4], white); bb([X + 0.05, 1.6, z - 0.03], [X + 0.08, 2.6, z + 0.03], white); }
    for (const x of [-49, -46, -43]) { bb([x - 0.5, 1.5, z0 - 0.05], [x + 0.5, 2.7, z0], white); bb([x - 0.4, 1.6, z0 - 0.06], [x + 0.4, 2.6, z0 - 0.05], night); bb([x - 0.03, 1.6, z0 - 0.08], [x + 0.03, 2.6, z0 - 0.05], white); }
    // the little tower on the ridge, and a goose that shows where the wind is from
    const c = -46; bb([c - 0.6, ridge - 0.5, mid - 0.6], [c + 0.6, ridge + 1.0, mid + 0.6], white); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { bb([c - 0.42, ridge + 0.32 + i * 0.15, mid + s * 0.61 - 0.02], [c + 0.42, ridge + 0.4 + i * 0.15, mid + s * 0.61 + 0.02], teal); bb([c + s * 0.61 - 0.02, ridge + 0.32 + i * 0.15, mid - 0.42], [c + s * 0.61 + 0.02, ridge + 0.4 + i * 0.15, mid + 0.42], teal); }
    bake(new THREE.CylinderGeometry(0.04, 1.08, 0.75, 4).rotateY(H / 2), TOP, [c, ridge + 1.37, mid]); rod([c, ridge + 1.7, mid], [c, ridge + 2.7, mid], 0.03, iron); rod([c, ridge + 2.35, mid - 0.7], [c, ridge + 2.35, mid + 0.7], 0.022, iron); bake(new THREE.ConeGeometry(0.1, 0.24, 10), iron, [c, ridge + 2.35, mid - 0.76], [-H, 0, 0]);
    bake(new THREE.SphereGeometry(1, 16, 10), white, [c, ridge + 2.72, mid + 0.05], undefined, [0.07, 0.13, 0.34]); bake(new THREE.CylinderGeometry(0.03, 0.05, 0.36, 10), white, [c, ridge + 2.92, mid - 0.27], [-0.35, 0, 0]); orb(0.065, white, [c, ridge + 3.09, mid - 0.34], [0.8, 1, 1.1], 12); bake(new THREE.ConeGeometry(0.03, 0.13, 8), paint('#f0a640'), [c, ridge + 3.08, mid - 0.46], [-H, 0, 0]); }

  // ----- The silo, at the barn's corner -----
  { const [x, z, r, h] = [-43.4, 60.9, 2.3, 10.6]; bake(turned([[r, 0], [r, h]], 40), flat(CLAP.clone()), [x, 0, z]); bake(turned([[r + 0.12, h - 0.1], [r + 0.12, h + 0.08], [r * 0.93, h + 0.72], [r * 0.72, h + 1.3], [r * 0.38, h + 1.68], [0.24, h + 1.8], [0.24, h + 2.0], [0, h + 2.06]], 40), tin, [x, 0, z]);
    for (let i = 1; i < 9; i++) bake(new THREE.TorusGeometry(r + 0.005, 0.03, 6, 40), iron, [x, i * 1.18, z], [H, 0, 0]); cyl(0.42, h - 0.6, tin, [x + r + 0.12, h / 2, z], undefined, 0.42, 20); orb(0.42, tin, [x + r + 0.12, h - 0.3, z], [1, 0.7, 1], 20); }

  const box = (x0, x1, y, z0, z1) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], round = (y, r, x, z) => Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * 0.3142) * r, y, z + Math.sin(i * 0.3142) * r]);
  return [{ blocks: [[...box(36, 46, 0, 84, 91), ...box(36, 46, 5.5, 84, 91), [35.6, 8.7, 87.5], [46.4, 8.7, 87.5]], box(36.7, 45.3, 3.1, 81.7, 84), [...box(43.1, 43.9, 7.5, 86.5, 87.2), ...box(43.1, 43.9, 9.7, 86.5, 87.2)]] },
    { blocks: [[...box(-52, -40, 0, 64, 72), ...box(-52.4, -39.5, 3.9, 63.7, 72.3), ...box(-52.4, -39.5, 7.1, 65.4, 70.6), [-52.4, 8.8, 68], [-39.5, 8.8, 68]], [...box(-46.6, -45.4, 8, 67.4, 68.6), ...box(-46.6, -45.4, 9.8, 67.4, 68.6)]] },
    { blocks: [[...round(0, 2.3, -43.4, 60.9), ...round(10.6, 2.4, -43.4, 60.9), ...round(11.9, 1.6, -43.4, 60.9), [-43.4, 12.6, 60.9]]] }];
}
