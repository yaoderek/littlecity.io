// (A trial, 2026-12-25; Derek: "daytime is just like this ugly orange … it should actually inspire awe".) The Empire's sky by day,
// four ways to choose from (`uSkyTry` 1 to 4; 0: as it was). Each is a palette of one painting: a graded sky, a low sun, two
// rows of drawn cumulus and high wisps, and the far mist in the same light, so the distance goes into the sky.

/** Before the mist's own functions: the palettes, and the mist's tone in a palette's light. */
export const DAY_SKY_TONES = /* glsl */ `
uniform float uSkyTry;
uniform float uSunAz;
vec3 skyPick(vec3 a, vec3 b, vec3 c, vec3 d){ return uSkyTry < 1.5 ? a : uSkyTry < 2.5 ? b : uSkyTry < 3.5 ? c : d; }
vec3 skyTop(){ return skyPick(vec3(0.27, 0.58, 0.86), vec3(0.45, 0.55, 0.86), vec3(0.13, 0.42, 0.76), vec3(0.33, 0.68, 0.80)); }
vec3 skyMid(){ return skyPick(vec3(0.56, 0.80, 0.95), vec3(0.76, 0.70, 0.92), vec3(0.38, 0.69, 0.92), vec3(0.62, 0.86, 0.87)); }
vec3 skyLow(){ return skyPick(vec3(0.90, 0.95, 0.97), vec3(1.00, 0.83, 0.80), vec3(0.76, 0.90, 0.96), vec3(0.97, 0.95, 0.85)); }
vec3 puffLit(){ return skyPick(vec3(1.00, 0.99, 0.96), vec3(1.00, 0.93, 0.87), vec3(1.00, 1.00, 0.98), vec3(1.00, 0.98, 0.92)); }
vec3 puffShade(){ return skyPick(vec3(0.70, 0.79, 0.93), vec3(0.75, 0.62, 0.86), vec3(0.55, 0.70, 0.88), vec3(0.66, 0.82, 0.86)); }
vec3 sunGlow(){ return skyPick(vec3(1.00, 0.97, 0.86), vec3(1.00, 0.86, 0.62), vec3(1.00, 0.98, 0.90), vec3(1.00, 0.93, 0.70)); }
// The height of the mist's billows over a place: round heaps with creases between them, small ones on large.
float heap(vec2 p){
  p += 5.0 * (vec2(n2(p * 0.07 + 11.0), n2(p * 0.07 + 23.0)) - 0.5);
  return 0.62 * abs(2.0 * n2(p * 0.085) - 1.0) + 0.38 * abs(2.0 * n2(p * 0.21 + 5.0) - 1.0);
}
// The mist from an eye by day: its own billows, in the sky's light; far off it goes to the sky's own foot. \`cpp\`: how much of
// the world a pixel spans there.
vec3 daySkyMist(vec3 c, float far, float night, vec3 dir, vec2 at, float cpp){
  if (uSkyTry < 0.5) return c;
  float k = smoothstep(0.62, 0.95, dot(c, vec3(0.299, 0.587, 0.114)));
  vec3 lit = mix(puffLit(), skyLow(), 0.25), shade = mix(puffShade(), skyLow(), 0.45);
  // (Its far banks lie one behind another: long low billows, each lit along its top and in shade under it.)
  float az = atan(dir.x, dir.z), dn = max(-dir.y, 0.0);
  float row = log2(dn + 0.012) * 3.4 + 0.9 * n2(vec2(az * 9.0, dn * 14.0)) + 0.35 * n2(vec2(az * 34.0, dn * 40.0 + 3.0));
  float bank = fract(row), some = 0.45 + 0.55 * n2(vec2(az * 5.0, floor(row) * 3.7));
  float fold = smoothstep(0.0, 0.12, bank) * (1.0 - smoothstep(0.12, 0.85, bank)) * some;
  // (Near by, heaps of cloud seen from over them, lit from the sun's side.)
  float near = (1.0 - far) * (1.0 - smoothstep(1.2, 5.0, cpp));
  if (near > 0.0) {
    float h = heap(at), away = heap(at + 2.2 * vec2(sin(uSunAz), cos(uSunAz)));
    k = mix(k, clamp(0.3 + 0.75 * h + 1.5 * (h - away), 0.0, 1.0), near);
  }
  k = mix(k, 1.0 - fold, far);
  vec3 m = mix(mix(shade, lit, k), skyLow(), far * 0.35 * smoothstep(0.12, 0.0, dn));
  return mix(c, m, 1.0 - night);
}
`;

/** The sky itself, for a ray: `dir` its unit direction, `px` the angle of a pixel. */
export const DAY_SKY = /* glsl */ `
// One row of drawn cumulus: a heap of billows on a flat foot, small ones crowding its crown; lit as one heap, with each billow's
// own turn in it, in three flat tones as a brush lays them. Answers colour, and how much of it.
vec4 puffs(vec2 p, float cell, float cells, float seed, float size, float foot, float some, vec2 toSun, float px){
  float id = floor(p.x / cell);
  float best = -1e3, cov = 0.0, up = 0.0; vec3 bn = vec3(0.0, 0.0, 1.0);
  vec2 warp = vec2(n2(p * 5.0 / size + seed), n2(p * 5.0 / size + seed + 9.0)) - 0.5;
  vec2 fine = vec2(n2(p * 15.0 / size + seed), n2(p * 15.0 / size + seed + 5.0)) - 0.5;
  p += (warp * 0.2 + fine * 0.07) * size;
  for (int c = -1; c <= 1; c++) {
    float k = id + float(c), w = mod(k, cells);
    if (h1(vec2(w, seed)) > some) continue;
    float grow = h1(vec2(w, seed + 1.0)), s = size * (0.35 + 1.05 * grow * grow + 0.2 * grow), wide = 1.3 + 1.1 * h1(vec2(w, seed + 6.0)), lean = (h1(vec2(w, seed + 7.0)) - 0.5) * 0.9;
    vec2 q0 = p - vec2((k + 0.2 + 0.6 * h1(vec2(w, seed + 2.0))) * cell, foot + size * 0.45 * h1(vec2(w, seed + 3.0)));
    if (abs(q0.x) > s * (wide + 0.6) || q0.y > s * 1.7 || q0.y < -s * 0.25) continue;
    float mine = 0.0;
    for (int i = 0; i < 24; i++) {
      float f = float(i), a = h1(vec2(w * 7.0 + f, seed + 4.0)), b = h1(vec2(w * 5.0 + f * 3.0, seed + 5.0));
      float u = i < 9 ? (f + 0.5) / 4.5 - 1.0 : a * 1.7 - 0.85;
      float peak = (1.0 - u * u) * (0.75 + 0.5 * n2(vec2(u * 2.3 + w * 3.0, seed))) ;
      vec2 o = i < 9 ? vec2(u * wide, 0.12 + 0.2 * peak) : vec2(u * wide * 0.9 + lean * peak * 0.4, (0.25 + 0.75 * sqrt(b)) * peak);
      float r = i < 9 ? 0.2 + 0.24 * peak : (0.13 + 0.2 * a) * (0.6 + 0.6 * peak);
      vec2 q = (q0 / s - o) / r;
      float d = length(q);
      mine = max(mine, 1.0 - smoothstep(1.0 - 1.5 * px / (r * s), 1.0, d));
      if (d >= 1.0) continue;
      float z = sqrt(1.0 - d * d) * r - o.y * 0.3 + (i < 9 ? -0.1 : 0.0);
      if (z > best) { best = z; bn = normalize(vec3(q * 0.75 + vec2(q0.x / (s * wide), q0.y / s * 1.3 - 0.45) * 0.9, sqrt(1.0 - d * d) * 0.8 + 0.2)); up = clamp(q0.y / s, 0.0, 1.2); }
    }
    cov = max(cov, mine * smoothstep(-0.04, 0.14, q0.y / s + 0.1 * warp.x));
  }
  if (cov <= 0.0) return vec4(0.0);
  float l = dot(bn, normalize(vec3(toSun, 0.35))) + 0.32 * up + 0.35 * (warp.y + fine.x * 0.6);
  vec3 deep = mix(puffShade() * 0.93, skyMid(), 0.25), mid = mix(puffShade(), puffLit(), 0.55);
  vec3 col = mix(deep, mid, smoothstep(0.1, 0.3, l));
  col = mix(col, puffLit(), smoothstep(0.42, 0.58, l));
  col = mix(col, mix(puffShade(), skyLow(), 0.5), (1.0 - smoothstep(0.0, 0.32, up)) * 0.6);
  return vec4(col, cov);
}
vec3 daySky(vec3 dir, float px, float time){
  float el = asin(clamp(dir.y, -1.0, 1.0)), az = atan(dir.x, dir.z);
  float y = max(el, 0.0);
  vec3 col = mix(skyLow(), skyMid(), smoothstep(0.0, 0.24, y));
  col = mix(col, skyTop(), smoothstep(0.14, 0.85, y));
  // (Washes laid by a wide brush.)
  col *= 1.0 + 0.035 * (n2(vec2(az * 5.0, y * 16.0)) - 0.5) + 0.02 * (n2(vec2(az * 17.0, y * 60.0)) - 0.5);
  // The sun, low: its disc, its glow.
  float sunEl = uSkyTry > 1.5 && uSkyTry < 2.5 ? 0.13 : uSkyTry > 3.5 ? 0.24 : 0.42;
  vec2 s = vec2(uSunAz, sunEl), ds = vec2(mod(az - s.x + 3.14159, 6.28318) - 3.14159, el - s.y);
  float sd = length(ds * vec2(cos(el), 1.0));
  float wide = uSkyTry > 1.5 && uSkyTry < 2.5 ? 1.3 : 0.8;
  col = mix(col, sunGlow(), 0.75 * exp(-sd * sd / (0.09 * wide)) + 0.25 * exp(-sd / (0.5 * wide)));
  col = mix(col, vec3(1.0, 0.995, 0.96), 1.0 - smoothstep(0.034, 0.034 + 2.0 * px, sd));
  // High wisps, combed by the wind.
  vec2 h = dir.xz / max(dir.y + 0.12, 0.05);
  vec2 hw = vec2(dot(h, vec2(0.86, 0.5)), dot(h, vec2(-0.5, 0.86)));
  float wisp = n2(vec2(hw.x * 0.55 + 2.0 * n2(hw * 0.35), hw.y * 3.2)) * 0.6 + n2(vec2(hw.x * 1.6, hw.y * 9.0)) * 0.4;
  float many = uSkyTry > 3.5 ? 0.46 : 0.56;
  col = mix(col, puffLit(), smoothstep(many, many + 0.26, wisp) * 0.55 * smoothstep(0.1, 0.35, y));
  // The cumulus: a far row low on the sky, a near one over it; the sea's haze lies over their feet.
  vec2 toSun = normalize(ds * -1.0 + vec2(0.0, 0.35));
  float big = uSkyTry > 2.5 && uSkyTry < 3.5 ? 1.75 : uSkyTry > 3.5 ? 0.72 : 1.0;
  float drift = time * 0.0006;
  vec4 a = puffs(vec2(az + drift * 0.5 + 3.14159, el), 0.15708, 40.0, 3.0, 0.042 * mix(1.0, big, 0.6), 0.004, 0.75, toSun, px);
  col = mix(col, mix(a.rgb, mix(skyLow(), skyMid(), 0.35), 0.45), a.a * 0.95);
  vec4 b = puffs(vec2(az + drift + 3.14159, el), 0.5236, 12.0, 11.0, 0.13 * big, 0.05, uSkyTry > 3.5 ? 0.5 : 0.62, toSun, px);
  col = mix(col, b.rgb, b.a);
  col = mix(col, skyLow(), (1.0 - smoothstep(0.0, 0.055, y)) * 0.85);
  // Light gathers in the haze under the sun.
  col = mix(col, sunGlow(), 0.4 * exp(-ds.x * ds.x / 0.12) * (1.0 - smoothstep(0.0, 0.2, y)));
  return col;
}
`;
