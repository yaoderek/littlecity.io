// The Empire's sky by day (Derek, 2026-12-25: "daytime is just like this ugly orange … it should actually inspire awe"; of four
// tried he took the clear blue morning). A graded sky, a low sun, high wisps, the clouds (../sky-clouds.ts) coloured in its light,
// and the far mist in the same light, so the distance goes into the sky. At dawn and dusk (`uSkyWarm`) it turns violet, rose and gold.

/** Before the mist's own functions: the colours, and the mist's tone in the sky's light. */
export const DAY_SKY_TONES = /* glsl */ `
uniform float uSkyOn;    // 1: this sky (an Empire's, from an eye); 0: the page as it was
uniform float uSkyWarm;  // 0 full day, 1 the middle of dawn or dusk
uniform float uSkyDim;   // the light going, as night comes: 1 gone
uniform float uSunAz;
vec3 going(vec3 c){ return c * mix(vec3(1.0), vec3(0.36, 0.34, 0.58), uSkyDim); }
vec3 skyTop(){ return going(mix(vec3(0.27, 0.58, 0.86), vec3(0.45, 0.55, 0.86), uSkyWarm)); }
vec3 skyMid(){ return going(mix(vec3(0.56, 0.80, 0.95), vec3(0.76, 0.70, 0.92), uSkyWarm)); }
vec3 skyLow(){ return going(mix(vec3(0.90, 0.95, 0.97), vec3(1.00, 0.83, 0.80), uSkyWarm)); }
vec3 puffLit(){ return going(mix(vec3(1.00, 0.99, 0.96), vec3(1.00, 0.93, 0.87), uSkyWarm)); }
vec3 puffShade(){ return going(mix(vec3(0.70, 0.79, 0.93), vec3(0.75, 0.62, 0.86), uSkyWarm)); }
vec3 sunGlow(){ return going(mix(vec3(1.00, 0.97, 0.86), vec3(1.00, 0.86, 0.62), uSkyWarm)); }
// The height of the mist's billows over a place: round heaps with creases between them, small ones on large.
float heap(vec2 p){
  p += 5.0 * (vec2(n2(p * 0.07 + 11.0), n2(p * 0.07 + 23.0)) - 0.5);
  return 0.62 * abs(2.0 * n2(p * 0.085) - 1.0) + 0.38 * abs(2.0 * n2(p * 0.21 + 5.0) - 1.0);
}
// The mist from an eye by day: its own billows, in the sky's light; far off it goes to the sky's own foot. \`cpp\`: how much of
// the world a pixel spans there.
vec3 daySkyMist(vec3 c, float far, float night, vec3 dir, vec2 at, float cpp){
  if (uSkyOn < 0.5) return c;
  float k = smoothstep(0.62, 0.95, dot(c, vec3(0.299, 0.587, 0.114)));
  vec3 lit = mix(puffLit(), skyLow(), 0.25), shade = mix(puffShade(), skyLow(), 0.45);
  // (Its far banks lie one behind another: long low billows, each lit along its top and in shade under it.)
  // (Folded: the angle jumps a whole turn at due one way, and stood there as a seam down the mist.)
  float az = abs(atan(dir.x, dir.z)), dn = max(-dir.y, 0.0);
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
uniform sampler2D tClouds;   // light, openness, how far off, there
// The clouds at a place on the page over the sky's own colour there: white in the sun, blue where the sky alone lights them, deeper
// where they are shut in; far ones flat and pale, one shade of the distance, as the wonders far off are; a soft line round each.
vec3 skyClouds(vec3 sky, vec2 uv, vec2 px, float sunward){
  vec4 c = texture(tClouds, uv), l = texture(tClouds, uv - vec2(px.x, 0.0)), r = texture(tClouds, uv + vec2(px.x, 0.0)), d = texture(tClouds, uv - vec2(0.0, px.y)), u = texture(tClouds, uv + vec2(0.0, px.y));
  float there = (c.a * 2.0 + l.a + r.a + d.a + u.a) / 6.0;
  if (there <= 0.0) return sky;
  if (c.a < 0.5) c = l.a > 0.5 ? l : r.a > 0.5 ? r : d.a > 0.5 ? d : u;
  float far = c.b;
  vec3 deep = mix(puffShade() * 0.86, skyMid(), 0.3), soft = mix(puffShade(), puffLit(), 0.5);
  vec3 col = mix(deep, soft, smoothstep(0.22, 0.72, c.g));
  col = mix(col, mix(mix(puffShade(), puffLit(), 0.62), puffLit(), smoothstep(0.42, 0.78, c.g)), smoothstep(0.1, 0.42, c.r));
  // (Before the sun the light comes through its thin places.)
  col = mix(col, sunGlow(), sunward * smoothstep(0.35, 0.8, c.g) * 0.6);
  vec3 flat_ = mix(skyMid(), puffLit(), 0.42 + 0.3 * c.r);
  col = mix(col, flat_, smoothstep(0.25, 0.75, far));
  float line = max(max(abs(l.b - r.b), abs(d.b - u.b)) * 5.0, max(abs(l.a - r.a), abs(d.a - u.a)));
  col = mix(col, puffShade() * 0.72, smoothstep(0.25, 0.8, line) * 0.5 * (1.0 - smoothstep(0.15, 0.6, far)));
  return mix(sky, col, there * (1.0 - smoothstep(0.72, 1.0, far)));
}
vec3 daySky(vec3 dir, float px, vec2 uv, vec2 step_){
  float el = asin(clamp(dir.y, -1.0, 1.0)), az = atan(dir.x, dir.z);
  float y = max(el, 0.0);
  vec3 col = mix(skyLow(), skyMid(), smoothstep(0.0, 0.24, y));
  col = mix(col, skyTop(), smoothstep(0.14, 0.85, y));
  // (Washes laid by a wide brush.)
  col *= 1.0 + 0.035 * (n2(vec2(abs(az) * 5.0, y * 16.0)) - 0.5) + 0.02 * (n2(vec2(abs(az) * 17.0, y * 60.0)) - 0.5);
  // The sun, low: its disc, its glow.
  float sunEl = mix(0.42, 0.13, uSkyWarm) - 0.22 * uSkyDim;
  vec2 s = vec2(uSunAz, sunEl), ds = vec2(mod(az - s.x + 3.14159, 6.28318) - 3.14159, el - s.y);
  float sd = length(ds * vec2(cos(el), 1.0));
  float wide = mix(0.8, 1.3, uSkyWarm);
  col = mix(col, sunGlow(), 0.75 * exp(-sd * sd / (0.09 * wide)) + 0.25 * exp(-sd / (0.5 * wide)));
  col = mix(col, mix(vec3(1.0, 0.995, 0.96), vec3(1.0, 0.7, 0.5), uSkyDim), 1.0 - smoothstep(0.034, 0.034 + 2.0 * px, sd));
  // High wisps, combed by the wind.
  vec2 h = dir.xz / max(dir.y + 0.12, 0.05);
  vec2 hw = vec2(dot(h, vec2(0.86, 0.5)), dot(h, vec2(-0.5, 0.86)));
  float wisp = n2(vec2(hw.x * 0.55 + 2.0 * n2(hw * 0.35), hw.y * 3.2)) * 0.6 + n2(vec2(hw.x * 1.6, hw.y * 9.0)) * 0.4;
  col = mix(col, puffLit(), smoothstep(0.56, 0.82, wisp) * 0.55 * smoothstep(0.1, 0.35, y));
  col = skyClouds(col, uv, step_, exp(-sd / 0.35));
  col = mix(col, skyLow(), (1.0 - smoothstep(0.0, 0.055, y)) * 0.85);
  // Light gathers in the haze under the sun.
  col = mix(col, sunGlow(), 0.4 * exp(-ds.x * ds.x / 0.12) * (1.0 - smoothstep(0.0, 0.2, y)));
  return col;
}
`;
