// The steps Graphics: Auto goes down when a computer can't keep 60 frames a second, best first.
// A slightly lower resolution is harder to notice than the glow going out, so that comes first
// (twice on a sharp screen, which has dots to spare). Then the glow goes, then more resolution,
// and last the shadows are only drawn once a second.
export function qualityLevels(maxRatio) {
  const sharp = maxRatio >= 1.5, eased = maxRatio * (sharp ? 0.7 : 0.85);
  return [
    { bloom: true, ratio: maxRatio, shadows: true },
    { bloom: true, ratio: maxRatio * 0.85, shadows: true },
    { bloom: true, ratio: eased, shadows: true },
    { bloom: false, ratio: eased, shadows: true },
    { bloom: false, ratio: Math.min(eased, 1), shadows: true },
    { bloom: false, ratio: Math.min(eased, 1), shadows: 'static' },
    { bloom: false, ratio: Math.min(eased, 0.75), shadows: 'static' },
  ].filter((l, i, all) => i === 0 || JSON.stringify(l) !== JSON.stringify(all[i - 1]));
}

// The next level down (by 1) or up (by -1) that changes anything in the look being shown (the
// pixel look, say, always runs at one resolution). matters(level) says what a level changes there.
export function stepFrom(levels, at, by, matters) {
  let to = at;
  while (levels[to + by]) { to += by; if (matters(levels[to]) !== matters(levels[at])) return to; }
  return to;
}

// When to try the level above again: 15 seconds after stepping down, and twice as long after every try that
// turns out too much, right away or within the next minute (a computer that can just about manage it in the
// quiet corners of a map would hop up and down all game). A minute without trouble, and it's back to 15.
const FIRST = 15, LONGEST = 240, TRUSTED = 60;
export function createRetry() {
  let probing = false, after = FIRST, wait = 0, trial = null; // trial: seconds since the last try went well
  return {
    get probing() { return probing; },
    // seconds at a lower level went by: true when it's time to try the one above
    due(dt) { if (probing || (wait += dt) <= after) return false; probing = true; wait = 0; return true; },
    slow() { if (probing || trial !== null) after = Math.min(after * 2, LONGEST); probing = false; trial = null; wait = 0; },
    fine(seconds) { if (probing) { probing = false; trial = 0; } else if (trial !== null && (trial += seconds) >= TRUSTED) { trial = null; after = FIRST; } },
    reset() { probing = false; after = FIRST; wait = 0; trial = null; },
  };
}
