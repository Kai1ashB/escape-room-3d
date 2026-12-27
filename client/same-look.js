// The same colors at every graphics quality. At full quality the whole picture goes through the glow pass, and the tone
// curve comes last, over everything at once. At the lower levels things are drawn straight to the screen, each with the
// curve already on it. three.js then adds the haze after the curve (so it came out paler and flatter), leaves screens and
// signs marked `toneMapped: false` without the curve (so they came out brighter), clears the picture to the bare
// background color, and mixes see-through things as screen colors instead of as light (so bright glass went gray). A player
// on a slower computer saw a different room, and everybody saw a flash whenever the quality went a step up or down. Here
// the haze goes on before the curve, the curve goes on everything, and see-through things make up for how they're mixed.
import * as THREE from 'three';

const chunks = THREE.ShaderChunk;
const MIX = 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );';
// How a see-through thing should look is known for any background: what's behind it and what it adds are summed as light, and
// the curve comes after. The closest that mixing screen colors can do is a straight line, so it goes past two backgrounds: right
// by a dark one (a small slip in color shows there: night sky behind blue glass went gray) and near a light one. What only adds
// light (ADDS) does less to a light background: see addLight() below as well.
const DARK = 0.03, LIGHT = 0.5;
const SEEN_THROUGH = `
	#define SEEN( c ) linearToOutputTexel( vec4( toneMapping( c ), 1.0 ) ).rgb
	{
		float rest = 1.0 - saturate( gl_FragColor.a );
		vec3 lit = gl_FragColor.rgb * gl_FragColor.a, dark = SEEN( vec3( ${DARK} ) );
		#ifdef ADDS
			gl_FragColor = vec4( saturate( ( SEEN( lit + ${DARK} ) - dark ) / ( 1.0 - dark ) ), 1.0 );
		#else
			vec3 light = SEEN( vec3( ${LIGHT} ) ), onDark = SEEN( lit + rest * ${DARK} ), onLight = SEEN( lit + rest * ${LIGHT} );
			vec3 slope = saturate( ( onLight - onDark ) / ( light - dark ) );
			float kept = 0.5 * ( min( slope.r, min( slope.g, slope.b ) ) + max( slope.r, max( slope.g, slope.b ) ) );
			vec3 added = max( vec3( 0.0 ), mix( onLight - kept * light, onDark - kept * dark, 0.85 ) );
			float cover = saturate( max( 1.0 - kept, max( added.r, max( added.g, added.b ) ) ) );
			gl_FragColor = vec4( added / max( cover, 0.001 ), cover );
		#endif
	}
	#define SCREEN_COLOR`;
if (!chunks.fog_fragment.includes('HAZED')) {
  if (chunks.fog_fragment.includes(MIX)) {
    const { fog_fragment: haze, tonemapping_fragment: curve, colorspace_fragment: toScreen } = chunks;
    // (drawing straight to the screen, three.js hands over the haze's color ready for the screen: back to linear first)
    chunks.tonemapping_fragment = `#ifdef TONE_MAPPING
${haze.replace(MIX, 'gl_FragColor.rgb = mix( gl_FragColor.rgb, sRGBTransferEOTF( vec4( fogColor, 1.0 ) ).rgb, fogFactor );')}
	#define HAZED
#endif
#if defined( TONE_MAPPING ) && ! defined( OPAQUE )
${SEEN_THROUGH}
#else
${curve}
#endif`;
    chunks.fog_fragment = `#ifndef HAZED
${haze}
#endif`;
    chunks.colorspace_fragment = `#ifndef SCREEN_COLOR
${toScreen}
#endif`;
  } else console.warn('Same look: this version of three.js mixes in haze another way');
}
Object.defineProperty(THREE.Material.prototype, 'toneMapped', { configurable: true, get: () => true, set() {} });
const kinds = new WeakMap(); // each material's blending
Object.defineProperty(THREE.Material.prototype, 'blending', {
  configurable: true, get() { return kinds.get(this) ?? THREE.NormalBlending; },
  set(kind) {
    kinds.set(this, kind);
    if (kind === THREE.AdditiveBlending) this.defines = { ...this.defines, ADDS: '' };
    else if (this.defines && 'ADDS' in this.defines) delete this.defines.ADDS;
  },
});
// While on, light that adds is mixed as 1 - (1 - a)(1 - b), which never goes past white
export function addLight(gl) {
  const { blendFunc, blendFuncSeparate } = gl; let on = false, asked = null;
  const set = () => blendFunc.call(gl, ...(on && asked[0] === gl.SRC_ALPHA && asked[1] === gl.ONE ? [gl.ONE_MINUS_DST_COLOR, gl.ONE] : asked));
  gl.blendFunc = (a, b) => { asked = [a, b]; set(); };
  gl.blendFuncSeparate = (...a) => { asked = null; blendFuncSeparate.apply(gl, a); };
  return (next) => { if (next !== on) { on = next; if (asked) set(); } };
}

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
