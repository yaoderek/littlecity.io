// (Look 12) A whirlpool as the Empire's shaders draw it. Owner: Look. A real hole: the sea's flat sheet is open over it (WHIRL_HOLE),
// and in it stands a funnel of its own (pattern 44, a mesh of src/life/lights/sea/hostile/whirlpool), its water drawn here in
// the game's pen (WHIRL_WATER). What lies on the sea (a wake, a ring) lies on the funnel's wall (WHIRL_VERTEX).
//
// Every line runs down one path of the water: an angle that winds in evenly as the middle nears. Along it things go by the
// time the water takes to come there, so a stroke of foam runs in faster the nearer the throat, by itself.
//
// uWhirl: x, z its middle, its reach (0: none near), and 1. Behind one test of it nothing here costs a thing.

import { WHIRL, WHIRL_EVEN } from '../whirl';
import { PAGE_SEA } from './page-ground-marks';

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : n.toFixed(5));

export const WHIRL_SHARED = /* glsl */ `
#if defined(SEA_DEPTH) || defined(SEA_FLOAT)
uniform vec4 uWhirl;
// How far the water stands under the sea's level (../whirl.ts whirlDrop, the same sum).
float whirlDrop(vec2 xz){
  if (uWhirl.z <= 0.0) return 0.0;
  float s = 1.0 - length(xz - uWhirl.xy) / uWhirl.z, q = 1.0 + s / ${f(WHIRL.out - 1)};
  if (q <= 0.0) return 0.0;
  return -uWhirl.z * (s >= 0.0 ? ${f(WHIRL.dip)} + ${f(WHIRL_EVEN)} * s + ${f(WHIRL.wall)} * s * s : ${f(WHIRL.dip)} * q * q);
}
#endif
`;

/** The page's open water near one (./page-ground.ts openWater): deeper and darker the nearer the rim, as it bends down to it. */
export const WHIRL_SEA = /* glsl */ `
uniform vec4 uWhirl;
vec3 whirlSea(vec3 c, vec2 xz){
  if (uWhirl.z <= 0.0) return c;
  float k = 1.0 - smoothstep(0.92, ${f(WHIRL.out + 0.15)}, length(xz - uWhirl.xy) / uWhirl.z);
  return c * mix(vec3(1.0), vec3(0.4, 0.66, 0.82), k * k);
}`;

/** The movers' vertex stage: what lies at the sea's level lies on the wall. (A ship leans on it by her own reckoning: she stands lower already.) */
export const WHIRL_VERTEX = /* glsl */ `
#ifdef SEA_FLOAT
  if (uWhirl.z > 0.0 && s > 0 && abs(pat - 44.0) > 0.5 && abs(vOrigin.y - uSeaY) < 0.25) {
    float sunk = whirlDrop(vOrigin.xz);
    if (sunk < -0.3 && vOrigin.y - uSeaY > sunk * 0.5) p.y += whirlDrop(p.xz);
  }
#endif
`;

/** The sea's own sheet, open over it. (From above only the town's dress that may leave points out wears this: index.ts.) */
export const WHIRL_HOLE = /* glsl */ `
#if defined(SEA_DEPTH) && (defined(PERSP) || defined(BARE))
  if (uWhirl.z > 0.0 && vPat > 10.5 && vPat < 11.5) {
    vec2 hole = vW.xz - uWhirl.xy;
    if (dot(hole, hole) < uWhirl.z * uWhirl.z * ${f((WHIRL.out - 0.012) ** 2)} && abs(vW.y - uSeaY) < 0.1) discard;
  }
#endif
`;

/**
 * The funnel's water (pattern 44, the movers' material). Its colour tells what it is there (0 to 1): r how torn the lip is at
 * this angle, g the hollow under it, b how far up it. Where it is still the sea (outside the rim, and over it wherever the
 * water pours, down to the first strands of the wall) it is marked for the page to shade as the sea it is: there is no line
 * where one ends and the other begins, only the water's own strokes.
 */
export const WHIRL_WATER = /* glsl */ `
#ifdef SEA_FLOAT
// Strokes of one size, n of them round: x how much of one is here, y the pen's line down its lower side. psi: which path of the
// water; run: how long it has been on it; g: how fast psi goes by a pixel; most: the widest, of its room.
vec2 whirlStrokes(float psi, float run, float g, float n, float seed, float len, float bare, float most, float pen){
  float q = psi * n / 6.2831853, id = mod(floor(q), n), wide = g * n / 6.2831853;
  float h = h1(vec2(id, seed)), h2 = h1(vec2(id + 0.5, seed + 3.0));
  float fine = 1.0 - smoothstep(0.3, 0.75, wide);
  if (fine <= 0.0) return vec2(0.0);
  float along = run * len + h * 37.0;
  float body = smoothstep(bare, bare + 0.34, n2(vec2(along, h2 * 91.0)));
  if (body <= 0.0) return vec2(0.0);
  float at = fract(q) - 0.5 - (h - 0.5) * 0.3 - 0.1 * sin(along * 2.1 + h2 * 6.0);
  float w = most * body * (0.45 + 0.55 * h2);
  float soft = max(wide * 0.7, 1e-4);
  float in_ = (1.0 - smoothstep(w - soft, w + soft, abs(at))) * min(1.0, w / soft);
  float line = max(pen, wide * 0.8);
  float ink = (1.0 - smoothstep(line * 0.5, line * 0.5 + soft, abs(at - w - line * 0.5))) * smoothstep(0.0, 0.35, body);
  return vec2(in_, ink * (1.0 - in_)) * fine;
}
// The water at vW. lit: its light by the hour that is its own (the foam a little, the throat a cold glow); under 0, the sea's.
vec3 whirlWater(vec3 n, vec3 part, out float lit){
  vec2 v = vW.xz - uWhirl.xy;
  float d = max(length(v), 1e-3), r = uWhirl.z, e = d / r, s = 1.0 - e, off = clamp(-s / ${f(WHIRL.out - 1)}, 0.0, 1.0);
  vec2 R = v / d, T = vec2(-R.y, R.x);
  float psi = atan(v.y, v.x) - ${f(WHIRL.wind)} * log(e);
  float run = e * e * r / ${f(2 * WHIRL.pace)} + uTime;
  vec2 way = (T - ${f(WHIRL.wind)} * R) / d;
  float g = abs(dot(way, dFdx(vW.xz))) + abs(dot(way, dFdy(vW.xz)));
  float down = max(fwidth(s), 1e-4), tone = toneOf(n);
  vec3 night = vec3(0.004, 0.012, 0.035);
  // The foam: one stroke from far outside to the throat, outside fewer and thinner the further off.
  vec2 foam = whirlStrokes(psi, run, g, 21.0, 37.0, 0.42, 0.38 + 0.36 * off, 0.26 * (1.0 - 0.65 * off), 0.05);
  vec2 thin = FINE > 0.5 ? whirlStrokes(psi, run, g, 47.0, 53.0, 0.6, 0.36 + 0.4 * off, 0.2 * (1.0 - 0.5 * off), 0.0) : vec2(0.0);
  float laid = max(foam.x, thin.x * 0.9);
  // The lip where it is torn: white where it breaks over, its back the sea heaved up; white water running down from it in tongues.
  float torn = part.r, up = part.b, hollow = step(0.5, part.g);
  vec2 curl = torn > 0.0 ? whirlStrokes(psi, run * 1.2, g, 38.0, 29.0, 0.7, 0.34, 0.34, 0.05) : vec2(0.0);
  float breaks = torn > 0.0 ? smoothstep(-down, down, (up - 0.62 + 0.3 * curl.x + 0.35 * foam.x) * 0.05) * (1.0 - hollow) : 0.0;
  if (s < 0.0) {
    float white = max(breaks, laid);
    lit = white < 0.5 ? -1.0 : 0.42 * uGlow;
    return uFoam * mix(1.0, 0.86, breaks * curl.x) * mix(0.8, 1.0, tone);
  }
  vec2 bands = whirlStrokes(psi, run, g, 9.0, 11.0, 0.16, 0.22, 0.44, 0.02);
  vec2 pales = whirlStrokes(psi, run, g, 13.0, 23.0, 0.24, 0.42, 0.3, 0.025);
  vec2 inks = FINE > 0.5 ? whirlStrokes(psi, run, g, 34.0, 71.0, 0.5, 0.4, 0.11, 0.0) : vec2(0.0);
  // Over the rim it is the sea still, down to where the wall's own strands begin, each at its own depth.
  float pours = 0.025 + 0.05 * (0.5 + 0.5 * sin(psi * 4.0 + 1.0)) + 0.07 * (1.0 - bands.x) + 0.03 * inks.x;
  float tongue = torn * (0.03 + 0.05 * foam.x + 0.05 * thin.x + 0.035 * bands.x);
  if (s < pours && s > tongue && hollow < 0.5 && breaks < 0.5 && max(laid, pales.x * step(0.03, s)) < 0.5) {
    lit = -1.0;
    return uSea;
  }
  // The wall in flat steps, each a deeper blue than the one over it, their edges wandering with the water.
  float st = s + (n2(vec2(run * 0.7, 3.0)) - 0.5) * 0.02 + 0.03 * sin(psi * 2.0) + 0.018 * sin(psi * 5.0 + 1.0);
  vec3 deep = uSeaDeep * vec3(0.42, 0.62, 0.86);
  vec3 c = uSeaDeep * vec3(0.62, 0.8, 0.92);
  c = mix(c, deep, smoothstep(0.15 - down, 0.15 + down, st));
  c = mix(c, deep * vec3(0.42, 0.5, 0.62), smoothstep(0.33 - down, 0.33 + down, st));
  c = mix(c, deep * vec3(0.16, 0.2, 0.32), smoothstep(0.52 - down, 0.52 + down, st));
  float far = smoothstep(0.22, 0.72, s);
  vec3 teal = mix(vec3(0.03, 0.36, 0.45), vec3(0.008, 0.09, 0.16), far), pale = mix(vec3(0.33, 0.72, 0.62), vec3(0.03, 0.24, 0.31), far);
  c = mix(c, teal, bands.x);
  c = mix(c, pale, pales.x * 0.95);
  c *= mix(0.8, 1.0, tone);
  vec3 white = mix(uFoam, vec3(0.2, 0.55, 0.62), smoothstep(0.35, 0.8, s));
  c = mix(c, night, max(max(bands.y * 0.5, pales.y * 0.6), max(foam.y, inks.x * 0.85)) * 0.88);
  c = mix(c, white, laid);
  float lip = torn > 0.0 ? max(breaks, 1.0 - smoothstep(tongue - down, tongue + down, s)) : 0.0;
  if (lip > 0.0) {
    c = mix(c, mix(uFoam, vec3(0.3, 0.68, 0.72), curl.x * 0.7) * mix(0.8, 1.0, tone), lip);
    laid = max(laid, lip);
  }
  // (The hollow under a crest: one flat shade.)
  if (hollow > 0.5) { c = vec3(0.045, 0.3, 0.41); laid = 0.0; }
  // Down the throat, nothing.
  float gone = smoothstep(0.48, 0.76, s);
  c = mix(c, night, gone * (1.0 - 0.3 * laid * (1.0 - smoothstep(0.7, 0.86, s))));
  float cold = smoothstep(0.5, 0.9, s) * uGlow;
  c = mix(c, vec3(0.03, 0.5, 0.62) * (0.5 + 0.7 * laid) * (1.0 - 0.6 * smoothstep(0.9, 1.0, s)), cold * 0.85);
  lit = max(laid * 0.42 * uGlow, cold * 0.9);
  return c;
}
// Pattern 44, whole: what it leaves for the page.
void whirlOut(vec3 n, out vec4 colour, out vec4 id){
  float lit;
  vec3 c = whirlWater(n, toSrgb(vCol), lit);
  id = vec4(normalize(vVN).xy * 0.5 + 0.5, vId);
  if (lit < 0.0) {
    colour = vec4(0.0, 0.0, 0.0, ${PAGE_SEA}.0 / 255.0);
    return;
  }
  // (By night what lies at the sea's level is lit by the moon on the page; a crest over it takes as much here.)
  lit = max(lit, uGlow * 0.85 * smoothstep(0.1, 0.35, vW.y - uSeaY) * step(0.3, lit));
  // (Never less than a tenth its own light: so the page knows it from the open sea, whose ink it shares.)
  colour = vec4(toSrgb(c * uSeaKeep), max(lit, 0.11));
}
#endif
`;
