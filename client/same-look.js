// The same colors at every graphics quality. At full quality the whole picture goes through the glow pass, and the tone
// curve comes last, over everything at once. At the lower levels things are drawn straight to the screen, each with the
// curve already on it. three.js then adds the haze after the curve (so it came out paler and flatter), leaves screens and
// signs marked `toneMapped: false` without the curve (so they came out brighter), and clears the picture to the bare
// background color. A player on a slower computer saw a different room, and everybody saw a flash whenever the quality
// went a step up or down. Here the haze goes on before the curve and the curve goes on everything, at every level.
import * as THREE from 'three';

const chunks = THREE.ShaderChunk;
const MIX = 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );';
if (!chunks.fog_fragment.includes('HAZED')) {
  if (chunks.fog_fragment.includes(MIX)) {
    const haze = chunks.fog_fragment;
    // (drawing straight to the screen, three.js hands over the haze's color ready for the screen: back to linear first)
    chunks.tonemapping_fragment = `#ifdef TONE_MAPPING
${haze.replace(MIX, 'gl_FragColor.rgb = mix( gl_FragColor.rgb, sRGBTransferEOTF( vec4( fogColor, 1.0 ) ).rgb, fogFactor );')}
	#define HAZED
#endif
${chunks.tonemapping_fragment}`;
    chunks.fog_fragment = `#ifndef HAZED
${haze}
#endif`;
  } else console.warn('Same look: this version of three.js mixes in haze another way');
}
Object.defineProperty(THREE.Material.prototype, 'toneMapped', { configurable: true, get: () => true, set() {} });

// What the tone curve makes of a color (the same sums as on the graphics card), for the background a picture starts from
const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
const clamp = (v) => Math.min(1, Math.max(0, v));
export function curved(color, mapping, exposure = 1, to = new THREE.Color()) {
  if (mapping === THREE.ACESFilmicToneMapping) {
    const [r, g, b] = [color.r, color.g, color.b].map((v) => (v * exposure) / 0.6);
    const x = fit(0.59719 * r + 0.35458 * g + 0.04823 * b), y = fit(0.076 * r + 0.90834 * g + 0.01566 * b), z = fit(0.0284 * r + 0.13383 * g + 0.83777 * b);
    to.r = clamp(1.60475 * x - 0.53108 * y - 0.07367 * z); to.g = clamp(-0.10208 * x + 1.10813 * y - 0.00605 * z); to.b = clamp(-0.00327 * x - 0.07276 * y + 1.07602 * z);
    return to;
  }
  if (mapping === THREE.NeutralToneMapping) {
    const c = [color.r, color.g, color.b].map((v) => v * exposure), low = Math.min(...c), off = low < 0.08 ? low - 6.25 * low * low : 0.04;
    const d = c.map((v) => v - off), peak = Math.max(...d), start = 0.76, room = 1 - start;
    if (peak >= start) { const top = 1 - (room * room) / (peak + room - start), g = 1 - 1 / (0.15 * (peak - top) + 1); d.forEach((v, i) => { d[i] = ((v * top) / peak) * (1 - g) + top * g; }); }
    [to.r, to.g, to.b] = d; return to;
  }
  return to.copy(color);
}
