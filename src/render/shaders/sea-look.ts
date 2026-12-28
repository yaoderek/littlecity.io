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
uniform float uSeaLook;   // 1: all of it; 0: the colour and one set of swells (../levels.ts: sea)

// A set of swells running along d, k radians a column: adds its slope across the crests, gives its phase. The crests bend, and
// come in groups with calmer water between.
float swellSet(vec2 p, vec2 d, float k, float pace, float bend, float wander, float seed, inout vec2 slope, inout float ridge){
  vec3 w = n2g(p * bend + seed);
  vec2 g = d * k + wander * bend * w.yz;
  float fine = 1.0 - smoothstep(0.5, 1.3, span(g));
  if (fine <= 0.0) return 0.0;
  float ph = dot(p, d) * k - uTime * pace + wander * w.x;
  float group = smoothstep(0.22, 0.7, n2(p * bend * 0.8 + seed + 7.0));
  float c = cos(ph), s = sin(ph);
  slope += g / k * c * (0.75 + 0.25 * s) * group * fine;
  ridge = s;
  return group * fine;
}

// A stroke of the pen or the brush along a set's crests, w pixels wide, lifting here and there.
float crestLine(vec2 p, float ridge, float k, float group, float w, float seed){
  // (Near the crest the sine falls as half the square of the way from it.)
  float off = sqrt(max(2.0 * (1.0 - ridge), 0.0)) / k * PX;
  float lifts = smoothstep(0.56, 0.7, n2(p * 0.23 + seed));
  return (1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, off)) * lifts * smoothstep(0.35, 0.8, group);
}

// What stands over the water, seen in it from P along R: its colour (rgb) and how much (a); \`lamps\`: the light it gives.
vec4 mirrored(vec3 P, vec3 R, float jitter, out float lamps){
  lamps = 0.0;
  vec4 hit = vec4(0.0);
  float s = 0.35 + 0.35 * jitter;
  for (int i = 0; i < 5; i++) {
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
      lamps = max(lamps, smoothstep(0.1, 0.8, c.a) * near);
    }
    s *= 1.75;
  }
  return hit;
}

/**
 * The sea at this pixel. \`col\` the drawing there before the grade (its depth, its shoals, its marks), \`g\` graded, \`dusk\` how far
 * the light is going down, \`night\` how dark it is; ray the pixel's own.
 */
vec3 seaLook(vec3 col, vec3 g, vec3 ray, float night){
#ifdef PERSP
  groundUnder(uEye, ray, uSeaY);
#else
  vec2 ndcL = vUv * 2.0 - 1.0;
  groundUnder(uEye + uRight * ndcL.x + uUp * ndcL.y, ray, uSeaY);
#endif
  vec2 p = vW.xz;
  bool all_ = uSeaLook > 0.5;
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
  float ridge = 0.0, ridge2 = 0.0;
  float set1 = swellSet(p, vec2(0.80, 0.60), 0.40, 0.55, 0.036, 5.0, 3.0, slope, ridge);
  float set2 = 0.0;
  vec2 chop = vec2(0.0);
  if (all_) {
    set2 = swellSet(p, vec2(-0.42, 0.907), 1.05, 0.95, 0.10, 3.4, 19.0, slope2, ridge2);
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
  day *= 1.0 + lit * vec3(0.17, 0.10, 0.06) - shade_ * vec3(0.24, 0.14, 0.05);
  // The night's: ink in the deep, a cold blue where the drawing is light.
  float k = clamp((l - 0.55) / 0.45, 0.0, 1.0);
  vec3 dark = mix(vec3(0.035, 0.075, 0.165), vec3(0.11, 0.215, 0.37), k);
  dark = mix(dark, vec3(0.42, 0.56, 0.74), smoothstep(0.86, 1.0, l) * 0.6);
  dark *= 1.0 - patch_ * vec3(0.42, 0.32, 0.22);
  dark = dark * (1.0 - 0.34 * shade_) + lit * vec3(0.030, 0.055, 0.085);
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
  float wide = mix(0.30, 0.13, smoothstep(0.75, 0.98, low));
  road = exp(-off * off / (wide * wide)) * smoothstep(0.35, 0.9, low);
#else
  // (From above there is no road: the light lies in broad places, wherever the water is ruffled.)
  road = 0.42 * smoothstep(0.52, 0.8, n2(p * 0.028 + vec2(uTime * 0.01, 40.0)));
#endif
  if (all_ && road > 0.01) {
    float spark = 0.5 * toSun + 0.62 * dot(chop, way) + 0.28;
    float cut = mix(0.98, 0.34, road);
    float glint = smoothstep(cut, cut + 0.10, spark);
    sea = mix(sea, shine, glint * mix(0.75, 0.68, night) * smoothstep(0.0, 0.2, road));
    sea += shine * road * mix(0.05, 0.075, night);
  }

  // ── crests: a pale stroke along some, an inked one on a few
  if (all_) {
    float pale = max(crestLine(p, ridge, 0.40, set1, 1.5, 51.0), crestLine(p, ridge2, 1.05, set2, 1.1, 77.0) * 0.8);
    sea = mix(sea, mix(vec3(0.96, 0.99, 1.0), vec3(0.40, 0.55, 0.76), night), pale * 0.6);
    float ink = crestLine(p + 9.0, ridge, 0.40, set1, 0.7, 88.0) * (1.0 - pale);
    sea = mix(sea, uInk, ink * 0.34);
  }

  // ── what stands in it, broken by the swell
  if (all_ && gWildCalm > 0.0) {
    vec3 n = normalize(vec3(-wave.x * 0.10, 1.0, -wave.y * 0.10));
    vec3 r = reflect(normalize(ray), n);
    r.y = max(r.y, 0.05);
    float lamps;
    vec4 m = mirrored(vW, r, h1(floor(gl_FragCoord.xy)), lamps);
    vec3 its = mix(m.rgb * uTint, m.rgb * vec3(0.20, 0.27, 0.42), night);
    sea = mix(sea, its * mix(vec3(0.86, 0.94, 1.0), vec3(1.0), night), m.a * 0.42 * (1.0 - lamps));
    sea += vec3(1.0, 0.70, 0.36) * lamps * uGlow * 0.55;
  }
  return sea;
}`;
