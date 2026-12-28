// (Look 11) A sea with depth. Owner: Look. The Empire's page only (PAGE_LOOK with LIGHT_MIST): the Free game never compiles it.
//
// Laid over the water once the page is graded, one pixel of the page at a time, on what carries the sea's own ink: rings, shots,
// wakes and pins lie on it untouched and stand out of it. The water stays the flat sheet it is; what it has of form is the slope
// of three sets of waves worked out at the point, long swells and shorter ones across them and a chop, each gone before it is
// finer than a pixel. That slope shades it, glitters under the sun or the moon, and breaks what stands mirrored in it.
//
// By night the page's grade is not used on it: it multiplies everything by an indigo and lifts it by a plum, which made the
// sea purple. The water has its own ink-blue instead, by how light the drawing is there.

export const SEA_LOOK = /* glsl */ `
uniform vec2 uSeaLook;    // x 1: all of it, 0: the colour and one set of swells (../levels.ts: sea); y: how far it is night (0 to 1: full dark)

// A set of swells running along d, k radians a column: adds its slope, tells its phase and how much a pixel spans of it. The
// crests bend, and come in groups with calmer water between.
float swellSet(vec2 p, vec2 d, float k, float pace, float bend, float wander, float seed, inout vec2 slope, out vec2 phase){
  vec3 w = n2g(p * bend + seed);
  vec2 g = d * k + wander * bend * w.yz;
  float wide = span(g), fine = 1.0 - smoothstep(0.5, 1.3, wide);
  phase = vec2(0.0, 1.0);
  if (fine <= 0.0) return 0.0;
  float ph = dot(p, d) * k - uTime * pace + wander * w.x;
  // (Their strength wanders at two sizes, or from high up they lay over the whole sea like the lines of a ruled page.)
  float group = (0.25 + 0.75 * smoothstep(0.3, 0.66, n2(p * bend * 0.8 + seed + 7.0))) * smoothstep(0.2, 0.62, n2(p * bend * 0.31 + seed + 2.0));
  slope += g / k * cos(ph) * group * fine;
  phase = vec2(ph, wide);
  return group * fine;
}

// The crests of a set: dashes of light gathered along its highest water, short and wavy as the sea's own marks are, riding with
// it. (A crest drawn whole, as a line or a brush's stroke, read as a scratch or a splinter on the page.)
float crestOf(vec2 p, vec2 d, float phase, float k, float pace, float size, float group, float seed){
  float high = smoothstep(0.45, 0.95, sin(phase)) * smoothstep(0.5, 0.95, group);
  if (high <= 0.0) return 0.0;
  vec2 along = vec2(-d.y, d.x);
  float wide = max(0.05 * size, 0.8 / PX), fw = max(span(d) * 1.2, 1e-4);
  return high * waveMarks(p - d * uTime * pace / k, along, 1.5 * size, 0.3 * size, seed, 0.12 * size, 0.3 * size, 0.14 * size, 4.6 / size, 0.05 * size, 0.7, 0.8, 0.35, wide, fw);
}

#ifdef PERSP
#define SPARK 0.7
#else
#define SPARK 0.42
#endif
// What stands over the water, seen in it from P along R: its colour (rgb) and how much (a); \`lamps\`: the light it gives.
vec4 mirrored(vec3 P, vec3 R, out float lamps){
  lamps = 0.0;
  vec4 hit = vec4(0.0);
  float s = 0.4;
  for (int i = 0; i < 6; i++) {
    vec3 q = P + R * s - uEye;
#ifdef PERSP
    float z = dot(q, uForward);
    vec2 at = vec2(dot(q, uRight) / dot(uRight, uRight), dot(q, uUp) / dot(uUp, uUp)) / z;
#else
    float z = dot(q, uForward);
    vec2 at = vec2(dot(q, uRight) / dot(uRight, uRight), dot(q, uUp) / dot(uUp, uUp));
#endif
    vec2 uv = at * 0.5 + 0.5;
    if (uv.y > 0.995 || abs(at.x) > 0.995) break;
    vec4 c = texture(tColor, uv);
    // (Marked ground has next to no alpha and no colour of its own: it is not a thing standing there.)
    float d = texture(tDepth, uv).x;
#ifdef PERSP
    float there = linZ(d);
#else
    float there = uNear + d * uDepthRange;
#endif
    float behind = z - there, reach = 0.6 + s * 0.8;
    if (behind > 0.0 && behind < reach && (c.a > 3.5 / 255.0 || c.r + c.g + c.b > 0.0)) {
      float near = 1.0 - smoothstep(3.0, 11.0, s);
      if (hit.a <= 0.0) hit = vec4(c.rgb, near);
    }
    // (A light is drawn out down the water toward her, in broken bars: near its place in the mirror is near enough.)
    // (Never a white spark on the water itself; a coin, which is wholly its own light, only a little.)
    if (c.a > 0.1 && c.b < 0.8 * c.r && behind > -1.0 - s && behind < 2.0 * reach) lamps = max(lamps, smoothstep(0.1, 0.8, c.a) * (c.a > 0.997 ? 0.3 : 1.0) * (1.0 - smoothstep(1.0, 10.0, s)));
    s *= 1.7;
  }
  return hit;
}

/**
 * The sea at this pixel. col: the drawing there before the grade (its depth, its shoals, its marks); g: graded; fire: what a flame
 * near by adds to it; ray: the pixel's own.
 */
vec3 seaLook(vec3 col, vec3 g, vec3 fire, vec3 ray){
  float night = uSeaLook.y, dusk = clamp((uTint.r - uTint.b) * 3.2, 0.0, 1.0) * (1.0 - night);
#ifdef PERSP
  groundUnder(uEye, ray, uSeaY);
#else
  vec2 ndcL = vUv * 2.0 - 1.0;
  groundUnder(uEye + uRight * ndcL.x + uUp * ndcL.y, ray, uSeaY);
#endif
  vec2 p = vW.xz;
  bool all_ = uSeaLook.x > 0.5;
  float shoal = uSeaDepth.y > 0.5 ? texture(tSeaDepth, p * uSeaDepth.x).r : 0.3;
  shoal = smoothstep(uSeaBands.y, uSeaBand6, shoal);

  // The light: the sun of the sky she sees, or the moon; over the town the drawing's own.
#ifdef PERSP
  vec2 sunWay = uSkyOn > 0.5 ? vec2(sin(uSunAz), cos(uSunAz)) : normalize(uLight.xz);
  vec2 moonWay = normalize(uMoon.xz);
  vec2 way = night > 0.5 ? moonWay : sunWay;
#else
  vec2 way = normalize(uLight.xz);
#endif

  // ── form
  vec2 slope = vec2(0.0), slope2 = vec2(0.0);
  vec2 ph1, ph2 = vec2(0.0, 1.0);
  float set1 = swellSet(p, vec2(0.80, 0.60), 0.40, 0.55, 0.036, 5.2, 3.0, slope, ph1);
  float set2 = 0.0;
  vec2 chop = vec2(0.0);
  if (all_) {
    set2 = swellSet(p, vec2(-0.42, 0.907), 1.05, 0.95, 0.10, 2.8, 19.0, slope2, ph2);
    vec2 cp = vec2(dot(p, vec2(0.8, 0.6)) * 1.9, dot(p, vec2(-0.6, 0.8)) * 0.95);
    float fine = 1.0 - smoothstep(0.35, 0.9, max(span(vec2(1.52, 1.14)), span(vec2(-0.57, 0.76))));
    if (fine > 0.0) {
      vec2 a = n2g(cp + uTime * vec2(-0.42, 0.11)).yz + n2g(cp * 1.7 + 31.0 + uTime * vec2(0.35, 0.23)).yz * 0.7;
      chop = (a.x * vec2(0.8, 0.6) + a.y * 0.6 * vec2(-0.6, 0.8)) * fine;
    }
  }
  vec2 wave = slope * 0.62 + slope2 * 0.4 + chop * 0.22;
  float toSun = -dot(wave, way);            // above 0: this face looks toward the light

  // ── depth: great soft patches, and the drawing's own soundings under them
  float deep = 0.62 * n2(p * 0.016 + 4.0) + 0.38 * n2(p * 0.047 + vec2(uTime * 0.012, 9.0));
  float patch_ = smoothstep(0.34, 0.68, deep) - 0.5;   // -0.5 pale to 0.5 deep

  // Washes with an edge, as a brush lays them: soft, and a little steeper where one ends.
  float lit = 0.5 * smoothstep(0.06, 0.55, toSun) + 0.5 * smoothstep(0.26, 0.38, toSun);
  float shade_ = 0.5 * smoothstep(0.06, 0.6, -toSun) + 0.5 * smoothstep(0.28, 0.4, -toSun);

  float l = dot(col, vec3(0.299, 0.587, 0.114));
  // The day's water: teal in the pale, blue in the deep, clear over the shoals.
  vec3 day = g * mix(vec3(0.70, 0.90, 0.97), vec3(0.98, 1.05, 1.0), shoal);
  day *= 1.0 - patch_ * vec3(0.30, 0.17, 0.08) * (1.0 - 0.7 * shoal);
  day *= 1.0 + lit * vec3(0.26, 0.15, 0.07) - shade_ * vec3(0.36, 0.21, 0.09);
  // At dusk the faces toward the low sun take its rose and gold; the others keep their blue.
  day += dusk * (lit * vec3(0.23, 0.09, 0.08) + (0.5 - patch_) * vec3(0.07, 0.02, 0.03));
  // The night's: ink in the deep, a cold blue where the drawing is light.
  float k = clamp((l - 0.55) / 0.45, 0.0, 1.0);
  vec3 dark = mix(vec3(0.090, 0.195, 0.405), vec3(0.20, 0.39, 0.58), k);
  dark = mix(dark, vec3(0.50, 0.65, 0.84), smoothstep(0.88, 1.0, l) * 0.6);
  dark *= 1.0 - patch_ * vec3(0.36, 0.26, 0.16);
  dark = dark * (1.0 - shade_ * vec3(0.42, 0.34, 0.24)) + lit * vec3(0.060, 0.105, 0.150);
  vec3 sea = mix(day, dark, night);

  // ── light on it
  vec3 sun = vec3(1.0, 0.97, 0.88);
#ifdef PERSP
  if (uSkyOn > 0.5) sun = mix(sun, sunGlow(), 0.8);
#endif
  vec3 shine = mix(sun, vec3(0.78, 0.88, 1.0), night);
  float road = 0.0, sheen = 0.0;
#ifdef PERSP
  vec3 v = normalize(ray);
  float low = clamp(1.0 + v.y, 0.0, 1.0);    // 1 looking level over the water
  // A face leaning to her shows the deep, one leaning away the sky.
  float lean = dot(wave, normalize(v.xz));
  sheen = pow(low, 5.0) * clamp(0.75 + 0.9 * lean, 0.0, 1.0);
  vec3 sky = uSkyOn > 0.5 ? mix(skyMid(), skyLow(), 0.35 + 0.5 * uSkyWarm) : g;
  sky = mix(sky, vec3(0.12, 0.20, 0.36), night);
  sea = mix(sea, sky, sheen * 0.62);
  float off = acos(clamp(dot(normalize(v.xz), way), -1.0, 1.0));
  float wide = mix(0.36, 0.14, smoothstep(0.6, 0.98, low));
  road = exp(-off * off / (wide * wide)) * smoothstep(0.25, 0.8, low);
#else
  // (From above there is no road: the light lies in broad places, wherever the water is ruffled.)
  road = 0.30 * smoothstep(0.55, 0.8, n2(p * 0.028 + vec2(uTime * 0.01, 40.0)));
#endif
  if (all_ && road > 0.01) {
    float spark = 0.5 * toSun + 0.62 * dot(chop, way) + 0.28;
    float cut = mix(0.98, 0.34, road);
    float glint = smoothstep(cut, cut + 0.10, spark);
    sea = mix(sea, shine, glint * SPARK * smoothstep(0.0, 0.2, road));
    sea += shine * road * mix(0.05, 0.075, night);
  }

  // ── crests: light gathered on the top of the higher ones, a few pencilled on their dark side
  if (all_) {
    float a = crestOf(p, vec2(0.80, 0.60), ph1.x, 0.40, 0.55, 1.2, set1, 51.0), b = crestOf(p, vec2(-0.42, 0.907), ph2.x, 1.05, 0.95, 0.8, set2, 77.0);
    vec3 top = mix(mix(vec3(0.93, 0.98, 1.0), vec3(1.0, 0.82, 0.66), dusk), vec3(0.55, 0.72, 0.93), night);
    sea = mix(sea, top, clamp(a * 0.62 + b * 0.5, 0.0, 0.7));
    sea = mix(sea, uInk, crestOf(p, vec2(0.80, 0.60), ph1.x + 1.3, 0.40, 0.55, 1.5, set1, 93.0) * 0.26);
  }

  // ── what stands in it, broken by the swell
  if (all_) {
    vec3 n = normalize(vec3(-wave.x * 0.07 - chop.x * 0.03, 1.0, -wave.y * 0.07 - chop.y * 0.03));
    vec3 r = reflect(normalize(ray), n);
    r.y = max(r.y, 0.05);
    float lamps;
    vec4 m = mirrored(vW, r, lamps);
    vec3 its = mix(m.rgb * uTint, m.rgb * vec3(0.22, 0.29, 0.46), night);
    sea = mix(sea, its * mix(vec3(0.86, 0.94, 1.0), vec3(1.0), night), m.a * 0.36 * (1.0 - lamps));
    sea = mix(sea, vec3(1.0, 0.76, 0.42), lamps * uGlow * 0.72);
  }
  // A fire's light lies on the water by it, on the faces turned up to it.
  sea += max(fire, vec3(0.0)) * night * (0.55 + 0.45 * lit - 0.25 * shade_);
  return sea;
}`;
