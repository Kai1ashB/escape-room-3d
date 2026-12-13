import * as THREE from 'three';

export const ROOM = 4; // half-size of the room in metres
export const ROOM_HEIGHT = 3; // floor to ceiling

const mat = (color) => new THREE.MeshStandardMaterial({ color });

export function buildScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1a22');
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 1.6, 3);

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  scene.add(new THREE.HemisphereLight('#ffffff', '#333344', 0.6));
  const lamp = new THREE.PointLight('#ffddaa', 30, 20);
  lamp.position.set(0, 2.8, 0);
  scene.add(lamp);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), mat('#3b3530'));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const ceiling = floor.clone();
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3;
  scene.add(ceiling);

  const wall = (x, z, rotY) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, 3), mat('#6b6158'));
    w.position.set(x, 1.5, z);
    w.rotation.y = rotY;
    scene.add(w);
  };
  wall(0, -ROOM, 0);
  wall(0, ROOM, Math.PI);
  wall(-ROOM, 0, Math.PI / 2);
  wall(ROOM, 0, -Math.PI / 2);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.1), mat('#5a3a1e'));
  door.position.set(0, 1.1, -ROOM + 0.05);
  door.userData = { action: 'open-door', label: 'Door' };
  scene.add(door);

  const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.05), mat('#222'));
  keypad.position.set(1.0, 1.3, -ROOM + 0.05);
  keypad.userData = { action: 'use-keypad', label: 'Keypad' };
  scene.add(keypad);

  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.8), mat('#4a3020'));
  desk.position.set(-2.5, 0.4, 1.5);
  desk.userData.collider = true; // solid: block, stand on top (see movement.js)
  scene.add(desk);

  const key = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.05, 0.08),
    new THREE.MeshStandardMaterial({ color: '#ffd700', metalness: 0.8, roughness: 0.3 }),
  );
  key.position.set(-2.5, 0.83, 1.5);
  key.userData = { action: 'pickup-key', label: 'Key' };
  scene.add(key);

  // The clue: a painting with the keypad code on it
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d8cfb0';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#5a2020';
  ctx.font = 'bold 56px serif';
  ctx.textAlign = 'center';
  ctx.fillText('4 7 2 1', 128, 84);
  const painting = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.6),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) }),
  );
  painting.position.set(ROOM - 0.01, 1.7, -1);
  painting.rotation.y = -Math.PI / 2;
  scene.add(painting);

  return { renderer, scene, camera, door, keypad, key, interactables: [door, keypad, key] };
}

export function playerMesh(color) {
  return new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.0, 4, 8), mat(color));
}
