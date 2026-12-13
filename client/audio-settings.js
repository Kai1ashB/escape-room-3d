// Volume settings for the audio buses, saved in localStorage. No Web Audio here, so it can
// be unit tested on its own. Volumes are slider positions from 0 to 1; volumeToGain() turns
// them into gain values on a curve that sounds even across the slider.

export const BUS_NAMES = Object.freeze(['master', 'sfx', 'music', 'voice']);
export const DEFAULT_VOLUMES = Object.freeze({ master: 0.8, sfx: 1, music: 0.6, voice: 1 });
export const VOLUME_STORAGE_KEY = 'audio.volumes';

// A number in [0, 1], or `fallback` for anything that isn't a number.
export function clampVolume(value, fallback = 1) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(1, Math.max(0, n));
}

// Saved volumes merged over the defaults. Never throws (storage may be missing, full,
// blocked by privacy settings, or hold junk from an older version).
export function loadVolumes(storage) {
  const volumes = { ...DEFAULT_VOLUMES };
  try {
    const raw = storage?.getItem(VOLUME_STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (saved && typeof saved === 'object') {
      for (const bus of BUS_NAMES) volumes[bus] = clampVolume(saved[bus], volumes[bus]);
    }
  } catch {
    // keep the defaults
  }
  return volumes;
}

// Returns true if the volumes were saved.
export function saveVolumes(storage, volumes) {
  try {
    if (!storage) return false;
    const data = {};
    for (const bus of BUS_NAMES) data[bus] = clampVolume(volumes?.[bus], DEFAULT_VOLUMES[bus]);
    storage.setItem(VOLUME_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// Loudness is roughly logarithmic, so a squared curve makes the middle of the slider
// sound like "half as loud" rather than "almost as loud".
export function volumeToGain(volume) {
  const v = clampVolume(volume, 0);
  return v * v;
}

export function formatPercent(volume) {
  return `${Math.round(clampVolume(volume, 0) * 100)}%`;
}
