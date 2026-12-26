// The timing of an intro clip: which shot and which line are on at a moment. Pure (no DOM, no
// Three.js), so it can be tested on its own; intro.js draws it.
//
// A clip is { seconds, title: { at, seconds, text, sub }, shots, lines }:
//   shots  [{ seconds, from, to }]: one after the other, filling the clip. from and to are
//          { at: [x, y, z], look: [x, y, z], fov }; to: 'you' glides into your own eyes. from may be a
//          function of the player, for teams that start in different places.
//   lines  [{ at, seconds, text, who, chips, cue }]: the captions. text may be a function of the player
//          (what you see depends on where you start). who: somebody speaking. chips: [{ text, color }],
//          shown one by one. cue: a name the map's intro.cue(name) hears when the line comes on.
// storyboard() below makes one from a list of shots that each carry their own caption.
export const DIP = 0.35; // seconds of fading to black on each side of a cut
export const WORDS_A_SECOND = 3.4; // nobody should have to read faster than this

// How long a clip may be, in seconds: short enough to sit through again with a new team. The hardest
// maps (difficulty 9 and up) get a little more.
export const LONGEST = (difficulty) => (difficulty >= 9 ? 35 : 30);

// A clip written shot by shot, each with the caption that goes with it, so the two never drift apart:
//   storyboard({ title: { text, sub }, shots: [{ seconds, from, to, say, who, chips, cue, wait }], ...rest })
// say is the caption's text; wait: seconds into the shot before it comes on. The title stands over the
// first shot, above its caption.
export function storyboard({ title, shots, ...rest }) {
  const round = (v) => Math.round(v * 100) / 100, lines = [];
  let start = 0;
  for (const { seconds, say, who, chips, cue, wait } of shots) {
    const late = wait ?? (start ? 0.3 : 1.2);
    if (say) lines.push({ at: round(start + late), seconds: round(seconds - late - 0.2), text: say, who, chips, cue });
    start = round(start + seconds);
  }
  return { ...rest, title: { at: 0.5, seconds: round(shots[0].seconds - 0.9), ...title }, shots, lines, seconds: start };
}

export const clipLength = (clip) => clip.shots.reduce((sum, s) => sum + s.seconds, 0);

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const ease = (k) => k * k * (3 - 2 * k);
// Mostly steady, with a soft start and stop
const drift = (k) => 0.6 * k + 0.4 * ease(k);

// Where the camera is t seconds in: { at, look, fov, you }. you (0..1): how far it has gone toward
// your own eyes. still: no camera moves (for people who asked for less motion), only cuts. player: who's
// watching.
export function shotAt(clip, t, still = false, player = null) {
  let start = 0, i = 0;
  while (i < clip.shots.length - 1 && t >= start + clip.shots[i].seconds) start += clip.shots[i++].seconds;
  const { seconds, to } = clip.shots[i], from = typeof clip.shots[i].from === 'function' ? clip.shots[i].from(player) : clip.shots[i].from;
  const k = Math.max(0, Math.min(1, (t - start) / seconds));
  const pose = (at, look, fov, you) => ({ index: i, at, look, fov: fov ?? 70, you });
  if (to === 'you') return pose(from.at, from.look, from.fov, still ? (k < 0.5 ? 0 : 1) : ease(k));
  const m = still ? 0.5 : drift(k);
  return pose(mix(from.at, to.at, m), mix(from.look, to.look, m), (from.fov ?? 70) + ((to.fov ?? from.fov ?? 70) - (from.fov ?? 70)) * m, 0);
}

// How dark the picture is (0..1): it dips to black between shots, and opens and closes that way
export function darkAt(clip, t) {
  let cut = 0, dark = Math.max(0, 1 - t / (DIP * 3));
  for (const { seconds } of clip.shots.slice(0, -1)) dark = Math.max(dark, 1 - Math.abs(t - (cut += seconds)) / DIP);
  return Math.min(1, dark);
}

export const lineAt = (clip, t) => clip.lines.findIndex((l) => t >= l.at && t < l.at + l.seconds);
export const titleOn = (clip, t) => t >= clip.title.at && t < clip.title.at + clip.title.seconds;
