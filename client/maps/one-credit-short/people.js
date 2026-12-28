// Leon Applegate, and ninety-six people behind ninety-six chairs. Leon is drawn from wherever leon.js says he is; the way he walks,
// holds a telephone or drinks his coffee is worked out here.
import * as THREE from 'three';
import { onBody, pill, shell } from '../pill-people.js';
import { inHall, inBox, placeOf, ROOMS } from './school.js';
import { RANGE, CONE } from './leon.js';
import { C, HAND, para, line, sideSign } from './textures.js';
import { bow } from '../shapes.js';

const V = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), H = Math.PI / 2;
const damp = THREE.MathUtils.damp, clamp = THREE.MathUtils.clamp;
const SKIN = '#d9a47e', SUIT = '#5b7488', SUIT2 = '#4a6072', GRAY = '#a7a5a0', BOOT = '#6a4a2e';

export function leon(K) {
  const { group, painted, deaf, keep, tex } = K, g = group([0, 0, 0]), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, a = 18, b = 13) => new THREE.SphereGeometry(r, a, b), rod = (r, h, r2 = r, s = 14) => new THREE.CylinderGeometry(r2, r, h, s);
  const hips = group([0, 0, 0], g), parts = [], R = 0.25, WAIST = 0.74;
  // coveralls, a little round in the middle; a collar, a pocket with a pen, a belt with too many keys on it. Everything below
  // the waist is a piece of its own, which folds away when he sits down
  parts.push([pill(0.228, 1.0), SKIN, [0, 1.16, 0]], [V([[0.262, WAIST], [0.264, 0.86], [0.258, 1.0], [0.247, 1.1], [0.236, 1.15]], 36), SUIT], [new THREE.TorusGeometry(0.236, 0.024, 8, 36), SUIT2, [0, 1.145, 0], [H, 0, 0]], [new THREE.TorusGeometry(0.263, 0.018, 8, 36), '#3a2a1c', [0, 0.8, 0], [H, 0, 0]], [box(0.07, 0.05, 0.02), '#c79a4a', [0, 0.8, 0.276]], [box(0.012, 0.28, 0.012), '#c9ced2', [0, 0.98, 0.256], [-0.06, 0, 0]], [box(0.11, 0.1, 0.014), SUIT2, [-0.125, 0.99, 0.226], [-0.06, -0.5, 0]], [rod(0.006, 0.08), C.yellow, [-0.14, 1.055, 0.216], [-0.06, 0, 0]]);
  // the face, drawn around (0, 1.475, 0) at its own size and made as wide as the rest of him
  const F = 1.32, face = ([geo, color, [x, y, z], ...more]) => parts.push([geo.scale(F, F, F), color, [x * F, 1.42 + (y - 1.475) * F, z * F], ...more]);
  [[ball(0.03), '#c98766', [0, 1.452, 0.178]], [bow(0.05, 0.007, 6, 14, Math.PI * 0.7), '#8a4a3a', [0, 1.4, 0.1725], [0.05, 0, Math.PI * 1.15]]].forEach(face);
  for (const s of [-1, 1]) [[ball(0.021, 12, 10), '#221a16', [s * 0.064, 1.492, 0.158], [0, 0, 0], [0.9, 1.2, 0.6]], [ball(0.0065, 8, 6), '#ffffff', [s * 0.064 + 0.006, 1.499, 0.1705]], [ball(0.038, 12, 10), SKIN, [s * 0.175, 1.468, 0], [0, 0, 0], [0.5, 1, 0.85]], [ball(0.058, 12, 10), GRAY, [s * 0.148, 1.5, -0.045], [0, 0, 0], [0.55, 1.15, 1.35]], [new THREE.CapsuleGeometry(0.018, 0.05, 5, 10), GRAY, [s * 0.036, 1.425, 0.172], [0, s * 0.35, H - s * 0.42]], [new THREE.CapsuleGeometry(0.0085, 0.035, 4, 8), GRAY, [s * 0.066, 1.542, 0.154], [0, 0, H - s * 0.16]], [new THREE.TorusGeometry(0.036, 0.005, 6, 20), '#3a4148', [s * 0.05, 1.575, 0.142], [-0.75, 0, 0]]].forEach(face);
  [[ball(0.14, 16, 10), GRAY, [0, 1.468, -0.062], [0, 0, 0], [1.12, 0.72, 0.9]], [rod(0.0035, 0.026), '#3a4148', [0, 1.585, 0.152], [0, 0, H]]].forEach(face);
  const body = painted(parts); hips.add(body); const patch = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.052), new THREE.MeshStandardMaterial({ map: tex(192, 80, sideSign('LEON', { bg: '#fdfcf5', fg: C.red, font: HAND })), roughness: 0.9 })); patch.position.set(0.12, 1.03, 0.2325); patch.rotation.set(-0.06, 0.48, 0, 'YXZ'); hips.add(patch);
  const under = group([0, WAIST, 0], hips), suit = painted([[shell(R, 0, 0.34), SUIT, [0, -WAIST, 0]], [V([[0.25, 0.32], [0.256, 0.5], [0.262, WAIST]], 36), SUIT, [0, -WAIST, 0]], [shell(R + 0.004, 0, 0.13), BOOT, [0, -WAIST, 0]], [new THREE.TorusGeometry(0.222, 0.012, 6, 32), SUIT2, [0, 0.14 - WAIST, 0], [H, 0, 0]]]); under.add(suit);
  // the keys
  const keys = group([0.245, 0.78, 0.1], hips); keys.add(painted([[new THREE.TorusGeometry(0.045, 0.0055, 6, 22), '#c79a4a', [0.012, -0.045, 0], [0, 0.4, 0]], ...Array.from({ length: 8 }, (_, i) => [box(0.013, 0.075, 0.005), ['#e3b04a', '#c9ced2'][i % 2], [0.012 + Math.sin((i - 3.5) * 0.24) * 0.05, -0.115 - Math.cos((i - 3.5) * 0.24) * 0.012, (i % 3) * 0.009 - 0.009], [0, 0.4, (i - 3.5) * 0.17]])], new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.4 })));
  // two tiny hands: [his right (the world's -x), his left]. They rest on his sides; what he holds goes along with them
  const hands = [-1, 1].map(() => { const a = group([0, 0, 0], hips); a.add(painted([[ball(0.052, 16, 12), SKIN, [0, 0, 0], [0, 0, 0], [0.95, 1.1, 0.62]]])); a.hold = group([0, 0, 0], hips); return a; });
  // what he can have in his hands
  const flash = group([0, 0, 0.03], hands[0].hold); flash.add(painted([[rod(0.02, 0.15), '#2a3138', [0, 0, 0.02], [H, 0, 0]], [rod(0.024, 0.055, 0.038), '#2a3138', [0, 0, 0.115], [H, 0, 0]], [new THREE.TorusGeometry(0.036, 0.006, 6, 20), '#c9ced2', [0, 0, 0.143]]])); const lens = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); lens.position.z = 0.144; flash.add(lens);
  const receiver = group([0, 0, 0], hands[1].hold); receiver.add(painted([[new THREE.CapsuleGeometry(0.018, 0.16, 5, 10), '#efe6cf', [0, 0, 0.03]], [rod(0.032, 0.036), '#efe6cf', [0.02, 0.09, 0.03], [0, 0, H]], [rod(0.032, 0.036), '#efe6cf', [0.02, -0.09, 0.03], [0, 0, H]]]));
  const mug = group([0, 0.02, 0.03], hands[1].hold); mug.add(painted([[rod(0.036, 0.085), '#fdfcf5'], [new THREE.TorusGeometry(0.024, 0.007, 6, 14), '#fdfcf5', [0.044, 0, 0]], [rod(0.032, 0.004), '#5a3a20', [0, 0.0425, 0]]]));
  const cookie = group([0, -0.01, 0.03], hands[1].hold); cookie.add(painted([[rod(0.062, 0.018, 0.062, 20), '#c98f4a', [0, 0, 0], [H, 0, 0]], ...Array.from({ length: 7 }, (_, i) => [ball(0.009, 8, 6), '#4a2c18', [Math.sin(i * 2.4) * 0.036, Math.cos(i * 2.4) * 0.036, 0.01]])]));
  // what we've got for him
  const gown = painted([[V([[0.284, WAIST], [0.281, 0.95], [0.266, 1.09], [0.246, 1.17]], 36), C.green], [new THREE.TorusGeometry(0.246, 0.02, 8, 36), C.green, [0, 1.165, 0], [H, 0, 0]], [box(0.05, 0.5, 0.012), '#f2b632', [-0.085, 0.9, 0.272], [-0.03, -0.3, 0]], [box(0.05, 0.5, 0.012), '#f2b632', [0.085, 0.9, 0.272], [-0.03, 0.3, 0]], [box(0.012, 0.36, 0.012), '#0f3c2c', [0, 0.92, 0.281], [-0.03, 0, 0]]]); hips.add(gown);
  const hem = painted([[V([[0.262, 0.15], [0.282, 0.17], [0.284, WAIST]], 36), C.green, [0, -WAIST, 0]]]); under.add(hem);
  const cap = group([0, 1.585, -0.02], hips); cap.rotation.x = -0.1; cap.scale.setScalar(1.28); cap.add(painted([[rod(0.15, 0.1, 0.145, 24), C.green, [0, 0.01, 0]], [box(0.4, 0.014, 0.4), C.green, [0, 0.068, 0], [0, 0.785, 0]], [rod(0.012, 0.012), '#f2b632', [0, 0.08, 0]]])); const tassel = group([0, 0.079, 0], cap); tassel.add(painted([[box(0.2, 0.005, 0.005), '#f2b632', [0.1, 0, 0.03], [0, -0.28, 0]], [rod(0.013, 0.1, 0.006), '#f2b632', [0.2, -0.05, 0.058]]]));
  for (const o of [gown, cap, hem]) o.visible = false; g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); lens.castShadow = false; deaf(g); keep(g);

  // ---------- The light on the floor: exactly where he can see ----------
  const N = 36, M = 9, fan = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * (M + 1) * 3), col = new Float32Array((N + 1) * (M + 1) * 4), idx = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  fan.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fan.setAttribute('color', new THREE.BufferAttribute(col, 4)); fan.setIndex(idx);
  const pool = new THREE.Mesh(fan, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); pool.frustumCulled = false; pool.renderOrder = 3; deaf(pool); keep(pool); K.root.add(pool);
  const lit = (x, z, a, power) => {
    const room = placeOf(x, z), R = ROOMS[room], free = (px, pz) => (room === 'hall' ? inHall(px, pz, 0.01) : R ? inBox(px, pz, R, 0.01) : true);
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1, t = a + u * CONE, sx = Math.sin(t), sz = Math.cos(t); let far = 0.4; while (far < RANGE && free(x + sx * (far + 0.12), z + sz * (far + 0.12))) far += 0.12;
      for (let j = 0; j <= M; j++) { const d = 0.35 + (far - 0.35) * (j / M), k = i * (M + 1) + j, e = Math.min(1, (1 - Math.abs(u)) * 7), q = power * e * (1 - (d / RANGE) * 0.72) * Math.min(1, d / 0.9) * (d > RANGE - 0.5 ? Math.max(0, (RANGE - d) / 0.5) : 1); pos[k * 3] = x + sx * d; pos[k * 3 + 1] = 0.014; pos[k * 3 + 2] = z + sz * d; col[k * 4] = 1; col[k * 4 + 1] = 0.86; col[k * 4 + 2] = 0.5; col[k * 4 + 3] = q; }
    }
    fan.attributes.position.needsUpdate = fan.attributes.color.needsUpdate = true;
  };

  // ---------- What he says ----------
  const words = tex(768, 288, (c, w, h, d) => { c.clearRect(0, 0, w, h); if (!d?.t) return; const tall = h * 0.84; c.fillStyle = '#fdfcf5'; c.strokeStyle = C.ink; c.lineWidth = h / 40; c.beginPath(); c.roundRect(h * 0.03, h * 0.03, w - h * 0.06, tall, h * 0.14); c.fill(); c.stroke(); c.beginPath(); c.moveTo(w * 0.47, tall + h * 0.01); c.lineTo(w * 0.5, h * 0.985); c.lineTo(w * 0.54, tall + h * 0.01); c.fill(); c.stroke(); c.fillRect(w * 0.465, tall - h * 0.02, w * 0.08, h * 0.04); para(c, d.t, h * 0.14, h * 0.1, w - h * 0.28, tall - h * 0.14, h * 0.19, { weight: 700, align: 'center', middle: true, lead: 1.2 }); });
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: words, color: '#d9d5c9', transparent: true, depthWrite: false, toneMapped: false })); bubble.scale.set(1.5, 0.5625, 1); bubble.position.y = 2.16; bubble.visible = false; bubble.renderOrder = 8; bubble.raycast = () => {}; g.add(bubble);
  const notes = Array.from({ length: 4 }, (_, i) => { const t = tex(96, 96, (c, w) => { c.clearRect(0, 0, w, w); line(c, ['♪', '♫'][i % 2], w / 2, w / 2, w * 0.86, w * 0.9, { color: '#fff3c9' }); }), o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); o.scale.setScalar(0.19); o.visible = false; o.raycast = () => {}; g.add(o); return o; });

  const now = { x: 0, z: 0, a: 0, step: 0, going: 0, sit: 0, wave: 0 };
  // Where a real arm would have the hand, and then the nearest place on him
  const v = new THREE.Vector3(), e = new THREE.Euler(), pose = [[0, 0.15, 0.2], [0, 0.15, 0.2]], set = (i, fwd, out, bend, dt, wide = 0.262) => {
    const a = pose[i], s = i ? 1 : -1; [fwd, out, bend].forEach((w, k) => { a[k] = damp(a[k], w, 9, dt); }); v.set(0, -0.27 - 0.285 * Math.cos(a[2]), 0.285 * Math.sin(a[2])).applyEuler(e.set(-a[0], 0, s * a[1])); const [p, yaw] = onBody([s * 0.2 + v.x, 1.15 + v.y, v.z], wide, 0.4, 1.3); hands[i].position.set(...p); hands[i].rotation.y = yaw; hands[i].hold.position.set(p[0] * 1.13, p[1], p[2] * 1.13);
  };
  const L = { g, body, hands, keys, bubble, now, notes, at: [0, 0], said: 0, whistle: 0 };
  L.say = (t, ms = 3200) => { words.userData.redraw({ t }); L.said = performance.now() + ms; };
  // how: { x, z, a, y, moving, why, dressed, seated, dark }
  L.update = (dt, t, how) => {
    const jump = Math.hypot(how.x - now.x, how.z - now.z) > 4, k = jump ? 1 : 1 - Math.exp(-14 * dt), px = now.x, pz = now.z; now.x += (how.x - now.x) * k; now.z += (how.z - now.z) * k;
    let da = (how.a - now.a) % (Math.PI * 2); if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; now.a += da * (jump ? 1 : 1 - Math.exp(-(how.spin ? 30 : 7) * dt));
    const v = jump || !dt ? 0 : Math.hypot(now.x - px, now.z - pz) / dt; now.going = damp(now.going, clamp(v / 1.45, 0, 1.4), 8, dt); now.step += v * dt * 4.1; now.sit = damp(now.sit, how.seated ? 1 : 0, 5, dt);
    const s = Math.sin(now.step), w = now.going; g.position.set(now.x, (how.y ?? 0) + Math.abs(Math.cos(now.step)) * 0.024 * w - now.sit * 0.27, now.z); g.rotation.y = now.a; hips.rotation.z = s * 0.05 * w; hips.rotation.x = 0.03 * w; hips.rotation.y = s * 0.06 * w; under.scale.y = 1 - 0.93 * now.sit;
    keys.rotation.x = Math.sin(now.step * 2) * 0.35 * w; keys.rotation.z = Math.sin(t * 1.6) * 0.03 + s * 0.12 * w; tassel.rotation.z = Math.sin(t * 2.1) * 0.06 + s * 0.1 * w;
    const phone = how.why === 'phone' && !how.moving, coffee = how.why === 'coffee' && !how.moving, treat = how.why === 'cookie', done = how.dressed || how.seated;
    receiver.visible = phone; mug.visible = coffee; cookie.visible = treat; flash.visible = !done && !coffee; lens.visible = flash.visible;
    const wide = how.dressed ? 0.283 : 0.262; if (now.wave > 0) { now.wave -= dt; set(0, 2.5, 0.35, 0.5 + Math.sin(t * 9) * 0.35, dt, wide); } else if (done) set(0, how.seated ? 0.55 : s * 0.42 * w, how.seated ? 0.1 : 0.2, how.seated ? 0.9 : 0.25, dt, wide); else if (coffee) set(0, 0, 0.16, 0.3, dt, wide); else set(0, 0.42 + Math.sin(t * 1.1) * 0.05, 0.14, 1.0, dt, wide); // the flashlight, held out in front
    if (phone) set(1, 0.95, 0.55, 2.25, dt, wide); else if (coffee) { const q = Math.max(0, Math.sin(t * 1.3)); set(1, 0.5 + q * 0.75, 0.2, 1.35 + q * 0.65, dt, wide); } else if (treat) set(1, 1.15, 0.06, 0.55, dt, wide); else if (how.seated) set(1, 0.55, 0.1, 0.9, dt, wide); else set(1, -s * 0.5 * w, 0.17, 0.22 + 0.2 * w, dt, wide);
    flash.rotation.x = 0.16; // it points ahead, and a little down
    gown.visible = cap.visible = Boolean(how.dressed); hem.visible = Boolean(how.dressed); patch.visible = !how.dressed;
    pool.visible = !done && !how.off && !coffee; if (pool.visible) lit(now.x, now.z, now.a, how.power ?? 0.3);
    const left = L.said - performance.now(); bubble.visible = left > 0; bubble.material.opacity = Math.min(1, left / 300); L.whistle = Math.max(0, L.whistle - dt);
    notes.forEach((o, i) => { const q = (t * 0.55 + i / 4) % 1, on = Math.min(1, L.whistle); o.visible = on > 0.02 && !bubble.visible; if (o.visible) { o.position.set(0.12 + Math.sin(i * 2.4 + q * 3) * 0.14, 1.62 + q * 0.62, 0.22 + Math.cos(i * 2.4) * 0.1); o.material.opacity = on * Math.sin(q * Math.PI); } });
  };
  L.whistles = () => { L.whistle = 1.4; };
  return L;
}

// ---------- The senior class ----------
// seats: [[x, y, z]] where each of them stands; they look toward -z. place(mode, k, t): mode 'crouch' or 'stand', k: how far they've got up
export function crowd(K, seats) {
  const n = seats.length, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  const inst = (geo, mat = new THREE.MeshStandardMaterial({ roughness: 0.9 }), many = n) => { const o = new THREE.InstancedMesh(geo, mat, many); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; o.visible = false; K.add(o); K.keep(o); K.deaf(o); return o; };
  const gown = inst(V([[0.12, 0], [0.205, 0.05], [0.235, 0.16], [0.235, 0.6], [0.232, 0.88], [0.205, 0.95], [0.15, 0.985], [0.07, 1.0], [0, 1.0]], 16) /* (closed at the shoulders) */), head = inst(new THREE.CapsuleGeometry(0.202, 0.12, 5, 16)), hair = inst(new THREE.SphereGeometry(0.214, 16, 9, 0, Math.PI * 2, 0, 1.3)), arm = inst(new THREE.SphereGeometry(0.046, 12, 9), undefined, n * 2), eye = inst(new THREE.SphereGeometry(0.023, 8, 6), new THREE.MeshStandardMaterial({ color: '#221a16', roughness: 0.4 }), n * 2);
  const hatGeo = (() => { const o = K.painted([[new THREE.CylinderGeometry(0.175, 0.19, 0.09, 18), C.green, [0, 0, 0]], [new THREE.BoxGeometry(0.36, 0.014, 0.36), C.green, [0, 0.045, 0]], [new THREE.BoxGeometry(0.17, 0.005, 0.005), '#f2b632', [0.085, 0.055, 0]], [new THREE.CylinderGeometry(0.005, 0.011, 0.08, 6), '#f2b632', [0.17, 0.015, 0]]]); return o; })(), hat = inst(hatGeo.geometry, hatGeo.material);
  const c = new THREE.Color(), SKINS = ['#e8b996', '#c98d62', '#8d5a3a', '#f0cdb0', '#a8714a', '#6f4530'], HAIR = ['#2c1d14', '#6a4a2c', '#b8894a', '#1f1814', '#8a3f22', '#4a2f1e', '#d8b06a'];
  const who = seats.map((at, i) => ({ at, ph: (i * 2.4) % 6.28, tall: 0.93 + ((i * 53) % 17) / 100, late: ((i * 37) % n) / n, turn: (((i * 29) % 11) - 5) * 0.03 }));
  who.forEach((_, i) => { gown.setColorAt(i, c.set(i % 9 === 4 ? '#24694f' : C.green)); head.setColorAt(i, c.set(SKINS[(i * 7) % 6])); hair.setColorAt(i, c.set(HAIR[(i * 5) % 7])); for (const j of [0, 1]) arm.setColorAt(i * 2 + j, c.set(SKINS[(i * 7) % 6])); });
  const all = [gown, head, hair, arm, eye, hat]; let still = '';
  const put = (o, i, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => { q.setFromEuler(e.set(rx, ry, rz, 'YXZ')); o.setMatrixAt(i, m4.compose(p.set(x, y, z), q, s.set(sx, sy, sz))); };
  // up 0: down behind the chairs. up 1: on their feet. toss: seconds since the caps went up, or null
  const place = (rise, t, toss = null, cheer = 0) => {
    const key = rise === 0 && toss === null ? 'down' : ''; if (key && key === still) return; still = key;
    who.forEach((o, i) => {
      const u = clamp((rise - o.late * 0.45) / 0.55, 0, 1), k = u * u * (3 - 2 * u), hop = cheer * Math.abs(Math.sin(t * 5.2 + o.ph)) * 0.13 * k, [x, y0, z] = o.at, y = y0 + hop, hy = (0.46 + 0.62 * k) * o.tall, a = Math.PI + o.turn, lean = (1 - k) * 0.5;
      put(gown, i, x, y, z, 0, a, 0, 1 + (1 - k) * 0.12, (0.42 + 0.58 * k) * o.tall, 1 + (1 - k) * 0.3); const hx = x + Math.sin(a) * lean * 0.18, hz = z + Math.cos(a) * lean * 0.18, top = y + hy + 0.13;
      put(head, i, hx, top - 0.09, hz, 0, a, 0, 1); put(hair, i, hx, top - 0.024, hz - Math.cos(a) * 0.014, -0.35, a, 0, 1);
      for (const j of [0, 1]) { const sd = j ? 1 : -1, lift = k * cheer, b = a - sd * (1.35 - lift * 0.4), r = 0.238 + (1 - k) * 0.03; put(eye, i * 2 + j, hx + Math.cos(a) * sd * 0.072 + Math.sin(a) * 0.192, top - 0.05, hz - Math.sin(a) * sd * 0.072 + Math.cos(a) * 0.192, 0, a, 0, 0.9, 1.25, 0.6); put(arm, i * 2 + j, x + Math.sin(b) * r, y + (0.26 + 0.34 * k + lift * (0.24 + Math.sin(t * 6 + o.ph + j * 1.6) * 0.07)) * o.tall, z + Math.cos(b) * r, 0, b, 0, 1, 1.1, 0.65); }
      if (toss === null) put(hat, i, hx, top + 0.165, hz, 0.06, a + 0.785, 0, 1); else { const f = Math.max(0, toss - o.late * 0.35), h = Math.max(0, f * (6.4 + (i % 7) * 0.32) - f * f * 2.6), land = h <= 0 && f > 0.4; if (land) put(hat, i, hx, top + 0.165, hz, 0.06, a + 0.785, 0, 1); else put(hat, i, hx + Math.sin(o.ph) * f * 0.12, top + 0.165 + h, hz + Math.cos(o.ph) * f * 0.12, f * (3 + (i % 5)), a + f * 4, f * 2.2, 1); }
    });
    for (const o of all) { o.instanceMatrix.needsUpdate = true; }
  };
  return { place, show: (on) => { for (const o of all) o.visible = on; } };
}
