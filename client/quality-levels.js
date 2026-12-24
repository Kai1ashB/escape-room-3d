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
