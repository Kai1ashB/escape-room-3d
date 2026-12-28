// What's outside Red-Eye's windows: the storm at night, seen the right way from wherever you stand.
// The panes and the cockpit's windscreen share one material that works out, for each dot of glass,
// which way you're looking through it: cloud tops sliding past under the moon, thunderheads that light
// up from inside when lightning strikes, the wing with its lamps, rain on the glass. And on the way
// down to Kestrel: the cloud, then the runway's lights coming up.
import * as THREE from 'three';

export const SKY = {
  uTime: { value: 0 }, uFlash: { value: 0 }, uWhere: { value: 0 }, // where: the compass angle of the flash
  uLeak: { value: 1 }, uBank: { value: 0 }, uLand: { value: 0 }, uGone: { value: 0 }, // land: seconds since the approach was armed; gone: how far you've rolled
  uWind: { value: 1 }, uRun: { value: 0 }, // wind: 1 at full speed, 0 standing still; run: how far the rain has streamed over the glass
};

const VERT = `varying vec3 vAt; varying vec3 vFace;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; vFace = normal; gl_Position = projectionMatrix * viewMatrix * w; }`;

const FRAG = `precision highp float;
uniform float uTime, uFlash, uWhere, uLeak, uBank, uLand, uGone, uWind, uRun;
varying vec3 vAt; varying vec3 vFace;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
float turnTo(float a, float b) { return abs(mod(a - b + 3.14159, 6.28318) - 3.14159); }

vec3 storm(vec3 d) {
  float h = d.y, az = atan(d.x, -d.z), t = uTime;
  vec3 col = mix(vec3(0.030, 0.052, 0.115), vec3(0.006, 0.012, 0.034), smoothstep(-0.02, 0.55, h));
  // stars, then the moon and its ring
  vec2 g = vec2(az * 60.0, h * 60.0), c = floor(g); float s = hash(c);
  col += step(0.975, s) * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * smoothstep(0.1, 0.4, h) * vec3(0.7, 0.8, 1.0) * (0.6 + 0.4 * sin(t * 2.0 + s * 90.0));
  float moon = distance(d, normalize(vec3(-0.75, 0.42, -0.5)));
  col += smoothstep(0.075, 0.062, moon) * vec3(1.1, 1.1, 0.98) + exp(-moon * 5.0) * vec3(0.10, 0.13, 0.20);
  // the cloud tops below, sliding aft
  if (h < 0.03) {
    vec2 p = d.xz / max(0.035, 0.03 - h); p.y -= t * 0.55;
    float f = fbm(p * 0.42), puff = fbm(p * 1.1 + f * 2.0), cloud = smoothstep(0.28, 0.82, f * 0.62 + puff * 0.5);
    float lit = exp(-turnTo(az, uWhere) * turnTo(az, uWhere) * 1.6);
    vec3 low = mix(vec3(0.010, 0.018, 0.045), vec3(0.125, 0.175, 0.300), cloud * cloud);
    low += uFlash * (0.15 + 1.2 * lit) * (0.12 + cloud * cloud) * vec3(0.55, 0.62, 0.95);
    col = mix(col, mix(low, vec3(0.045, 0.070, 0.135), smoothstep(-0.16, 0.0, h)), smoothstep(0.03, -0.02, h));
  }
  // thunderheads along the horizon, lit from inside
  float top = fbm(vec2(az * 1.9 + 4.0, 1.0)) * 0.42 + fbm(vec2(az * 6.0, 7.0)) * 0.13 - 0.14;
  float body = smoothstep(0.035, -0.03, h - top) * smoothstep(-0.10, 0.02, h);
  float bulge = fbm(vec2(az * 7.0, h * 11.0 - t * 0.02));
  float a = turnTo(az, uWhere);
  vec3 tower = mix(vec3(0.016, 0.028, 0.066), vec3(0.085, 0.115, 0.205), bulge * smoothstep(-0.05, 0.3, h + bulge * 0.2));
  tower += uFlash * exp(-a * a * 3.0 - h * h * 9.0) * (0.25 + 1.3 * bulge) * vec3(0.95, 0.95, 1.35);
  col = mix(col, tower, body);
  // the bolt itself
  float bend = (fbm(vec2(h * 7.0, floor(t * 0.5) * 3.7)) - 0.47) * 0.34, bolt = smoothstep(0.012, 0.0, abs(az - uWhere - bend)) * step(h, top + 0.02) * step(-0.05, h);
  col += uFlash * uFlash * bolt * vec3(1.8, 1.9, 2.4);
  return col;
}
// The wing out there, its lamps, and what drips off it
vec3 beacons(vec3 col, vec3 eye, vec3 d, float side) {
  vec3 lamp = normalize(vec3(side * 28.2, 1.75, 11.5) - eye); float off = distance(d, lamp), beat = fract(uTime * 0.72);
  col += exp(-off * 60.0) * (side > 0.0 ? vec3(0.1, 1.3, 0.35) : vec3(1.5, 0.12, 0.08)) + exp(-off * 26.0) * smoothstep(0.05, 0.0, abs(beat - 0.5)) * vec3(1.6);
  return col;
}
vec3 wing(vec3 col, vec3 eye, vec3 d) {
  float side = sign(d.x); if (abs(eye.z) > 45.0) return col;
  float up = 0.1, fall = d.y - up * side * d.x; if (fall > -0.0005) return beacons(col, eye, d, side);
  float k = (-0.75 + up * (side * eye.x - 3.3) - eye.y) / fall;
  vec3 p = eye + d * k; float out_ = side * p.x - 3.3;
  if (k > 0.0 && out_ > -0.1) {
    float front = -4.6 + out_ * 0.62, back = 4.8 + out_ * 0.34, tip = smoothstep(25.0, 24.6, out_);
    float on = smoothstep(front - 0.05, front + 0.05, p.z) * smoothstep(back + 0.05, back - 0.05, p.z) * tip;
    float chord = (p.z - front) / max(0.1, back - front);
    float lines = smoothstep(0.03, 0.0, abs(fract(out_ / 3.1) - 0.5) * 3.1) * 0.5 + smoothstep(0.02, 0.0, abs(chord - 0.78)) + smoothstep(0.012, 0.0, abs(chord - 0.16));
    vec3 skin = mix(vec3(0.17, 0.20, 0.27), vec3(0.050, 0.064, 0.105), smoothstep(0.0, 0.3, chord)) * (1.0 - 0.5 * min(1.0, lines));
    skin += uFlash * vec3(0.55, 0.60, 0.78) * (0.55 + 0.45 * noise(p.xz * 0.6));
    col = mix(col, skin, on);
    // fuel, off the right wing's back edge between engines 3 and 4: only a flash shows it
    float mist = step(0.0, side) * smoothstep(1.4, 0.0, abs(out_ - 12.6 - (p.z - back) * 0.06)) * smoothstep(back - 0.2, back + 0.4, p.z) * exp(-max(0.0, p.z - back) * 0.16); // (far ahead of the wing it would grow past any number)
    col += uLeak * uFlash * mist * (0.4 + 0.9 * noise(vec2(p.x * 5.0, p.z * 1.3 - uTime * 30.0))) * vec3(0.75, 0.85, 1.0);
  }
  return beacons(col, eye, d, side);
}
// Down through the cloud, and Kestrel's runway out of the rain
vec3 approach(vec3 col, vec3 d) {
  float in_ = smoothstep(4.0, 8.0, uLand) * (1.0 - smoothstep(9.0, 11.0, uLand));
  float clear = smoothstep(9.0, 11.0, uLand);
  col = mix(col, mix(vec3(0.010, 0.016, 0.032), vec3(0.030, 0.044, 0.078), smoothstep(0.0, 0.25, d.y)), clear);
  if (clear > 0.0 && d.y < -0.004) {
    float high = mix(60.0, 3.4, smoothstep(9.0, 15.0, uLand)), k = high / -d.y;
    vec2 g = d.xz * k; float ahead = -g.y + uGone, soft = 0.10 + k * 0.0035;
    float strip = smoothstep(23.0, 21.0, abs(g.x)); col = mix(col, vec3(0.018, 0.020, 0.026) + strip * 0.012, clear * smoothstep(900.0, 60.0, k));
    float every = (fract(ahead / 30.0) - 0.5) * 30.0, edge = length(vec2(abs(g.x) - 22.5, every * 0.35));
    float mid = length(vec2(g.x, (fract(ahead / 15.0) - 0.5) * 15.0 * 0.35));
    vec3 lamps = exp(-edge * edge / (soft * soft * 7.0)) * vec3(1.9, 1.7, 1.2) + exp(-mid * mid / (soft * soft * 5.0)) * vec3(1.2, 1.3, 1.5);
    float gate = step(abs(g.x), 22.0) * smoothstep(1.6 + soft * 3.0, 0.0, abs(ahead - 640.0)) * smoothstep(0.35, 0.1, abs(fract(g.x / 3.0) - 0.5)); lamps += gate * vec3(0.1, 1.7, 0.5);
    col += lamps * clear * smoothstep(1500.0, 200.0, k);
    col += clear * strip * 0.16 * noise(vec2(g.x * 0.7, ahead * 0.06)) * vec3(0.5, 0.52, 0.6) * smoothstep(220.0, 10.0, k); // wet concrete
  }
  float fog = fbm(d.xy * 3.0 + vec2(0.0, uTime * 1.8));
  return mix(col, vec3(0.055, 0.070, 0.110) * (0.7 + fog) + uFlash * vec3(0.4, 0.45, 0.6), in_ * 0.96);
}
void main() {
  vec3 d = normalize(vAt - cameraPosition), e = d;
  float cb = cos(uBank), sb = sin(uBank); e.xy = vec2(d.x * cb - d.y * sb, d.x * sb + d.y * cb);
  vec3 col = storm(e);
  if (uLand > 4.0) col = approach(col, e);
  if (abs(vFace.x) > 0.6) col = wing(col, cameraPosition, d);
  // rain: along the side windows, and outward from the nose up the windscreen
  float t = uRun, wet, down = 0.0;
  if (abs(vFace.x) > 0.6) wet = noise(vec2(vAt.z * 5.0 - t * 9.0, vAt.y * 95.0)) * noise(vec2(vAt.z * 1.3 - t * 3.0, vAt.y * 31.0));
  else { vec2 q = vec2(vAt.x, vAt.y - 3.6); float r = length(q), a = atan(q.x, q.y); wet = noise(vec2(a * 46.0, r * 4.0 - t * 7.0)) * noise(vec2(a * 17.0, r * 1.7 - t * 3.0)); }
  if (uWind < 1.0) { // once the plane stands still, it just runs down
    float along = abs(vFace.x) > 0.6 ? vAt.z : vAt.x; along += 0.012 * sin(vAt.y * 9.0 + along * 21.0);
    down = noise(vec2(along * 64.0, vAt.y * 5.0 + uTime * 1.1)) * noise(vec2(along * 23.0, vAt.y * 1.6 + uTime * 0.45)); wet = mix(down, wet, uWind);
  }
  col += smoothstep(0.42, 0.75, wet) * (vec3(0.09, 0.12, 0.18) + uFlash * vec3(0.5, 0.55, 0.7));
  vec2 bead = (abs(vFace.x) > 0.6 ? vAt.zy : vAt.xy) * 46.0, cell = floor(bead); float b = hash(cell + 3.0);
  float drop = step(0.80, b) * smoothstep(0.30 * b, 0.12 * b, length(fract(bead) - 0.5 + (vec2(hash(cell), hash(cell + 9.0)) - 0.5) * 0.4));
  col += drop * (vec3(0.035, 0.050, 0.085) + uFlash * 0.35);
  // the cabin, faintly, in the glass
  col += pow(max(0.0, 1.0 - abs(dot(d, normalize(vFace)))), 3.0) * vec3(0.030, 0.036, 0.075);
  gl_FragColor = vec4(clamp(col, 0.0, 6.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

let shared = null;
export function skyMaterial() {
  shared ??= new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: SKY });
  return shared;
}
