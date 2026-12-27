import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hudLayout } from '../client/hud-layout.js';

const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });
const wide = { height: 720, label: box(16, 14, 200, 30), players: box(16, 54, 150, 40), voice: box(1180, 14, 84, 26), status: box(500, 14, 280, 34), holding: box(560, 640, 160, 28), help: box(700, 680, 564, 26) };

test('chips that have room stay in their usual places', () => {
  const r = hudLayout(wide);
  assert.equal(r.statusTop, null);
  assert.equal(r.fpsBottom, 14);
  assert.equal(r.chatBottom, 14);
});
test('a status that meets the room name or the player list drops below them', () => {
  assert.equal(hudLayout({ ...wide, status: box(210, 14, 500, 34) }).statusTop, 52);
  assert.equal(hudLayout({ ...wide, status: box(100, 14, 500, 34) }).statusTop, 102);
});
test('what you hold and the chat sit above a help line that wraps', () => {
  const r = hudLayout({ ...wide, help: box(16, 650, 1248, 56) });
  assert.equal(r.holdingBottom, 78);
  assert.equal(r.fpsBottom, 78);
  assert.ok(r.chatBottom >= 78);
});
test('a long line about what you hold lifts the chat above it', () => {
  const r = hudLayout({ ...wide, holding: box(200, 640, 900, 28) });
  assert.equal(r.chatBottom, r.holdingBottom + 28 + 8);
});
test('messages come in under a status that has dropped down', () => {
  assert.equal(hudLayout(wide).toastTop, null);
  const r = hudLayout({ ...wide, height: 450, status: box(100, 14, 500, 34) });
  assert.equal(r.toastTop, r.statusTop + 34 + 8);
});
test('messages get narrower when the names of a big team reach down to them', () => {
  const team = box(16, 54, 270, 250);
  assert.equal(hudLayout({ ...wide, width: 1280 }).toastWide, null);
  assert.equal(hudLayout({ ...wide, width: 1280, players: team }).toastWide, 1280 - 2 * 294);
  assert.equal(hudLayout({ ...wide, width: 1920, players: team }).toastWide, null);
  assert.equal(hudLayout({ ...wide, width: 800, players: team }).toastWide, 340);
});
