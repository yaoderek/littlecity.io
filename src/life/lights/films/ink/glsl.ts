// The ink kit's shaders (Slice 07): everything a film draws, in the game's own manner but bolder: flat colour in two or three
// tones with a hand-cut edge between them, one strong light, the game's ink line over it. Owner: Slice.
//
// Every surface writes two pictures: its colour (alpha: how much of the ink it takes, 0 none), and its turn with its ink number.
// The last pass (PAGE) lays the ink where the number, the turn or the depth changes, then speed lines, impact frames, paper.
// Two clocks: uT runs smooth (cameras, bodies), uTwo steps twelve times a second (whatever is drawn by hand: claws, rain, sparks).

/** What every program is told of the light and the air (./stage.ts `Look`). */
const COMMON = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
uniform sampler3D tNoise;   // r, g: smooth chance, two grains; b, a: lumps (1 at a lump's middle, 0 between), two sizes
uniform mat4 uVP;
uniform vec3 uEye;
uniform float uT, uTwo;
uniform vec3 uSun;          // toward the light
uniform vec3 uLit, uShade, uDeep, uRim;
uniform vec4 uRimK;         // x how much, y where the rim begins (0 the middle to 1 the edge), z lamplight in windows, w
uniform vec4 uAirA, uAirB;  // the far air toward the light and away from it; w: from this far, and over so far
uniform vec4 uAirC;         // rgb the air low over the sea; w how thick
uniform vec4 uEmber;        // a lantern: where, and how far it reaches
uniform vec3 uEmberC;
vec4 no3(vec3 p){ return texture(tNoise, p); }
float h1(float n){ return fract(sin(n * 127.1 + 74.7) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;
/** ... and what only a fragment can ask: a hand-cut edge, as soft as one pixel. */
const FRAG = COMMON + /* glsl */ `float cut(float x, float w){ float f = max(fwidth(x), w); return smoothstep(-f, f, x); }
`;

export const CLAWS = /* glsl */ `
/** How far inside a drawn, clawed edge a point lies (more than 0: inside). p.x runs along the edge, p.y out from it; one claw a unit, hooked by \`hook\`. */
float claws(vec2 p, float hook, float seed){
  float best = -p.y;
  float s = 1.0;
  for (int o = 0; o < 3; o++) {
    vec2 q = p * s; q.x += seed * 7.3 + float(o) * 3.7;
    float bend = hook * q.y * abs(q.y) * 0.5;
    float x = q.x + bend, c = floor(x);
    for (int i = -1; i <= 1; i++) {
      float id = c + float(i), r = h1(id + seed * 13.0 + float(o) * 51.0), r2 = h1(id * 1.7 + 9.0 + seed);
      float len = (0.35 + 1.25 * r * r) * (o == 0 ? 1.15 : 0.9);
      float w = (0.36 + 0.2 * r2) * pow(clamp(1.0 - max(q.y, 0.0) / len, 0.0, 1.0), 0.62);
      float in_ = w - abs(x - id - 0.5 - (r2 - 0.5) * 0.3);
      if (q.y < len) best = max(best, in_ / s * (o == 0 ? 1.0 : 0.95));
    }
    s *= 2.15;
  }
  return best;
}
`;

const STARS = /* glsl */ `
uniform vec4 uStars;                  // rgb, how many
vec3 stars(vec3 c, float az, float y){
  if (uStars.w <= 0.0) return c;
  for (int k = 0; k < 2; k++) {
    float sc = k == 0 ? 17.0 : 41.0;
    vec2 g = vec2(az * sc * sqrt(max(0.05, 1.0 - y * y)), asin(clamp(y, -1.0, 1.0)) * sc * 1.1), i = floor(g), f = fract(g) - 0.5;
    float r = h2(i + float(k) * 61.0); f -= (vec2(h2(i + 3.0), h2(i + 8.0)) - 0.5) * 0.6;
    float tw = 0.75 + 0.25 * sin(uTwo * 3.0 + r * 40.0), z = (0.035 + 0.085 * pow(h2(i + 5.0), 3.0)) * tw * (k == 0 ? 1.0 : 0.9);
    float st = max(1.0 - smoothstep(z * 0.55, z * 0.55 + 0.02, length(f)), (k == 0 ? 1.0 : 0.0) * (1.0 - smoothstep(0.0, 0.012, abs(f.x * f.y) * 6.0 + max(abs(f.x), abs(f.y)) * 0.2 - z * 0.42)));
    c = mix(c, uStars.rgb, st * step(1.0 - uStars.w, r) * smoothstep(0.01, 0.14, y));
  }
  return c;
}
`;
const SURFACE = CLAWS + /* glsl */ `
uniform vec4 uGone;        // the dark running over the world: x, z of where it comes from, how far it has come, 1 on
uniform vec3 uGoneC, uGoneL;   // its own dark, and what is left of the light in it
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
uniform mat4 uShadowVP;
uniform sampler2DShadow tShadow;
uniform float uShadowOn;
float shadowAt(vec3 p, vec3 n){
  if (uShadowOn < 0.5) return 1.0;
  vec4 q = uShadowVP * vec4(p + n * 0.25, 1.0);
  vec3 s = q.xyz * 0.5 + 0.5;
  if (any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0)))) return 1.0;
  vec2 px = vec2(1.0 / 2048.0);
  float v = texture(tShadow, vec3(s.xy, s.z - 0.0012)) + texture(tShadow, vec3(s.xy + px * vec2(1.2, 0.5), s.z - 0.0012)) + texture(tShadow, vec3(s.xy + px * vec2(-0.6, 1.1), s.z - 0.0012));
  return smoothstep(0.35, 0.65, v / 3.0);
}
uniform vec4 uBeam;        // a great lamp's beam going round: x, z of the lamp, where it points (0 along +z, toward +x), half its angle
uniform vec4 uBeamC;       // its colour, how strong
uniform float uBeamUp;     // how high the lamp stands
/** How much of the beam falls here: its hard edge, and what stands in its way. */
float beamOn(vec3 p){
  if (uBeamC.w <= 0.0) return 0.0;
  vec2 r = p.xz - uBeam.xy; float w = abs(mod(atan(r.x, r.y) - uBeam.z + 3.14159265, 6.2831853) - 3.14159265);
  return cut(uBeam.w - w + (no3(vec3(p.xz * 0.004, 0.3)).r - 0.5) * uBeam.w * 0.25, 0.0015) * uBeamC.w;
}
float beamAt(vec3 p, vec3 n){ float k = beamOn(p); return k > 0.0 ? k * shadowAt(p, n) : 0.0; }
vec3 lantern(vec3 c, vec3 a, vec3 p, vec3 n);
vec3 ember(vec3 c, vec3 a, vec3 p, vec3 n){
  float raw = beamOn(p);
  if (raw > 0.0) {
    float in_ = raw * shadowAt(p, n);
    vec3 l = normalize(vec3(uBeam.x, uBeamUp, uBeam.y) - p), v = normalize(uEye - p);
    float nd = dot(n, l) + (no3(p * 0.05).r - 0.5) * 0.2, e = 1.0 - abs(dot(n, v));
    c = mix(c, a * uBeamC.rgb, in_ * cut(nd - 0.3, 0.006));
    // (Its edge, where the light comes round it to the eye.)
    c = mix(c, uBeamC.rgb, raw * cut(e - 0.5 + (no3(p * 0.09).g - 0.5) * 0.3, 0.01) * cut(dot(n, l) + 0.56, 0.01));
  }
  return lantern(c, a, p, n);
}
vec3 lantern(vec3 c, vec3 a, vec3 p, vec3 n){
  if (uEmber.w <= 0.0) return c;
  vec3 d = uEmber.xyz - p; float l = length(d), k = 1.0 - l / uEmber.w;
  k *= 0.55 + 0.45 * dot(n, d / max(l, 1e-3));
  k += (no3(p * 0.11).r - 0.5) * 0.06;
  // (A lantern's light in three flat rings, as it is painted.)
  float s = cut(k - 0.08, 0.004) * 0.35 + cut(k - 0.34, 0.004) * 0.35 + cut(k - 0.62, 0.004) * 0.3;
  return mix(c, a * uEmberC * 1.25, s * 0.92);
}
/** ... and on water: broken strokes of amber lying along it, thick by her and few further off. */
vec3 onWater(vec3 c, vec3 p, vec3 n){
  if (uEmber.w <= 0.0) return c;
  vec3 d = uEmber.xyz - p, was = c; float l = length(d), k = 1.0 - l / uEmber.w, lum = dot(c, vec3(0.3, 0.5, 0.2)), in_ = smoothstep(0.0, 0.05, k);
  // (Left a little outside where it ends: at the very edge the card would draw the leaving as a ring.)
  if (k <= -0.08) return c;
  k *= 0.55 + 0.45 * dot(n, d / max(l, 1e-3));
  // (Seen from over it, a pool in flat rings, and no strokes: those are its light lying toward a low eye.)
  float steep = smoothstep(0.5, 0.86, normalize(uEye - p).y), rough = (no3(vec3(p.xz * 0.13, uTwo * 0.12)).r - 0.5) * 0.3;
  c = mix(c, vec3(0.5, 0.27, 0.08) + lum * 0.4, 0.4 * smoothstep(0.1, 0.9, k) * (1.0 - steep));
  c = mix(c, vec3(0.62, 0.36, 0.14), steep * (0.26 * cut(k + rough - 0.16, 0.01) + 0.3 * cut(k + rough - 0.42, 0.01)));
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1.5 : 2.7, y = p.z * s + 0.9 * sin(p.x * 0.55 + float(i) * 2.0) + 0.5 * sin(p.x * 1.3 + uT * 1.4), r = floor(y);
    float on = no3(vec3(p.x * 0.09 * s, r * 0.137, uTwo * 0.09 + float(i) * 0.4)).r + 0.75 * k - (i == 0 ? 0.78 : 0.92) - 0.8 * steep;
    c = mix(c, i == 0 ? vec3(0.78, 0.44, 0.13) : vec3(1.0, 0.72, 0.32), cut(on, 0.02) * cut(min(0.42, 0.12 + on * 1.3) - abs(fract(y) - 0.5), 0.05));
  }
  return mix(was, c, in_);
}
vec3 air(vec3 c, vec3 p, out float k){
  vec3 d = p - uEye; float l = length(d); d /= l;
  float to = pow(clamp(dot(d, uSun) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  k = 1.0 - exp(-max(0.0, l - uAirA.w) / uAirB.w);
  float low = (1.0 - exp(-max(0.0, l - uAirA.w * 0.5) / (uAirB.w * 0.55))) * exp(-max(p.y, 0.0) * 0.035) * uAirC.w;
  c = mix(c, mix(uAirB.rgb, uAirA.rgb, to), k);
  c = mix(c, uAirC.rgb, low);
  k = max(k, low);
  if (uGone.w > 0.0) {
    vec2 r = p.xz - uGone.xy; float o = length(r), an = atan(r.x, r.y);
    float m = claws(vec2(an * 22.0, (o - uGone.z) * 0.016 - 0.3), 0.6, 3.0);
    c = mix(c, mix(uGoneC, uGoneL, dot(c, vec3(0.35, 0.45, 0.2)) * 0.85), cut(m, 0.004));
  }
  return c;
}
/** Flat light: one hard edge between lit and shade, a deeper tone under, a rim on the side of the light. */
vec3 cel(vec3 a, vec3 n, vec3 p, float sh, float soft){
  vec3 v = normalize(uEye - p);
  float w = (no3(p * 0.045).r - 0.5) * 0.22 + (no3(p * 0.21).g - 0.5) * 0.07;
  float nd = dot(n, uSun) + w * soft;
  float lit = cut(nd - 0.06, 0.004) * sh;
  vec3 c = mix(a * uShade, a * uLit, lit);
  c = mix(c, a * uLit * 1.16 + 0.03, cut(nd - 0.72, 0.004) * sh * 0.5 * soft);
  c = mix(c, a * uDeep, cut(-n.y + w - 0.28, 0.004) * (1.0 - lit) * 0.75);
  float e = 1.0 - abs(dot(n, v));
  float rim = cut(e - uRimK.y + w * 0.5, 0.006) * cut(dot(n, normalize(uSun + vec3(0.0, 0.35, 0.0))) + 0.32, 0.01);
  c = mix(c, uRim, rim * uRimK.x * (0.35 + 0.65 * sh));
  return c;
}
void put(vec3 c, float ink, vec3 n, float id){
  oColor = vec4(c, ink);
  vec3 r = n;
  oId = vec4(r.xy * 0.5 + 0.5, floor(id / 256.0) / 255.0, mod(id, 256.0) / 255.0);
}
`;

/** The game's own drawings (./pack.ts). */
export const THING_V = COMMON + /* glsl */ `
layout(location = 0) in vec4 aPos;    // xyz in the box, w the ink's low bits
layout(location = 1) in vec4 aNor;    // w the pattern
layout(location = 2) in vec4 aCol;
uniform mat4 uM;
uniform vec3 uLo, uSize;
uniform vec2 uSway;
uniform float uBend;           // 1: the drawing is laid along a spine (./arm.ts)
uniform vec4 uSpine[64], uUnder[64], uSmear;   // where, how thick; the way its under side faces; how far its own speed draws it out
flat out float vInk; flat out float vPat;
out vec3 vP, vN, vC, vL;
void main(){
  vec3 l = uLo + aPos.xyz * uSize;
  vec4 w = uM * vec4(l, 1.0); vec3 m = mat3(uM) * aNor.xyz;
  if (uBend > 0.5) {
    float s = clamp(l.y, 0.0, 1.0) * 63.0; int i = min(int(s), 62); float f = s - float(i);
    vec4 a = uSpine[max(i - 1, 0)], b = uSpine[i], c = uSpine[i + 1], d = uSpine[min(i + 2, 63)];
    vec4 q = 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * b - a - 3.0 * c + d) * f * f * f);
    vec3 t = normalize((c - a).xyz + (4.0 * a - 10.0 * b + 8.0 * c - 2.0 * d).xyz * f + (9.0 * b - 3.0 * a - 9.0 * c + 3.0 * d).xyz * f * f);
    vec3 u = mix(uUnder[i], uUnder[i + 1], f).xyz; u = normalize(u - t * dot(u, t)); vec3 z = cross(u, t);
    m = u * aNor.x + t * aNor.y + z * aNor.z;
    w = vec4(q.xyz + (u * l.x + z * l.z) * max(q.w, 0.0), 1.0);
    // (Drawn out behind it as it whips: its back edge torn in long strokes.)
    float back = max(0.0, -dot(m, normalize(uSmear.xyz + 1e-5))) * l.y * l.y;
    w.xyz -= uSmear.xyz * back * (0.35 + 1.3 * h1(floor(s * 1.7) + floor(uTwo * 12.0)));
  }
  w.x += aCol.a * uSway.x * sin(uT * 2.1 + w.x * 0.3 + w.z * 0.2) * 0.12;
  vP = w.xyz; vL = l; vN = normalize(m); vC = aCol.rgb;
  vInk = floor(aPos.w * 65535.0 + 0.5); vPat = floor(aNor.w * 127.0 + 0.5);
  gl_Position = uVP * w;
}
`;
export const THING_F = FRAG + SURFACE + /* glsl */ `
flat in float vInk; flat in float vPat;
in vec3 vP, vN, vC, vL;
uniform vec4 uTint;      // rgb over its colour, w how much
uniform vec4 uGlowC;     // rgb of what glows in it, w how lit
uniform float uInkK, uInkAdd, uCut, uFlesh;   // uFlesh: her light comes round its edge and through it
// Rows a hand would draw: courses, shingles, boards. x across, y up.
float rows(vec2 p, vec2 s, float w){ vec2 q = p / s; float r = floor(q.y); q.x += 0.5 * mod(r, 2.0); vec2 f = abs(fract(q) - 0.5); vec2 d = (0.5 - f) * s; float a = fwidth(p.x) + fwidth(p.y);
  return (1.0 - smoothstep(w - a, w + a, min(d.x, d.y))) * (1.0 - smoothstep(0.06, 0.22, a / s.y)); }
void main(){
  if (vP.y < uCut) discard;
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 a = pow(vC, vec3(1.12));
  a = mix(a, uTint.rgb, uTint.w);
  float pat = vPat, up = step(0.6, abs(n.y));
  vec2 q = abs(n.x) > abs(n.z) ? vL.zy : vL.xy;
  float pen = 0.0;
  if (pat == 2.0) pen = rows(q, vec2(0.22, 0.16), 0.012) * 0.3;
  else if (pat == 4.0 || pat == 8.0) pen = rows(q, vec2(0.62, 0.4), 0.014) * 0.3 * (1.0 - up);
  else if (pat == 13.0) pen = rows(q, vec2(0.3, 0.14), 0.012) * 0.3 * (1.0 - up);
  else if (pat == 6.0 || pat == 26.0 || pat == 16.0) pen = rows(q, vec2(1.7, 0.2), 0.01) * 0.25;
  else if (pat == 3.0 || pat == 10.0 || pat == 42.0) pen = cut(no3(vec3(vL.xz * 0.05, vL.y * 0.42)).g - 0.62, 0.02) * 0.2 * (1.0 - up);
  else if (pat == 17.0 || pat == 1.0) a *= 0.9 + 0.22 * step(0.55, no3(vL * 0.16).b);
  a *= 1.0 - pen;
  float sh = shadowAt(vP, n);
  vec3 c = cel(a, n, vP, sh, 1.0);
  float k;
  c = ember(c, uFlesh > 0.0 ? mix(a, vec3(0.42, 0.3, 0.26), 0.55) : a, vP, n);
  float fl = min(uFlesh, 1.0);
  if (uFlesh > 1.0) {
    // (By the eye in the wave: its fire on them, in the same three tones as on the water about it.)
    float t = dot(n, normalize(vec3(-0.65, 0.35, 0.6))) + (no3(vP * vec3(0.16, 0.05, 0.16)).b - 0.5) * 1.5, f = uFlesh - 1.0;
    c = mix(c, vec3(0.3, 0.085, 0.115), f * cut(t + 0.45, 0.01)); c = mix(c, vec3(0.6, 0.19, 0.09), f * cut(t - 0.25, 0.01)); c = mix(c, vec3(0.88, 0.38, 0.13), f * cut(t - 0.78, 0.01));
    c = mix(c, vec3(0.95, 0.56, 0.3), f * step(0.44, dot(vC, vec3(0.34))) * cut(t + 0.2, 0.01) * 0.85);
  }
  if (uFlesh > 0.0 && uEmber.w > 0.0) {
    // (An arm between her lantern and the eye: the light runs along its edge and on its cups, and glows through it where the lantern is.)
    vec3 v = normalize(vP - uEye), h = uEmber.xyz - uEye; float far = dot(h, v), off = length(h - v * far) / max(1.0, far * 0.22), way = length(uEmber.xyz - vP) / uEmber.w, g = (no3(vP * 0.4).b - 0.5) * 0.5, g2 = (no3(vP * vec3(0.9, 0.16, 0.9)).b - 0.42) * 1.9 + (no3(vP * 1.7).g - 0.5) * 0.7;
    float e = 1.0 - abs(dot(n, v)), cup = step(0.44, dot(vC, vec3(0.34)));
    c = mix(c, vec3(1.0, 0.6, 0.24), fl * cut(e - 0.62 + g * 0.3, 0.01) * cut(1.5 - way + g, 0.01) * 0.95);
    if (distance(vP, uEye) < far) {
      c = mix(c, vec3(0.5, 0.13, 0.1), fl * cut(1.35 - off + g2, 0.01));
      c = mix(c, vec3(0.86, 0.34, 0.1), fl * cut(0.7 - off + g2, 0.01));
      c = mix(c, vec3(1.0, 0.74, 0.34), fl * cut(0.16 - off + g2 * 0.7, 0.01));
      c = mix(c, vec3(1.0, 0.7, 0.36), fl * cup * cut(2.6 - off + g, 0.01) * 0.8);
    }
  }
  c = air(c, vP, k);
  float lamp = (pat == 25.0 ? 1.0 : pat == 7.0 ? uRimK.z * step(0.35, h2(floor(vL.xz * 0.9) + floor(vL.y * 0.9))) : 0.0) * uGlowC.w;
  c = mix(c, uGlowC.rgb, lamp * (1.0 - 0.45 * k));
  put(c, uInkK, n, mod(vInk + uInkAdd, 65535.0) + 1.0);
}
`;
/** The same, only its depth: the light's own view, for the shadows. */
export const SHADE_F = /* glsl */ `#version 300 es
precision mediump float; flat in float vInk; flat in float vPat; in vec3 vP, vN, vC, vL; void main(){}
`;

/** Cloud: lumps laid together, one lit side, no ink. (aPuff: where, how big; aMore: how flat, its chance, how deep it stands, how far along its cloud.) */
export const PUFF_V = COMMON + /* glsl */ `
layout(location = 0) in vec3 aBall;
layout(location = 1) in vec4 aPuff;
layout(location = 2) in vec4 aMore;
uniform vec3 uDrift;
out vec3 vP, vN; out vec4 vMore; out vec3 vQ;
void main(){
  vec3 s = vec3(1.0, aMore.x, 1.0), c = aPuff.xyz + uDrift;
  vec3 q = (c + aBall * aPuff.w) * 0.0085 / 1.0;
  float b = textureLod(tNoise, q + uT * vec3(0.0006, 0.0, 0.0004), 0.0).b;
  vec3 w = c + aBall * s * aPuff.w * (0.78 + 0.42 * b);
  vP = w; vN = normalize(aBall / s); vMore = aMore; vQ = q;
  gl_Position = uVP * vec4(w, 1.0);
}
`;
export const PUFF_F = FRAG + SURFACE + /* glsl */ `
in vec3 vP, vN; in vec4 vMore; in vec3 vQ;
uniform vec3 uCloudLit, uCloudMid, uCloudShade, uCloudDeep;
uniform vec4 uCloudK;     // x the sea of cloud's top, y how far below it all is one tone, z how much the ember, w how torn
void main(){
  // The lumps on the lumps: the turn of the surface bent by them, so the edge of the light is scalloped as it is drawn.
  vec3 q = vP * 0.021; float e = 0.012;
  vec4 a = no3(q); float f0 = a.b;
  vec3 g = vec3(no3(q + vec3(e, 0, 0)).b, no3(q + vec3(0, e, 0)).b, no3(q + vec3(0, 0, e)).b) - f0;
  vec3 q2 = vP * 0.062; float f1 = no3(q2).b;
  vec3 g2 = vec3(no3(q2 + vec3(e, 0, 0)).b, no3(q2 + vec3(0, e, 0)).b, no3(q2 + vec3(0, 0, e)).b) - f1;
  float near = 1.0 - smoothstep(120.0, 420.0, length(vP - uEye));
  vec3 n = normalize(normalize(vN) - g * 6.5 - g2 * 3.0 * near);
  float d = dot(n, uSun) + (a.g - 0.5) * 0.12;
  float lo = smoothstep(uCloudK.x - uCloudK.y, uCloudK.x + uCloudK.y * 0.6, vP.y + (f0 - 0.5) * uCloudK.y * 0.6);
  vec3 c = mix(uCloudDeep, uCloudShade, cut(n.y + lo * 0.8 - 0.35, 0.01));
  c = mix(c, uCloudMid, cut(d + 0.18, 0.012) * (0.25 + 0.75 * lo));
  c = mix(c, uCloudLit, cut(d - 0.22, 0.012) * lo);
  float r = 1.0 - max(0.0, dot(n, normalize(uEye - vP)));
  c = mix(c, uRim, cut(r - 0.7, 0.01) * cut(d + 0.1, 0.01) * lo * 0.8);
  c = ember(c, c * 1.4 + 0.1, vP, n);
  float k; c = air(c, vP, k);
  put(c, 0.0, n, 0.0);
}
`;

/** The page behind everything: the painted sky. */
export const SKY_V = /* glsl */ `#version 300 es
precision highp float; layout(location = 0) in vec2 aP; out vec2 vUv; void main(){ vUv = aP; gl_Position = vec4(aP, 0.99999, 1.0); }
`;
export const SKY_F = FRAG + CLAWS + STARS + /* glsl */ `
in vec2 vUv;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
uniform vec3 uRight, uUp, uFwd;       // times the lens's half width and height
uniform vec3 uSky[5];                 // the horizon, a little over it, low, high, the top
uniform vec4 uSkyAt;                  // where the middle three stand (the ray's rise)
uniform vec4 uDisc;                   // the sun: rgb, its size (radians; 0 none)
uniform vec4 uBank;                   // the cloud along the horizon: how high, how much, its size, its drift
uniform vec3 uBankLit, uBankShade;
uniform vec4 uStreak;                 // long brushed cloud: how much, how wide, its turn, how fast
uniform vec3 uStreakC;
uniform vec4 uGlow;                   // a light over the horizon's edge: where (az, rise), how far it spreads, how strong
uniform vec3 uGlowC, uGlowO;           // its colour at the middle, at its edge
uniform vec4 uMirror;                 // still water: 1 the sky again under the horizon, how dark, how it trembles
uniform vec4 uDark;                   // the dark coming over: how far over the sky (−1 none to 2 all), how big its claws, the way it comes (az), how torn
uniform vec3 uDarkC, uDarkEdge;
uniform vec4 uStorm;                  // how much of the storm's turning cloud, where its eye stands (az, rise), lightning in it
uniform vec3 uStormC[3];
uniform vec3 uFlashC;
uniform float uSeaLine;               // below this rise it is all the far sea's colour
uniform vec3 uFarSea;
float lumps(vec2 p){ return no3(vec3(p, 0.37)).b * 0.6 + no3(vec3(p * 2.1, 0.61)).b * 0.28 + no3(vec3(p * 4.7, 0.13)).a * 0.12; }
/** The storm's cloud, wound about its eye: th the angle, r how far out. */
float turning(float th, float r) {
  vec2 p = vec2(th * 1.1 + 2.6 * log(r + 0.12) - uTwo * 0.22, log(r + 0.1) * 1.9);
  p += (no3(vec3(p * 0.16, 0.8)).rg - 0.5) * 1.1;
  return lumps(vec2(p.x * 0.16, p.y * 0.42)) * 0.75 + no3(vec3(p.x * 0.12, p.y * 0.9, 0.44)).g * 0.35;
}
void main(){
  vec3 d = normalize(uFwd + uRight * vUv.x + uUp * vUv.y);
  float az = atan(d.x, -d.z), y = d.y;
  bool under = uMirror.x > 0.0 && y < 0.0;
  if (under) { float q = 1.0 / max(-y, 0.004); vec2 g = d.xz * q; y = -y + (no3(vec3(g * vec2(0.6, 1.3), uTwo * 0.05)).r - 0.5) * uMirror.z * min(1.0, -y * 6.0); az += (no3(vec3(g * vec2(0.9, 1.7) + 5.0, uTwo * 0.05)).g - 0.5) * uMirror.z * 0.6; }
  float br = (no3(vec3(az * 0.35, y * 1.6, 0.2)).r - 0.5) * 0.075 + (no3(vec3(az * 0.9, y * 5.0, 0.7)).g - 0.5) * 0.03;
  float yy = y + br * smoothstep(0.0, 0.25, y);
  vec3 c = uSky[0];
  c = mix(c, uSky[1], smoothstep(0.0, uSkyAt.x, yy));
  c = mix(c, uSky[2], smoothstep(uSkyAt.x, uSkyAt.y, yy));
  c = mix(c, uSky[3], smoothstep(uSkyAt.y, uSkyAt.z, yy));
  c = mix(c, uSky[4], smoothstep(uSkyAt.z, uSkyAt.w, yy));
  c = stars(c, az, y);
  // The sun, a flat disc with two flat rings of its own light round it.
  if (uDisc.w > 0.0) {
    float a = acos(clamp(dot(d, uSun), -1.0, 1.0)) / uDisc.w;
    a += (no3(vec3(az * 2.0, y * 2.0, 0.5)).r - 0.5) * 0.25 * smoothstep(1.0, 2.0, a);
    c = mix(c, uDisc.rgb, (1.0 - smoothstep(2.6, 9.0, a)) * 0.34 + (1.0 - cut(a - 2.3, 0.01)) * 0.2);
    c = mix(c, uDisc.rgb, 1.0 - cut(a - 1.0, 0.01));
  }
  // Long brushed cloud, drawn out toward one point as a wide lens sees it.
  if (uStreak.x > 0.0) {
    vec2 p = d.xz / (max(y, 0.0) + 0.16);
    float s = sin(uStreak.z), co = cos(uStreak.z); p = vec2(p.x * co - p.y * s, p.x * s + p.y * co);
    p += (no3(vec3(p * 0.06, 0.3)).rg - 0.5) * 1.4;
    float f = no3(vec3(p.x * 0.035 + uT * uStreak.w, p.y * 0.21, 0.55)).r * 0.62 + no3(vec3(p.x * 0.09, p.y * 0.7, 0.15)).g * 0.38;
    float m = cut(f - 1.0 + uStreak.y, 0.012) * smoothstep(0.02, 0.16, y);
    float m2 = cut(f - 1.05 + uStreak.y, 0.012) * smoothstep(0.02, 0.16, y);
    c = mix(c, uStreakC, m * uStreak.x * 0.55);
    c = mix(c, mix(uStreakC, uDisc.rgb, 0.45), m2 * uStreak.x * 0.6);
  }
  // Great heaped cloud along the horizon, three ranges deep.
  if (uBank.y > 0.0) for (int i = 2; i >= 0; i--) {
    float fi = float(i), sz = uBank.z * (1.0 + fi * 0.75);
    vec2 p = vec2(az * sz + fi * 3.1 + uT * uBank.w * (3.0 - fi), y * sz * 1.05);
    float top = uBank.x * (0.42 + 0.36 * fi) * (0.35 + 1.15 * no3(vec3(az * 0.55 + fi * 0.37, 0.11, fi * 0.23)).r);
    float f = lumps(p * 0.2), body = (top - y) / uBank.x + (f - 0.52) * 1.35;
    float m = cut(body, 0.012);
    float e = 0.03; vec2 g = vec2(lumps((p + vec2(e, 0.0)) * 0.2) - f, lumps((p + vec2(0.0, e)) * 0.2) - f) / e;
    float side = sin(atan(uSun.x, -uSun.z) - az);
    float l = dot(normalize(vec3(-g * 5.0, 0.8)), normalize(vec3(side, 0.42, 0.25))) - smoothstep(0.0, 1.1, body) * 0.55;
    vec3 k = mix(uBankShade, mix(uBankShade, uBankLit, 0.5), cut(l + 0.12, 0.015));
    k = mix(k, uBankLit, cut(l - 0.26, 0.015));
    k = mix(k, uDisc.w > 0.0 ? uDisc.rgb : uBankLit, (1.0 - cut(body - 0.1, 0.01)) * 0.7 * smoothstep(0.3, 1.0, dot(d, uSun)));
    k = mix(k, c, 0.22 + fi * 0.2);
    k = mix(k, uSky[0], (1.0 - smoothstep(0.0, uBank.x * 0.35, y)) * 0.75);
    c = mix(c, k, m * uBank.y);
  }
  if (uGlow.w > 0.0) {
    float o = length(vec2((az - uGlow.x) * 0.8, y - uGlow.y)) + (no3(vec3(az * 0.9, y * 2.2, 0.45)).r - 0.5) * 0.16 * uGlow.z;
    for (int k = 0; k < 4; k++) c = mix(c, mix(uGlowO, uGlowC, float(k) / 3.0), (1.0 - cut(o - uGlow.z * (1.0 - 0.24 * float(k)), 0.004)) * uGlow.w * (0.34 + 0.09 * float(k)));
  }
  // The storm: cloud turning about an eye in strokes as broad as hills, lit from within.
  if (uStorm.x > 0.0) {
    vec2 o = vec2(sin(az - uStorm.y) * 1.2, y - uStorm.z); float r = length(o * vec2(1.0, 1.7)), th = atan(o.y * 1.7, o.x);
    float f = turning(th, r);
    // (The angle leaps a whole turn on one side of the eye: over its last stretch the cloud goes over into what stands past the leap.)
    float s = smoothstep(2.2, 3.1, th);
    if (s > 0.0) f = mix(f, turning(th - 6.2831853, r), s);
    vec3 k = mix(uStormC[0], uStormC[1], cut(f - 0.44, 0.012));
    k = mix(k, uStormC[2], cut(f - 0.6, 0.012));
    float fl = uStorm.w * smoothstep(1.5, 0.1, r);
    k = mix(k, uFlashC, cut(f - 0.72 + fl * 0.42, 0.012) * min(1.0, fl * 1.4));
    // (It opens out from its eye, the first of its cloud clawing over the stars.)
    c = mix(c, k, uStorm.x >= 1.0 ? 1.0 : cut(uStorm.x * 3.6 - r - 0.3 + (f - 0.5) * 1.5, 0.015));
  }
  if (under) c = c * (1.0 - uMirror.y);
  if (y < uSeaLine) c = mix(c, uFarSea, cut(uSeaLine - y, 0.0005));
  // The dark: a stain that runs over the sky with a clawed edge.
  if (uDark.x > -0.99) {
    float a = az - uDark.z, el = asin(clamp(y, -1.0, 1.0));
    float o = length(vec2(a * 0.62, el - 0.02)) ;
    float th = atan(el - 0.02, a * 0.62);
    vec2 p = vec2(th * uDark.y, (o - uDark.x) * uDark.y / max(0.35, uDark.x + 0.35));
    p.x += (no3(vec3(th * 0.4, o * 0.6, 0.3 + floor(uT * 12.0) * 0.004)).r - 0.5) * 0.8;
    float m1 = claws(p, 0.55, 2.0), m0 = claws(p * vec2(0.8, 0.8) + vec2(0.4, -0.34), 0.5, 5.0);
    float st = no3(vec3(th * 1.9, o * 0.3, 0.42)).r;
    c = mix(c, uDarkEdge, cut(m0, 0.006));
    c = mix(c, mix(uDarkC, uDarkEdge, 0.45 * cut(st - 0.62, 0.01) * smoothstep(1.4, 0.0, -p.y)), cut(m1, 0.006));
  }
  oColor = vec4(c, 0.0);
  oId = vec4(0.5, 0.5, 0.0, 0.0);
}
`;

/** The sea a film draws: seas as steep as hills or a calm with the light on it. Its height is said twice, here and in ./sea.ts. */
export const SEA_SUM = /* glsl */ `
uniform vec4 uWave[3];     // the way it runs (x, z), its length, its height
uniform vec4 uWaveM;       // how fast they run, how steep they peak, calm round this one's middle: how far (0 none), how much is left
uniform vec4 uHill;        // one great sea more: x, z, its half breadth, its height
uniform vec4 uHillD;       // the way it faces (x, z), how long its crest is, how far it leans
float crestOf(float th){ float s = 0.5 + 0.5 * cos(th + 0.55 * sin(th)); return mix(s, s * s * s, uWaveM.y); }
float seaAt(vec2 p, out float peak, out float run){
  float h = 0.0; peak = 0.0; run = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 w = uWave[i]; if (w.w <= 0.0) continue;
    float k = 6.2831853 / w.z, sp = sqrt(9.0 * w.z) * 0.4;
    float a = dot(p, w.xy), v = dot(p, vec2(-w.y, w.x));
    float th = k * (a - sp * uT * uWaveM.x) + 1.3 * sin(v * k * 0.33 + float(i) * 2.0) + 0.5 * sin(v * k * 0.81 + 1.0);
    float c = crestOf(th), set = 0.72 + 0.28 * sin(v * k * 0.22 + a * k * 0.09 + float(i) * 4.0);
    h += w.w * (c * set - 0.32);
    if (i == 0) { peak = c * set; run = th; }
  }
  if (uHill.w > 0.0) {
    vec2 q = p - uHill.xy; float a = dot(q, uHillD.xy), v = dot(q, vec2(-uHillD.y, uHillD.x));
    a += 0.0025 * v * v;
    float g = a > 0.0 ? exp(-a * a / (uHill.z * uHill.z * 0.22)) : exp(-a * a / (uHill.z * uHill.z * 1.4));
    g *= exp(-v * v / (uHillD.z * uHillD.z));
    h = mix(h, h * 0.35, g) + uHill.w * g; peak = max(peak, g * step(0.4, g));
  }
  return h;
}
`;
export const SEA_V = COMMON + SEA_SUM + /* glsl */ `
layout(location = 0) in vec2 aRing;   // how far out (0 to 1), how far round (−1 to 1)
uniform vec4 uGrid;                   // the way it opens (x, z), half its angle, how near it begins
uniform float uGridFar;
out vec3 vP; out vec2 vPeak;
void main(){
  float r = aRing.x > 0.0 ? uGrid.w * pow(uGridFar / uGrid.w, aRing.x) : 0.0, a = aRing.y * uGrid.z;
  vec2 d = vec2(uGrid.x * cos(a) - uGrid.y * sin(a), uGrid.x * sin(a) + uGrid.y * cos(a));
  vec2 p = uEye.xz + d * r;
  float pk, th; float h = seaAt(p, pk, th) * (1.0 - smoothstep(uGridFar * 0.5, uGridFar * 0.9, r));
  vP = vec3(p.x, h, p.y); vPeak = vec2(pk, th);
  gl_Position = uVP * vec4(vP, 1.0);
}
`;
export const SEA_F = FRAG + SURFACE + SEA_SUM + /* glsl */ `
in vec3 vP; in vec2 vPeak;
uniform vec3 uSeaC[4];     // its deep, its body, its light, its foam
uniform vec4 uSeaK;        // x the light's path on it, y how much foam, z drawn lines, w how the sky shows in it
uniform vec3 uGlint;
uniform vec4 uHull;        // white water round a hull: x, z, its heading, how much
uniform vec4 uBeast;       // what goes by under it: x, z, its heading, its length (0 none)
uniform vec3 uBeastC;
void main(){
  vec2 p = vP.xz; float pk, th, a_, b_;
  float dist = length(vP - uEye), e = max(0.12, dist * 0.004);
  float h = seaAt(p, pk, th);
  vec3 n = normalize(vec3(h - seaAt(p + vec2(e, 0.0), a_, b_), e, h - seaAt(p + vec2(0.0, e), a_, b_)));
  vec3 v = normalize(uEye - vP);
  vec2 D = uWave[0].xy, Q = vec2(-D.y, D.x);
  float along = dot(p, Q), down = dot(p, D), L = uWave[0].z;
  vec2 warp = (no3(vec3(p * 0.012, uTwo * 0.004)).rg - 0.5);
  float steep = 1.0 - n.y;
  // Its tones, cut hard: deep in the troughs and on the faces turned from the light, its own colour, and the light through the tops.
  float t = dot(n, normalize(vec3(uSun.x, max(uSun.y, 0.25), uSun.z))) + warp.x * 0.35;
  vec3 c = mix(uSeaC[0], uSeaC[1], cut(t - 0.42, 0.01));
  float thin = pk + warp.y * 0.5;
  c = mix(c, uSeaC[2], cut(thin - 0.74, 0.012) * step(0.02, uWave[0].w) * 0.9);
  float fres = pow(1.0 - max(0.0, dot(n, v)), 4.0);
  c = mix(c, uAirC.rgb, cut(fres - 0.3 + warp.x * 0.3, 0.02) * uSeaK.w * 0.55);
  // The strokes the brush leaves: long lines that run down the falls and along the seas, each its own weight.
  if (uSeaK.z > 0.0) {
    float s = along * (13.0 / L) + warp.x * 5.0 + 0.6 * sin(down * 6.2831853 / L * 1.5);
    float i = floor(s), w = 0.05 + 0.2 * h1(i) * smoothstep(0.02, 0.35, steep);
    float br = no3(vec3(i * 0.17, down * 0.016 - uTwo * 0.02, 0.3)).g;
    float ln = (1.0 - cut(abs(fract(s) - 0.5) - w, 0.004)) * cut(br - 0.42, 0.03);
    float fd = 1.0 - smoothstep(0.12, 0.45, fwidth(s));
    c = mix(c, h1(i + 9.0) > 0.45 ? uSeaC[2] : uSeaC[0], ln * uSeaK.z * fd * smoothstep(0.01, 0.12, steep));
  }
  // A great lamp's beam on it: the falls toward the lamp take its colour, flat; the rest stays dark.
  float bm = beamAt(vP, vec3(0.0, 1.0, 0.0));
  if (bm > 0.0) {
    vec3 l = normalize(vec3(uBeam.x, uBeamUp, uBeam.y) - vP);
    float q = dot(n, l) + (no3(vec3(dot(p, vec2(0.96, -0.3)) * 0.016, dot(p, vec2(0.3, 0.96)) * 0.075, 0.6)).g - 0.5) * 0.34;
    c = mix(c, uSeaC[1] * 0.4 + uSeaC[2] * 0.6, bm * cut(q - 0.3, 0.012));
    c = mix(c, uSeaC[2], bm * cut(q - 0.5, 0.012));
  }
  float gl = uBeamC.w > 0.0 ? bm : 1.0;
  // The light's path: dashes of gold, longer the nearer, thronging under the sun.
  if (uSeaK.x > 0.0) {
    vec2 to = normalize(uSun.xz), r = p - uEye.xz; float q = dot(r, to), x = dot(r, vec2(-to.y, to.x));
    float wide = 0.13 + 0.05 * (no3(vec3(q * 0.01, 0.2, uTwo * 0.03)).r - 0.5), in_ = 1.0 - smoothstep(0.0, wide, abs(x) / max(q, 1.0));
    float lod = floor(log2(max(dist, 8.0) / 14.0)), sc = exp2(-lod);
    vec2 g = vec2(x * 0.11, q * 0.62) * sc; g.x += h1(floor(g.y)) * 7.0;
    float bit = no3(vec3(g.x * 0.33, floor(g.y) * 0.137, uTwo * 0.09 + lod * 0.2)).r;
    float dash = cut(bit - 0.86 + in_ * 0.52, 0.02) * (1.0 - cut(abs(fract(g.y) - 0.5) - 0.3 * in_ - 0.1, 0.02)) * step(0.0, q);
    c = mix(c, uGlint, dash * gl * uSeaK.x * smoothstep(0.0, 0.12, in_));
    vec2 g2 = p * 0.23 * sc; float b2 = no3(vec3(g2.x * 0.2, floor(g2.y * 2.0) * 0.171, 0.6 + uTwo * 0.03)).r;
    c = mix(c, uSeaC[2], cut(b2 - 0.78, 0.02) * (1.0 - cut(abs(fract(g2.y * 2.0) - 0.5) - 0.12, 0.03)) * 0.5);
  }
  float k0; float id = 9.0, ink = 0.75;
  // What goes by under it: a shape, longer than ships.
  if (uBeast.w > 0.0) {
    vec2 r = p - uBeast.xy; float s = sin(uBeast.z), co = cos(uBeast.z); r = vec2(r.x * co - r.y * s, r.x * s + r.y * co);
    // (Its long hood before, its head, and its arms trailing after it, each on its own wave.)
    float u = r.y / uBeast.w + 0.5, x = r.x / uBeast.w + warp.x * 0.012, in_ = -1.0;
    x -= sin(u * 5.0 - uT * 1.6) * 0.012;
    if (u > 0.0 && u < 1.0 && abs(x) < 0.4) {
    if (u > 0.56 && u < 1.0) { float q = (u - 0.56) / 0.44; in_ = 0.105 * pow(1.0 - q, 0.55) * (0.62 + 0.75 * sin(min(q * 3.4, 1.9))) - abs(x); }
    for (int k = 0; k < 7; k++) {
      float fk = float(k) - 3.0, back = 0.6 - u;
      float tip = 0.02 + 0.05 * abs(fk);
      if (back < 0.0 || u < tip) continue;
      float mid = fk * (0.017 + back * 0.075) + sin(u * 13.0 + uT * 2.4 + fk * 1.7) * back * 0.05;
      in_ = max(in_, 0.022 * pow(clamp((u - tip) / (0.6 - tip), 0.0, 1.0), 0.6) - abs(x - mid));
    }
    c = mix(c, uBeastC, cut(in_, 0.0006) * 0.94);
    // (One of its eyes, a long way down.)
    vec2 e = vec2(x - 0.063, u - 0.665) * 40.0; e.x += 0.22 * e.y;
    float lid = 0.42 * (1.0 - e.y * e.y) - abs(e.x), slit = 0.1 * (1.0 - e.y * e.y * 1.3) - abs(e.x);
    c = mix(c, mix(vec3(0.95, 0.34, 0.06), vec3(1.0, 0.72, 0.2), 1.0 - cut(length(e) - 0.42, 0.02)), cut(lid, 0.015) * (1.0 - cut(slit, 0.015)));
    }
  }
  c = onWater(c, vP, n);
  // White water: a claw of it over every crest that breaks, its lower edge hooked and fingered.
  if (uSeaK.y > 0.0) {
    float per = 6.2831853, past = th - per * floor(th / per + 0.5);           // radians past the crest, ahead of it +
    past = uHill.w > 0.0 ? past : past;
    float setn = no3(vec3(along / L * 0.31, floor(th / per + 0.5) * 0.21, 0.4)).r;
    float reach = (pk - 0.86 + (setn - 0.5) * 0.7) * 1.3 * uSeaK.y;
    vec2 q = vec2(along * 9.0 / L + warp.x, (past * 1.15 - 0.12 - max(0.0, reach) * 1.5) * 1.7);
    float m = reach > 0.0 ? claws(q, 0.6, floor(th / per + 0.5)) : -1.0;
    float back = cut(0.35 + reach + past, 0.02);
    float foam = cut(m, 0.01) * back;
    float lace = cut(no3(vec3(p * 0.05, 0.2)).b * 0.6 + no3(vec3(p * 0.13, 0.7)).b * 0.4 - 0.34 - smoothstep(0.0, 1.9, -past) * 0.5, 0.02) * step(past, 0.1) * smoothstep(-2.0, -0.3, past) * step(0.05, reach);
    if (foam > 0.5 || lace > 0.5) { c = mix(uSeaC[3] * mix(uShade, vec3(1.0), 0.35), uSeaC[3], cut(t - 0.3 + (no3(vP * 0.05).g - 0.5) * 0.9, 0.02)); id = 21.0; ink = 1.0; c = lantern(c, uSeaC[3], vP, n); }
  }
  if (uHull.w > 0.0) {
    vec2 r = p - uHull.xy; float s = sin(uHull.z), co = cos(uHull.z); r = vec2(r.x * co - r.y * s, r.x * s + r.y * co);
    float q = length(r / vec2(0.78, 1.9)) - 1.0 + (no3(vec3(p * 0.3, uTwo * 0.4)).b - 0.5) * 0.7;
    float wake = abs(r.x) - 0.35 - 0.24 * max(0.0, -r.y - 0.5) + (no3(vec3(p * 0.21, uTwo * 0.2)).b - 0.5) * 1.4;
    float w = max(1.0 - cut(q - 0.16 * uHull.w, 0.02), (1.0 - cut(wake, 0.02)) * step(r.y, -0.6) * cut(no3(vec3(p * 0.11, 0.5)).g - 0.42 - smoothstep(0.0, 11.0 * uHull.w, -r.y) * 0.6, 0.02));
    if (w > 0.5) { c = lantern(uSeaC[3] * mix(uShade, vec3(1.0), 0.45), uSeaC[3], vP, n); id = 22.0; }
  }
  c = air(c, vP, k0);
  put(c, ink * (1.0 - k0), vec3(n.x, n.z, n.y), id);
}
`;

/** The great wave: a wall drawn from a section of itself (uProf), leaning over, its face ruled with the brush. */
export const WALL_SUM = /* glsl */ `
uniform vec2 uProf[42];   // its section, foot to lip to back: how far out, how high (its height 1); as it comes to land three of them, each its own age (./breaker.ts)
uniform vec4 uWallB;      // how ragged its lip is, how far its ends bend back, how far that has run along it, 1: this is its back
uniform vec4 uWall;       // how high, how long its crest is, how far its ends fall away, its chance
uniform vec4 uAges;       // where along it she is, how far it takes to be the first of the three, the last; 1: it has three
uniform vec4 uAgesK;      // how old each is; how far out it reaches for its height
uniform mat4 uM;
uniform vec4 uKeel;       // her on it: where (x, z), her heading, how much white water there is about her
uniform vec4 uLet;        // the land on either side of it (x, x), how much that takes of it, how torn its front
vec2 profOf(float v, int o){
  float s = clamp(v, 0.0, 1.0) * 13.0; int i = min(int(s), 12); float f = s - float(i);
  vec2 a = uProf[o + max(i - 1, 0)], b = uProf[o + i], c = uProf[o + i + 1], d = uProf[o + min(i + 2, 13)];
  return 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * b - a - 3.0 * c + d) * f * f * f);
}
vec2 ages(float x){ return uAges.w < 0.5 ? vec2(0.0) : vec2(smoothstep(0.0, uAges.y, uAges.x - x), smoothstep(0.0, uAges.z, x - uAges.x)); }
vec2 profAt(float v, vec2 w){
  vec2 q = profOf(v, 0);
  if (w.x > 0.0) q = mix(q, profOf(v, 14), w.x); else if (w.y > 0.0) q = mix(q, profOf(v, 28), w.y);
  return q;
}
float ageAt(float x){ vec2 w = ages(x); return mix(mix(uAgesK.y, uAgesK.x, w.x), uAgesK.z, w.y); }
float billow;   // how high it is heaved here, 0 in the crease between two to 1
vec3 wallAt(float u, float v){
  float w = 0.5 * sin(u * 3.1 + uWall.w) + 0.3 * sin(u * 7.3 + 2.0 * uWall.w);
  float tall = uWall.x * (1.0 - uWall.z * smoothstep(0.1, 1.0, abs(u))) * (1.0 + 0.07 * w);
  float x = u * uWall.y; vec2 q = profAt(v, ages(x));
  float up = uWallB.w > 0.5 ? 1.0 - 0.75 * v : smoothstep(0.35, 0.75, v), ph = uWallB.z;
  // (Heaps that run along the lip: great ones, and smaller on them; each stands higher and is thrown further.)
  float a = 0.5 * sin(x * 0.047 + ph * 0.6) + 0.3 * sin(x * 0.121 - ph * 0.9 + 1.7) + 0.2 * sin(x * 0.29 + ph * 1.4 + 0.6), b = 0.6 * sin(x * 0.083 - ph * 0.7 + 2.4) + 0.4 * sin(x * 0.21 + ph * 1.1);
  // (By her it is thrown no further than its section says: the eye is close to it there.)
  b *= smoothstep(4.0, 46.0, abs(x - 8.0));
  tall *= 1.0 + uWallB.x * 0.2 * a * up;
  if (uAges.w > 0.5) {
    q.x *= uAgesK.w; tall *= 1.0 - uLet.z * 0.97 * max(smoothstep(uLet.y, uLet.y + 9.0, x), 1.0 - smoothstep(uLet.x - 9.0, uLet.x, x));
    q.y *= 1.0 + 0.16 * uLet.w * (0.55 * sin(x * 0.67 + ph * 0.8 + 0.4) + 0.3 * sin(x * 1.43 - ph * 1.2 + 2.1) + 0.15 * sin(x * 2.9 + ph * 1.7)) * (uWallB.w > 0.5 ? 1.0 - v : 1.0);
    q.x += uLet.w / uWall.x * (0.5 * sin(x * 0.41 + ph * 0.5) + 0.3 * sin(x * 0.93 - ph * 0.8 + 1.7) + 0.2 * sin(x * 1.9 + ph + 0.6)) * (uWallB.w > 0.5 ? 0.0 : 1.0 - v);
  }
  float z = q.x * uWall.x * (1.0 + 0.12 * w * (uWallB.w > 0.5 ? 1.0 - v : v)) + uWallB.x * uWall.x * 0.13 * b * up - (uWallB.y > 0.0 ? uWallB.y : uWall.x * 0.35) * u * u;
  vec2 heap = vec2(0.0); billow = 0.5;
  if (uAges.w > 0.5) {
    // (Broken, it heaves up in billows, that come over its top and tumble down its front. Not under her.)
    float old = ageAt(x), on = smoothstep(0.45, 1.2, old) * smoothstep(1.2, 3.2, length(vec2(x - uAges.x, (v - 0.15) * 12.0))) * smoothstep(1.3, 3.4, length(vec2(x + uM[3].x, z + uM[3].z) - uKeel.xy)), run = uWallB.w > 0.5 ? 1.0 + v : v, big = clamp(tall, 0.6, 14.0);
    if (on > 0.0) {
      float s = 0.2 / (0.75 + big * 0.33), y = run * big * 2.2 + uT * big * 0.5, l = no3(vec3(x * s, y * s, 0.13)).b, m = no3(vec3(x * s * 2.3, y * s * 2.3 + uT * 0.05, 0.61)).b;
      billow = mix(0.5, clamp(l * 0.75 + m * 0.6 - 0.02, 0.0, 1.0), on);
      float puff = (sqrt(max(0.0, l)) - 0.4) * 0.34 + (sqrt(max(0.0, m)) - 0.4) * 0.15;
      heap = vec2(0.75, 0.9) * puff * on * big * (uWallB.w > 0.5 ? 1.0 - smoothstep(0.35, 0.8, v) : smoothstep(0.0, 0.24, v)) * mix(1.0, 0.75, smoothstep(2.0, 3.0, old));
    }
  }
  return vec3(x, q.y * tall + heap.y, z + heap.x);
}
`;
export const WALL_V = COMMON + WALL_SUM + /* glsl */ `
layout(location = 0) in vec2 aUV;
out vec3 vP, vN; out vec2 vUV; out float vAge, vBillow;
void main(){
  // (Its rows closer together by us, when it is long.)
  float ux = uWallB.y > 0.0 ? aUV.x * mix(uAges.w > 0.5 ? 0.13 : 0.25, 1.0, aUV.x * aUV.x) : aUV.x;
  vec3 p = wallAt(ux, aUV.y); vBillow = billow; vec3 a = wallAt(ux + 0.002, aUV.y), b = wallAt(ux, min(aUV.y + 0.004, 1.0)), b0 = wallAt(ux, max(aUV.y - 0.004, 0.0));
  vN = normalize(mat3(uM) * cross(a - p, b - b0)); vP = (uM * vec4(p, 1.0)).xyz; vUV = vec2(ux, uWallB.w > 0.5 ? 1.0 - aUV.y : aUV.y);
  vAge = uAges.w > 0.5 ? ageAt(ux * uWall.y) : -1.0;
  gl_Position = uVP * vec4(vP, 1.0);
}
`;
const WALL_ANY = FRAG + SURFACE + /* glsl */ `
in vec3 vP, vN; in vec2 vUV; in float vAge, vBillow;
uniform vec4 uWall, uWallB;
uniform vec4 uDawn;         // the morning through it where it is thin: its colour, how much
uniform vec4 uKeel; uniform float uKeelY;   // (and how high she is)
uniform vec3 uWallC[5];     // near black, deep, body, the light through it, foam
uniform vec4 uWallK;        // where the foam of the lip begins (of its section), how the strokes run up it, the light through its top, how much foam falls down it
uniform float uFoot;   // how high over the sea it begins: what is lower has run out on the water in foam (near only)
uniform float uNear;   // 1: she and we are on it: strokes of its own size by us, and no lantern's light on it
uniform vec4 uEyeAt;        // an eye in it: where (u, v), its half breadth (world), how far it is open (0 to 1)
uniform vec4 uEyeK;         // where it looks (x, y), how far its light carries, how much of the beast shows
uniform vec3 uEyeC[4];      // its white-hot, its iris, its rim, the light it throws in the water
const float PI = 3.14159265;
const vec3 SKIN = vec3(0.17, 0.075, 0.185);   // the one skin it has (./arm.ts), as the storm's light leaves it
float ell(vec2 p, vec2 r){ return (length(p / r) - 1.0) * min(r.x, r.y); }
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  float H = uWall.x;
  vec2 p = vec2(vUV.x * uWall.y, vUV.y * H * 1.75);       // the face laid flat, world units
  vec2 q = p; float lidk = 0.0, od = 1e3; vec2 ed = vec2(0.0);
  float open = uEyeAt.w, R = uEyeAt.z;
  if (R > 0.0) {
    // The strokes part and run round what is in the water: the wave's own lines are its lids and its brow.
    ed = p - vec2(uEyeAt.x * uWall.y, uEyeAt.y * H * 1.75);
    ed.y += ed.x * 0.16;
    od = length(ed / vec2(1.0, 0.72));
    float pull = exp(-pow(od / (R * 1.9), 2.0));
    q.x += ed.x * pull * -0.62; q.y += 0.0;
    lidk = pull;
  }
  float v = vUV.y;
  vec2 warp = no3(vec3(q * 0.006, 0.2)).rg - 0.5;
  float fine = no3(vec3(q * 0.03, uTwo * 0.03)).g - 0.5;
  // Strokes up the face, gathering toward the lip: broad bands of its three blues, a pale line down the side of some.
  float gather = mix(1.0, 0.55, smoothstep(0.1, 0.75, v));
  float sx = q.x / (H * 0.052) + warp.x * 2.3 + sin(q.y / H * 2.6 + q.x * 0.012) * 1.5 * uWallK.y;
  float i = floor(sx), f = fract(sx), r = h1(i), r2 = h1(i + 31.0);
  float flow = no3(vec3(i * 0.193, q.y * 0.007 - uTwo * 0.055 * (0.5 + r), 0.7)).r;
  float edge = 0.5 + (flow - 0.5) * 0.9;
  vec3 c = uWallC[1];
  float band = cut(edge * 0.86 - abs(f - 0.5) * 1.7 + 0.12 * fine, 0.01);
  c = mix(c, r > 0.62 ? uWallC[2] : r > 0.3 ? mix(uWallC[1], uWallC[2], 0.45) : uWallC[0], band);
  float hair = 1.0 - cut(abs(f - 0.12 - 0.72 * r2) - 0.045 * smoothstep(0.34, 0.62, flow), 0.006);
  c = mix(c, r2 > 0.5 ? uWallC[3] : uWallC[0], hair * cut(flow - 0.36, 0.02));
  // The foot of it in the dark; the light coming through where it is thin.
  c = mix(c, uWallC[0], (1.0 - cut(v - 0.1 - 0.12 * (flow - 0.4), 0.01)) * 0.4);
  float thin = cut(v - 0.52 - 0.2 * (flow - 0.5) + 0.04 * sin(sx * 2.0), 0.012) * uWallK.z;
  c = mix(c, mix(c, uWallC[3], 0.62), thin * (0.55 + 0.45 * band));
  // By us, its own water rushing up it, the way she goes.
  if (uNear > 0.5) {
    float by = 1.0 - smoothstep(8.0, 46.0, length(vP - uEye));
    if (by > 0.0) {
    vec2 s = vec2(q.x * 0.8 - q.y * 0.6, q.x * 0.6 + q.y * 0.8); s.x += 1.6 * sin(s.y * 0.11) + 5.0 * (no3(vec3(s * 0.012, 0.6)).r - 0.5);
    c = mix(c, uWallC[1], by * 0.85);
    for (int k = 0; k < 2; k++) {
      float w = k == 0 ? 0.8 : 0.3, x = s.x / w, j = floor(x), g = fract(x) - 0.5, a = h1(j + float(k) * 51.0), run = no3(vec3(j * 0.171, s.y * 0.02 - uTwo * 0.22 * (0.6 + a), 0.3 + float(k) * 0.4)).r;
      float on = step(a * 0.85, by) * cut((run - 0.3) * (k == 0 ? 1.8 : 0.8) - abs(g), 0.03);
      if (on > 0.0) c = mix(c, k == 0 ? (a > 0.5 ? mix(uWallC[2], uWallC[3], 0.18) : a > 0.25 ? uWallC[0] : mix(uWallC[1], uWallC[2], 0.7)) : (a > 0.93 ? uWallC[4] : a > 0.55 ? uWallC[3] : a > 0.3 ? mix(uWallC[2], uWallC[3], 0.4) : uWallC[2]), on);
    }
    }
  }
  float lo = 1.0 - v;
  c = mix(c, c * uShade, (1.0 - cut(dot(n, uSun) + 0.2 + fine * 0.3, 0.02)) * 0.35);
  float id = 31.0, ink = 1.0;
  // The beast in it: arms behind the water, their cups in rows; and its eye.
  if (uEyeK.w > 0.0 && R > 0.0) {
    float near = 1.0 - smoothstep(R * 1.2, R * 6.0, od);
    for (int k = 0; k < 4; k++) {
      float fk = float(k), side = k < 2 ? -1.0 : 1.0;
      vec2 a = ed / R; a.x *= side;
      float x = a.x - 1.1 - fk * 0.12, mid = -0.9 + 1.55 * mod(fk, 2.0) + 0.75 * sin(x * (0.8 + 0.13 * fk) + fk * 2.1 + uT * 0.7) + 0.13 * x * x * (mod(fk, 2.0) * 2.0 - 1.0);
      float w = 0.52 * exp(-max(x, 0.0) * 0.2) * smoothstep(-0.9, 0.4, x), d = w - abs(a.y - mid);
      float in_ = cut(d, 0.006) * smoothstep(-0.4, 0.2, x) * uEyeK.w;
      c = mix(c, SKIN, in_ * 0.94);
      c = mix(c, mix(SKIN * 1.7, uEyeC[2] * 0.62, near * near), in_ * (1.0 - cut(d - w * 0.16, 0.006)) * 0.8);
      float sx2 = x * 3.1, cu = length(vec2(fract(sx2) - 0.5, (a.y - mid + w * 0.42) * 3.1 / 1.0)) ;
      float cup = (1.0 - cut(cu - 0.34 * (0.4 + w), 0.02)) * step(0.0, x);
      float cup2 = 1.0 - cut(cu - 0.17 * (0.4 + w), 0.02);
      c = mix(c, mix(vec3(0.43, 0.27, 0.37), mix(uEyeC[2], uEyeC[1], 0.35) * 0.85, near * near), in_ * cup);
      c = mix(c, SKIN * 0.5, in_ * cup * cup2);
    }
  }
  if (R > 0.0 && open > 0.0) {
    vec2 a = ed / R;
    // Its light in the water: three flat rings, torn by the strokes.
    float g = od / R + (flow - 0.5) * 1.1 + (r - 0.5) * 0.35, car = uEyeK.z * open;
    // (Its head about the eye is the same dark skin; the eye's own fire lights it close by, and only there.)
    c = mix(c, SKIN * (0.8 + 0.45 * step(0.5, r)), (1.0 - cut(g - 4.1 * car, 0.02)) * 0.9 * uEyeK.w);
    c = mix(c, vec3(0.36, 0.1, 0.12), 1.0 - cut(g - 2.75 * car, 0.02));
    c = mix(c, vec3(0.62, 0.2, 0.09), 1.0 - cut(g - 2.05 * car, 0.02));
    c = mix(c, vec3(0.86, 0.36, 0.12), 1.0 - cut(g - 1.6 * car, 0.02));
    // The lids: two arcs, the upper heavier, drawn down at its inner end.
    float x = a.x, up = (0.66 * open) * sqrt(max(0.0, 1.0 - x * x)) * (1.0 + 0.3 * x) + 0.07 * x, dn = -(0.6 * open) * sqrt(max(0.0, 1.0 - x * x)) * (1.0 - 0.15 * x) + 0.07 * x;
    float in_ = min(up - a.y, a.y - dn);
    float wide = sqrt(max(0.0, 1.0 - x * x / 1.42)), rim = cut(min((0.68 * open + 0.15) * wide * (1.0 + 0.3 * x) + 0.07 * x - a.y, a.y + (0.62 * open + 0.08) * wide - 0.07 * x) - 0.006, 0.004);
    // The folds of the skin over it, three strokes of the brush, thick in their middles.
    for (int k = 0; k < 3; k++) {
      float fk = float(k), at = (0.98 + 0.25 * fk) * sqrt(max(0.0, 1.0 - x * x / (2.1 + fk))) * (1.0 + 0.28 * x) + 0.07 * x;
      c = mix(c, uWallC[0], (1.0 - cut(abs(a.y - at) - 0.045 * (1.0 - 0.22 * fk) * max(0.0, 1.0 - x * x / (1.5 + fk * 0.5)) + 0.006, 0.004)) * uEyeK.w * step(0.3, open));
    }

    c = mix(c, uWallC[0] * 0.55, rim);
    float glowRim = cut(in_ + 0.055, 0.004) * step(abs(x), 1.0);
    c = mix(c, uEyeC[2], glowRim);
    if (in_ > 0.0 && abs(x) < 1.0) {
      vec2 l = a - uEyeK.xy * 0.3; float rr = length(l * vec2(1.0, 1.0)), an = atan(l.y, l.x);
      c = mix(uEyeC[2] * 0.5, uEyeC[2], cut(0.86 - rr + 0.06 * (no3(vec3(l * 0.4, 0.1)).r - 0.5), 0.01));
      float ray = no3(vec3(cos(an) * 0.45, sin(an) * 0.45, 0.33)).g;
      c = mix(c, uEyeC[1], cut(0.62 + 0.22 * (ray - 0.5) - rr, 0.006));
      c = mix(c, uEyeC[0], cut(0.4 + 0.5 * (ray - 0.5) - rr, 0.006));
      c = mix(c, uEyeC[2] * 0.75, cut(ray - 0.6, 0.02) * cut(0.62 - rr, 0.01) * cut(rr - 0.2, 0.01) * 0.75);
      float slit = 0.115 * (1.35 - open * 0.5) * sqrt(max(0.0, 1.0 - pow(abs(l.y) / 0.56, 1.7))) - abs(l.x + 0.05 * l.y);
      c = mix(c, uWallC[0] * 0.3, cut(slit, 0.004) * step(abs(l.y), 0.56));
      c = mix(c, uWallC[0] * 0.5, (1.0 - cut(in_ - 0.11 - 0.05 * x, 0.006)) * step(0.0, a.y - 0.02));
      c = mix(c, vec3(1.0), 1.0 - cut(ell(l - vec2(-0.24, 0.24), vec2(0.1, 0.075)), 0.004));
      c = mix(c, vec3(1.0), 1.0 - cut(length(l - vec2(0.17, -0.2)) - 0.035, 0.004));
      id = 33.0;
    } else if (rim > 0.5) id = 32.0;
  }
  // White water: the lip's, clawing down over the face; and torn threads of it running down.
  float hang = uWallK.w;
  vec2 cp = vec2(p.x / (H * 0.085) + warp.x * 1.2, (uWallK.x - v) * 17.0 - 0.2 - hang * (0.6 + 1.5 * no3(vec3(p.x * 0.006, 0.3, 0.9)).r));
  float m = uNear > 0.5 ? -1.0 : claws(cp, 0.5, 7.0);
  float drip = no3(vec3(q.x * 0.022, q.y * 0.004 + uTwo * 0.03, 0.15)).b * 0.62 + no3(vec3(q.x * 0.06, q.y * 0.014 + uTwo * 0.05, 0.4)).b * 0.38;
  float thread = cut(drip - 0.72 + hang * 0.1 - 0.42 * smoothstep(uWallK.x, uWallK.x - 0.38, v), 0.01);
  float foam = max(cut(m, 0.008), thread * step(0.25, v) * step(R * 1.35, od));
  if (foam > 0.5 && uNear < 0.5) {
    float l = no3(vec3(p.x * 0.02, p.y * 0.009, 0.5)).b * 0.75 + no3(vec3(p * vec2(0.055, 0.03), 0.2)).b * 0.25 + (v - uWallK.x) * 1.1;
    vec3 low = uWallC[4] * vec3(0.4, 0.56, 0.84), fo = mix(low, mix(low, uWallC[4], 0.55), cut(l - 0.36, 0.012));
    fo = mix(fo, uWallC[4], cut(l - 0.5, 0.012));
    c = fo; id = 34.0;
  }
  if (uNear > 0.5) {
    // The morning comes through it where it is thin: green, and gold right under the lip.
    bool rear = uWallB.w > 0.5; foam = 0.0;
    if (uDawn.w > 0.0) {
      float up = v - 0.4 + 0.1 * (flow - 0.5) + 0.03 * sin(sx * 1.7), on = (rear ? 0.0 : 1.0) * uDawn.w * (1.0 - smoothstep(0.8, 1.6, vAge));
      c = mix(c, mix(c, uDawn.rgb * vec3(0.16, 0.66, 1.16), 0.7), on * cut(up, 0.01) * (0.55 + 0.45 * band));
      c = mix(c, uDawn.rgb * vec3(0.5, 0.99, 1.24), on * cut(up - 0.13, 0.01) * (0.3 + 0.5 * cut(flow - 0.45, 0.02)));
      c = mix(c, uDawn.rgb, on * cut(up - 0.27, 0.01) * 0.6 * cut(flow - 0.38, 0.02));
    }
    // (White water's own tones: bright on its billows, blue in the creases between them, and the sea's own blue at the very bottom of those.)
    float sun = dot(n, normalize(uSun * vec3(1.0, 1.0, 0.4) + vec3(-0.35, 0.5, 0.2)));
    float l = -0.07 + 0.52 * sqrt(max(0.0, vBillow)) + 0.24 * (sun - 0.5) + 0.5 * (no3(vec3(vP.x * 0.075, vP.y * 0.09, vP.z * 0.065 - uTwo * 0.07)).b - 0.44) + 0.2 * (no3(vec3(vP.x * 0.2, vP.y * 0.24, vP.z * 0.17 - uTwo * 0.18)).b - 0.44);
    vec3 low = uWallC[4] * vec3(0.6, 0.755, 0.94), froth = mix(low, mix(low, uWallC[4], 0.62), cut(l - 0.4, 0.012));
    froth = mix(froth, uWallC[4], cut(l - 0.5, 0.012)); froth = mix(froth, mix(uWallC[2], uWallC[3], 0.5), (1.0 - cut(l - 0.21, 0.012)) * 0.75);
    float old = clamp(vAge, 0.0, 3.0), shed = smoothstep(0.25, 1.9, old);
    if (vAge < 1.95) for (int k = 0; k < 5; k++) {
      float fk = float(k), at = -(rear ? 1.0 : 1.35) * shed + (rear ? 0.95 - fk * 0.13 : 0.93 - fk * 0.062) + (rear ? 0.12 : 0.05) * (no3(vec3(p.x * 0.013, fk * 0.37, uTwo * 0.02)).r - 0.5), y = (v - at) * H * (rear ? 3.6 : 1.75);
      // (Its torn edge is only so deep: past it, all of it or none.)
      if (y < -6.5) continue;
      if (y < 0.0 && claws(vec2(p.x * (0.27 + 0.07 * fk) + warp.x * 2.0, -y * (0.3 + 0.04 * fk) - 0.1), 0.6, fk * 5.0 + 3.0) <= 0.0) continue;
      float hole = no3(vec3(p.x * 0.11 + fk * 0.3, y * 0.03, 0.2 + fk * 0.17)).b * 0.55 + no3(vec3(p.x * 0.3, y * 0.08 + fk * 0.21, 0.6)).b * 0.45;
      if (hole < 0.24 + 0.07 * fk + 0.02 * min(y, 14.0)) continue;
      // (Bright at its torn edge, blue where the sheet before it hangs over.)
      float s = min(y * 0.13, mix(9.0, 0.3 + 0.03 * y, smoothstep(0.3, 1.2, old))) + (no3(vec3(p.x * 0.16, y * 0.06, fk * 0.2)).g - 0.5) * 1.6;
      c = mix(uWallC[4], vec3(0.5, 0.72, 0.9), cut(s - 0.35 + 0.05 * fk, 0.02)); c = mix(c, mix(uWallC[2], uWallC[3], 0.45), cut(s - 0.8, 0.02));
      if (vAge > 0.45) c = froth;
      foam = 1.0; id = 34.0 + fk; break;
    }
    if (vAge > 0.0) {
    // Broken, it is white water all through: lumps on lumps, blue in their hollows, and the sea seen in rents of it far behind.
    float whole = smoothstep(1.0, 1.95, vAge);
    // (Run out, it is white only at its front and in what that leaves: behind it the sea comes after, clear, foam drawn out on it.)
    float far = uWallB.w > 0.5 ? 1.0 + (1.0 - v) : v, rent = smoothstep(1.9, 2.8, vAge) * smoothstep(0.4, 0.8, far + 0.3 * (no3(vec3(vP.xz * 0.05, 0.4)).r - 0.5));
    // (Nearly gone, its front thins with the rest: the clear sheet runs on from there.)
    rent = max(rent, smoothstep(1.2, 0.5, H) * step(1.9, vAge));
    if (rent > 0.02) {
      float net = min(no3(vec3(vP.x * 0.2 + warp.x * 0.3, vP.z * 0.13, 0.35)).b, no3(vec3(vP.x * 0.44, vP.z * 0.3, 0.6)).b * 1.2);
      vec3 sea = mix(uWallC[2], uWallC[3], 0.55); sea = mix(sea, mix(uWallC[3], vec3(0.72, 0.92, 0.9), 0.35), cut(no3(vec3(vP.x * 0.11, vP.z * 0.3, 0.8)).g - 0.52, 0.02));
      // (As it goes down it opens, hole by hole between its foam, on the sea that is there; and far out it has done so already.)
      float full = smoothstep(0.1, 1.5, vP.y + 0.6 * (no3(vec3(vP.xz * 0.04, 0.9)).r - 0.5)) * (1.0 - smoothstep(12.0, 40.0, length(vP.xz - uKeel.xy)) * smoothstep(7.0, 2.5, H));
      if (net > mix(0.2, 1.05, full) || full < 0.03) discard;
      if (rent > 0.5 || net > 0.3) { c = mix(sea, uWallC[4], 1.0 - cut(net - 0.5 + 0.22 * rent, 0.015)); foam = 1.0; id = 34.0; ink = 0.2; whole = 0.0; }
    }
    if (whole > 0.0 && l + 0.6 > 1.6 - whole * 1.5) {
      c = froth; foam = 1.0; id = 34.0; ink = 0.6;
      }
  }
  }
  if (uNear > 0.5 && uKeel.w > 0.0 && uWallB.w < 0.5) {
    // White water she tears out of it: a collar at her waterline, and what streams from her back up the face.
    vec2 r = vP.xz - uKeel.xy; float s = sin(uKeel.z), o = cos(uKeel.z); r = vec2(r.x * o - r.y * s, r.x * s + r.y * o); 
    // (No water within her: over her deck it is cut out in her own shape.)
    if (length(r / vec2(0.5, 1.45)) < 1.0 && abs(vP.y - uKeelY) < 1.6) discard;
    r.y -= max(0.0, vP.y - uKeelY - 0.4) * step(r.y, 0.0);
    float torn = no3(vec3(vP.xz * 0.24, uTwo * 0.35)).b * 0.6 + no3(vec3(vP.zx * 0.62, uTwo * 0.5)).b * 0.4 - 0.42, q2 = 0.2 * uKeel.w - (length(r / vec2(0.72, 1.75)) - 1.0) + torn * 1.3;
    float wake = 0.22 + 0.34 * max(0.0, -r.y - 0.9) - abs(r.x) + torn * 1.7, far = no3(vec3(r.x * 0.34, r.y * 0.1 + uTwo * 0.3, 0.5)).b - 0.3 - 0.085 * max(0.0, -r.y - 1.0) - 0.5 * smoothstep(2.0, 9.0, -r.y);
    if (q2 > 0.0 || (wake > 0.0 && r.y < -0.5 && far > 0.0)) { c = mix(uWallC[4] * vec3(0.62, 0.78, 0.96), uWallC[4], cut(max(q2, min(wake, far * 2.0)) - 0.16, 0.02)); id = 34.0; ink = 0.25; }
  }
  if (uNear > 0.5 && uWallB.w > 0.5 && uDawn.w > 0.5 && vP.y < 0.05 * H) discard;
  if (uNear > 0.5 && uWallB.w < 0.5) {
    // Its foot: not a rim where it goes under, but white water run out in lobes.
    float low = vP.y - uFoot - min(1.0, H / 40.0) * (3.4 * (no3(vec3(vP.xz * 0.021, uTwo * 0.03)).r - 0.5) + 1.3 * (no3(vec3(vP.xz * 0.075, 0.4 + uTwo * 0.04)).g - 0.5));
    if (low < 0.0) discard;
    float lace = no3(vec3(vP.xz * 0.05, 0.8)).b;
    if (low < 0.9 * lace) { c = uWallC[4]; ink = 0.0; } else if (low < 1.9 * lace) { c = mix(uWallC[2], uWallC[3], 0.7); ink = 0.0; }
  }
  if (uNear < 0.5) c = foam > 0.5 ? ember(c, uWallC[4], vP, n) : onWater(c, vP, n);
  float k; c = air(c, vP, k);
  // (Its ends go into spray and the dark.)
  if (uWallB.y > 0.0) { float e = smoothstep(0.45, 0.92, abs(vUV.x) + 0.12 * (flow - 0.5)); c = mix(c, uAirB.rgb * 1.15, e); ink *= 1.0 - e; if (uNear > 0.5) { ink *= 1.0 - smoothstep(0.35, 0.8, k); if (max(e, k) > 0.95) id = 30.0; } }
  put(c, ink * (1.0 - 0.7 * k), n * 0.25, id);
}
`;
/** Two waves out of the one drawing, each a program of its own with only what it needs (they are built side by side, and sooner): the beast's, with its eye; the great one she is carried up, near by. */
export const WALL_F = WALL_ANY.replace(/uniform float uNear;/, 'const float uNear = 0.0;');
export const TIDE_F = WALL_ANY.replace(/uniform float uNear;/, 'const float uNear = 1.0;').replace(/uniform vec4 uEyeAt;/, 'const vec4 uEyeAt = vec4(0.0);').replace(/uniform vec4 uEyeK;/, 'const vec4 uEyeK = vec4(0.0);');

/** The bay's floor and its beach (Look 13), laid flat over the game's own and seen through: where the wave has drawn the water off it; wet; under the last of the wave, a clear sheet with a lace of foam; and what that leaves. */
const STRAND_SUM = /* glsl */ `
uniform sampler2D tShore;  // how far up from the water's edge a place is (-16 to 16 columns), over the bay
uniform vec4 uShoreAt;     // where that lies (x, z), one over how wide and how long it is
uniform vec4 uStrand;      // how high the strand lies over the sea
float shore(vec2 p){ return textureLod(tShore, (p - uShoreAt.xy) * uShoreAt.zw, 0.0).r * 32.0 - 16.0; }
`;
export const STRAND_V = COMMON + STRAND_SUM + /* glsl */ `
layout(location = 0) in vec2 aUV;
out vec3 vP;
void main(){
  vec2 p = uShoreAt.xy + vec2(aUV.x * 0.5 + 0.5, aUV.y) / uShoreAt.zw;
  vP = vec3(p.x, 0.02 + uStrand.x * smoothstep(-0.4, 0.5, shore(p)), p.y);
  gl_Position = uVP * vec4(vP, 1.0);
}
`;
export const STRAND_F = FRAG + SURFACE + STRAND_SUM + /* glsl */ `
in vec3 vP;
uniform vec4 uWater;       // how far up the sand the sheet stands, how far out the bay is drawn off, how far up it has been wet, how much of the sheet is there
uniform vec4 uWaterK;      // how much foam lies where it was, how wet, the morning, how torn its edge is
void main(){
  vec2 q = vP.xz; float d = shore(q), n1 = no3(vec3(q * 0.05, 0.3)).r - 0.5, n2 = no3(vec3(q * 0.17, 0.7)).g - 0.5, n3 = no3(vec3(q * 0.42, 0.2)).g - 0.5, day = uWaterK.z;
  vec3 c = vec3(0.0); float al = 0.0;
  #define LAY(v, k) { float k_ = (k); c = mix(c, v, k_ / max(1e-4, k_ + al * (1.0 - k_))); al = k_ + al * (1.0 - k_); }
  vec3 sand = mix(vec3(0.5, 0.33, 0.36), vec3(0.71, 0.45, 0.4), day), wet = sand * vec3(0.84, 0.8, 0.86), sky = mix(vec3(0.62, 0.56, 0.68), vec3(0.96, 0.78, 0.72), day), pale = mix(vec3(0.78, 0.85, 0.97), vec3(1.0, 0.99, 0.96), day);
  float back = uWater.y;
  if (back > 0.05) {
    float in_ = d + back + (n1 * 6.0 + n2 * 2.0) * smoothstep(0.0, 4.0, back), on = 1.0 - smoothstep(-0.7, 0.5, d + n3);
    // (It ends nowhere on a line: out there the sea lies over it again.)
    vec2 rim = (q - uShoreAt.xy) * uShoreAt.zw; float room = min(min(rim.x, 1.0 - rim.x), min(rim.y, 1.0 - rim.y)); on *= smoothstep(0.02, 0.2, room + 0.12 * n1);
    LAY(mix(vec3(0.16, 0.34, 0.5), vec3(0.3, 0.62, 0.66), day), 0.8 * smoothstep(-8.0, -1.0, in_) * on)
    LAY(mix(vec3(0.36, 0.6, 0.66), vec3(0.62, 0.84, 0.78), day), 0.7 * cut(in_ + 1.6, 0.03) * on)
    // (Its last edge, going out: a pale line; then the floor, in ripples, with the sky lying in what is left between them.)
    LAY(pale, 0.9 * cut(in_ + 0.35, 0.03) * on)
    LAY(wet, cut(in_, 0.03) * on)
    float rip = sin(d * 5.2 + n1 * 14.0 + n2 * 7.0);
    LAY(wet * 0.9, cut(rip - 0.55, 0.05) * cut(in_ - 0.5, 0.05) * on * 0.5)
    // (Long films of water, along the way it went out: wide by the sea, few by the land.)
    float film = no3(vec3(q.x * 0.03 + n1 * 0.14, q.y * 0.05 + d * 0.03 + n2 * 0.05, 0.45)).g - 0.5;
    LAY(mix(sky, vec3(0.5, 0.7, 0.76), 0.35), cut(film + 0.1 * n2 + 0.05 - 0.014 * in_, 0.012) * cut(in_ - 0.3, 0.05) * on * 0.62)
  }
  // Wet: darker, and shining where it lies level.
  float been = uWater.z - d + n1 * 2.4 + n2 * 0.9;
  if (uWaterK.y > 0.0) {
    float k = uWaterK.y * smoothstep(-back - 1.2, -back + 0.2, d) * step(-1.0, d);
    LAY(vec3(0.33, 0.15, 0.2), 0.28 * cut(been, 0.02) * k)
    LAY(sky, 0.3 * k * cut(been - 0.5, 0.02) * cut(no3(vec3(q.x * 0.05, q.y * 0.21, 0.55)).g - 0.56 + 0.1 * n3, 0.02))
  }
  float f = uWater.x - d + (n1 * 5.0 + n2 * 2.2) * uWaterK.w + n3 * 0.5, on = uWater.w * smoothstep(-7.0, -1.0, d);
  float m = no3(vec3(q * 0.115 + n2 * 0.12, 0.35)).b, l = no3(vec3(q * 0.21 + n1 * 0.15, 0.6)).b, net = min(m, l * 1.15);
  if (f > 0.0 && on > 0.0) {
    LAY(mix(vec3(0.3, 0.46, 0.66), vec3(0.62, 0.82, 0.86), day), 0.42 * on)
    LAY(mix(vec3(0.2, 0.36, 0.6), vec3(0.36, 0.62, 0.78), day), 0.4 * on * smoothstep(1.0, -3.5, d))
    LAY(sky, 0.4 * on * cut(no3(vec3(q.x * 0.04, q.y * 0.19 + uT * 0.02, 0.85)).g - 0.6, 0.02))
    LAY(pale, on * (1.0 - cut(net - 0.24 + 0.022 * f, 0.012)) * 0.92)
    // Its edge: a lip of foam, and its own small shade on the sand.
    LAY(pale, on * (1.0 - cut(f - 0.26 - 0.5 * max(0.0, n2 + 0.2), 0.02)))
  } else if (uWaterK.x > 0.0) {
    if (f > -0.14) LAY(vec3(0.3, 0.14, 0.2), 0.4 * uWater.w)
    // What it leaves: threads of its lace, sinking in.
    LAY(pale, 0.85 * step(-0.5, d) * cut(been - 0.3, 0.02) * (1.0 - cut(net - 0.2 * uWaterK.x + 0.02, 0.01)) * step(0.02, uWaterK.x))
  }
  if (al < 0.01) discard;
  oColor = vec4(c, 0.0); oId = vec4(al, 0.0, 0.0, 50.0 / 255.0);
}
`;

/** Many of one small drawing: claws of foam, drops, gulls. (aAt: where, size; aTurn: a turn as a quaternion; aMore: tone, ink, flap, chance.) */
export const MANY_V = COMMON + /* glsl */ `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec4 aAt;
layout(location = 3) in vec4 aTurn;
layout(location = 4) in vec4 aMore;
out vec3 vP, vN; flat out vec4 vMore; out vec3 vL;
vec3 turn(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
/** A billow of white water: no ball, but heads on heads, the most of them on its upper side. */
vec3 billowed(vec3 p, float seed){
  float a = no3(p * 0.17 + seed).b, b = no3(p * 0.4 + seed * 1.7).b;
  return p * (0.66 + 0.5 * sqrt(max(a, 0.0)) + 0.2 * (sqrt(max(b, 0.0)) - 0.5)) * vec3(1.12, 0.92, 1.0);
}
void main(){
  vec3 l = aPos, nor = aNor;
  if (aMore.x > 0.5) {
    vec3 s = normalize(cross(aPos, abs(aPos.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), q = cross(aPos, s); l = billowed(aPos, aMore.w);
    nor = normalize(cross(billowed(normalize(aPos + 0.14 * s), aMore.w) - l, billowed(normalize(aPos + 0.14 * q), aMore.w) - l)); if (dot(nor, aPos) < 0.0) nor = -nor;
    nor = normalize(nor + 0.5 * aPos);
  }
  l.y += aMore.z * abs(l.x) * abs(l.x) * 1.1;
  vP = aAt.xyz + turn(aTurn, l * aAt.w); vN = turn(aTurn, nor); vMore = aMore; vL = aPos;
  gl_Position = uVP * vec4(vP, 1.0);
}
`;
export const MANY_F = FRAG + SURFACE + /* glsl */ `
in vec3 vP, vN; flat in vec4 vMore; in vec3 vL;
uniform vec3 uManyC, uManyShade;
uniform float uManyInk;
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  if (vMore.x > 0.5) {
    // White water in the mass: white on top, a pale side, and blue where it turns under into the next; hardly a line, and that broken.
    float grain = no3(vP * 0.045 / max(0.35, vMore.z + 0.35)).r - 0.5, l = 0.62 * n.y + 0.42 * dot(n, uSun) + grain * 1.1 - 0.05;
    // (Where it goes into the rest it has the tone of the rest: no shadow shuts it off.)
    l = mix(l, 0.2 + grain * 0.9, smoothstep(0.25, -0.45, vL.y));
    vec3 c = mix(uManyShade * vec3(0.86, 0.9, 0.97), uManyShade, cut(l + 0.22, 0.02)); c = mix(c, mix(uManyShade, uManyC, 0.62), cut(l - 0.1, 0.02)); c = mix(c, uManyC, cut(l - 0.34, 0.02));
    float k; c = air(c, vP, k);
    put(c, uManyInk * cut(no3(vP * 0.07 + 0.31).g - 0.5, 0.02) * (1.0 - 0.8 * k), n * 0.12, 34.0);
    return;
  }
  float d = dot(n, uSun) + (no3(vP * 0.06).b - 0.5) * 0.7;
  vec3 c = mix(uManyShade, mix(uManyShade, uManyC, 0.6), cut(d + 0.12, 0.01));
  c = mix(c, uManyC, cut(d - 0.2, 0.01));
  float k; c = air(c, vP, k);
  put(c, uManyInk * (1.0 - 0.8 * k), n * 0.5, 40.0 + vMore.y);
}
`;

/** A brush stroke through the air, always turned to the eye: lightning, a beam, a ring of light. Laid over, never inked. */
export const STROKE_V = COMMON + /* glsl */ `
layout(location = 0) in vec4 aAt;     // where, and half how wide
layout(location = 1) in vec4 aDir;    // the way it runs, and which side (−1, 1)
layout(location = 2) in vec4 aCol;
layout(location = 3) in vec2 aUv;
out vec4 vC; out vec2 vUv; out vec3 vP;
uniform float uHalo;
void main(){
  vec3 p = aAt.xyz;
  if (uHalo > 0.5) { // a disc, turned to the eye
    vec3 f = normalize(uEye - p), r = normalize(cross(vec3(0.0, 1.0, 0.0), f)), u = cross(f, r);
    p += (r * aUv.x + u * aUv.y) * aAt.w + f * aDir.w;
  } else p += normalize(cross(normalize(aDir.xyz), uEye - p)) * aAt.w * aDir.w;
  vP = p; vC = aCol; vUv = aUv; gl_Position = uVP * vec4(p, 1.0);
}
`;
export const STROKE_F = FRAG + /* glsl */ `
in vec4 vC; in vec2 vUv; in vec3 vP;
layout(location = 0) out vec4 oColor;
uniform float uHalo, uKind;       // 0 a solid stroke, 1 a beam of light
void main(){
  float a = vC.a;
  if (uHalo > 0.5 && uKind > 0.5) {
    // (Soft: a small flame's own.)
    float r = 1.0 - min(1.0, length(vUv)); a *= 0.75 * r * r * r + 0.25 * smoothstep(0.62, 0.9, r);
  } else if (uHalo > 0.5) {
    float r = length(vUv), an = atan(vUv.y, vUv.x);
    r += (no3(vec3(cos(an) * 0.3, sin(an) * 0.3, uTwo * 0.05 + 0.2)).r - 0.5) * 0.16 * smoothstep(0.2, 0.7, r);
    a *= (1.0 - cut(r - 0.96, 0.004)) * 0.14 + (1.0 - cut(r - 0.6, 0.004)) * 0.24 + (1.0 - cut(r - 0.3, 0.004)) * 0.62;
  } else if (uKind > 0.5) {
    float e = 1.0 - abs(vUv.y), w = no3(vec3(vUv.x * 1.3, vUv.y * 0.3, 0.3 + uT * 0.01)).r - 0.5;
    a *= (cut(e - 0.05 + w * 0.12, 0.01) * 0.45 + cut(e - 0.46 + w * 0.3, 0.01) * 0.55) * (1.0 - smoothstep(0.1, 1.0, vUv.x));
  }
  if (a < 0.003) discard;
  oColor = vec4(vC.rgb * a, a);
}
`;

/** The page: the two pictures inked, struck and grained. */
export const PAGE_F = /* glsl */ `#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler3D;
in vec2 vUv;
out vec4 oOut;
uniform sampler2D tColor, tId, tDepth;
uniform sampler3D tNoise;
uniform vec2 uPx;            // one texel of the pictures
uniform vec4 uLens;          // near, far, how thick the pen is (texels), aspect
uniform vec4 uInk;           // rgb, how dark
uniform vec4 uInkK;          // how far off lines inside a shape are drawn, how far off outlines, the wobble, boil
uniform vec4 uSpeed;         // speed lines: how much, toward x, y (−1 to 1), how near they come
uniform vec4 uSpeedC;        // rgb, 1 over dark
uniform vec4 uImpact;        // an impact frame: 0 none, else 1; where its tones part; toward x, y
uniform vec3 uImpactA, uImpactB, uImpactC;
uniform vec4 uBlow;          // the shape of the blow drawn over it: 0 none, 1 a stroke that comes down and bursts, 2 a fist that shuts, 3 water torn upward; its turn, its size, its chance
uniform vec4 uRain;          // how much, its slant, how fast, its size
uniform vec3 uRainC;
uniform vec4 uFade;          // rgb, how much
uniform vec4 uWash;          // the paper showing through: 0 whole to 1 all gone (washes), its size, , 
uniform vec3 uGrade[2];      // lift, gain
uniform float uTwo, uAspect, uPaper, uT;
uniform float uFlip;         // -1: the picture the other way round
uniform vec4 uOpen;          // what is under the canvas shows through: 1 on, how far round the landing, over how much of the sky, how much of her is still drawn
uniform vec3 uOpenAt;        // the landing (x, z), the eye's height
uniform vec3 uRay[3], uFrom; // the eye: right, up (times the lens), forward; where it stands
float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * uLens.x * uLens.y / (uLens.y + uLens.x - z * (uLens.y - uLens.x)); }
float h1(float n){ return fract(sin(n * 127.1 + 74.7) * 43758.5453); }
/** What of the drawn picture stands whatever has opened: 1 water of the wave (50: the thin water on the sand, only so much of it as it says),  her as long as she is drawn; 0 the sea and the sky. */
float stands(vec4 id, float d){ float n = floor(id.z * 255.0 + 0.5) * 256.0 + floor(id.w * 255.0 + 0.5); if (n == 50.0) return id.x; return d >= 0.99999 || n < 30.5 ? 0.0 : n < 56.5 ? 1.0 : uOpen.w; }
/**
 * Has it opened here (more than 0: how far inside its edge)? The cloud tears from over the landing outward; on the water the storm's dark
 * runs back from the landing toward us, and to both sides as the cloud's own edge does (a border of its own out there would lie as a ruled line).
 */
float opened(vec2 uv, out float lump){
  vec3 d = normalize(uRay[2] + uRay[0] * uv.x + uRay[1] * uv.y); vec2 to = uOpenAt.xy - uFrom.xz;
  float az = atan(d.x * to.y - d.z * to.x, dot(d.xz, to)), el = asin(clamp(d.y, -1.0, 1.0));
  vec2 q = vec2(az * 1.5, el * 2.6); float a = texture(tNoise, vec3(q * 0.42, uTwo * 0.012)).b, b = texture(tNoise, vec3(q * 1.15, 0.6)).b;
  lump = a * 0.65 + b * 0.35;
  float k = uOpen.z, side = 0.12 + 3.4 * k * k + 60.0 * pow(k, 9.0), over = 0.02 + 2.2 * k * k;
  float sky = 1.0 - length(vec2(az / side, max(el, 0.0) / over)) + (lump - 0.42) * 0.5;
  if (d.y >= -0.0008) return sky;
  vec2 p = uFrom.xz + d.xz * (uOpenAt.z / -d.y);   float n = texture(tNoise, vec3(p * 0.045, 0.3)).r - 0.5, near = length(to) - length(p - uFrom.xz), sea = 1.0 - near / max(uOpen.y, 0.01) + n * 0.2;
  return min(sea, 1.0 - abs(az) / side + (lump - 0.42) * 0.5);
}
void main(){
  vec2 sUv = vUv; if (uFlip < 0.0) sUv.x = -sUv.x;
  vec2 uv = sUv * 0.5 + 0.5;
  // (Where it has opened, and nothing that stands is within a pen's reach, there is nothing to draw.)
  float lump = 0.0, o = -1.0, px = 0.002;
  if (uOpen.x > 0.0) {
    o = opened(sUv, lump); px = max(fwidth(o), 0.002);
    if (o > 0.34 + px) {
      vec2 r = uPx * uLens.z * 1.35; float any = 0.0;
      for (int j = 0; j < 9; j++) {
        vec2 s = j == 0 ? vec2(0.0) : (j < 5 ? 1.0 : 0.5) * ((j & 3) == 1 ? vec2(r.x, 0.0) : (j & 3) == 2 ? vec2(-r.x, 0.0) : (j & 3) == 3 ? vec2(0.0, r.y) : vec2(0.0, -r.y));
        vec4 b = textureLod(tId, uv + s, 0.0); any = max(any, b.z * 65280.0 + b.w * 255.0);
      }
      if (any < 30.5) { oOut = vec4(0.0); return; }
    }
  }
  vec2 wob = (texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * 1.9, floor(uTwo * 8.0) * 0.031 * uInkK.w)).rg - 0.5) * uInkK.z;
  vec3 c = texture(tColor, uv).rgb;
  float flat_ = texture(tColor, uv).a;
  float ink = 0.0, held = 0.0; bool miss = false;   // (miss: no line here: it need not look twice)
  float swell = 0.75 + 0.6 * texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * 0.7, 0.3)).r;
  for (int k = 0; k < 2; k++) {
    if (k == 1 && miss) { held *= 2.0; break; }
    vec2 at = uv + (wob + (k == 0 ? vec2(0.25, 0.12) : vec2(-0.25, -0.12))) * uPx * 2.0;
    vec4 a0 = textureLod(tId, at, 0.0); float d0 = lin(textureLod(tDepth, at, 0.0).r), i0 = 1.0 / d0;
    vec2 pen = uPx * uLens.z * swell;
    float seam = 0.0, turn = 0.0, jump = 0.0, take = textureLod(tColor, at, 0.0).a, nearD = d0, own = uOpen.x > 0.0 ? stands(a0, textureLod(tDepth, at, 0.0).r) : 1.0; held += 0.5 * own;
    vec4 inv;
    for (int j = 0; j < 4; j++) {
      vec2 s = j == 0 ? vec2(pen.x, 0.0) : j == 1 ? vec2(-pen.x, 0.0) : j == 2 ? vec2(0.0, pen.y) : vec2(0.0, -pen.y);
      vec4 b = textureLod(tId, at + s * 0.62, 0.0); float z = textureLod(tDepth, at + s, 0.0).r, d = lin(z); if (uOpen.x > 0.0) own = max(own, stands(b, z));
      inv[j] = 1.0 / d; nearD = min(nearD, d);
      seam = max(seam, step(0.002, abs(b.z - a0.z) + abs(b.w - a0.w)));
      turn = max(turn, length(b.xy - a0.xy));
      take = d < d0 * 0.98 ? textureLod(tColor, at + s, 0.0).a : take;
    }
    jump = max(abs(inv.x + inv.y - 2.0 * i0), abs(inv.z + inv.w - 2.0 * i0)) * d0;
    float inner = 1.0 - smoothstep(uInkK.x * 0.4, uInkK.x, nearD), outer = 1.0 - smoothstep(uInkK.y * 0.3, uInkK.y, nearD);
    float e = max(smoothstep(0.045, 0.11, jump) * outer, max(seam * 0.85, smoothstep(0.24, 0.36, turn) * 0.5) * inner);
    ink += 0.5 * e * take * (uOpen.x > 0.0 ? max(own, 0.0) : 1.0);
    miss = max(seam * inner, max(jump - 0.03, turn - 0.18)) <= 0.0;
  }
  float al = 1.0;
  if (uOpen.x > 0.0) {
    // (It has no rim: the cloud thins out over what it uncovers in washes, each with a lumpy edge of its own, and the morning spills back over
    // the storm the same way. In the sky it is white cloud; on the water only light, or the land would lie in a ring.)
    float way = normalize(uRay[2] + uRay[0] * sUv.x + uRay[1] * sUv.y).y, wet = smoothstep(0.13, -0.17, way + (lump - 0.42) * 0.5), a = o + (lump - 0.42) * 0.3, b = o + (0.42 - lump) * 0.35;
    #define WASH(at, v) smoothstep((at) - px, (at) + px, v)
    if (held < 0.5) {
      vec3 far = mix(vec3(0.42, 0.62, 0.86), vec3(0.2, 0.33, 0.55), wet), mid = mix(vec3(0.72, 0.84, 0.96), vec3(0.33, 0.47, 0.68), wet), near = mix(vec3(0.97, 0.97, 0.96), vec3(0.5, 0.6, 0.76), wet);
      c = mix(c, far, 0.3 * WASH(-0.62, a)); c = mix(c, far, 0.4 * WASH(-0.36, b)); c = mix(c, mid, 0.7 * WASH(-0.17, a)); c = mix(c, near, 0.9 * WASH(-0.05, b));
    }
    float thin = 0.35 * WASH(0.0, a) + 0.35 * WASH(0.1, b) + 0.3 * WASH(0.2, a);
    al = max(1.0 - thin, max(held, ink));
  }
  c = mix(c, uInk.rgb, ink * uInk.w);
  // Rain, drawn: long strokes on a slant, that fall.
  if (uRain.x > 0.0) for (int k = 0; k < 2; k++) {
    float fk = float(k), z = uRain.w * (1.0 + fk * 1.1);
    vec2 p = vec2(uv.x * uAspect, uv.y); p.x += p.y * uRain.y;
    float x = p.x * z * 34.0, i = floor(x), r = h1(i + fk * 311.0);
    float y = fract(p.y * (0.55 + 0.3 * r) + r * 9.0 + uT * (2.6 + 1.6 * r));
    float len = 0.1 + 0.32 * r * r, w = (0.05 + 0.07 * h1(i + 3.0)) * sin(clamp(y / len, 0.0, 1.0) * 3.1416);
    float l = step(y, len) * step(1.0 - uRain.x * 0.62, h1(r * 91.0)) * smoothstep(w + 0.03, w, abs(fract(x) - 0.5));
    c = mix(c, uRainC, l * (0.62 - 0.25 * fk));
  }
  // Speed: strokes rushing in from the edge toward where it goes, cut afresh every drawing.
  if (uSpeed.x > 0.0) {
    vec2 p = vec2((sUv.x - uSpeed.y) * uAspect, sUv.y - uSpeed.z); float r = length(p), a = atan(p.y, p.x);
    for (int k = 0; k < 2; k++) {
      float n = k == 0 ? 46.0 : 104.0, s = a / 6.2831853 * n, i = floor(s), f = abs(fract(s) - 0.5) * 2.0, h = h1(i + floor(uTwo * 12.0) * 7.0 + float(k) * 99.0);
      float from = uSpeed.w * (0.8 + 1.1 * h1(h * 31.0)), w = (h - 0.35) * smoothstep(from, from + 1.0, r) * (k == 0 ? 0.9 : 0.75);
      c = mix(c, uSpeedC.rgb, smoothstep(0.03, 0.0, f - w) * step(1.0 - uSpeed.x, h1(h * 57.0)) * smoothstep(from, from + 0.12, r) * uSpeedC.a);
    }
  }
  c = uGrade[0] + c * (uGrade[1] - uGrade[0]);
  if (uImpact.x > 0.0) {
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    vec2 p = vec2((sUv.x - uImpact.z) * uAspect, sUv.y - uImpact.w); float r = length(p), a = atan(p.y, p.x);
    float s = a / 6.2831853 * 38.0, i = floor(s), f = abs(fract(s) - 0.5) * 2.0, h = h1(i + floor(uTwo * 24.0) * 3.0 + uBlow.w);
    float ray = step(f, (h - 0.25) * smoothstep(0.25 + h * 0.6, 1.9, r) * 1.5);
    float m = step(uImpact.y, l + (texture(tNoise, vec3(uv * 0.7, 0.5)).b - 0.5) * 0.12);
    c = mix(uImpactA, uImpactB, abs(m - ray));
    c = mix(c, uImpactA, ink * m);
    if (uBlow.x > 0.5) {
      // The blow itself, in thick ink: jags as a brush throws them, a dark heart in them, and the way it came.
      vec2 q = p / uBlow.z, w = (texture(tNoise, vec3(p * 0.6, uBlow.w * 0.13)).rg - 0.5) * 0.1; q = vec2(q.x * cos(uBlow.y) + q.y * sin(uBlow.y), q.y * cos(uBlow.y) - q.x * sin(uBlow.y)); q += w;
      float qr = length(q), qa = atan(q.y, q.x), kind = uBlow.x, body = -1.0, heart = -1.0;
      for (int k = 0; k < 2; k++) {
        float n = k == 0 ? 11.0 : 23.0, t = (qa / 6.2831853 + 0.5) * n + uBlow.w * 0.37, j = mod(floor(t), n), g = h1(j + uBlow.w * 7.0 + float(k) * 40.0);
        float tri = 1.0 - abs(fract(t) - 0.5) * 2.0, far = (k == 0 ? 0.55 + 1.5 * g * g : 0.4 + 0.75 * g);
        if (kind > 2.5) far *= 0.35 + 1.15 * max(0.0, sin(qa));
        body = max(body, (0.3 + (far - 0.3) * pow(tri, 1.7)) - qr);
        heart = max(heart, (0.1 + (far * 0.62 - 0.1) * pow(tri, 2.6)) - qr);
      }
      if (kind < 1.5) {
        // (It came from behind it, wide and torn at the far end.)
        float back = q.x, tear = 0.3 * h1(floor(q.y * 9.0 + 40.0) + uBlow.w), band = (0.13 + 0.12 * smoothstep(0.0, 3.0, back)) * step(0.0, back) - abs(q.y);
        body = max(body, band * step(back, 3.4 + tear * 4.0)); heart = max(heart, (band - 0.07) * step(back, 2.6 + tear * 5.0) * step(0.06, abs(fract(q.y * 7.0) - 0.5)));
      } else if (kind < 2.5) {
        float jaw = 0.16 + 0.26 * abs(cos(qa)) + 0.1 * h1(floor(qa * 7.0) + uBlow.w);
        body = min(jaw - abs(qr - 0.95), 1.0); heart = min(jaw * 0.55 - abs(qr - 1.0), 1.0);
        float t = qa / 6.2831853 * 26.0, g = h1(floor(t) + uBlow.w * 3.0); body = max(body, (0.75 - abs(fract(t) - 0.5) * 2.4) * step(1.0, qr) * step(qr, 1.3 + g) * 0.3);
      }
      c = mix(c, uImpactC, step(0.0, body)); c = mix(c, uImpactA, step(0.0, heart));
      c = mix(c, uImpactA, step(abs(body), 0.02));
    }
  }
  c = mix(c, uFade.rgb, uFade.w);
  // The paper it is all on.
  // (Read on a slant through the block of chance, so that it never comes round to itself as a tile.)
  vec2 pg = uv * vec2(uAspect, 1.0);
  float g = texture(tNoise, vec3(pg * 9.0, dot(pg, vec2(2.37, 3.71)))).r + texture(tNoise, vec3(pg.yx * 23.0, dot(pg, vec2(7.13, -5.39)))).g - 1.0;
  c *= 1.0 + g * uPaper;
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  if (uWash.x > 0.0) {
    float w = texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * uWash.y, 0.4)).r * 0.6 + texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * uWash.y * 2.7, 0.6)).r * 0.25 + (1.0 - uv.y) * 0.3;
    w += (texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * 5.3, 0.8)).g - 0.5) * 0.09;
    // (A wash's edge: sharp, and a little darker where the water stopped.)
    float q = uWash.x * 1.35 - w;
    al *= 1.0 - smoothstep(0.0, 0.022, q);
    c *= 1.0 - 0.1 * smoothstep(-0.05, 0.0, q);
  }
  oOut = vec4(clamp(c, 0.0, 1.0) * al, al);
}
`;
