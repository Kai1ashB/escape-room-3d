// Three decks, and a wall of aluminum between them: only the decks you could see from where you
// stand are drawn. Another deck shows through the stair's opening and through an open floor hatch.
// Everything stays there for walking, aiming and jumping: a deck is only left out while a picture
// is drawn, and put back right after.
import * as THREE from 'three';
import { UPPER, LOWER, STAIR, HATCH_FWD, HATCH_AFT } from './data.js';

const LOW = 1, MAIN_DECK = 2, UP = 4, EVERY = 7;

// The deck something belongs to by its lowest and highest point (every deck: it's in more than one)
export function deckOf(y0, y1) {
  if (y1 <= -0.12) return LOW;
  if (y0 >= UPPER.floor - 0.2) return UP;
  return y0 >= -0.12 && y1 <= UPPER.floor - 0.2 ? MAIN_DECK : EVERY;
}

const opening = (x, z, w, d, y0, y1) => new THREE.Box3(new THREE.Vector3(x - w, y0, z - d), new THREE.Vector3(x + w, y1, z + d));
const STAIRWELL = opening(0, (STAIR.zTop + UPPER.z1) / 2, 1, (UPPER.z1 - STAIR.zTop) / 2, 2.3, UPPER.floor + 0.05);
const HOLES = { hatchFwd: opening(HATCH_FWD[0], HATCH_FWD[2], 0.7, 0.7, LOWER.ceil - 0.05, 0.05), hatchAft: opening(HATCH_AFT[0], HATCH_AFT[2], 0.7, 0.7, LOWER.ceil - 0.05, 0.05) };
const STAIR_REACH = 13, HATCH_REACH = 12; // from farther away you only see the edge of the opening

const eye = new THREE.Vector3(), clip = new THREE.Matrix4(), view = new THREE.Frustum();

// The decks to draw (bits) from a camera; open(hatch): is that floor hatch open? (From below, you see its
// underside while it's shut.)
export function decksSeen(camera, open) {
  eye.setFromMatrixPosition(camera.matrixWorld);
  let seen = eye.y < LOWER.ceil ? LOW : eye.y < 0.1 ? LOW | MAIN_DECK : eye.y < 2.35 ? MAIN_DECK : eye.y < UPPER.floor + 0.1 ? MAIN_DECK | UP : UP;
  view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const through = (box, reach) => box.distanceToPoint(eye) < reach && view.intersectsBox(box);
  if (seen & (MAIN_DECK | UP) && seen !== (MAIN_DECK | UP) && through(STAIRWELL, STAIR_REACH)) seen |= MAIN_DECK | UP;
  if (seen & (LOW | MAIN_DECK) && seen !== (LOW | MAIN_DECK)) for (const k of Object.keys(HOLES)) if ((seen & LOW || open(k)) && through(HOLES[k], HATCH_REACH)) seen |= LOW | MAIN_DECK;
  return seen;
}

// Call once, when everything is in place. skip: things that get carried from deck to deck.
export function hideDecks(root, skip, open) {
  const of = new Map(), box = new THREE.Box3(), away = [];
  let scene = null;
  root.updateMatrixWorld(true);
  const flat = new THREE.Matrix4().copy(root.matrixWorld).invert();
  for (const o of root.children) {
    if (skip.includes(o)) continue;
    let mesh = false, light = false;
    o.traverse((c) => { mesh ||= c.isMesh || c.isSprite || c.isPoints; light ||= c.isLight; });
    if (!mesh || light) continue;
    box.setFromObject(o).applyMatrix4(flat);
    if (box.isEmpty()) continue;
    const deck = deckOf(box.min.y, box.max.y);
    if (deck !== EVERY) of.set(o, deck);
  }
  const before = (r, s, camera) => {
    const seen = decksSeen(camera, open);
    if (seen !== EVERY) for (const [o, deck] of of) if (o.visible && !(deck & seen)) { o.visible = false; away.push(o); }
  };
  const after = () => { for (const o of away) o.visible = true; away.length = 0; };
  return {
    of,
    // (the map's own scene is only known once it's shown)
    attach() { if (scene || !root.parent?.isScene) return; scene = root.parent; scene.onBeforeRender = before; scene.onAfterRender = after; },
    dispose() { if (!scene) return; delete scene.onBeforeRender; delete scene.onAfterRender; scene = null; },
  };
}
