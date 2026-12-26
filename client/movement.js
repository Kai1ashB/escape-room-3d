// Character controller: walking, sprinting, crouching, jumping and box collisions.
// Pure logic with no DOM or Three.js, so it runs (and is tested) in Node. The browser
// side (keys, camera, events, fullscreen) lives in movement-browser.js.
//
// Coordinates: meters, y up. A body's `pos` is its FEET (bottom center); the camera sits
// at feet + eyeHeight(body). The body is an axis-aligned box: 0.6 x 0.6 footprint
// (radius 0.3) and `height` tall. Colliders are boxes { min: [x, y, z], max: [x, y, z] }.
//
// Tuning (see MOVE below):
//   walk 3 m/s · sprint 5.1 m/s (1.7x, not while crouched) · crouch 1.5 m/s (0.5x)
//   standing: body 1.8 m, eye 1.6 m · crouched: body 1.2 m, eye 1.0 m (eye = body - 0.2)
//   gravity 22 m/s², jump take-off 7 m/s → apex v²/2g ≈ 1.11 m after ≈ 0.32 s,
//     about 0.64 s in the air and ≈ 1.9 m of travel at walking speed. Tops up to about
//     1.05 m can be jumped onto (the 0.8 m desk easily; 0.9–1.0 m parkour blocks too).
//   coyote time 0.1 s (you can still jump just after walking off an edge),
//   jump buffer 0.15 s (a jump pressed just before landing happens on landing).
//   Stairs: on the ground, ledges up to 0.35 m are stepped up onto, and walking off one
//     that's no deeper than that steps down instead of falling.
//   Footsteps every 1.4 m walking (≈2.1/s), 1.9 m sprinting (≈2.7/s), 0.9 m crouched (≈1.7/s).
//
// stepBody() returns the events of that step so the caller can forward them:
//   { type: 'jump' } · { type: 'land', speed } (vertical impact m/s) ·
//   { type: 'step', sprinting, crouching }

export const MOVE = {
  walkSpeed: 3,
  sprintMultiplier: 1.7,
  crouchMultiplier: 0.5,
  groundAccel: 20, // how quickly ground speed follows the keys (1/s, exponential)
  airAccel: 3, // steering while airborne (1/s, exponential)
  gravity: 22,
  jumpSpeed: 7,
  maxFallSpeed: 30,
  coyoteTime: 0.1,
  jumpBuffer: 0.15,
  radius: 0.3,
  standHeight: 1.8,
  crouchHeight: 1.2,
  headroom: 0.2, // eye sits this far below the top of the body
  crouchRate: 14, // pose transition speed (1/s, exponential; ≈95% in 0.2 s)
  strideWalk: 1.4,
  strideSprint: 1.9,
  strideCrouch: 0.9,
  minLandSpeed: 1, // softer touchdowns (tiny drops) make no 'land' event
  stepHeight: 0.35, // walking into a ledge up to this high steps onto it (stairs); also steps down
  floatSpeed: 4, // where there's no gravity: you swim the way you look, and glide to a stop
  floatSprint: 6.5,
  floatAccel: 3.2, // 1/s, exponential
};

export const STAND_EYE = MOVE.standHeight - MOVE.headroom; // 1.6
export const CROUCH_EYE = MOVE.crouchHeight - MOVE.headroom; // 1.0

const EPS = 1e-4;
const MAX_SUBSTEP = 0.1; // meters per collision substep, well under the thinnest collider

export function createBody(feet = [0, 0, 0]) {
  return {
    pos: [...feet],
    vel: [0, 0, 0],
    height: MOVE.standHeight,
    grounded: true,
    coyote: MOVE.coyoteTime,
    jumpBuffer: 0,
    stride: MOVE.strideWalk * 0.5,
    crouched: false,
    sprinting: false,
  };
}

export const eyeHeight = (body) => body.height - MOVE.headroom;

// Call when the jump key goes down; the jump happens within the buffer window if possible.
export function requestJump(body) {
  body.jumpBuffer = MOVE.jumpBuffer;
}

// Floor, ceiling and four walls of a room centered on the origin, as thick boxes so
// nothing can tunnel through them.
export function roomColliders(half, height, t = 1) {
  const o = half + t;
  return [
    { min: [-o, -t, -o], max: [o, 0, o] }, // floor
    { min: [-o, height, -o], max: [o, height + t, o] }, // ceiling
    { min: [-o, -t, -o], max: [-half, height + t, o] }, // west
    { min: [half, -t, -o], max: [o, height + t, o] }, // east
    { min: [-o, -t, -o], max: [o, height + t, -half] }, // north
    { min: [-o, -t, half], max: [o, height + t, o] }, // south
  ];
}

function bodyBox(pos, height) {
  const r = MOVE.radius;
  return { min: [pos[0] - r, pos[1], pos[2] - r], max: [pos[0] + r, pos[1] + height, pos[2] + r] };
}

function overlaps(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a.min[i] >= b.max[i] - EPS || a.max[i] <= b.min[i] + EPS) return false;
  }
  return true;
}

// How tall the body may be at its current spot before its head meets a collider.
export function headroomAt(body, colliders) {
  const r = MOVE.radius;
  const [x, y, z] = body.pos;
  let limit = Infinity;
  for (const c of colliders) {
    if (x - r >= c.max[0] - EPS || x + r <= c.min[0] + EPS) continue;
    if (z - r >= c.max[2] - EPS || z + r <= c.min[2] + EPS) continue;
    if (c.max[1] <= y + EPS) continue; // below the feet
    limit = Math.min(limit, c.min[1] - y);
  }
  return limit;
}

const blocked = (body, colliders) => colliders.some((c) => overlaps(bodyBox(body.pos, body.height), c));

// Move along one axis and push back out of anything hit. Returns the collider hit, if any.
// canStep: on the ground, so a low ledge in the way is stepped up onto instead.
function moveAxis(body, axis, d, colliders, canStep = false) {
  if (!d) return null;
  if (canStep && axis !== 1) {
    const before = [...body.pos];
    body.pos[axis] += d;
    const hits = colliders.filter((c) => overlaps(bodyBox(body.pos, body.height), c));
    if (!hits.length) return null;
    const top = Math.max(...hits.map((c) => c.max[1]));
    if (top - before[1] > EPS && top - before[1] <= MOVE.stepHeight + 1e-6) {
      body.pos[1] = top + EPS;
      if (!blocked(body, colliders)) return null; // stepped up
    }
    body.pos.splice(0, 3, ...before);
  }
  body.pos[axis] += d;
  const r = MOVE.radius;
  let hit = null;
  for (const c of colliders) {
    if (!overlaps(bodyBox(body.pos, body.height), c)) continue;
    hit = c;
    if (axis === 1) body.pos[1] = d > 0 ? c.min[1] - body.height : c.max[1];
    else body.pos[axis] = d > 0 ? c.min[axis] - r : c.max[axis] + r;
  }
  return hit;
}

// A floor that came up a little into your feet (it moved, or was measured again) lifts you back onto it.
// Left inside it, the first step against anything else would throw you out at the floor's far edge.
const SUNK = 0.12; // meters
function unsink(body, colliders) {
  const box = bodyBox(body.pos, body.height), y = body.pos[1];
  let top = y;
  for (const c of colliders) if (c.max[1] - y <= SUNK && c.max[1] > top && overlaps(box, c)) top = c.max[1];
  if (top === y) return;
  body.pos[1] = top;
  if (blocked(body, colliders.filter((c) => !overlaps(box, c)))) body.pos[1] = y; // (no headroom up there)
}

const approach = (from, to, rate, dt) => to + (from - to) * Math.exp(-rate * dt);

// input: { move: [x, z] world-space wish direction (length ≤ 1), sprint, crouch }
// or, where there's no gravity: { float: true, wish: [x, y, z] world-space (length ≤ 1), sprint }
// input.groundAt(x, z): the height of rolling ground (hills), if the map has any. You stand on it, follow
// it up and down as you walk, and still collide with every box on it.
export function stepBody(body, input, dt, colliders) {
  if (input.float) return floatBody(body, input, dt, colliders);
  const groundAt = input.groundAt;
  const events = [];
  const wasGrounded = body.grounded;

  // Pose: shrinking is always allowed; standing up only as far as the space above allows
  const wantCrouch = Boolean(input.crouch);
  const target = wantCrouch ? MOVE.crouchHeight : MOVE.standHeight;
  let next = approach(body.height, target, MOVE.crouchRate, dt);
  if (Math.abs(next - target) < 0.002) next = target;
  if (next > body.height) next = Math.max(body.height, Math.min(next, headroomAt(body, colliders)));
  body.height = next;
  body.crouched = wantCrouch || body.height < MOVE.standHeight - 0.05;

  // Horizontal speed
  let [mx, mz] = input.move ?? [0, 0];
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  const moving = len > 0.01;
  body.sprinting = Boolean(input.sprint) && !body.crouched && moving;
  const speed = MOVE.walkSpeed * (body.crouched ? MOVE.crouchMultiplier : body.sprinting ? MOVE.sprintMultiplier : 1);
  const accel = body.grounded ? MOVE.groundAccel : MOVE.airAccel;
  body.vel[0] = approach(body.vel[0], mx * speed, accel, dt);
  body.vel[2] = approach(body.vel[2], mz * speed, accel, dt);

  // Jump (buffered, with coyote time)
  if (body.jumpBuffer > 0 && (body.grounded || body.coyote > 0)) {
    body.vel[1] = MOVE.jumpSpeed;
    body.grounded = false;
    body.coyote = 0;
    body.jumpBuffer = 0;
    events.push({ type: 'jump' });
  }
  body.jumpBuffer = Math.max(0, body.jumpBuffer - dt);

  // Gravity: average of old and new velocity gives the exact arc for constant gravity
  const vy0 = body.vel[1];
  const vy1 = Math.max(-MOVE.maxFallSpeed, vy0 - MOVE.gravity * dt);
  body.vel[1] = vy1;
  const delta = [body.vel[0] * dt, ((vy0 + vy1) / 2) * dt, body.vel[2] * dt];

  unsink(body, colliders);
  // Collide in small substeps, one axis at a time
  const start = [...body.pos];
  const steps = Math.min(20, Math.max(1, Math.ceil(Math.max(...delta.map(Math.abs)) / MAX_SUBSTEP)));
  body.grounded = false;
  let impact = 0;
  let verticalStopped = false;
  let last = start;
  const canStep = wasGrounded && vy0 <= 0;
  for (let s = 0; s < steps; s++) {
    if (moveAxis(body, 0, delta[0] / steps, colliders, canStep)) body.vel[0] = 0;
    if (moveAxis(body, 2, delta[2] / steps, colliders, canStep)) body.vel[2] = 0;
    if (groundAt) { // walking up a slope, or coming down onto one
      const g = groundAt(body.pos[0], body.pos[2]);
      if (body.pos[1] < g) {
        const y = body.pos[1];
        body.pos[1] = g;
        if (blocked(body, colliders) && g - y > EPS) { // no headroom up there (under a deck): stay out
          body.pos.splice(0, 3, ...(s ? last : start));
          body.vel[0] = 0; body.vel[2] = 0;
        }
        if (body.vel[1] <= 0) { impact = Math.max(impact, -body.vel[1]); body.vel[1] = 0; body.grounded = true; verticalStopped = true; }
      }
      last = [...body.pos];
    }
    if (verticalStopped) continue;
    const dy = delta[1] / steps;
    if (moveAxis(body, 1, dy, colliders)) {
      if (dy < 0) { body.grounded = true; impact = -body.vel[1]; }
      body.vel[1] = 0;
      verticalStopped = true;
    }
    if (groundAt && dy <= 0) {
      const g = groundAt(body.pos[0], body.pos[2]);
      if (body.pos[1] <= g + EPS) { body.pos[1] = g; body.grounded = true; if (body.vel[1] < 0) impact = -body.vel[1]; body.vel[1] = 0; verticalStopped = true; }
    }
    if (groundAt) last = [...body.pos];
  }

  // Walking down stairs: stay on the ground rather than dropping off each step
  if (!body.grounded && canStep && moving) {
    const y = body.pos[1], g = groundAt ? groundAt(body.pos[0], body.pos[2]) : -Infinity;
    if (moveAxis(body, 1, -MOVE.stepHeight, colliders)) { body.pos[1] = Math.max(body.pos[1], g); body.grounded = true; body.vel[1] = 0; impact = 0; }
    else if (g > y - MOVE.stepHeight) { body.pos[1] = g; body.grounded = true; body.vel[1] = 0; impact = 0; }
    else body.pos[1] = y;
  }

  if (body.grounded) body.coyote = MOVE.coyoteTime;
  else body.coyote = Math.max(0, body.coyote - dt);

  if (body.grounded && !wasGrounded && impact >= MOVE.minLandSpeed) {
    events.push({ type: 'land', speed: +impact.toFixed(2) });
    body.stride = 0;
  }

  // Footsteps
  const traveled = Math.hypot(body.pos[0] - start[0], body.pos[2] - start[2]);
  if (body.grounded && moving && traveled > 1e-4) {
    const stride = body.crouched ? MOVE.strideCrouch : body.sprinting ? MOVE.strideSprint : MOVE.strideWalk;
    body.stride += traveled;
    if (body.stride >= stride) {
      body.stride %= stride;
      events.push({ type: 'step', sprinting: body.sprinting, crouching: body.crouched });
    }
  } else if (body.grounded && !moving) {
    body.stride = MOVE.strideWalk * 0.5; // first step comes soon after setting off
  }

  return events;
}

// Things that move on their own (a truck driving out, somebody pacing) can't be boxes in the way: they'd
// trap whoever they reach. Instead they shoulder you aside. movers: [{ x, z, r, y0?, y1? }], round and
// upright, y0 to y1 tall. Call it after stepBody; walls still stop you, so nobody is pushed through one.
export function nudge(body, movers, dt, colliders) {
  let any = false;
  for (const { x, z, r, y0 = 0, y1 = 1.8 } of movers) {
    if (body.pos[1] > y1 - 0.05 || body.pos[1] + body.height < y0) continue;
    const dx = body.pos[0] - x, dz = body.pos[2] - z, d = Math.hypot(dx, dz), gap = r + MOVE.radius * 0.9 - d;
    if (gap <= 0) continue;
    const step = Math.min(gap, 9 * dt); // quicker than a sprint, so you can't run through them
    const [ux, uz] = d > 1e-3 ? [dx / d, dz / d] : [1, 0];
    moveAxis(body, 0, ux * step, colliders);
    moveAxis(body, 2, uz * step, colliders);
    any = true;
  }
  return any;
}

// Weightless: no floor, no jump, no footsteps. The body stays upright and slides along what it hits.
function floatBody(body, { wish = [0, 0, 0], sprint }, dt, colliders) {
  body.height = Math.max(body.height, Math.min(MOVE.standHeight, headroomAt(body, colliders)));
  body.crouched = body.height < MOVE.standHeight - 0.05;
  body.grounded = false; body.coyote = 0; body.jumpBuffer = 0;
  const len = Math.hypot(...wish), k = len > 1 ? 1 / len : 1;
  body.sprinting = Boolean(sprint) && len > 0.01;
  const speed = body.sprinting ? MOVE.floatSprint : MOVE.floatSpeed;
  for (let i = 0; i < 3; i++) body.vel[i] = approach(body.vel[i], wish[i] * k * speed, MOVE.floatAccel, dt);
  const delta = body.vel.map((v) => v * dt);
  const steps = Math.min(20, Math.max(1, Math.ceil(Math.max(...delta.map(Math.abs)) / MAX_SUBSTEP)));
  let bumped = -1;
  for (let s = 0; s < steps; s++) for (const i of [0, 2, 1]) if (delta[i] && moveAxis(body, i, delta[i] / steps, colliders)) { body.vel[i] = 0; if (bumped < 0 || Math.abs(wish[i]) > Math.abs(wish[bumped])) bumped = i; delta[i] = 0; }
  if (bumped >= 0 && Math.abs(wish[bumped]) * k > 0.35) slipPast(body, bumped, Math.sign(wish[bumped]), speed * 0.6 * dt, dt, colliders);
  else if (body.slip && (body.slip.t += dt) > 0.4) body.slip = null;
  return [];
}

// Weightless and up against something slim (a truss bar, a door's edge): slide off to the nearer
// side of it instead of stopping dead. The side is kept until you're past, so it never dithers;
// a wall is too wide to slip past, and whatever else is in the way still stops you.
const SLIP = 1.05; // meters: the farthest you slide to get clear
function slipPast(body, axis, dir, step, dt, colliders) {
  const at = (a, da, b = 0, db = 0) => { const p = [...body.pos]; p[a] += da; p[b] += db; return bodyBox(p, body.height); };
  const box = at(axis, dir * 0.05), hits = colliders.filter((c) => overlaps(box, c));
  // the ways round one thing: [{ axis, s: which side, need: how far }]
  const round = (c) => {
    const out = [];
    for (const j of [0, 1, 2]) if (j !== axis) for (const s of [1, -1]) {
      const need = s > 0 ? c.max[j] - box.min[j] : box.max[j] - c.min[j];
      if (need <= SLIP) out.push({ axis: j, s, need });
    }
    return out;
  };
  // (only where it leads on: what's behind mustn't be a wall. Bars that cross are taken one by one)
  const ways = hits.flatMap(round).filter((w) => {
    const next = at(axis, dir * 0.5, w.axis, w.s * (w.need + 0.005));
    return colliders.every((c) => !overlaps(next, c) || round(c).length);
  });
  ways.sort((a, b) => a.need - b.need);
  const was = body.slip, kept = was && ways.find((w) => w.axis === was.axis && w.s === was.s);
  for (const w of kept ? [kept, ...ways.filter((x) => x !== kept)] : ways) {
    const from = body.pos[w.axis];
    moveAxis(body, w.axis, w.s * Math.min(step, w.need + 0.005), colliders);
    if (Math.abs(body.pos[w.axis] - from) > 1e-4) { body.slip = { axis: w.axis, s: w.s, t: 0 }; return; }
  }
}
