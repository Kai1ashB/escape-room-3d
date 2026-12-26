// Which game happening makes which sound, as pure functions so they can be unit tested.
// client/game-audio.js applies these to the live game.

// World changes worth hearing, from two consecutive authoritative room states. Every
// player gets the same state updates, so everyone hears a change whoever made it.
// Returns [{ sound, at }] where `at` names the scene object the sound comes from.
export function stateSounds(prev, next) {
  const a = prev?.puzzle, b = next?.puzzle;
  if (!a || !b) return []; // first state of a game: nothing changed yet
  const out = [];
  if (!a.keyPickedUpBy && b.keyPickedUpBy) out.push({ sound: 'key-pickup', at: 'key' });
  // The holder left the room, so the key went back on the desk
  if (a.keyPickedUpBy && !b.keyPickedUpBy && !b.doorOpen) out.push({ sound: 'key-drop', at: 'key' });
  if (!a.keypadSolved && b.keypadSolved) out.push({ sound: 'keypad-accept', at: 'keypad' });
  if (!a.doorOpen && b.doorOpen) out.push({ sound: 'door-open', at: 'door' });
  return out;
}

// Keypad buttons sound like phone keys: each one has its own pair of tones.
export function keypadSoundName(key) {
  const k = String(key);
  if (/^[0-9]$/.test(k)) return `keypad-${k}`;
  if (k === 'clear' || k === 'enter') return `keypad-${k}`;
  return null;
}

export const STEP_VARIANTS = Object.freeze(['step-1', 'step-2', 'step-3', 'step-4']);

// Picks a random item, never the same one twice in a row (repeats sound mechanical).
export function createPicker(items, rand = Math.random) {
  let last = -1;
  return () => {
    if (items.length < 2) return items[0];
    let i;
    if (last < 0) i = Math.floor(rand() * items.length);
    else {
      i = Math.floor(rand() * (items.length - 1));
      if (i >= last) i++;
    }
    last = Math.min(i, items.length - 1);
    return items[last];
  };
}

// Volume and playback rate for one footstep. Crouching is soft and a little deeper,
// sprinting louder and brighter; a small random wobble keeps steps from sounding identical.
export function stepSound({ sprinting = false, crouching = false } = {}, rand = Math.random) {
  const base = crouching ? { volume: 0.3, rate: 0.9 } : sprinting ? { volume: 0.85, rate: 1.12 } : { volume: 0.55, rate: 1 };
  const wobble = (rand() - 0.5) * 0.1;
  return { volume: base.volume * (1 + wobble), rate: base.rate * (1 + wobble / 2) };
}

// Landing after a jump or fall: harder impacts are louder and deeper. `speed` is the
// downward speed at impact in m/s (a normal jump lands at about 4-5 m/s). Returns null
// for a landing too soft to hear.
export function landSound(speed) {
  let s = Number(speed);
  if (!Number.isFinite(s)) s = 4;
  s = Math.abs(s);
  if (s < 0.5) return null;
  const impact = Math.min(1, Math.max(0, (s - 1) / 8));
  return { volume: 0.3 + 0.7 * impact, rate: 1.15 - 0.35 * impact };
}

// Returns a function that answers true at most once per `ms` for each key. Used so a
// sound that two code paths can trigger (e.g. our own keypad result and the state update
// that follows it) only plays once.
export function createOnceGuard(ms, now = () => Date.now()) {
  const last = new Map();
  return (key) => {
    const t = now();
    if (last.has(key) && t - last.get(key) < ms) return false;
    last.set(key, t);
    return true;
  };
}

// Turns the movement of other players' avatars into footsteps: one step every stride of
// distance covered on the ground. Ignores teleports (spawns, big network hiccups) and
// time in the air (jumps), and calls very slow movement crouching and fast movement sprinting.
export class StrideTracker {
  constructor({
    stride = 1.0, sprintStride = 1.3, sprintSpeed = 4.2, crouchSpeed = 1.6, maxJump = 2, maxSpeed = 14,
    airborneVy = 1.2, airborneHeight = 0.2, groundRise = 0.8,
  } = {}) {
    Object.assign(this, { stride, sprintStride, sprintSpeed, crouchSpeed, maxJump, maxSpeed, airborneVy, airborneHeight, groundRise });
    // id -> { x, y, z, ground, traveled, speed }. `ground` is the lowest recent height: it
    // follows the avatar down at once and creeps up slowly, so a jump stands out above it.
    this.players = new Map();
  }

  // Feed the latest position of player `id`. Returns { sprinting, crouching, speed }
  // when that player just took a step, otherwise null.
  update(id, position, dt) {
    const [x, y, z] = position;
    const p = this.players.get(id);
    if (!p) {
      this.players.set(id, { x, y, z, ground: y, traveled: this.stride / 2, speed: 0 });
      return null;
    }
    const d = Math.hypot(x - p.x, z - p.z);
    const dy = y - p.y;
    Object.assign(p, { x, y, z });
    if (!(dt > 0)) return null;
    if (d > this.maxJump || Math.abs(dy) > this.maxJump) {
      p.traveled = this.stride / 2;
      p.speed = 0;
      p.ground = y;
      return null;
    }
    // Nobody runs that fast: they climbed a ladder or were put somewhere, and the avatar is gliding there
    if (d / dt > this.maxSpeed) return null;
    p.ground = Math.min(y, p.ground + this.groundRise * dt);
    // Smooth the speed: network updates arrive in bursts
    p.speed += (d / dt - p.speed) * Math.min(1, dt * 8);
    if (Math.abs(dy / dt) > this.airborneVy || y - p.ground > this.airborneHeight) return null;
    if (p.speed < 0.3) {
      // Standing still: the first step after starting to walk should come quickly
      p.traveled = Math.min(p.traveled, this.stride / 2);
      return null;
    }
    p.traveled += d;
    const sprinting = p.speed > this.sprintSpeed;
    const stride = sprinting ? this.sprintStride : this.stride;
    if (p.traveled < stride) return null;
    p.traveled = Math.min(p.traveled - stride, stride / 2);
    return { sprinting, crouching: p.speed < this.crouchSpeed, speed: p.speed };
  }

  forget(id) {
    this.players.delete(id);
  }

  clear() {
    this.players.clear();
  }
}
