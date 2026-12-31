// (Look 11) A sea with depth. Owner: Look. The Empire's page only (PAGE_LOOK with LIGHT_MIST): the Free game never compiles it.
//
// Laid over the water once the page is graded, on what carries the sea's own ink: rings, shots, wakes and pins lie on it
// untouched and stand out of it. The water stays the flat sheet it is; all its form is worked out here.
//
// Two seas in one, by the eye. From above (the town, the heights over it) form is large soft patches of depth and wind, broken,
// of several sizes, none lying the way another does: a swell drawn there read as the ribs of corduroy, so there is none in that
// shader at all. At an eye (the helm) long swells roll past the boat, each with a lit and a shaded side and lifted by its height
// (the look down the pixel's ray meets the crest before the trough behind it); farther off they give way to the patches.
//
// By dusk and by night the page's grade is not used on it: night's multiplies everything by an indigo and lifts it by a plum,
// which made the sea purple. The water has its own teal and ink instead, by how light the drawing is there.
//
// Worked out a pixel of a big screen at a time it cost 3.8 ms a frame. It is all soft, so SEA_FIELDS works it out once a block of
// the page (the mist's own small pass, ../mist-blocks.ts: the upper half of its two pictures, for the page may read no more),
// and SEA_LOOK, a pixel at a time, mixes the colours and cuts the edges: of light and shade, of a crest, of a glint.

const SHARED = /* glsl */ `
// uSeaLook: x 1: all of it, 0: the colour, the patches and the swells (../levels.ts: sea); y: how far it is night (0 to 1)
float seaEven(){ return smoothstep(0.1, 0.8, (uTint.r - uTint.b) * 3.2) * (1.0 - uSeaLook.y); }
float seaShoal(vec2 p){ return smoothstep(uSeaBands.y, uSeaBand6, uSeaDepth.y > 0.5 ? texture(tSeaDepth, p * uSeaDepth.x).r : 0.3); }
vec3 seaShine(float dusk){ return mix(mix(vec3(1.0, 0.98, 0.90), vec3(1.0, 0.76, 0.42), dusk), vec3(0.80, 0.90, 1.0), uSeaLook.y); }
`;

/** Once a block: what the page lays between its blocks. */
export const SEA_FIELDS = /* glsl */ `
uniform vec2 uSeaLook;    // (the page's has it from ./page-ground.ts)
${SHARED}
#ifdef PERSP
// The swells run with the light, the sun's and the moon's (they stand nearly across the sky from each other): run across it,
// neither side of a swell was lit.
const vec2 SWELL = vec2(-0.62, 0.785), SECOND = vec2(-0.97, 0.243);
// A set of swells along d, k radians a column: its height (about -0.7 to 1, times its strength) and its slope. Broad in the
// trough, sharper at the crest, as a sea's are; the crests bend. strong: how much of it is here (groupOf).
float swellAt(vec2 p, vec2 d, float k, float pace, float bend, float wander, float seed, float strong, inout vec2 slope){
  vec3 w = n2g(p * bend + seed);
  float ph = dot(p, d) * k - uTime * pace + wander * w.x, s = sin(ph);
  slope += (d + wander * bend / k * w.yz) * strong * cos(ph) * 1.15 / (1.7 - s);
  return strong * (1.57 / (1.7 - s) - 1.24);
}
// How strong a set is at p: by dusk and night they run on, stronger here and weaker there. In full day the light shows each of them
// plainly, and that was stripes from edge to edge: so then (day 1) they come in short groups, \`size\` the least of one along
// its way and along its crest (1 / columns), with calm water between.
float groupOf(vec2 p, vec2 d, float bend, float seed, vec2 size, float day){
  float on = day < 1.0 ? 0.5 + 0.5 * smoothstep(0.28, 0.64, n2(p * bend * 0.55 + seed + 7.0)) : 0.0;
  if (day <= 0.0) return on;
  return mix(on, smoothstep(0.50, 0.78, n2(vec2(dot(p, d), dot(p, vec2(-d.y, d.x))) * size + seed * 3.0)), day);
}
#endif

// What lays its light on the water: a lamp, a lit window, a lighthouse. Not a coin or a token on its way to the count (./surface.ts
// gives those an odd glow), nor the white sparks on the sea itself.
bool lampLit(vec4 c){ return c.a > 0.1 && c.b < 0.86 * c.r && mod(floor(c.a * 255.0 + 0.5), 2.0) < 0.5; }
float farOff(ivec2 px){
  float d = texelFetch(tDepth, px, 0).x;
#ifdef PERSP
  return linZ(d);
#else
  return uNear + d * uDepthRange;
#endif
}
// Whether there is water here to lay anything on (a block and a half each way, for the page reads between blocks).
bool waterBy(){
  vec2 size = vec2(textureSize(tDepth, 0)), o = vec2(1.5 * uBlockPx, 0.0);
  float sea = dot(vW - uEye, uForward);
  ivec2 at = ivec2(vUv * size);
  return max(farOff(at), max(farOff(at + ivec2(o.x)), farOff(at - ivec2(o.x)))) > sea - 0.35;
}
// What stands over the water, seen in it from P along R: its colour (rgb) and how much (a); \`lamps\`: the light it gives.
vec4 mirrored(vec3 P, vec3 R, out float lamps){
  lamps = 0.0;
  vec4 hit = vec4(0.0);
  float s = 0.4;
  bool dark = uGlow > 0.02;
  int most = dark ? 6 : 5;          // (by night as far up as a lighthouse's lamp)
  vec2 size = vec2(textureSize(tColor, 0));
  float side = 1.3 * uBlockPx;
  for (int i = 0; i < most; i++) {
    vec3 q = P + R * s - uEye;
    float z = dot(q, uForward);
    vec2 at = vec2(dot(q, uRight) / dot(uRight, uRight), dot(q, uUp) / dot(uUp, uUp));
#ifdef PERSP
    at /= z;
#endif
    if (at.y > 0.99 || abs(at.x) > 0.995) break;
    ivec2 px = ivec2((at * 0.5 + 0.5) * size);
    vec4 c = texelFetch(tColor, px, 0);
    float reach = 0.6 + s * 0.6;
    // (Marked ground, open water with it, has next to no alpha and no colour of its own: it is not a thing standing there, and
    // most of what is looked at is that. Only for the rest is it asked how far off it is.)
    if (hit.a < 0.95 && (c.a > 3.5 / 255.0 || c.r + c.g + c.b > 0.0)) {
      float behind = z - farOff(px);
      // (Laid by how squarely the look meets it, the next step's over it: all or nothing, each block flickered between a hit and
      // a miss as she sailed. Derek, 2026-12-30: "water shadow recalculation flickers while sailing".)
      float by = smoothstep(0.0, 0.3 * reach, behind) * (1.0 - smoothstep(0.55 * reach, 1.15 * reach, behind)) * (1.0 - smoothstep(3.0, 11.0, s)) * (1.0 - hit.a);
      hit += vec4(c.rgb * by, by);
    }
    // A light is drawn out down the water toward her, in broken bars: near its place in the mirror is near enough. Looked for to
    // one side as well, the left and the right by turns: a lamp is a few pixels wide, and its light a dash, not a dot.
    if (dark) for (int k = 0; k < 2; k++) {
      ivec2 to = ivec2(px.x + (k == 0 ? 0 : (i & 1) == 0 ? int(side) : -int(side)), px.y);
      vec4 l = k == 0 ? c : texelFetch(tColor, to, 0);
      if (!lampLit(l)) continue;
      float behind = z - farOff(to);
      if (behind > -1.0 - s && behind < 2.0 * reach) lamps = max(lamps, smoothstep(0.1, 0.8, l.a) * (k == 0 ? 1.0 : 0.8) * (1.0 - 0.75 * smoothstep(1.0, 28.0, s)));
    }
    s *= dark ? 2.05 : 1.8;
  }
  return vec4(hit.rgb / max(hit.a, 1e-3), hit.a);
}

/**
 * form: how far the water here leans to the light (x), the patch it lies in, pale -0.5 to deep 0.5, or over a shoal the net of light
 * on its bottom (y), how far over a crest's dab of light it is (z), and over a glint's (w). laid: what lies over its colour, the sky
 * and the things mirrored in it, and how much of the water they hide.
 */
void seaFields(vec3 ray, out vec4 form, out vec4 laid){
  form = vec4(0.0, 0.0, -1.0, -1.0);
  laid = vec4(0.0);
#ifdef PERSP
  if (ray.y > -1e-3 * length(ray)) return;
  groundUnder(uEye, ray, uSeaY);
#else
  vec2 ndcL = vUv * 2.0 - 1.0;
  groundUnder(uEye + uRight * ndcL.x + uUp * ndcL.y, ray, uSeaY);
#endif
  gJx *= uBlockPx;
  gJy *= uBlockPx;
  float night = uSeaLook.y, dusk = seaEven();
  bool all_ = uSeaLook.x > 0.5;
  vec2 p = vW.xz;

  // The light: the sun of the sky she sees, or the moon; over the town the drawing's own.
#ifdef PERSP
  vec2 way = night > 0.5 ? normalize(uMoon.xz) : uSkyOn > 0.5 ? vec2(sin(uSunAz), cos(uSunAz)) : normalize(uLight.xz);
#else
  vec2 way = normalize(uLight.xz);
#endif

  // ── the patches: depth and wind, each size turned its own way and all of them bent out of true by a slower one
  vec2 bent = p + 26.0 * (vec2(n2(p * 0.017 + 4.0), n2(p * 0.017 + 71.0)) - 0.5);
  float big = n2(mat2(0.94, 0.34, -0.34, 0.94) * bent * 0.021 + 13.0), mid = n2(mat2(0.42, -0.91, 0.91, 0.42) * bent * 0.055 + vec2(uTime * 0.008, 29.0));
  float small = n2(mat2(0.77, 0.64, -0.64, 0.77) * p * 0.15 + vec2(-uTime * 0.02, 53.0));
  float deep = 0.50 * big + 0.32 * mid + 0.18 * small;
  float patch_ = 0.6 * smoothstep(0.28, 0.72, deep) + 0.4 * smoothstep(0.47, 0.545, deep) - 0.5;   // (a wash with an edge here and there)
#ifdef PERSP
  float wind = smoothstep(0.50, 0.72, mid);
#else
  float wind = smoothstep(0.50, 0.72, 0.6 * mid + 0.4 * n2(mat2(0.17, 0.98, -0.98, 0.17) * bent * 0.034 + vec2(uTime * 0.015, 90.0)));
#endif

  // ── form
  vec2 wave = vec2(0.0), chop = vec2(0.0);
#ifdef PERSP
  float away = length(ray) * (uSeaY - uEye.y) / ray.y;
  // (Swells live near the eye. Far off, and from high up, they would lie in lines.)
  float near1 = (1.0 - smoothstep(45.0, 150.0, away)) * (1.0 - uFlat), near2 = (1.0 - smoothstep(22.0, 70.0, away)) * (1.0 - uFlat);
  // (Look 12) Round a whirlpool the water bends down to its rim: no swell crosses that.
  if (uWhirl.z > 0.0) {
    float calm = smoothstep(1.15, 2.1, length(p - uWhirl.xy) / uWhirl.z);
    near1 *= calm;
    near2 *= calm;
  }
  if (near1 > 0.0) {
    // Where the pixel's ray meets the swell itself: a crest stands before the water behind it.
    vec2 none = vec2(0.0), back = ray.xz / min(ray.y, -0.22 * length(ray));
    float day = 1.0 - smoothstep(0.0, 0.6, max(dusk, night));
    float g1 = groupOf(p, SWELL, 0.041, 3.0, vec2(0.070, 0.060), day), g2 = near2 > 0.0 ? groupOf(p, SECOND, 0.083, 19.0, vec2(0.100, 0.125), day) : 0.0;
    vec2 q = p;
    if (g1 > 0.0) q += back * swellAt(p, SWELL, 0.36, 0.80, 0.041, 5.0, 3.0, g1, none) * 0.85 * near1;
    vec3 hand = n2g(q * 0.9 + 5.0);
    q += vec2(hand.x - 0.5, hand.y * 0.3) * 0.7;   // (a hand's edge, not a ruler's)
    vec2 s1 = vec2(0.0), s2 = vec2(0.0);
    float high = g1 > 0.0 ? swellAt(q, SWELL, 0.36, 0.80, 0.041, 5.0, 3.0, g1, s1) * near1 : 0.0;
    if (g2 > 0.0) high += 0.35 * swellAt(q, SECOND, 0.83, 1.25, 0.083, 2.6, 19.0, g2, s2) * near2;
    wave = s1 * 0.62 * near1 + s2 * mix(0.30, 0.50, day) * near2;   // (the shorter ones by day more their own)
    // The light caught along the top of a swell, in dabs that ride with it.
    if (high * near1 > 0.3) {
    vec2 r = p - SWELL * uTime * 2.2;
    vec2 rs = vec2(dot(r, SWELL) * 2.6, dot(r, vec2(-SWELL.y, SWELL.x)) * 0.9);
    float dab = 0.65 * n2(rs + 37.0) + 0.35 * n2(rs * 2.3 + 11.0);
    // (Here and there along it, never the whole length of one.)
    form.z = (high * near1 - 0.86) * 0.6 - 1.1 * (0.60 - dab) - 0.6 * smoothstep(0.62, 0.40, n2(rs * vec2(0.10, 0.22) + 71.0)) - 0.35 * (1.0 - smoothstep(20.0, 42.0, away));   // (nor hard by the eye, where a dab is a sheet)
    }
  }
#endif
  // (The fine ripples: only in the light's road and out where things are mirrored, not under the eye, where they said little.)
  float road = 0.0, ripple = 1.0;
#ifdef PERSP
  vec3 v = normalize(ray);
  float low = clamp(1.0 + v.y, 0.0, 1.0);    // 1 looking level over the water
  float off = acos(clamp(dot(normalize(v.xz), way), -1.0, 1.0));
  float wide = mix(0.42, 0.15, smoothstep(0.35, 0.97, low));
  road = exp(-off * off / (wide * wide)) * smoothstep(0.42, 0.62, low);   // (it ends short of her, where the gun's ring lies)
  ripple = max(smoothstep(0.0, 0.1, road), smoothstep(0.28, 0.45, low));
#endif
  if (all_ && ripple > 0.0) {
    vec2 cp = vec2(dot(p, vec2(0.8, 0.6)) * 1.9, dot(p, vec2(-0.6, 0.8)) * 0.95);
    float fine = 1.0 - smoothstep(0.7, 1.8, max(span(vec2(1.52, 1.14)), span(vec2(-0.57, 0.76))));
    if (fine > 0.0) {
      vec2 a = n2g(cp + uTime * vec2(-0.42, 0.11)).yz + n2g(cp * 1.7 + 31.0 + uTime * vec2(0.35, 0.23)).yz * 0.7;
      chop = (a.x * vec2(0.8, 0.6) + a.y * 0.6 * vec2(-0.6, 0.8)) * fine * ripple * (0.55 + 0.45 * wind);
    }
  }
  float toSun = -dot(wave + chop * 0.2, way);            // above 0: this face looks toward the light
  form.x = toSun;

  // ── over the shoals the bottom shows: dark weed on it, and the light the ripples gather, in a slow net
  float shoal = seaShoal(p), seen = shoal * clamp((PX - 7.0) / 12.0, 0.0, 1.0);
  float net = 0.0;
  if (all_ && seen > 0.02) {
    vec2 b = p + wave * 0.35;
    float line = abs(n2(b * 1.05 + vec2(uTime * 0.13, 0.0)) - n2(mat2(0.6, 0.8, -0.8, 0.6) * b * 1.2 + vec2(8.0, -uTime * 0.11)));
    net = (0.5 * (1.0 - smoothstep(0.0, 0.10, line)) - 0.4 * smoothstep(0.60, 0.72, n2(b * 0.62 + 61.0))) * seen;
  }
  form.y = mix(patch_, net, shoal);

  // ── light on it: the sky in the faces that lean away, the road, the glints
  vec3 shine = seaShine(dusk);
#ifdef PERSP
  float sheen = pow(low, 4.0) * clamp(0.7 + 0.8 * dot(wave, normalize(v.xz)), 0.0, 1.0) * 0.55;
  vec3 sky = uSkyOn > 0.5 ? mix(skyMid(), skyLow(), 0.35) : vec3(0.62, 0.78, 0.90);
  sky = mix(mix(sky, vec3(0.46, 0.50, 0.54), dusk), vec3(0.15, 0.27, 0.46), night);
  laid = vec4(sky * sheen, sheen);
  laid.rgb += shine * road * (0.06 + 0.16 * smoothstep(0.0, 0.4, toSun)) * (all_ ? 1.0 : 0.6);
#else
  // (From above there is no road: a little of the light lies where the wind ruffles the water.)
  road = 0.34 * wind;
#endif
  if (!all_) return;
  form.w = 0.45 * toSun + 0.62 * dot(chop, way) + 0.24 - mix(1.0, 0.24, road);

  // ── what stands in it, broken by the swell. (Not from a height: it is too small there to be missed, and dear.)
#ifndef PERSP
  float close_ = 1.0 - smoothstep(26.0, 34.0, length(uUp));   // (half the columns the page is high)
#else
  // (Steeply down into it one sees the water, not what stands over it: least of all her own mast and lamp, under her stern.)
  float close_ = smoothstep(0.28, 0.52, low);
#endif
  if (close_ <= 0.0) return;
  if (!waterBy()) return;
  vec3 n = normalize(vec3(-wave.x * 0.045 - chop.x * 0.012, 1.0, -wave.y * 0.045 - chop.y * 0.012));
  vec3 r = reflect(normalize(ray), n);
  r.y = max(r.y, 0.05);
  float lamps;
  vec4 m = mirrored(vW, r, lamps);
  m.a *= 0.32 * close_;
  // (Seen in the water a thing is darker than it is, and its colour half the water's.)
  vec3 its = mix(m.rgb, vec3(dot(m.rgb, vec3(0.3, 0.6, 0.1))), 0.5);
  its *= mix(mix(vec3(0.42, 0.62, 0.80), vec3(0.16, 0.34, 0.44), dusk), vec3(0.14, 0.22, 0.40), night);
  laid = vec4(its * m.a + laid.rgb * (1.0 - m.a), m.a + laid.a * (1.0 - m.a));
  float lamp = lamps * uGlow * 0.72 * close_;
  laid = vec4(vec3(1.0, 0.76, 0.42) * lamp + laid.rgb * (1.0 - lamp), lamp + laid.a * (1.0 - lamp));
}`;

/** Once a pixel: the sea's colour, from what its blocks say. */
export const SEA_LOOK = /* glsl */ `
${SHARED}
#ifdef PERSP
#define SPARK 0.92
#else
#define SPARK 0.4
#endif
// col: the drawing there before the grade (its depth, its shoals, its marks); g: graded; fire: what a flame near by adds to it.
vec3 seaLook(vec3 col, vec3 g, vec3 fire, vec2 at, vec4 form, vec4 laid){
  float night = uSeaLook.y, dusk = seaEven(), shoal = seaShoal(at), patch_ = form.y * (1.0 - shoal), net = form.y * shoal * 2.0;
  float lit = 0.65 * smoothstep(0.0, 0.46, form.x) + 0.35 * smoothstep(0.17, 0.23, form.x);
  float shade_ = 0.65 * smoothstep(0.0, 0.46, -form.x) + 0.35 * smoothstep(0.19, 0.25, -form.x);
  // By day the drawing's own, teal in the pale and blue in the deep; by dusk teal to ink; by night a deep clear blue.
  float l = dot(col, vec3(0.299, 0.587, 0.114)), k = clamp((l - 0.55) / 0.45, 0.0, 1.0), mark = smoothstep(0.88, 1.0, l) * 0.6;
  vec3 sea = g;
  if (night < 1.0) {
    sea *= mix(vec3(0.70, 0.90, 0.97), vec3(0.98, 1.05, 1.0), shoal);
    sea *= 1.0 - patch_ * vec3(0.40, 0.23, 0.10);
    sea = sea * (1.0 - shade_ * vec3(0.22, 0.13, 0.055)) + (1.0 - sea) * lit * vec3(0.085, 0.15, 0.21);   // (half of what dusk and night have: more drew the eye off the ships)
  }
  if (dusk > 0.0) {
    vec3 even = mix(mix(vec3(0.065, 0.225, 0.360), vec3(0.180, 0.480, 0.540), k), vec3(1.0, 0.80, 0.56), mark);
    even *= 1.0 - patch_ * vec3(0.50, 0.38, 0.24);
    sea = mix(sea, even * (1.0 - shade_ * vec3(0.48, 0.42, 0.28)) + lit * vec3(0.085, 0.150, 0.110), dusk);
  }
  if (night > 0.0) {
    vec3 dark = mix(mix(vec3(0.090, 0.195, 0.405), vec3(0.20, 0.39, 0.58), k), vec3(0.50, 0.65, 0.84), mark);
    dark *= 1.0 - patch_ * vec3(0.44, 0.33, 0.20);
    sea = mix(sea, dark * (1.0 - shade_ * vec3(0.48, 0.40, 0.28)) + lit * vec3(0.065, 0.125, 0.175), night);
  }
  sea = net < 0.0 ? sea * (1.0 + 0.24 * net * (1.0 - 0.7 * night)) : sea + (1.0 - sea) * net * 0.26 * (1.0 - 0.6 * max(night, dusk));
  sea = sea * (1.0 - laid.a) + laid.rgb;
  // (A glint is pale in its middle and deeper round it: by dusk gold round a bright heart, not one flat tan.)
  vec3 rim = mix(mix(vec3(0.80, 0.92, 1.0), vec3(1.0, 0.60, 0.20), dusk), vec3(0.52, 0.70, 0.95), night), heart = mix(mix(vec3(1.0), vec3(1.0, 0.90, 0.58), dusk), vec3(0.88, 0.95, 1.0), night);
  sea = mix(sea, mix(rim, heart, smoothstep(0.05, 0.22, form.w)) * (1.0 + 0.12 * dusk), smoothstep(0.0, 0.06, form.w) * SPARK);
#ifdef PERSP
  // The crests: dabs of light, gold by dusk.
  float cap = smoothstep(0.0, 0.05, form.z);
  sea = mix(sea, mix(rim, heart, smoothstep(0.02, 0.16, form.z)), cap * 0.8);
#endif
  // A fire's light lies on the water by it, on the faces turned up to it.
  return sea + max(fire, vec3(0.0)) * max(night, dusk) * (0.55 + 0.45 * lit - 0.25 * shade_);
}`;
