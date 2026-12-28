// (Look 12) A whirlpool as the Empire's shaders draw it. Owner: Look. A real hole: the sea's flat sheet is open over it (WHIRL_HOLE),
// and in it stands a funnel of its own (pattern 44, a mesh of src/life/lights/sea/hostile/whirlpool), its water drawn here in
// the game's pen (WHIRL_WATER). What lies on the sea (a wake, a ring) lies on the funnel's wall (WHIRL_VERTEX).
//
// Every line runs down one path of the water: an angle that winds in evenly as the middle nears. Along it things go by the
// time the water takes to come there, so a stroke of foam runs in faster the nearer the throat, by itself.
//
// uWhirl: x, z its middle, its reach (0: none near), and 1. Behind one test of it nothing here costs a thing.

import { WHIRL } from '../whirl';

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

export const WHIRL_SHARED = /* glsl */ `
#if defined(SEA_DEPTH) || defined(SEA_FLOAT)
uniform vec4 uWhirl;
// How far the water stands under the sea's level (../whirl.ts whirlDrop, the same sum).
float whirlDrop(vec2 xz){
  if (uWhirl.z <= 0.0) return 0.0;
  float s = 1.0 - length(xz - uWhirl.xy) / uWhirl.z;
  return s <= 0.0 ? 0.0 : -uWhirl.z * ${f(WHIRL.deep)} * s * (${f(WHIRL.even)} + ${f(1 - WHIRL.even)} * s * s);
}
#endif
`;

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
    if (dot(hole, hole) < uWhirl.z * uWhirl.z && abs(vW.y - uSeaY) < 0.1) discard;
  }
#endif
`;

/** The funnel's water (pattern 44, the movers' material). vEdge: 0 its wall, 1 to 2 up its torn lip, 3 the flecks on the sea outside. */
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
// The water at vW. lit: its light by the hour that is its own (the foam a little, the throat a cold glow).
vec3 whirlWater(vec3 n, float kind, out float lit){
  vec2 v = vW.xz - uWhirl.xy;
  float d = max(length(v), 1e-3), r = uWhirl.z, e = d / r, s = clamp(1.0 - e, 0.0, 1.0);
  vec2 R = v / d, T = vec2(-R.y, R.x);
  float psi = atan(v.y, v.x) - ${f(WHIRL.wind)} * log(e);
  float run = e * e * r / ${f(2 * WHIRL.pace)} + uTime;
  vec2 way = (T - ${f(WHIRL.wind)} * R) / d;
  float g = abs(dot(way, dFdx(vW.xz))) + abs(dot(way, dFdy(vW.xz)));
  float down = max(fwidth(s), 1e-4);
  vec2 bands = whirlStrokes(psi, run, g, 9.0, 11.0, 0.16, 0.22, 0.44, 0.02);
  vec2 pales = whirlStrokes(psi, run, g, 13.0, 23.0, 0.24, 0.42, 0.3, 0.025);
  vec2 foam = whirlStrokes(psi, run, g, 21.0, 37.0, 0.42, 0.38, 0.26, 0.05);
  vec2 thin = whirlStrokes(psi, run, g, 47.0, 53.0, 0.6, 0.36, 0.2, 0.0);
  vec2 inks = whirlStrokes(psi, run, g, 34.0, 71.0, 0.5, 0.4, 0.11, 0.0);
  // The wall in flat steps, each a deeper blue than the one over it, their edges wandering with the water.
  float waver = (n2(vec2(psi * 0.0 + run * 0.7, 3.0)) - 0.5) * 0.02 + 0.03 * sin(psi * 2.0) + 0.018 * sin(psi * 5.0 + 1.0);
  float st = s + waver;
  vec3 deep = uSeaDeep * vec3(0.42, 0.62, 0.86), night = vec3(0.004, 0.012, 0.035);
  vec3 c = uSeaDeep * vec3(0.8, 0.95, 1.0);
  c = mix(c, deep, smoothstep(0.15 - down, 0.15 + down, st));
  c = mix(c, deep * vec3(0.42, 0.5, 0.62), smoothstep(0.33 - down, 0.33 + down, st));
  c = mix(c, deep * vec3(0.16, 0.2, 0.32), smoothstep(0.52 - down, 0.52 + down, st));
  float far = smoothstep(0.22, 0.72, s);
  vec3 teal = mix(vec3(0.03, 0.36, 0.45), vec3(0.008, 0.09, 0.16), far), pale = mix(vec3(0.33, 0.72, 0.62), vec3(0.03, 0.24, 0.31), far);
  c = mix(c, teal, bands.x);
  c = mix(c, pale, pales.x * 0.95);
  c *= mix(0.8, 1.0, toneOf(n));
  vec3 white = mix(uFoam, vec3(0.2, 0.55, 0.62), smoothstep(0.35, 0.8, s));
  float ink = max(max(bands.y * 0.5, pales.y * 0.6), max(foam.y, inks.x * 0.85));
  c = mix(c, night, ink * 0.88);
  float laid = max(foam.x, thin.x * 0.9);
  // The torn lip: white water, its foot running down the wall in tongues between the strokes.
  float tongue = 0.03 + 0.05 * foam.x + 0.05 * thin.x + 0.035 * bands.x;
  float lip = 1.0 - smoothstep(tongue - down, tongue + down, s);
  float lipInk = (1.0 - smoothstep(0.004, 0.004 + down * 1.5, abs(s - tongue - 0.004)));
  c = mix(c, night, lipInk * 0.7);
  c = mix(c, white, laid);
  if (lip > 0.0) {
    // (Its back, from the sea outside, is the sea's own water heaved up, white only where it breaks; its crest is all white.)
    vec2 torn = whirlStrokes(psi, run * 1.4, g, 64.0, 17.0, 0.9, 0.3, 0.4, 0.0), curl = whirlStrokes(psi, run * 1.2, g, 38.0, 29.0, 0.7, 0.34, 0.34, 0.05);
    float up = kind + 0.4 * curl.x + 0.25 * torn.x, upW = max(fwidth(kind), 0.02);
    float high = smoothstep(1.55 - upW, 1.55 + upW, up), under = 1.0 - smoothstep(-0.1, 0.3, n.y), back = step(0.99, e) * (1.0 - high);
    vec3 churn = mix(uFoam, vec3(0.3, 0.68, 0.72), curl.x * 0.85);
    churn = mix(churn, mix(vec3(0.05, 0.38, 0.5), uFoam, max(torn.x, foam.x)), back);
    churn = mix(churn, night, 0.75 * max(curl.y, torn.y * 0.6) * (1.0 - 0.8 * under));
    churn = mix(churn, mix(vec3(0.05, 0.36, 0.47), vec3(0.3, 0.68, 0.72), foam.x), under);   // (its hollow, in its own shade)
    c = mix(c, churn * mix(0.7, 1.0, toneOf(n)) * mix(vec3(1.0), vec3(0.56, 0.58, 0.92), uGlow), lip);
    laid = max(laid, lip);
  }
  // Down the throat, nothing.
  float gone = smoothstep(0.48, 0.76, s);
  c = mix(c, night, gone * (1.0 - 0.3 * laid * (1.0 - smoothstep(0.7, 0.86, s))));
  float cold = smoothstep(0.5, 0.9, s) * uGlow;
  c = mix(c, vec3(0.03, 0.5, 0.62) * (0.5 + 0.7 * laid) * (1.0 - 0.6 * smoothstep(0.9, 1.0, s)), cold * 0.85);
  lit = max(laid * 0.42 * uGlow, cold * 0.9);
  lit = max(lit, lip * 0.72 * uGlow);
  if (kind > 2.5) {
    // Outside the rim: the sea drawn toward it in flecks, fewer the further off.
    float off = clamp((e - 1.0) / 0.16, 0.0, 1.0);
    vec2 out_ = whirlStrokes(psi, run, g, 40.0, 91.0, 0.5, 0.3 + 0.35 * off, 0.34 * (1.0 - 0.6 * off), 0.0);
    if (out_.x < 0.5) discard;
    c = uFoam;
    lit = 0.3 * uGlow;
  }
  return c;
}
#endif
`;
