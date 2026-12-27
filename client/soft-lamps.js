// Lamps that people can walk right up to. A point of light gets endlessly bright up close: it burns a white
// patch into the wall behind it, and into the hair of whoever walks past. A soft lamp lights like a globe:
// from 3 m away it's exactly as bright as before, up close it levels off.
//   soft(light)      a globe about as wide as a doorway: lamps on walls and in small rooms
//   soft(light, 2)   twice that, for the strong ones that light a hall from just over people's heads
// How soft a lamp is travels to the graphics card in its decay, in tens (decay 1.4 becomes 11.4 or 21.4),
// so every other light works just as it always has.
import * as THREE from 'three';

const FALLOFF = 'float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );';
const SOFT = `float softness = floor( decayExponent / 10.0 );
	float globe = softness > 0.5 ? 0.4 + 0.9 * softness : 0.0;
	float reach = globe > 0.0 ? sqrt( ( lightDistance * lightDistance + globe * globe ) / ( 1.0 + globe * globe / 9.0 ) ) : lightDistance;
	float distanceFalloff = 1.0 / max( pow( reach, decayExponent - 10.0 * softness ), 0.01 );`;

if (THREE.ShaderChunk.lights_pars_begin.includes(FALLOFF)) {
  THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace(FALLOFF, SOFT);
} else if (!THREE.ShaderChunk.lights_pars_begin.includes(SOFT)) console.warn('Soft lamps: this version of three.js counts light another way');

// A lamp mirrored in something shiny (a brass rail, a glass lid, a polished counter seen from low down) can come out dozens of
// times brighter than white paper right under it: a burning patch that glows all over the screen. Up to CALM a reflection is
// just as bright as before; from there it levels off below MOST, which still looks like a lamp shining on it.
const CALM = 0.6, MOST = 1.2, CALMED = `
{
	float shine = max( reflectedLight.directSpecular.r, max( reflectedLight.directSpecular.g, reflectedLight.directSpecular.b ) );
	if ( shine > ${CALM.toFixed(2)} ) reflectedLight.directSpecular *= ( ${MOST.toFixed(2)} - ${(MOST - CALM).toFixed(2)} * exp( ( ${CALM.toFixed(2)} - shine ) / ${(MOST - CALM).toFixed(2)} ) ) / shine;
}
`;
if (!THREE.ShaderChunk.lights_fragment_end.includes('float shine')) THREE.ShaderChunk.lights_fragment_end += CALMED;
export const calmed = (shine) => (shine > CALM ? MOST - (MOST - CALM) * Math.exp((CALM - shine) / (MOST - CALM)) : shine); // (the same sum, for tests)

export function soft(light, size = 1) {
  light.decay = (light.decay % 10) + 10 * size;
  return light;
}

// How much of the light arrives at a distance (for tests and tools: the same sum as on the graphics card)
export function falloff(distance, decay) {
  const size = Math.floor(decay / 10), globe = size ? 0.4 + 0.9 * size : 0;
  const reach = globe ? Math.sqrt((distance * distance + globe * globe) / (1 + (globe * globe) / 9)) : distance;
  return 1 / Math.max(Math.pow(reach, decay - 10 * size), 0.01);
}
