import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CHARACTERS, ACCESSORIES, sanitizeAccessory } from '../client/characters.js';
import { createCharacterModel, modelForPlayer } from '../client/character-models.js';

const bounds = (group) => { group.updateMatrixWorld(true); return new THREE.Box3().setFromObject(group); };
const parts = (group) => { let n = 0; group.traverse((o) => { if (o.isMesh) n += o.geometry.attributes.position.count; }); return n; };

test('every character is a blob standing on its feet at player height', () => {
  for (const c of CHARACTERS) {
    const m = createCharacterModel(c.id);
    assert.equal(m.character, c.id);
    m.update(1 / 60);
    const b = bounds(m.group);
    assert.ok(Math.abs(b.min.y) < 0.03, `${c.id} feet at the origin (min y ${b.min.y.toFixed(3)})`);
    assert.ok(b.max.y > 1.55 && b.max.y < 2.0, `${c.id} is ${b.max.y.toFixed(2)} m tall`);
    m.dispose();
  }
});

test('players stand about 20 cm taller than the plain model, and crouch into a 1.2 m gap', () => {
  const height = (m) => { const b = bounds(m.group); return b.max.y - Math.min(0, b.min.y); };
  const m = modelForPlayer({ character: 'sky' });
  const extra = height(m) - height(createCharacterModel('sky'));
  assert.ok(extra > 0.17 && extra < 0.23, `${extra.toFixed(2)} m taller`);
  m.setCrouch(1);
  for (let i = 0; i < 60; i++) m.update(1 / 60);
  assert.ok(height(m) < 1.22, `${height(m).toFixed(2)} m crouched`);
});

test('the Lo-fi blob: faceted body, line eyes and headphones on everyone', () => {
  const m = createCharacterModel('sky');
  const kinds = []; m.group.traverse((o) => { if (o.isMesh) kinds.push(o.geometry.type); });
  assert.ok(kinds.includes('CapsuleGeometry'));
  assert.ok(kinds.includes('TorusGeometry'), 'headphone band');
  assert.equal(kinds.filter((k) => k === 'CylinderGeometry').length, 2, 'two ear cups');
  let flat = false; m.group.traverse((o) => { if (o.isMesh && o.material.flatShading) flat = true; });
  assert.ok(flat, 'low-poly flat shading');
  assert.equal(m.accessory, 'none');
});

test('every accessory builds, and adds something', () => {
  const bare = parts(createCharacterModel('sky').group);
  for (const a of ACCESSORIES) {
    const m = createCharacterModel('sky', { accessory: a.id });
    for (let i = 0; i < 3; i++) m.update(1 / 60);
    assert.equal(m.accessory, a.id);
    if (a.id === 'none') assert.equal(parts(m.group), bare);
    else assert.ok(parts(m.group) > bare, `${a.id} adds something`);
  }
});

test('setAccessory swaps it in place; players wear the accessory from the room state', () => {
  const m = createCharacterModel('ember');
  const bare = parts(m.group);
  m.setAccessory('tophat');
  assert.ok(parts(m.group) > bare);
  m.setAccessory('laser-eyes');
  assert.equal(m.accessory, 'none');
  assert.equal(parts(m.group), bare);
  assert.equal(modelForPlayer({ character: 'frost', accessory: 'monocle' }).accessory, 'monocle');
  assert.equal(modelForPlayer({ character: 'frost' }).accessory, 'none');
});

test('accessory ids are sanitized', () => {
  assert.equal(sanitizeAccessory('scarf'), 'scarf');
  assert.equal(sanitizeAccessory('nope'), 'none');
  assert.equal(sanitizeAccessory({}), 'none');
  assert.equal(sanitizeAccessory(undefined), 'none');
});

test('shades hide the eyes', () => {
  const eyes = (m) => { let v = 0; m.group.traverse((o) => { if (o.isMesh && o.visible && o.material.isMeshBasicMaterial && o.geometry.type === 'CapsuleGeometry') v++; }); return v; };
  assert.equal(eyes(createCharacterModel('jade')), 2);
  assert.equal(eyes(createCharacterModel('jade', { accessory: 'shades' })), 0);
});

// Moves the model along -Z at `speed` m/s for `secs`, recording its sway and height
function run(m, speed, secs = 1.5) {
  let maxRoll = 0, maxY = 0, minY = Infinity;
  for (let i = 0; i < secs * 60; i++) {
    m.group.position.z -= speed / 60;
    m.update(1 / 60);
    if (i > 30) { maxRoll = Math.max(maxRoll, Math.abs(m.group.children[0].rotation.z)); maxY = Math.max(maxY, m.group.children[0].position.y); minY = Math.min(minY, m.group.children[0].position.y); }
  }
  return { roll: maxRoll, bounce: maxY - minY };
}

test('walking bounces, sprinting wobbles goofily, standing still is calm', () => {
  const still = run(createCharacterModel('jade'), 0);
  const walk = run(createCharacterModel('jade'), 3);
  const sprint = run(createCharacterModel('jade'), 5.1);
  assert.ok(still.bounce < 0.03 && still.roll < 0.02, `still: ${JSON.stringify(still)}`);
  assert.ok(walk.bounce > 0.05, `walk bounces ${walk.bounce.toFixed(3)} m`);
  assert.ok(walk.roll < 0.1, `walk barely rolls (${walk.roll.toFixed(2)} rad)`);
  assert.ok(sprint.roll > 0.2, `sprint wobbles side to side (${sprint.roll.toFixed(2)} rad)`);
  assert.ok(sprint.bounce > walk.bounce, 'sprint bounces higher');
});

test('crouching squashes the blob, standing restores it', () => {
  const m = createCharacterModel('ember');
  for (let i = 0; i < 5; i++) m.update(1 / 60);
  const standing = bounds(m.group).max.y;
  m.setCrouch(1);
  for (let i = 0; i < 60; i++) m.update(1 / 60);
  assert.ok(bounds(m.group).max.y < standing * 0.75);
  m.setCrouch(0);
  for (let i = 0; i < 60; i++) m.update(1 / 60);
  assert.ok(Math.abs(bounds(m.group).max.y - standing) < 0.06); // idle breathing is ±1.2%
});

test('talking opens a flapping mouth', () => {
  const m = createCharacterModel('jade');
  const mouth = () => { let found; m.group.traverse((o) => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.material.color.getHexString() === '7a2e4a') found = o; }); return found; };
  m.update(0.016);
  assert.equal(mouth().visible, false);
  m.setSpeaking(true);
  const sizes = new Set();
  for (let i = 0; i < 20; i++) { m.update(0.016); sizes.add(mouth().scale.y.toFixed(2)); }
  assert.equal(mouth().visible, true);
  assert.ok(sizes.size > 3, 'the mouth moves');
  assert.equal(m.speaking, true);
});

test('unknown character ids fall back to the first character', () => {
  assert.equal(createCharacterModel('nope').character, CHARACTERS[0].id);
});

test('the Blueprint figure: a flat capsule with white ink edges and a visor; it still blinks and talks', () => {
  const m = createCharacterModel('sky', { style: 'blueprint' });
  const kinds = []; let lines = 0, basic = 0;
  m.group.traverse((o) => { if (o.isMesh) { kinds.push(o.geometry.type); if (o.material.isMeshBasicMaterial) basic++; } if (o.isLineSegments) lines++; });
  assert.ok(kinds.includes('CapsuleGeometry'), 'capsule body');
  assert.ok(lines >= 2, 'ink edges on the body and the visor');
  assert.equal(basic, kinds.length, 'unlit fills, like the drawing');
  m.update(1 / 60);
  const b = bounds(m.group);
  assert.ok(Math.abs(b.min.y) < 0.03 && b.max.y > 1.55 && b.max.y < 2.0, `stands at player height (${b.max.y.toFixed(2)})`);
  m.setSpeaking(true);
  m.update(0.1);
  let mouth = false; m.group.traverse((o) => { if (o.isMesh && o.visible && o.geometry.type === 'BoxGeometry' && o.position.y < 1.1) mouth = true; });
  assert.ok(mouth, 'the mouth shows while talking');
  m.dispose();
});

test('every emote is acted out on every look, then ends', async () => {
  const { createCharacterModel } = await import('../client/character-models.js');
  const { EMOTES } = await import('../client/emotes-data.js');
  for (const style of ['lofi', 'pixel', 'blueprint', 'paper', 'rustic']) {
    for (const em of EMOTES) {
      const model = createCharacterModel('ember', { style });
      model.update(0.016);
      const rig = model.group.children[0];
      const rest = JSON.stringify([rig.position.toArray(), rig.rotation.toArray().slice(0, 3), rig.scale.toArray()].flat().map((v) => +v.toFixed(3)));
      model.emote(em.id);
      assert.equal(model.emoting, em.id);
      let moved = false;
      for (let t = 0; t < em.seconds * 0.6; t += 0.05) {
        model.update(0.05);
        const now = JSON.stringify([rig.position.toArray(), rig.rotation.toArray().slice(0, 3), rig.scale.toArray()].flat().map((v) => +v.toFixed(3)));
        if (now !== rest) moved = true;
        for (const v of [...rig.position.toArray(), ...rig.scale.toArray()]) assert.ok(Number.isFinite(v));
      }
      assert.ok(moved, `${style} ${em.id} moves the blob`);
      for (let t = 0; t < em.seconds; t += 0.05) model.update(0.05);
      assert.equal(model.emoting, null, `${em.id} ends`);
      model.emote('nope');
      assert.equal(model.emoting, null);
      model.dispose();
    }
  }
  const { emoteByKey } = await import('../client/emotes-data.js');
  assert.deepEqual(EMOTES.map((e) => e.key), ['1', '2', '3', '4', '5', '6', '7', '8']);
  assert.equal(new Set(EMOTES.map((e) => e.id)).size, EMOTES.length);
  assert.equal(emoteByKey('2').id, 'dance');
});
