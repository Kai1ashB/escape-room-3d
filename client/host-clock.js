// The host's clock, as everybody else reads it: timers, trains, blinking lights and all that moves by itself
// go by it, so they stand the same on every screen. A guest asks the host what time it is every few seconds
// ({ t: 'clock' }): the quicker the answer came back, the closer it is, so the quickest one counts. Until the first
// answer, each state says what time it was when it was sent (it took a moment to get here, so that can only be late).
// The clock is followed gently, so nothing jumps.
const WAY_OFF = 1500; // ms: this far from what we thought, it isn't a slow message but another clock
const DRIFT = 0.0002; // ms of doubt an answer gains per ms it gets older (computers' clocks don't run quite alike)

export function createHostClock() {
  let aim = null, offset = 0, strays = 0; // how far the host's clock is ahead of ours, in ms: best guess, and what's shown
  let doubt = Infinity, asked = 0; // how far off the best answer can be, and when it came
  const jump = (to) => { aim = offset = to; strays = 0; };
  return {
    get offset() { return offset; },
    now: (local = Date.now()) => local + offset,
    // A state came in: hostTime is what it says, local is when it got here
    hear(hostTime, local = Date.now()) {
      if (!Number.isFinite(hostTime)) return;
      const off = hostTime - local;
      if (aim === null || off > aim + WAY_OFF || (off < aim - WAY_OFF && ++strays >= 3)) { doubt = Infinity; jump(off); return; }
      if (off < aim - WAY_OFF) return; // (one that got stuck on the way says nothing)
      strays = 0;
      if (off > aim) aim = off; // (it can't have come before it was sent)
    },
    // The host answered: sent is when we asked, hostTime what it said, local when the answer got here
    answer(sent, hostTime, local = Date.now()) {
      const took = local - sent;
      if (![sent, hostTime].every(Number.isFinite) || took < 0) return;
      const off = hostTime + took / 2 - local, now = took / 2, was = doubt + (local - asked) * DRIFT;
      if (aim !== null && doubt < Infinity && Math.abs(off - aim) > WAY_OFF + now) { doubt = now; asked = local; jump(off); return; } // (somebody set a clock)
      if (now > was) return;
      const first = doubt === Infinity;
      doubt = now; asked = local;
      if (first || aim === null) jump(off); else aim = off;
    },
    tick(dt) { if (aim !== null) offset += (aim - offset) * Math.min(1, dt * 3); },
    reset() { aim = null; offset = 0; strays = 0; doubt = Infinity; asked = 0; },
  };
}
// When a guest asks, in ms after coming in, and then every so often
const ASK_AT = [0, 200, 500, 1000, 2000, 4000];
const ASK_EVERY = 6000;
export const askAfter = (n) => (n < ASK_AT.length ? ASK_AT[n] - (ASK_AT[n - 1] ?? 0) : ASK_EVERY);

// Seconds since the room's game was set up, for whatever moves by itself on a map. Runs along with the frames and
// is eased toward the host's clock.
export function createMapTime() {
  let t = 0;
  return {
    get t() { return t; },
    tick(dt, wanted) {
      t += dt;
      if (!Number.isFinite(wanted)) return t;
      const off = wanted - t;
      t += Math.abs(off) > 0.5 ? off : off * Math.min(1, dt * 2);
      return t;
    },
  };
}
