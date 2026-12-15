import * as THREE from 'three';

// Flashlights for the dark looks (Nouveau Glass, Abyssal Bioluminescence). Your own flashlight is a
// spotlight held just below and right of the eye, the only one that casts shadows; everyone
// else carries a small flashlight whose beam lights what they look at, with a faint cone of light
// so you can see where they're pointing. F turns yours on and off (in the game it would be
// one on/off value per player over the network).
//
// addFlashlights({ scene, camera, players, color, lens }) → { tick(t), set(on), on }
// players: [{ group, forward: THREE.Vector3 in the group's space, at: [x, y, z] hand }]
function beamTexture() {
  // a soft cone: brightest along the middle and near the flashlight, fading to nothing
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const along = g.createLinearGradient(0, 0, 0, 256);
  along.addColorStop(0, 'rgba(255,255,255,0.9)'); along.addColorStop(0.5, 'rgba(255,255,255,0.35)'); along.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = along; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const across = g.createLinearGradient(0, 0, 64, 0);
  across.addColorStop(0, 'rgba(0,0,0,0)'); across.addColorStop(0.5, 'rgba(0,0,0,1)'); across.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = across; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function addFlashlights({ scene, camera, players = [], color = '#fff1d6', lens = color, strength = 1 }) {
  const lights = [];
  // Your flashlight rides with the camera
  scene.add(camera);
  const mine = new THREE.SpotLight(color, 38 * strength, 11, 0.36, 0.55, 1.5);
  mine.position.set(0.18, -0.16, 0.05);
  mine.castShadow = true; mine.shadow.mapSize.set(1024, 1024); mine.shadow.bias = -0.0008; mine.shadow.camera.near = 0.1;
  mine.target.position.set(0.05, -0.05, -3);
  camera.add(mine, mine.target);
  lights.push(mine);

  const coneTex = beamTexture();
  const extras = [];
  for (const p of players) {
    const flashlight = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.2, 10), new THREE.MeshStandardMaterial({ color: '#2a2a2e', metalness: 0.6, roughness: 0.4 }));
    body.rotation.x = Math.PI / 2; flashlight.add(body);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.036, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(lens).multiplyScalar(2.5), toneMapped: false }));
    glass.position.z = 0.101; flashlight.add(glass);
    flashlight.position.set(...p.at);
    // aimed a little down, at the floor a few steps ahead (all in the player's own space)
    const dir = p.forward.clone().normalize().multiplyScalar(3).add(new THREE.Vector3(0, -0.6, 0)).normalize();
    const aim = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    flashlight.quaternion.copy(aim);
    p.group.add(flashlight);
    const spot = new THREE.SpotLight(color, 22 * strength, 8, 0.34, 0.6, 1.5);
    spot.position.copy(flashlight.position);
    spot.target.position.copy(flashlight.position).add(dir.clone().multiplyScalar(3));
    p.group.add(spot, spot.target);
    // the faint cone: a long open cone, wide end away from the flashlight, additive and soft
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.75, 2.6, 24, 1, true), new THREE.MeshBasicMaterial({ map: coneTex, color: new THREE.Color(lens).multiplyScalar(0.13), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.raycast = () => {};
    const pivot = new THREE.Group(); pivot.position.copy(flashlight.position); pivot.quaternion.copy(aim);
    cone.rotation.x = -Math.PI / 2; cone.position.z = 1.3; pivot.add(cone);
    p.group.add(pivot);
    lights.push(spot); extras.push(pivot, glass);
  }
  const state = {
    on: true,
    set(on) { state.on = on; for (const l of lights) l.visible = on; for (const e of extras) e.visible = on; document.body.classList.toggle('flashlight-off', !on); },
    tick(t) { mine.intensity = 38 * strength * (0.97 + Math.sin(t * 13) * 0.015 + Math.sin(t * 5.3) * 0.015); },
  };
  addEventListener('keydown', (e) => { if (e.code === 'KeyF') state.set(!state.on); });
  if (new URLSearchParams(location.search).get('flashlight') === 'off') state.set(false);
  // the controls hint gains the key
  const help = document.querySelector('.help');
  if (help && !help.querySelector('.flashlight-key')) help.insertAdjacentHTML('beforeend', ' <span class="flashlight-key"><kbd>F</kbd> flashlight</span>');
  return state;
}
