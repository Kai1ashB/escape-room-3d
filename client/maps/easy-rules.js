// The small rules the beginner maps share (Sign Here, Olive Has the Keys, Next Stop, Sunrise). Pure: no DOM, no Three.js.
export const fail = (reason, extra) => ({ ok: false, reason, ...extra });
export const near = (pos, at, reach = 3.2) => Boolean(pos) && Math.hypot(pos[0] - at[0], pos[2] - at[2]) <= reach;
export const whole = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : -1);
export const pickOf = (list, rand) => list[Math.floor(rand() * list.length)];
export function shuffled(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// The same, but never in the order it came in
export function mixedUp(list, rand) {
  const a = shuffled(list, rand);
  return a.some((v, i) => v !== list[i]) ? a : [...a.slice(1), a[0]];
}

// Reading a note (everybody has it in the notebook from then on) and asking for a hint work the same on every map.
// Returns the answer, or null if the action is something else. open(p): the puzzles that can be hinted at now.
export function common(p, pos, action, payload, { notes, open }) {
  if (action === 'read') {
    const k = typeof payload.note === 'string' && Object.hasOwn(notes, payload.note) ? payload.note : null;
    if (!k) return fail('bad');
    if (!near(pos, notes[k].at, 3.4)) return fail('too-far');
    if (p.read[k]) return { ok: true };
    p.read[k] = true;
    return { ok: true, fresh: true };
  }
  if (action === 'hint') {
    const k = open(p).includes(payload.puzzle) ? payload.puzzle : null;
    if (!k || (p.hints[k] ?? 0) >= 3) return fail('no-hint');
    p.hints[k] = (p.hints[k] ?? 0) + 1;
    p.hintCount++;
    return { ok: true, puzzle: k, level: p.hints[k] };
  }
  return null;
}
export const slip = (p, what) => { p.slips[what] = (p.slips[what] ?? 0) + 1; };
