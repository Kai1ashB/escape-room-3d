// Pure helpers for voice chat: who calls whom, mic state, settings, speaking detection.
// No browser APIs here, so everything can be unit tested under node.

export const VOICE_MODES = ['ptt', 'open'];
export const SETTINGS_KEY = 'voice.settings';
export const MAX_VOLUME = 2;
const MAX_SAVED_VOLUMES = 50;

export const DEFAULT_SETTINGS = Object.freeze({
  mode: 'ptt', // 'ptt' (hold V) | 'open'
  micWanted: false, // the player turned their mic on (and it should come back on next time, if allowed)
  muted: false,
  deafened: false,
  volumes: {}, // player name -> 0..MAX_VOLUME (ids change every session, names don't)
});

// ---------- Call topology ----------
// Voice goes through the room's host: each guest has exactly one call, with the host, so
// guests never connect to (and never learn the IP address of) each other. The host's call to
// a guest carries VOICE_SLOTS audio channels; channel k carries the voice of the player whose
// `slot` is k (rooms.js gives every player one), never the guest's own voice.
export const VOICE_SLOTS = 10; // = MAX_PLAYERS

// Who the host forwards to guest `toId`, channel by channel: a player id or null.
// sending(id) says whether that player's voice is available (mic on, audio arriving).
export function relaySlots(players, toId, sending) {
  const slots = Array(VOICE_SLOTS).fill(null);
  for (const p of players ?? []) {
    if (p.id === toId || !Number.isInteger(p.slot) || p.slot < 0 || p.slot >= VOICE_SLOTS) continue;
    if (sending(p.id)) slots[p.slot] = p.id;
  }
  return slots;
}

// The audio channels of a call in m-line order (both ends agree on it): numbered mids
// sorted, or the transceivers' own order. Takes RTCRtpTransceiver-like objects.
export function voiceLines(transceivers) {
  const list = [...(transceivers ?? [])].filter((t) => !t.stopped);
  if (list.every((t) => /^\d+$/.test(t.mid ?? ''))) list.sort((a, b) => Number(a.mid) - Number(b.mid));
  return list;
}

// Older full-mesh helpers (one call per pair), kept for reference and tests.
// Exactly one media call per pair of players: the lower id calls the higher one.
export function isCaller(selfId, otherId) {
  return String(selfId) < String(otherId);
}

// Given everyone in the room, which players should I call, and which should call me?
export function planCalls(selfId, playerIds) {
  const call = [], expect = [];
  for (const id of new Set(playerIds)) {
    if (id === selfId || id == null) continue;
    (isCaller(selfId, id) ? call : expect).push(id);
  }
  return { call, expect };
}

// Difference between the peers we have and the peers we should have.
export function diffPeers(currentIds, wantedIds) {
  const have = new Set(currentIds), want = new Set(wantedIds);
  return {
    add: [...want].filter((id) => !have.has(id)),
    remove: [...have].filter((id) => !want.has(id)),
  };
}

// ---------- Mic state ----------
export function micStatus({ hasMic = false, pending = false, mode = 'ptt', muted = false, sourceMuted = false, pttHeld = false } = {}) {
  if (pending) return { state: 'pending', transmitting: false };
  if (!hasMic) return { state: 'off', transmitting: false };
  if (muted || sourceMuted) return { state: 'muted', transmitting: false };
  if (mode === 'open') return { state: 'open', transmitting: true };
  return pttHeld ? { state: 'live', transmitting: true } : { state: 'ptt', transmitting: false };
}

export const MIC_LABELS = {
  pending: 'Starting mic…',
  off: 'Mic off',
  muted: 'Mic muted',
  ptt: 'Push-to-talk · hold V',
  live: 'Transmitting',
  open: 'Open mic',
};

// What the rest of the room is told: "my mic is on" (acquired and not muted).
export function micOnSignal({ hasMic = false, muted = false, sourceMuted = false } = {}) {
  return Boolean(hasMic && !muted && !sourceMuted);
}

export function micErrorMessage(err) {
  const name = (err?.name !== 'Error' && err?.name) || err?.message || String(err ?? '');
  switch (name) {
    case 'insecure':
      return 'Voice chat needs a secure (https) page to use the microphone. You can still hear everyone.';
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return 'Microphone access was blocked. Allow it from the icon in the address bar, then turn the mic on again. You can still hear everyone.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return 'No microphone found. Plug one in and try again. You can still hear everyone.';
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return 'Your microphone is busy or unavailable (another app may be using it). You can still hear everyone.';
    case 'ended':
      return 'Your microphone was disconnected. Turn the mic on again to keep talking.';
    default:
      return `Couldn't start the microphone (${name || 'unknown error'}). You can still hear everyone.`;
  }
}

// ---------- Volume ----------
export function clampVolume(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(MAX_VOLUME, Math.max(0, n)) : 1;
}

export function volumeFor(settings, name) {
  return clampVolume(settings?.volumes?.[name] ?? 1);
}

// How much a slider position turns a voice up or down. Hearing is roughly logarithmic: plain doubling at
// the top (6 dB) is barely noticed on a quiet mic, so above 100% it climbs evenly to BOOST_DB (8 times).
// voice-output.js keeps the boosted voice from distorting.
export const BOOST_DB = 18;
export function volumeGain(volume) {
  const v = clampVolume(volume);
  return v <= 1 ? v * v : 10 ** (((v - 1) / (MAX_VOLUME - 1)) * BOOST_DB / 20);
}

export function effectiveGain({ volume = 1, deafened = false } = {}) {
  return deafened ? 0 : volumeGain(volume);
}

// ---------- Settings persistence ----------
export function sanitizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const volumes = {};
  if (s.volumes && typeof s.volumes === 'object') {
    for (const [name, v] of Object.entries(s.volumes).slice(-MAX_SAVED_VOLUMES)) {
      if (typeof name === 'string' && name && Number.isFinite(Number(v))) volumes[name.slice(0, 20)] = clampVolume(v);
    }
  }
  return {
    mode: VOICE_MODES.includes(s.mode) ? s.mode : DEFAULT_SETTINGS.mode,
    micWanted: s.micWanted === true,
    muted: s.muted === true,
    deafened: s.deafened === true,
    volumes,
  };
}

export function loadSettings(storage = globalThis.localStorage) {
  try {
    return sanitizeSettings(JSON.parse(storage?.getItem(SETTINGS_KEY) ?? 'null'));
  } catch {
    return sanitizeSettings(null);
  }
}

export function saveSettings(settings, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(settings)));
    return true;
  } catch {
    return false; // private mode / quota: settings just won't stick
  }
}

// ---------- Speaking detection ----------
// Root mean square of time-domain samples in -1..1 (AnalyserNode.getFloatTimeDomainData).
export function rmsLevel(samples) {
  if (!samples?.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

// Level threshold with hysteresis and a short hold, so the indicator doesn't flicker between words.
export function createSpeakingDetector({ on = 0.02, off = 0.012, holdMs = 300 } = {}) {
  let speaking = false;
  let lastLoud = -Infinity;
  return {
    update(level, now) {
      if (level >= (speaking ? off : on)) {
        lastLoud = now;
        speaking = true;
      } else if (speaking && now - lastLoud > holdMs) {
        speaking = false;
      }
      return speaking;
    },
    reset() {
      speaking = false;
      lastLoud = -Infinity;
    },
    get speaking() {
      return speaking;
    },
  };
}

// ---------- Room voice state ----------
// Applies a `{ t: 'voice', id, micOn }` message to a Map id -> micOn. Returns true if it changed.
export function applyVoiceMessage(map, msg) {
  if (!msg || msg.id == null) return false;
  const micOn = Boolean(msg.micOn);
  if (map.get(msg.id) === micOn) return false;
  map.set(msg.id, micOn);
  return true;
}

// Voice codec settings, written into each call's SDP (both ways). Opus as a clear mono voice:
// stereo off, about 32 kbit/s (well above what speech needs), in-band error correction so a lost
// packet is rebuilt instead of heard as a stutter, and DTX: silence sends almost nothing, so the
// host forwards next to nothing for an open mic that nobody is talking into.
export const OPUS_PARAMS = { stereo: '0', 'sprop-stereo': '0', useinbandfec: '1', usedtx: '1', maxaveragebitrate: '32000' };
export function tuneOpus(sdp) {
  if (typeof sdp !== 'string') return sdp;
  const pts = [...sdp.matchAll(/a=rtpmap:(\d+) opus\/48000/gi)].map((m) => m[1]);
  let out = sdp;
  for (const pt of pts) {
    const re = new RegExp(`a=fmtp:${pt} ([^\\r\\n]*)`);
    const found = out.match(re);
    const params = new Map((found?.[1] ?? '').split(';').map((kv) => kv.trim()).filter(Boolean).map((kv) => { const i = kv.indexOf('='); return i < 0 ? [kv, ''] : [kv.slice(0, i), kv.slice(i + 1)]; }));
    for (const [k, v] of Object.entries(OPUS_PARAMS)) params.set(k, v);
    const line = `a=fmtp:${pt} ${[...params].map(([k, v]) => (v === '' ? k : `${k}=${v}`)).join(';')}`;
    if (found) out = out.replace(re, line);
    else out = out.replace(new RegExp(`(a=rtpmap:${pt} opus/48000[^\\r\\n]*)(\\r?\\n)`, 'i'), `$1$2${line}$2`);
  }
  return out;
}
