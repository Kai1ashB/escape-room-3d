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
// the curve comes after. The closest that mixing screen colors can do is a straight line, so it's the best line past three grays
// (BEHIND), from nearly black to nearly white in the light there. For a thing that's lit, what's behind stands in much the same
// light. Nothing says so for one with a color of its own: something that glows is mostly seen in the dark (DIM), a painted
// shadow or ink only shows where it's bright (BRIGHT). What only darkens can't take anything off a color, so its line starts at
// black. What only adds light (ADDS) does less to a light background: see addLight() below as well.
const DARK = 0.03, DIM = 0.25, BRIGHT = 0.7, BEHIND = [0.05, 0.25, 0.8];
const at = (i) => `vec3( light * ${BEHIND[i]} )`;
const SEEN_THROUGH = `
	#define SEEN( c ) linearToOutputTexel( vec4( toneMapping( c ), 1.0 ) ).rgb
	{
		float rest = 1.0 - saturate( gl_FragColor.a );
		vec3 lit = gl_FragColor.rgb * gl_FragColor.a;
		#ifdef ADDS
			vec3 dark = SEEN( vec3( ${DARK} ) );
			gl_FragColor = vec4( saturate( ( SEEN( lit + ${DARK} ) - dark ) / ( 1.0 - dark ) ), 1.0 );
		#else
			float light = mix( ${BRIGHT}, ${DIM}, saturate( 4.0 * max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) ) ) );
			#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) || defined( TOON )
				vec3 came = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
				float got = came.r + came.g + came.b, own = totalEmissiveRadiance.r + totalEmissiveRadiance.g + totalEmissiveRadiance.b;
				light = mix( light, clamp( got / max( 0.02, diffuseColor.r + diffuseColor.g + diffuseColor.b ), 0.09, 1.6 ), got / max( 0.0001, got + own ) );
			#endif
			vec3 back0 = SEEN( ${at(0)} ), back1 = SEEN( ${at(1)} ), back2 = SEEN( ${at(2)} );
			vec3 seen0 = SEEN( lit + rest * ${at(0)} ), seen1 = SEEN( lit + rest * ${at(1)} ), seen2 = SEEN( lit + rest * ${at(2)} );
			vec3 back = ( back0 + back1 + back2 ) / 3.0, seen = ( seen0 + seen1 + seen2 ) / 3.0, b0 = back0 - back, b1 = back1 - back, b2 = back2 - back;
			float kept = saturate( ( dot( b0, seen0 - seen ) + dot( b1, seen1 - seen ) + dot( b2, seen2 - seen ) ) / max( 0.00001, dot( b0, b0 ) + dot( b1, b1 ) + dot( b2, b2 ) ) );
			vec3 added = seen - kept * back;
			if ( added.r + added.g + added.b < 0.0 ) {
				kept = saturate( ( dot( back0, seen0 ) + dot( back1, seen1 ) + dot( back2, seen2 ) ) / max( 0.00001, dot( back0, back0 ) + dot( back1, back1 ) + dot( back2, back2 ) ) );
				added = seen - kept * back;
			}
			added = max( vec3( 0.0 ), added );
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
