// One broken pixel mustn't flash over the whole screen. Where a surface is seen so flat that hardly a sliver of a pixel is
// left of it (the edge of a tree trunk, a rock on the horizon), three.js can end up dividing nothing by nothing to find out
// which way it faces, and that pixel comes out as no color at all. The glow pass, which spreads bright things around, then
// smears it over the whole picture: a white or black screen for as long as you look exactly that way. So here a direction
// that can't be told falls back to the plain one, and the glow takes in nothing that isn't a color.
import * as THREE from 'three';

const chunks = THREE.ShaderChunk;
function swap(name, from, to) {
  if (chunks[name].includes(to)) return;
  if (chunks[name].includes(from)) chunks[name] = chunks[name].replace(from, to);
  else console.warn(`Steady shaders: this version of three.js writes ${name} another way`);
}
// Facing the viewer, for want of anything better
const FACING = 'vec3( 0.0, 0.0, 1.0 )';

// Smooth shapes (the tip of a cone or a bowl's middle has no direction of its own) and flat-sided ones
swap('normal_fragment_begin', 'vec3 normal = normalize( vNormal );', `vec3 normal = vNormal;
	float normalSize = dot( normal, normal );
	normal = normalSize > 0.0 ? normal * inversesqrt( normalSize ) : ${FACING};`);
swap('normal_fragment_begin', 'vec3 normal = normalize( cross( fdx, fdy ) );', `vec3 normal = cross( fdx, fdy );
	float normalSize = dot( normal, normal );
	normal = normalSize > 0.0 ? normal * inversesqrt( normalSize ) : ${FACING};`);

// Bumpy ones (tree bark, knitted walls, thumbprints in clay): smooth where the bumps can't be told apart
for (const d of ['X', 'Y']) swap('bumpmap_pars_fragment', `vec3 vSigma${d} = normalize( dFd${d.toLowerCase()}( surf_pos.xyz ) );`, `vec3 vSigma${d} = dFd${d.toLowerCase()}( surf_pos.xyz );
		vSigma${d} *= inversesqrt( max( 1.0e-20, dot( vSigma${d}, vSigma${d} ) ) );`);
swap('bumpmap_pars_fragment', 'return normalize( abs( fDet ) * surf_norm - vGrad );', `vec3 bumped = abs( fDet ) * surf_norm - vGrad;
		float bumpedSize = dot( bumped, bumped );
		return bumpedSize > 0.0 ? bumped * inversesqrt( bumpedSize ) : surf_norm;`);
swap('normal_fragment_maps', 'normal = normalize( tbn * mapN );', `vec3 turned = tbn * mapN;
	float turnedSize = dot( turned, turned );
	if ( turnedSize > 0.0 ) normal = turned * inversesqrt( turnedSize );`);

// Colors painted onto the corners of a shape are blended for the middle of each pixel, also where the shape only covers a
// corner of that pixel. On a thin leaf or feather far away, that middle lies way outside the shape and the blend comes out as
// a color no paint has: white or black specks that sparkle as you move. "centroid" blends them for a place inside the shape
for (const name of ['color_pars_vertex', 'color_pars_fragment']) chunks[name] = chunks[name].replace(/(?<!centroid )varying (vec[34]) vColor;/g, 'centroid varying $1 vColor;');

// The first step of the glow pass picks out what's bright. Nothing in the game is anywhere near BROKEN times as bright as
// white paper, so such a pixel (and one that's no number) is left out
const BROKEN = 500, PICKED = 'vec4 texel = texture2D( tDiffuse, vUv );';
export function steadyGlow(bloom) {
  const mat = bloom.materialHighPassFilter;
  if (!mat.fragmentShader.includes(PICKED)) { console.warn('Steady shaders: this version of three.js picks out bright things another way'); return; }
  mat.fragmentShader = mat.fragmentShader.replace(PICKED, `${PICKED}
			float whole = texel.r + texel.g + texel.b;
			if ( isnan( whole ) || isinf( whole ) || whole > ${BROKEN.toFixed(1)} ) texel = vec4( 0.0 );`);
}
