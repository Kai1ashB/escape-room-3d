// Practice Room, the players' side: a cosy room at golden hour with a big sunset window,
// string lights, a neon sign (the keypad clue), a record player and cushions. Find the key,
// read the code, open the door.
import * as THREE from 'three';
import { roomColliders } from '../../movement.js';
import { soft, glow, canvasTexture, solid } from '../kit.js';

export const ROOM = 4; // half-size of the room in metres
export const ROOM_HEIGHT = 3;
const H = ROOM_HEIGHT;
export const KEYPAD_COLORS = { locked: '#3b2a5c', solved: '#7cf2d6' };

const REASONS = {
  'key-taken': 'Someone already has the key.',
  'keypad-locked': 'The door is locked. Maybe the keypad controls it?',
  'need-key': 'The lock needs a key.',
  'already-solved': 'The keypad is already unlocked.',
};
const SUCCESS = { 'pickup-key': 'You picked up the key', 'open-door': 'The door swings open!' };

export function createMap(ctx) {
  const root = new THREE.Group();

  // ---------- Light: golden hour through the window, a warm lamp inside ----------
  root.add(new THREE.HemisphereLight('#d9c9ff', '#ffb08f', 1.9));
  const sun = new THREE.DirectionalLight('#ffb070', 3.2);
  sun.position.set(-7, 2.6, 1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03; // no shadow acne (shimmering stripes), even with the sun this low
  root.add(sun);
  const lamp = new THREE.PointLight('#ffcf8a', 9, 9);
  lamp.position.set(1.5, 2.6, 1.5);
  root.add(lamp);

  // ---------- Floor, ceiling, walls ----------
  const floorTex = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#c98f74'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(80,40,60,0.25)'; for (let i = 0; i < 8; i++) c.fillRect(0, i * 32, w, 2);
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '60,30,40'},0.05)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), soft('#ffffff', { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), soft('#8f7bb8'));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  root.add(ceiling);
  root.add(solid(new THREE.CylinderGeometry(1.4, 1.4, 0.03, 10), soft('#ffb3a7', { flatShading: true }), [0.2, 0.015, -0.6]));

  const wallMat = soft('#a58fd1');
  const wall = (x, z, rotY) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, H), wallMat);
    w.position.set(x, H / 2, z);
    w.rotation.y = rotY;
    w.receiveShadow = true;
    root.add(w);
  };
  wall(0, -ROOM, 0);
  wall(0, ROOM, Math.PI);
  wall(ROOM, 0, -Math.PI / 2);

  // The left wall is mostly window: a sunset over a friendly little city
  const sunset = canvasTexture(1024, 384, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5b3f9e'); g.addColorStop(0.45, '#ff7eb6'); g.addColorStop(0.75, '#ffb067'); g.addColorStop(1, '#ffd98a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(w * 0.55, h * 0.72, 120, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffb067'; for (let i = 0; i < 5; i++) c.fillRect(0, h * 0.68 + i * 18, w, 4 + i * 2);
    c.fillStyle = 'rgba(255,255,255,0.55)';
    for (const [x, y, r] of [[160, 90, 40], [210, 80, 50], [260, 95, 36], [760, 60, 34], [800, 54, 42]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    let x = 0, seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    while (x < w) {
      const bw = 40 + rnd() * 60, bh = 50 + rnd() * 110;
      c.fillStyle = '#4a2f6e'; c.fillRect(x, h - bh, bw, bh);
      c.fillStyle = '#ffd98a';
      for (let wy = h - bh + 12; wy < h - 10; wy += 20) for (let wx = x + 8; wx < x + bw - 8; wx += 16) if (rnd() < 0.4) c.fillRect(wx, wy, 6, 8);
      x += bw + 4;
    }
  });
  const windowWall = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2 - 1, H - 0.9), new THREE.MeshBasicMaterial({ map: sunset, toneMapped: false }));
  pane.position.y = 0.15;
  windowWall.add(pane);
  const frame = soft('#f6e6ff');
  for (const [w, h, x, y] of [[ROOM * 2, 0.45, 0, -H / 2 + 0.225], [ROOM * 2, 0.45, 0, H / 2 - 0.225], [0.5, H, -ROOM + 0.25, 0], [0.5, H, ROOM - 0.25, 0], [0.06, H - 0.9, -1.2, 0.15], [0.06, H - 0.9, 1.2, 0.15]]) {
    windowWall.add(solid(new THREE.BoxGeometry(w, h, 0.12), frame, [x, y, 0]));
  }
  windowWall.position.set(-ROOM, H / 2, 0);
  windowWall.rotation.y = Math.PI / 2;
  root.add(windowWall);

  // String lights along the back and right walls
  const bulb = glow('#ffd27a', 4);
  const wire = new THREE.LineBasicMaterial({ color: '#3b2a5c' });
  const string = (a, b) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI * 3) ** 2 * 0.18; pts.push(p); }
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
    for (let i = 2; i < 40; i += 3) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), bulb); s.position.copy(pts[i]); s.position.y -= 0.04; root.add(s); }
  };
  string(new THREE.Vector3(-ROOM + 0.3, H - 0.1, -ROOM + 0.05), new THREE.Vector3(ROOM - 0.05, H - 0.1, -ROOM + 0.05));
  string(new THREE.Vector3(ROOM - 0.05, H - 0.1, -ROOM + 0.05), new THREE.Vector3(ROOM - 0.05, H - 0.1, ROOM - 0.3));

  // ---------- Puzzle objects ----------
  // The door hangs on a hinge at its left edge and swings into the room when it opens,
  // showing the sunset outside
  const hinge = new THREE.Group();
  hinge.position.set(-0.6, 0, -ROOM + 0.05);
  root.add(hinge);
  const door = solid(new THREE.BoxGeometry(1.2, 2.2, 0.1), soft('#ff8c6b'), [0.6, 1.1, 0]);
  door.userData = { action: 'open-door', label: 'Door' };
  hinge.add(door);
  door.add(solid(new THREE.SphereGeometry(0.06, 12, 8), soft('#ffe08a'), [0.45, 1.05, 0.08]));
  const outsideTex = canvasTexture(128, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffcf8a'); g.addColorStop(0.55, '#ff9a7a'); g.addColorStop(0.62, '#ff7eb6'); g.addColorStop(1, '#6b4fa8');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,240,200,0.9)'; c.beginPath(); c.arc(w * 0.62, h * 0.5, 18, 0, Math.PI * 2); c.fill();
  });
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), new THREE.MeshBasicMaterial({ map: outsideTex, toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) }));
  outside.position.set(0, 1.1, -ROOM + 0.004);
  outside.visible = false;
  root.add(outside);
  const doorSpot = new THREE.Object3D(); // where the door's sounds come from, open or shut
  doorSpot.position.set(0, 1.1, -ROOM + 0.05);
  root.add(doorSpot);
  const doorLight = new THREE.PointLight('#ffb070', 0, 6);
  doorLight.position.set(0, 1.6, -ROOM + 0.6);
  root.add(doorLight);

  const keypad = solid(new THREE.BoxGeometry(0.3, 0.4, 0.05), soft(KEYPAD_COLORS.locked, { roughness: 0.6 }), [1.0, 1.3, -ROOM + 0.05]);
  keypad.userData = { action: 'use-keypad', label: 'Keypad' };
  root.add(keypad);
  const keypadScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), glow('#7cf2d6', 2));
  keypadScreen.position.set(0, 0.12, 0.027);
  keypad.add(keypadScreen);

  const desk = solid(new THREE.BoxGeometry(1.6, 0.8, 0.8), soft('#f2a07b', { flatShading: true }), [-2.5, 0.4, 1.5]);
  desk.userData.collider = true; // solid: block, stand on top (see movement.js)
  root.add(desk);

  const key = solid(new THREE.BoxGeometry(0.2, 0.05, 0.08), soft('#ffe08a', { emissive: '#ffb347', emissiveIntensity: 0.6, roughness: 0.4 }), [-2.5, 0.83, 1.5]);
  key.userData = { action: 'pickup-key', label: 'Key' };
  root.add(key);

  // The clue: a neon sign with the keypad code
  const neonTex = canvasTexture(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.font = '120px Righteous, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 10; c.strokeStyle = '#ff7eb6'; c.strokeText('4 7 2 1', w / 2, h / 2);
    c.fillStyle = '#ffe1f0'; c.fillText('4 7 2 1', w / 2, h / 2);
    c.lineWidth = 6; c.strokeStyle = '#7cf2d6'; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 40); c.stroke();
  });
  document.fonts?.load('120px Righteous').then(() => neonTex.userData.redraw()).catch(() => {});
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, color: new THREE.Color(2.2, 2.2, 2.2), map: neonTex }));
  neon.position.set(ROOM - 0.02, 1.75, -1);
  neon.rotation.y = -Math.PI / 2;
  root.add(neon);

  // ---------- Cosy things ----------
  const player = new THREE.Group();
  player.add(solid(new THREE.BoxGeometry(0.5, 0.1, 0.4), soft('#f6e6ff')));
  player.add(solid(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 24), soft('#2b1f40', { roughness: 0.4 }), [0, 0.06, 0]));
  player.add(solid(new THREE.CylinderGeometry(0.05, 0.05, 0.017, 16), soft('#ff7eb6'), [0, 0.062, 0]));
  player.position.set(-2.05, 0.85, 1.35);
  root.add(player);
  const deskLamp = new THREE.Group();
  deskLamp.add(solid(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), soft('#3b2a5c')));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 10, 1, true), glow('#ffcf8a', 1.6));
  shade.position.y = 0.25;
  deskLamp.add(shade);
  deskLamp.position.set(-3.0, 1.0, 1.75);
  root.add(deskLamp);
  for (const [x, z, col] of [[1.2, 0.9, '#ff7eb6'], [1.8, 0.4, '#7cd6c0']]) {
    const cushion = solid(new THREE.SphereGeometry(0.4, 8, 6), soft(col, { flatShading: true }), [x, 0.15, z]);
    cushion.scale.y = 0.4;
    root.add(cushion);
  }
  root.add(solid(new THREE.CylinderGeometry(0.2, 0.16, 0.35, 8), soft('#f6e6ff', { flatShading: true }), [3.4, 0.175, -3.4]));
  for (let i = 0; i < 6; i++) root.add(solid(new THREE.ConeGeometry(0.1, 0.7, 4), soft('#4fb38a', { flatShading: true }), [3.4 + Math.sin(i) * 0.12, 0.65, -3.4 + Math.cos(i) * 0.12], [Math.sin(i) * 0.5, i, Math.cos(i) * 0.5]));
  // Two stacked crates: solid, so they can be climbed (a jump onto the big one, then the small one)
  for (const [size, col, pos] of [[0.7, '#7cd6c0', [2.6, 0.35, -2.2]], [0.5, '#ffd27a', [2.75, 0.95, -2.3]]]) {
    const crate = solid(new THREE.BoxGeometry(size, size, size), soft(col, { flatShading: true }), pos);
    crate.userData.collider = true;
    root.add(crate);
  }

  let state = null;
  return {
    root,
    background: '#3b2a5c',
    bounds: roomColliders(ROOM, ROOM_HEIGHT),
    // Named things whose position game sounds come from (game-audio.js)
    named: { door: doorSpot, keypad, key },
    interactables: [door, keypad, key],
    lobbyView: { position: [0, 1.6, 3], lookAt: [0, 1.6, -1] },

    apply(next) {
      state = next;
      const { puzzle } = next;
      key.visible = !puzzle.keyPickedUpBy;
      keypad.material.color.set(puzzle.keypadSolved ? KEYPAD_COLORS.solved : KEYPAD_COLORS.locked);
      outside.visible = puzzle.doorOpen;
      if (!puzzle.doorOpen) { hinge.rotation.y = 0; doorLight.intensity = 0; }
    },
    update(dt) {
      if (!state?.puzzle.doorOpen) return;
      const target = -1.75; // about 100 degrees, into the room
      hinge.rotation.y += (target - hinge.rotation.y) * Math.min(1, dt * 3);
      doorLight.intensity = 6 * Math.min(1, hinge.rotation.y / target);
    },
    ending(s) {
      const secs = Math.round((s.escapedAt - s.startedAt) / 1000);
      return {
        title: 'You escaped!',
        lines: [
          'The door swings open onto a warm sunset. Practice room: done.',
          { text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, stat: true },
          'Ready for a real one? Pick Golden Hour in the lobby.',
        ],
        delay: 1800,
      };
    },
    playerTag: (p) => (state?.puzzle.keyPickedUpBy === p.id ? ' 🔑' : ''),

    prompt(obj) {
      if (!state) return '';
      switch (obj.userData.action) {
        case 'pickup-key': return 'E · Pick up the key';
        case 'use-keypad': return state.puzzle.keypadSolved ? 'Keypad unlocked' : 'E · Use the keypad';
        case 'open-door': return state.puzzle.doorOpen ? '' : 'E · Open the door';
      }
      return '';
    },

    async interact(obj) {
      const { action } = obj.userData;
      if (action === 'use-keypad') {
        if (state.puzzle.keypadSolved) return ctx.toast('The keypad is already unlocked.');
        return ctx.openKeypad({
          submit: async (code) => {
            const res = await ctx.request('enter-code', { code });
            const ok = res.ok || res.reason === 'already-solved';
            if (ok) ctx.toast('The keypad beeps · something unlocked');
            return ok;
          },
        });
      }
      const res = await ctx.request(action);
      ctx.emit('interact', { action, result: res });
      ctx.toast(res.ok ? SUCCESS[action] : REASONS[res.reason] ?? res.reason);
    },
  };
}
