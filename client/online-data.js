// Best times and accounts: the parts that are only sums and text (no network, no page), so
// they can be tested on their own.

// How a time reads: 4:05, 23:41, 1:02:03
export function timeText(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const two = (n) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

// The names of a team: "Ann", "Ann and Ben", "Ann, Ben and Cy"
export function namesText(names) {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

// Nobody finishes a map this fast (a twentieth of the time it's meant to take): anything quicker
// is somebody poking at the database, and is never shown.
export const fastest = (info) => Math.max(5000, Math.round((info.minutes ?? 0) * 60000 * 0.05));

export const MAX_MS = 24 * 60 * 60 * 1000;

// The time a finished game took, or null if it isn't one to keep
export function finishedIn(state, info) {
  if (!state?.startedAt || !state.escapedAt) return null;
  const ms = Math.round(state.escapedAt - state.startedAt);
  return ms >= fastest(info) && ms <= MAX_MS ? ms : null;
}

// Did this change of the room's state finish the game? (Joining after the end doesn't count.)
export const justFinished = (state, prev) => Boolean(state?.escapedAt && prev && !prev.escapedAt && (prev.game ?? 1) === (state.game ?? 1) && prev.map === state.map);

export const teamNames = (players) => players.map((p) => String(p.name ?? '').trim().slice(0, 20) || 'Player').slice(0, 10);

// Accounts have a username, not an email address. Neither it nor the password is ever sent:
// Firebase gets scrambles of both (accountKeys in secrets.js).
export const USERNAME = /^[A-Za-z0-9_-]{3,20}$/;
export const MIN_PASSWORD = 8;

// ---------- Firestore's way of writing values ----------
export const encodeTime = ({ ms, names, hard }) => ({
  ms: { integerValue: String(ms) },
  names: { arrayValue: { values: names.map((n) => ({ stringValue: n })) } },
  hard: { booleanValue: Boolean(hard) },
});
export function decodeTime(doc) {
  const f = doc?.fields;
  const ms = Number(f?.ms?.integerValue);
  const names = (f?.names?.arrayValue?.values ?? []).slice(0, 10).map((v) => String(v.stringValue ?? '').slice(0, 20)).filter(Boolean);
  return Number.isFinite(ms) && names.length ? { ms, names } : null;
}
// (what comes back is only ever used as plain text, or looked up among the maps that exist)
export const decodeDone = (doc) => Object.entries(doc?.fields?.done?.mapValue?.fields ?? {}).filter(([, v]) => v.booleanValue === true).map(([id]) => id);
// The path of one map in that list (its id has a hyphen, so it goes in backticks)
export const donePath = (id) => `done.\`${id}\``;

// Asks for a map's fastest time that isn't faster than anybody could be
export const timeQuery = (floor) => ({
  structuredQuery: {
    from: [{ collectionId: 'times' }],
    where: { fieldFilter: { field: { fieldPath: 'ms' }, op: 'GREATER_THAN_OR_EQUAL', value: { integerValue: String(floor) } } },
    orderBy: [{ field: { fieldPath: 'ms' }, direction: 'ASCENDING' }],
    limit: 1,
  },
});
