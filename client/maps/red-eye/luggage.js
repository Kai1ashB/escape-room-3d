// What people packed: every bag in the forward hold's containers, by its name on the list.
// Each one stands on y 0 and faces +z (toward the aisle).
import * as THREE from 'three';
import { roundBox } from './shapes.js';
import { drawTag, drawTartan, TANGERINE } from './textures.js';

export function luggage({ M, tex, lit }) {
  const H = Math.PI / 2, ball = new THREE.SphereGeometry(1, 16, 12);
  const RUBBER = M('#1d2128', { roughness: 0.8 }), CHROME = M('#b4bbc4', { roughness: 0.35, metalness: 0.35 }), LEATHER = M('#6a4226', { roughness: 0.7 }), CARD = M('#b98d5a', { roughness: 0.95 }), TAPE = M('#d9c08a', { roughness: 0.5 }), WHITE = M('#f4f1ea', { roughness: 0.6 });
  const plaid = (base) => lit(new THREE.MeshStandardMaterial({ map: tex(256, 256, (c, w, h) => drawTartan(c, w, h, { base })), roughness: 0.85 }));
  const kit = () => { const g = new THREE.Group(); return [g, (geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...scale); g.add(o); return o; }]; };
  const named = (on, text, y, z, x = 0.1) => { const t = tex(192, 96, (c, w, h) => drawTag(c, w, h, { text, color: TANGERINE })); on(new THREE.PlaneGeometry(0.13, 0.065), lit(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })), [x, y, z], [0, 0, -0.08]); on(new THREE.CylinderGeometry(0.003, 0.003, 0.07, 5), RUBBER, [x - 0.05, y + 0.06, z], [0, 0, 0.35]); };
  // a trolley case, standing up: shell, ribs or cloth, wheels, a handle
  const trolley = (mat, { h = 0.6, w = 0.42, d = 0.25, ribs = false, straps = false, tag = null } = {}) => { const [g, on] = kit();
    on(roundBox(w, h, d, 0.05), mat, [0, h / 2 + 0.045, 0]); on(new THREE.BoxGeometry(w + 0.004, h - 0.09, 0.008), RUBBER, [0, h / 2 + 0.045, 0]); on(new THREE.BoxGeometry(w - 0.09, h + 0.004, 0.008), RUBBER, [0, h / 2 + 0.045, 0]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) on(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 14), RUBBER, [x * (w / 2 - 0.05), 0.026, z * (d / 2 - 0.05)], [0, 0, H]);
    if (ribs) for (let i = -2; i <= 2; i++) on(roundBox(0.022, h - 0.12, 0.012, 0.005), mat, [i * w * 0.17, h / 2 + 0.045, d / 2 + 0.002]);
    if (straps) for (const x of [-1, 1]) { on(roundBox(0.034, h - 0.02, 0.012, 0.005), LEATHER, [x * w * 0.28, h / 2 + 0.045, d / 2 + 0.003]); on(roundBox(0.05, 0.04, 0.014, 0.005), CHROME, [x * w * 0.28, h * 0.72, d / 2 + 0.009]); }
    on(new THREE.TorusGeometry(0.055, 0.011, 8, 18, Math.PI), RUBBER, [0, h + 0.045, 0]); for (const x of [-1, 1]) on(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), CHROME, [x * 0.09, h + 0.085, -d * 0.36]); on(roundBox(0.21, 0.024, 0.03, 0.01), RUBBER, [0, h + 0.135, -d * 0.36]);
    if (tag) named(on, tag, h * 0.52, d / 2 + 0.02); return g; };
  // an old-fashioned suitcase, standing on its long side: leather corners, two straps, a carrying handle
  const classic = (mat, { w = 0.56, h = 0.4, d = 0.2, tag = null } = {}) => { const [g, on] = kit();
    on(roundBox(w, h, d, 0.035), mat, [0, h / 2, 0]); for (const x of [-1, 1]) { on(roundBox(0.036, h + 0.012, d + 0.012, 0.01), LEATHER, [x * w * 0.27, h / 2, 0]); on(roundBox(0.055, 0.04, 0.014, 0.005), CHROME, [x * w * 0.27, h * 0.78, d / 2 + 0.01]); for (const y of [0.05, h - 0.05]) on(roundBox(0.09, 0.1, d + 0.01, 0.03), LEATHER, [x * (w / 2 - 0.042), y, 0]); }
    on(new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI), LEATHER, [0, h - 0.002, 0]); on(new THREE.BoxGeometry(w + 0.002, h + 0.002, 0.006), RUBBER, [0, h / 2, 0]); if (tag) named(on, tag, h * 0.5, d / 2 + 0.022, 0.0); return g; };
  const sack = (mat, trim, { w = 0.52, r = 0.15 } = {}) => { const [g, on] = kit(); on(new THREE.CapsuleGeometry(r, w - r * 1.4, 8, 20), mat, [0, r * 0.94, 0], [0, 0, H]); for (const x of [-1, 1]) on(new THREE.TorusGeometry(r + 0.003, 0.012, 6, 26), trim, [x * w * 0.2, r * 0.94, 0], [0, H, 0]); on(new THREE.TorusGeometry(0.1, 0.012, 8, 20, Math.PI), trim, [0, r * 1.82, 0.02], [0.2, 0, 0], [1, 0.8, 1]); on(roundBox(w * 0.7, 0.012, 0.012, 0.004), CHROME, [0, r * 1.92, -0.02]); return g; };
  const pack = (color) => { const [g, on] = kit(), mat = M(color, { roughness: 0.9 }); on(roundBox(0.31, 0.44, 0.17, 0.075), mat, [0, 0.22, 0]); on(roundBox(0.25, 0.2, 0.08, 0.035), mat, [0, 0.14, 0.095]); on(roundBox(0.2, 0.008, 0.01, 0.003), CHROME, [0, 0.215, 0.137]); on(roundBox(0.24, 0.01, 0.01, 0.003), CHROME, [0, 0.345, 0.086]); on(new THREE.TorusGeometry(0.035, 0.009, 6, 14, Math.PI), RUBBER, [0, 0.44, -0.03]); return g; };
  const carton = ({ w = 0.46, h = 0.34, d = 0.34, print = null } = {}) => { const [g, on] = kit(); on(new THREE.BoxGeometry(w, h, d), CARD, [0, h / 2, 0]); on(new THREE.BoxGeometry(0.055, h + 0.004, d + 0.004), TAPE, [0, h / 2, 0]);
    if (print) { const t = tex(384, 256, (c, a, b) => { c.fillStyle = '#b98d5a'; c.fillRect(0, 0, a, b); c.textAlign = 'center'; c.textBaseline = 'middle'; print(c, a, b); }); on(new THREE.PlaneGeometry(w * 0.86, h * 0.8), lit(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })), [0, h / 2, d / 2 + 0.004]); } return g; };
  // a case with a waist, leaning back: a guitar, a cello
  const curvy = (mat, k) => { const [g, on] = kit(), o = new THREE.Shape(); o.moveTo(0, 0); o.bezierCurveTo(0.24, 0, 0.25, 0.2, 0.15, 0.33); o.bezierCurveTo(0.12, 0.38, 0.19, 0.42, 0.17, 0.52); o.bezierCurveTo(0.15, 0.62, 0.06, 0.62, 0.055, 0.68); o.lineTo(0.055, 1.0); o.quadraticCurveTo(0.055, 1.05, 0, 1.05); o.quadraticCurveTo(-0.055, 1.05, -0.055, 1.0); o.lineTo(-0.055, 0.68); o.bezierCurveTo(-0.06, 0.62, -0.15, 0.62, -0.17, 0.52); o.bezierCurveTo(-0.19, 0.42, -0.12, 0.38, -0.15, 0.33); o.bezierCurveTo(-0.25, 0.2, -0.24, 0, 0, 0);
    const geo = new THREE.ExtrudeGeometry(o, { depth: 0.12, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 }); on(geo, mat, [0, 0.02, -0.06], [0, 0, 0], [k, k, k]); for (const y of [0.3, 0.55, 0.85]) on(roundBox(0.03, 0.04, 0.02, 0.006), CHROME, [0.0, y * k, 0.08 * k + 0.0]); on(new THREE.TorusGeometry(0.045, 0.01, 6, 14, Math.PI), RUBBER, [0.16 * k, 0.4 * k, 0.0], [0, 0, -H]); g.rotation.x = -0.1; return g; };
  const long = (mat, trim, { len = 1.2, r = 0.09, flat = 1 } = {}) => { const [g, on] = kit(); on(new THREE.CapsuleGeometry(r, len - 2 * r, 8, 18), mat, [0, len / 2, 0], [0, 0, 0], [1, 1, flat]); for (const y of [0.3, 0.62]) on(new THREE.TorusGeometry(r + 0.004, 0.011, 6, 24), trim, [0, len * y, 0], [H, 0, 0], [1, flat, 1]); on(new THREE.TorusGeometry(0.07, 0.01, 6, 16, Math.PI), trim, [r * 0.9, len * 0.46, 0], [0, 0, -H]); g.rotation.x = -0.12; return g; };
  const words = (...lines) => (c, w, h) => { lines.forEach(([t, y, size, color = '#3a2a18']) => { c.fillStyle = color; c.font = `700 ${size}px 'Barlow Condensed', sans-serif`; c.fillText(t, w / 2, h * y, w * 0.92); }); };
  const pair = (a, b) => { const g = new THREE.Group(); a.position.set(-0.13, 0, 0.02); a.rotation.y = 0.12; b.position.set(0.15, 0, -0.03); b.rotation.y = -0.2; g.add(a, b); return g; };

  const MAKE = {
    'blue hard case': () => trolley(M('#3a6ad6', { roughness: 0.35 }), { ribs: true }),
    'duffel bag': () => sack(M('#5a6472', { roughness: 0.95 }), M(TANGERINE, { roughness: 0.8 })),
    stroller: () => { const [g, on] = kit(); const cloth = M('#4f9a8a', { roughness: 0.9 }); on(roundBox(0.34, 0.09, 0.3, 0.035), cloth, [0, 0.33, 0]); on(roundBox(0.34, 0.36, 0.07, 0.03), cloth, [0, 0.5, -0.15], [-0.25, 0, 0]); on(new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, H), cloth, [0, 0.6, -0.12], [0.35, 0, 0], [0.9, 0.8, 0.9]); for (const x of [-1, 1]) { on(new THREE.CylinderGeometry(0.01, 0.01, 0.62, 8), CHROME, [x * 0.18, 0.34, 0.02], [0.5, 0, 0]); on(new THREE.CylinderGeometry(0.01, 0.01, 0.62, 8), CHROME, [x * 0.18, 0.34, -0.02], [-0.5, 0, 0]); for (const z of [-0.16, 0.16]) on(new THREE.TorusGeometry(0.055, 0.016, 8, 18), RUBBER, [x * 0.18, 0.07, z], [0, H, 0]); } on(roundBox(0.38, 0.026, 0.026, 0.01), RUBBER, [0, 0.62, -0.17]); return g; },
    'golf bag': () => { const [g, on] = kit(); on(new THREE.CylinderGeometry(0.125, 0.11, 0.78, 20), M('#2f6b3a', { roughness: 0.6 }), [0, 0.39, 0]); on(new THREE.TorusGeometry(0.125, 0.016, 8, 24), WHITE, [0, 0.78, 0], [H, 0, 0]); on(new THREE.TorusGeometry(0.113, 0.016, 8, 24), WHITE, [0, 0.03, 0], [H, 0, 0]); on(roundBox(0.16, 0.26, 0.08, 0.035), WHITE, [0, 0.3, 0.115]); for (const [x, z, h, k] of [[-0.05, 0.02, 0.24, 0], [0.04, 0.04, 0.2, 1], [0.05, -0.04, 0.27, 0], [-0.03, -0.05, 0.22, 1]]) { on(new THREE.CylinderGeometry(0.006, 0.006, h, 6), CHROME, [x, 0.78 + h / 2, z]); on(ball, k ? CHROME : M('#c0392b', { roughness: 0.8 }), [x, 0.79 + h, z + 0.015], [0, 0, 0], k ? [0.018, 0.028, 0.036] : [0.036, 0.046, 0.046]); } g.rotation.x = -0.08; return g; },
    cooler: () => { const [g, on] = kit(); on(roundBox(0.48, 0.28, 0.3, 0.035), M('#c0392b', { roughness: 0.45 }), [0, 0.14, 0]); on(roundBox(0.5, 0.075, 0.32, 0.03), WHITE, [0, 0.31, 0]); on(new THREE.TorusGeometry(0.19, 0.011, 8, 26, Math.PI), WHITE, [0, 0.29, 0.165], [0.2, 0, 0], [1, 0.55, 1]); on(roundBox(0.06, 0.05, 0.02, 0.008), WHITE, [0, 0.26, 0.156]); return g; },
    'guitar case': () => curvy(M('#2a2420', { roughness: 0.55 }), 0.98),
    backpack: () => pack('#d6b23a'),
    'red suitcase': () => trolley(M('#c0392b', { roughness: 0.5 }), { straps: true }),
    'surfboard bag': () => long(M('#7fc4d8', { roughness: 0.75 }), M(TANGERINE, { roughness: 0.8 }), { len: 1.42, r: 0.2, flat: 0.38 }),
    'cardboard box of books': () => { const g = carton({ print: words(['BOOKS', 0.36, 96], ['(HEAVY!)', 0.74, 56]) }); [['#2b4a7a', 0.03], ['#8a3a3a', 0.08], ['#3a6a4a', 0.125]].forEach(([c, y], i) => { const o = new THREE.Mesh(roundBox(0.24 - i * 0.02, 0.045, 0.18, 0.006), M(c, { roughness: 0.7 })); o.position.set(0.02 * i - 0.03, 0.34 + y - 0.005, 0); o.rotation.y = i * 0.2 - 0.15; g.add(o); }); return g; },
    'two backpacks': () => pair(pack('#4f9a62'), pack('#a0528a')),
    'a cello': () => curvy(M('#7a2f2a', { roughness: 0.4 }), 1.32),
    'silver suitcase': () => trolley(M('#aab3bd', { roughness: 0.35, metalness: 0.3 }), { ribs: true, h: 0.66 }),
    'ski bag': () => long(M('#2f6fd6', { roughness: 0.8 }), WHITE, { len: 1.46, r: 0.1, flat: 0.8 }),
    'box of oranges': () => { const [g, on] = kit(); const wood = M('#c99a62', { roughness: 0.9 }), peel = M('#ff8f2f', { roughness: 0.6 }); for (const y of [0.05, 0.13, 0.21]) { for (const z of [-0.15, 0.15]) on(roundBox(0.48, 0.06, 0.014, 0.004), wood, [0, y, z]); for (const x of [-0.235, 0.235]) on(roundBox(0.014, 0.06, 0.3, 0.004), wood, [x, y, 0]); } on(new THREE.BoxGeometry(0.47, 0.012, 0.3), wood, [0, 0.02, 0]); for (let i = 0; i < 12; i++) on(ball, peel, [-0.16 + (i % 4) * 0.107, 0.215 + (i % 3) * 0.012, -0.09 + Math.floor(i / 4) * 0.09], [0, 0, 0], [0.052, 0.049, 0.052]); return g; },
    'wedding cake box (FRAGILE!)': () => { const [g, on] = kit(); on(roundBox(0.46, 0.4, 0.42, 0.012), WHITE, [0, 0.2, 0]); const pink = M('#e8a0b0', { roughness: 0.5 }); on(new THREE.BoxGeometry(0.05, 0.404, 0.424), pink, [0, 0.2, 0]); on(new THREE.BoxGeometry(0.464, 0.404, 0.05), pink, [0, 0.2, 0]); for (const s of [-1, 1]) on(new THREE.TorusGeometry(0.045, 0.014, 8, 18), pink, [s * 0.05, 0.425, 0], [H, 0, 0], [1, 0.75, 1]); const t = tex(256, 80, (c, w, h) => { c.fillStyle = '#c0392b'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; words(['FRAGILE!', 0.53, 62, '#ffffff'])(c, w, h); }); on(new THREE.PlaneGeometry(0.24, 0.075), lit(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })), [0, 0.14, 0.217]); return g; },
    'yellow suitcase': () => trolley(M('#e2b93a', { roughness: 0.5 }), { straps: true }),
  };
  return (name) => {
    const plain = name.split(' (tag')[0], who = name.match(/tag: (\w+)/)?.[1];
    if (plain.includes('tartan')) return classic(plaid('#2f6b3a'), { tag: who });
    if (plain === 'plaid suitcase') return classic(plaid('#7a2f3a'), { tag: who });
    return MAKE[plain]();
  };
}
