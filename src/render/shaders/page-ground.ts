// (Platform 33) The open ground shaded once a pixel of the page. Owner: Render. The Empire's only (PAGE_GROUND).
//
// The town is drawn finer than the page (up to two by two to a pixel) so that the pen's lines are smooth. Every fine
// pixel was shaded in full, though over open grass and open water, most of any picture, the four of a pixel say the
// same thing; and a good part of them lay under whole cloud, painted over by the page. So the town pass only marks
// open grass and open water (their ink, depth and normal as ever: the pen finds the same lines), and the page
// (./composite.ts) shades them, once a pixel, after it knows what the cloud hides. Along an outline each kind is
// shaded once and laid by its share of the pixel.
//
// What is marked is what needs no more than its place: grass and water away from a shore, lying flat. The strand, the
// water's edge, cliffs, snow and every piece are shaded in the town pass as before. Both read the same shared text here
// (the sea by depth, the wild sea, the grass, the wave marks, the hatching, the grounding), so the two never differ in
// anything but how sharply a mark's edge is drawn: there by the shader's own derivatives, here by how far a pixel
// reaches over the ground (`gJx`, `gJy`), which on flat ground is the same thing.

import { HASH_CELLS } from './baked-noise';
import { SHEET_AT } from './sheets';
import { SEASON_OPEN, SEASON_UNIFORMS } from './season';

/**
 * What the town pass leaves in the colour's alpha (of 255) for the page to shade: open water; the land's grass (its edge 1:
 * all grass, its border with the sand elsewhere); a piece's own (no border at all). Under any glow.
 */
export const PAGE_SEA = 1, PAGE_GRASS = 2, PAGE_LAWN = 3;

/** (World 10) The Empire's sea by its depth. */
export const SEA_BY_DEPTH = /* glsl */ `
uniform sampler2D tSeaDepth;  // r: how shallow (0 the deep, 1 the surface), g: how warm (0 cold, 0.5 mild, 1 warm)
uniform vec2 uSeaDepth;       // x: 1 / the chart's columns, y: 1 once the chart's depths are handed
uniform vec3 uSeaRamp[18];    // the bands, deep to shoal (linear): six cold, six mild, six warm
uniform vec4 uSeaBands;       // where the 2nd to 5th bands begin (the 6th: uSeaBand6)
uniform float uSeaBand6;
vec3 seaRampAt(int o, float band){
  int i = min(int(band), 4);
  return mix(uSeaRamp[o + i], uSeaRamp[o + i + 1], band - float(i));
}
// The sea's own colour at a point of the chart, or c where the chart has no depths.
vec3 seaByDepth(vec3 c, vec2 xz){
  if (uSeaDepth.y < 0.5) return c;
  vec2 dw = texture(tSeaDepth, xz * uSeaDepth.x).rg;
  float s = dw.r, w = dw.g * 2.0 - 1.0;
  // Soft-edged steps, as a chart's soundings: each band a flat wash, a narrow blend between.
  float band = clamp((s - uSeaBands.x) / 0.03 + 0.5, 0.0, 1.0) + clamp((s - uSeaBands.y) / 0.03 + 0.5, 0.0, 1.0)
             + clamp((s - uSeaBands.z) / 0.03 + 0.5, 0.0, 1.0) + clamp((s - uSeaBands.w) / 0.03 + 0.5, 0.0, 1.0)
             + clamp((s - uSeaBand6) / 0.03 + 0.5, 0.0, 1.0);
  vec3 mild = seaRampAt(6, band);
  vec3 other = w < 0.0 ? seaRampAt(0, band) : seaRampAt(12, band);
  return mix(mild, other, min(1.0, abs(w)));
}`;

/** (Look 11) The Empire's water where a hull, a pier or a rock stands in it (the Free game's: ./surface.ts). */
export const WATER_SHADE = 'vec3(0.6, 0.71, 0.86)';

/** The grounding's pictures and measures. */
export const GROUND_UNIFORMS = /* glsl */ `
// Grounding (shaders/ground.ts): the town's heights seen from above, and the shade baked from them.
uniform sampler2D tHeight;
uniform sampler2D tShade;
uniform vec4 uMap;        // x0, z0, 1 / size, top
uniform float uMapRange;
uniform float uGround;    // strength of the whole effect
uniform float uSlope;     // how steeply the light falls: lower is a longer cast shadow
uniform float uCast;      // strength of the cast shadow`;

/** The grounding at vW, a layer of pencil strokes, a layer of wave marks. */
export const GROUND_MARKS = /* glsl */ `
float heightOver(vec2 xz){ return uMap.w - texture(tHeight, (xz - uMap.xy) * uMap.z).x * uMapRange; }
#ifdef SEA_DEPTH
// (Home 14) How far the opening's storm has lifted the sea at this fragment (./storm.ts sets it; 0 elsewhere): the
// grounding below reads the sea where it lies at rest, or every trough would be in shade.
float gStormLifted = 0.0;
#endif

// How much this point is grounded: 0 open, toward 1 in the deepest contact shade. The lookups are
// nudged by a slow noise, so the edge of the shade wanders like a pencilled one instead of being ruled.
float grounding(vec3 n){
  if (uGround <= 0.0) return 0.0;
  vec2 xz = vW.xz + (vec2(n2(vW.xz * 2.3), n2(vW.xz * 2.3 + 9.0)) - 0.5) * 0.09;
  if (n.y > 0.5) {
    vec4 sh = texture(tShade, (xz - uMap.xy) * uMap.z);
    float contact = smoothstep(0.06, 0.45, sh.r) * 0.72;
    float thrown = smoothstep(uSlope - 0.1, uSlope + 0.1, sh.g * 3.0) * uCast;
#ifdef SEA_DEPTH
    float cover = smoothstep(0.22, 0.5, heightOver(xz) - (vW.y - gStormLifted)) * 0.8;
#else
    float cover = smoothstep(0.22, 0.5, heightOver(xz) - vW.y) * 0.8;       // under a crown, an arch, a deck
#endif
    return max(max(contact, thrown), cover);
  }
  if (abs(n.y) < 0.5 && length(n.xz) > 0.1) {
    vec2 away = normalize(n.xz);
    float up = vW.y - heightOver(xz + away * 0.27);                          // height above the ground at the wall's foot
    float foot = (1.0 - smoothstep(0.0, 0.26, up)) * step(-0.04, up) * 0.7;
    float under = heightOver(vW.xz + away * 0.05) - vW.y;                    // just under an eave or a ledge
    float eave = (1.0 - smoothstep(0.02, 0.2, under)) * step(0.025, under) * 0.7;
    return max(foot, eave);
  }
  return 0.0;
}

// One layer of pencil strokes on a surface. p is a position in the surface's own plane (world
// units) and dir the direction the strokes run in that plane, so the strokes belong to the surface
// and do not slide over it when the view moves. Their spacing on the page still stays near
// uHatchSpacing at every zoom: each time the zoom doubles the spacing halves, and the new strokes
// fade in between the old ones, which stay exactly where they were.
float hatchLayer(vec2 p, vec2 dir, float seed){
  float lod = log2(max(CSS, 1.0) / 32.0);
  float o = floor(lod), fr = lod - o, scr = exp2(fr);
  vec2 q = p * (32.0 * exp2(o) / uHatchSpacing);          // in stroke spacings
  float hv = dot(q, vec2(-dir.y, dir.x)) + (mix(n2(q * 0.16 + seed), n2(q * 0.32 + seed), fr) - 0.5) * 1.1 / scr;
  float ha = dot(q, dir);
  float d = abs(fract(hv) - 0.5);
  float stroke = 1.0 - smoothstep(0.14 / scr, 0.36 / scr, d);
  float between = (1.0 - smoothstep(0.14 / scr, 0.36 / scr, 0.5 - d)) * smoothstep(0.1, 0.9, fr);
  // The pencil lifts here and there: patches of strokes, not a ruled screen.
  float lifted = mix(n2(vec2(hv * 0.9 + seed, ha * 0.2)), n2(vec2(hv * 1.8 + seed, ha * 0.4)), fr);
  return max(stroke, between) * smoothstep(0.3, 0.62, lifted);
}

// One layer of wave marks on the water: a short dash along r (level on the page) in a cell of the
// water C wide in the world, its centre moved by up to j. Only the cell the point is in is read: a
// dash reaches no more than its taper's length past the cell (one cell is a quarter of the cost of
// four, over the whole sea).
float waveMarks(vec2 p, vec2 r, float C, float j, float seed, float lenA, float lenB, float taper,
                float wFreq, float wAmp, float wSpeed, float lifeSpeed, float keep, float w, float fw){
  vec2 id = floor(p / C);
  float rr = h1(id + seed);
  if (rr < keep) return 0.0;
  vec2 d = p - (id + 0.5) * C - (vec2(h1(id + seed + 1.7), h1(id + seed + 5.3)) - 0.5) * 2.0 * j;
  vec2 lp = vec2(dot(d, r), dot(d, vec2(-r.y, r.x)));
  float len = lenA + rr * lenB;
  float wav = sin(lp.x * wFreq + rr * 6.0 + uTime * wSpeed) * wAmp;
  float life = 0.5 + 0.5 * sin(uTime * lifeSpeed + rr * 40.0);
  return (1.0 - smoothstep(w - fw, w + fw, abs(lp.y - wav))) * smoothstep(len, len - taper, abs(lp.x)) * smoothstep(0.25, 0.7, life);
}`;

/** (Sea 30) Whirlpools and rough water. */
export const SEA_WILD = /* glsl */ `
// (Sea 30) A hostile sea (render/sea-wild.ts): each whirlpool's eye (x, z), reach and way round (w 0: none told), and
// each patch of rough water's middle, radius and strength (w 0: none). Drawn in the sea's own colours: the water of a
// whirlpool turns and sinks to a dark eye, foam arms winding in; rough water heaves in long swells, darker in the
// troughs, spindrift torn off the crests. Both lay their own foam, and the sea's usual small marks give way to it.
uniform vec4 uSeaSwirl[4];
uniform vec4 uSeaRough[4];
${SHEET_AT}
// What seaWild found at the last point: foam to lay (0 to 1), and how much of the sea's usual marks to keep.
float gWildFoam;
float gWildCalm;
vec3 seaWild(vec3 c, vec2 xz){
  gWildFoam = 0.0;
  gWildCalm = 1.0;
  // Rough water: long swells rolling with the wind's way, whitecaps on their crests.
  float rough = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 p = uSeaRough[i];
    if (p.w <= 0.0) continue;
    rough = max(rough, p.w * (1.0 - smoothstep(p.z * 0.5, p.z, length(xz - p.xy))));
  }
  if (rough > 0.001) {
    vec2 dir = vec2(0.844, 0.537), across = vec2(-dir.y, dir.x);
    float along = dot(xz, dir), aside = dot(xz, across);
    // (The crests bend and wander a little along their length, as swells do.)
    float ph = along * 0.5 - uTime * 1.1 + n2(xz * 0.045) * 3.5 + sin(aside * 0.08) * 1.2;
    float sw = sin(ph);
    float crest = pow(0.5 + 0.5 * sw, 3.0), trough = pow(0.5 - 0.5 * sw, 2.0);
    c = mix(c, c * (uSeaDeep / uSea), rough * 0.6);
    c *= 1.0 - rough * 0.36 * trough * vec3(1.0, 0.72, 0.36);   // (Look 09: deeper blue. Darkened evenly it was soot on the water.)
    c = mix(c, c * 1.32, rough * 0.55 * crest);
    // Spindrift: the wind tears the crests into fine broken streaks that run off them its own way, each coming and going
    // at its own time. (Sea 41c: they were long solid strokes along each crest, pointed at both ends; from the helm's
    // high view they lay on the water like blades. In a storm the wind is its sheets' own.)
    float blown = smoothstep(-0.1, 0.85, sw) * rough * fade(0.25);
    if (blown > 0.0) {
      vec2 way = uSheetWay.xy * (dot(uSheetWay.xy, dir) < 0.0 ? -1.0 : 1.0);
      way = normalize(mix(dir, way, uSheet.w));
      vec2 run = xz - dir * uTime * 1.3;
      float fine = max(0.016, 0.55 / PX), soft = 0.9 / PX;
      float torn = waveMarks(run, way, 2.1, 0.22, 83.0, 0.3, 0.55, 0.45, 5.0, 0.03, 0.8, 0.9, 0.3, fine * 1.3, soft)
                 + waveMarks(run + 7.3, way, 1.2, 0.14, 97.0, 0.14, 0.32, 0.25, 9.0, 0.02, 1.1, 1.3, 0.35, fine, soft) * 0.8;
      gWildFoam = max(gWildFoam, blown * min(torn, 1.0) * 0.6);
    }
    gWildCalm = 1.0 - rough * 0.6;
  }
  // (Sea 41) Under a sheet of rain the water is beaten pale, and white with drops: small bursts, each somewhere new.
  vec2 inStorm = xz - uSheet.xy;
  if (uSheet.w > 0.0 && dot(inStorm, inStorm) < (uSheet.z + 12.0) * (uSheet.z + 12.0)) {
    float mottled = n2(xz * 0.7 + 3.0);
    float wet = sheetAt(xz + (mottled - 0.5) * 2.6);
    if (wet > 0.01) {
      float thickly = smoothstep(0.35, 0.65, mottled);
      c = mix(c, dot(uFoam, vec3(0.3333)) * vec3(0.46, 0.68, 0.98), wet * (0.4 + 0.26 * thickly));
      float plain = fade(0.27);
      if (plain > 0.0) {
        vec2 dp = xz * 3.7, di = floor(dp);
        float beat = uTime * 3.1 + fract(dot(di, vec2(0.7548, 0.5698))) * 9.0, now = floor(beat), gone = beat - now;
        float who = h1(di + now * 1.7);
        if (who > 1.0 - wet * (0.3 + 0.6 * thickly)) {
          vec2 df = dp - di - 0.5 - (vec2(fract(who * 57.0), fract(who * 131.0)) - 0.5) * 0.5;
          float drop = 1.0 - smoothstep(0.05, 0.13, abs(length(df * vec2(1.0, 1.5)) - 0.26 * gone));
          gWildFoam = max(gWildFoam, drop * (1.0 - gone * gone) * plain * 0.95);
        }
      }
      gWildCalm *= 1.0 - 0.7 * wet;
    }
  }
  // Whirlpools: the water turning round and in, the bowl darkening to its eye.
  for (int i = 0; i < 4; i++) {
    vec4 p = uSeaSwirl[i];
    if (p.w == 0.0) continue;
    vec2 v = xz - p.xy;
    float d = length(v);
    if (d >= p.z) continue;
    float u = 1.0 - d / p.z;
    float a = atan(v.y, v.x);
    // The bowl: the water sinking toward the eye, darker and deeper blue the further down, its far wall catching the
    // light and its near wall in shade; the eye itself a deep indigo hole.
    float bowl = smoothstep(0.0, 1.0, u);
    float side = dot(normalize(v + vec2(1e-4)), normalize(uLight.xz + vec2(1e-4)));
    vec3 deep = uSeaDeep * vec3(0.5, 0.55, 0.78);
    c = mix(c, c * (uSeaDeep / uSea), smoothstep(0.0, 0.45, u) * 0.8);
    c = mix(c, deep, pow(bowl, 1.3) * 0.85);
    c *= 1.0 - 0.35 * bowl * bowl * side;
    float eyeR = max(1.3, p.z * 0.075);
    float eye = 1.0 - smoothstep(eyeR * 1.1, eyeR * 2.9, d);
    c = mix(c, uSeaDeep * vec3(0.13, 0.15, 0.3), eye);
    // Foam arms winding in (log spirals), turning; a second, finer set turning faster near the eye. They tighten as
    // they near it and fade out at the rim into the sea.
    float turn = p.w * uTime;
    float wind = log(d + 0.8);
    float arm1 = fract((a + turn * 0.5) * 4.0 / 6.2831853 + wind * 1.35 * p.w + n2(xz * 0.3) * 0.16);
    float arm2 = fract((a + turn * 1.2) * 7.0 / 6.2831853 + wind * 2.1 * p.w + n2(xz * 0.6) * 0.1);
    float w1 = 0.06 + 0.16 * u, w2 = 0.05 + 0.1 * u;
    // (Look 03: each arm a painted stroke with an edge, ragged along its length, over a faint wash of itself. They
    // were soft all through, and read as airbrushed haze.)
    float d1 = min(arm1, 1.0 - arm1), d2 = min(arm2, 1.0 - arm2);
    float rag = 0.75 + 0.5 * n2(vec2(a * 5.0 + turn * 1.5, d * 0.5));
    float f1 = max(1.0 - smoothstep(w1 * 0.42 * rag, w1 * 0.5 * rag, d1), 0.3 * (1.0 - smoothstep(0.0, w1 * 1.2, d1)));
    float f2 = 1.0 - smoothstep(w2 * 0.4 * rag, w2 * 0.5 * rag, d2);
    float broken = smoothstep(0.25, 0.55, n2(vec2(a * 2.5 + turn * 0.6, d * 0.7)));
    float arms = max(f1 * (0.6 + 0.4 * broken), f2 * smoothstep(0.3, 0.75, u) * broken * 0.85);
    // Foam thickest in the turning middle; thin at the rim (it fades into the sea), none down the eye.
    float body = smoothstep(0.0, 0.35, u) * (1.0 - eye);
    // The lip of the eye: a ring of white water churning round it.
    float lip = (1.0 - smoothstep(0.0, eyeR * 0.5, abs(d - eyeR * 3.0))) * (0.65 + 0.35 * n2(vec2(a * 4.0 + turn * 2.0, 0.0)));
    // The water between the arms: streaked along the turn, a little paler on the lit wall.
    c = mix(c, c * 1.25, (1.0 - smoothstep(0.0, 0.5, min(arm1, 1.0 - arm1))) * 0.35 * body * max(side, 0.0));
    gWildFoam = max(gWildFoam, max(arms * body, lip) * fade(0.25));
    gWildCalm = min(gWildCalm, smoothstep(0.08, 0.0, u));
  }
  return c;
}`;

/** A surface's stepped tone, and its colour in it. */
export const TONE = /* glsl */ `
// The stepped tone for a normal: 1 lit, down to 0.66 facing away.
float toneOf(vec3 n){
  float d = dot(n, uLight);
  return d > 0.75 ? 1.0 : (d > 0.35 ? 0.9 : (d > -0.1 ? 0.79 : (d > -0.42 ? 0.71 : 0.66)));
}
vec3 shade(vec3 c, float s){
  // Shadows drift slightly cool and violet rather than just darker: it reads as paint, not plastic.
  return c * s * mix(vec3(1.0), vec3(0.93, 0.92, 1.06), (1.0 - s) * 3.0);
}`;

/** Grass at vW, lying flat (`col` its colour in the light). DOT_AA(v, k, w): a round mark of radius w, v off its middle,
 * both in cells, k cells a column; STROKE_AA: the same, v off a stroke's nearest point; meadowAt: the meadow's depth and how much of it a pixel spans: the caller's. */
export const GRASS_LOOK = /* glsl */ `
// (Platform 36) How much of the fine pencil is drawn (../levels.ts: marks); the Free game draws it all.
#ifdef PAGE_GROUND
uniform float uFine;
#define FINE uFine
#else
#define FINE 1.0
#endif
vec3 grassLook(vec3 col, float sandy){
  vec3 grass = col * (0.965 + 0.07 * n2(vW.xz * 0.45 + 3.0));
  // Meadow: wide patches of longer, deeper grass with a wandering edge, so open ground is not one flat green.
  float mfw;
  float meadow = meadowAt(vW.xz, mfw);
  float deep = smoothstep(0.56 - mfw, 0.56 + mfw, meadow);
  grass *= mix(vec3(1.0), vec3(0.93, 0.965, 0.9), deep);
  grass = mix(grass, grass * vec3(0.78, 0.88, 0.74), (1.0 - smoothstep(0.6, 1.6, abs(meadow - 0.56) / mfw)) * 0.5);
  if (FINE > 0.0) {
  vec2 p = vW.xz * 3.6; vec2 c = floor(p); vec2 f = fract(p) - 0.5;
  float r = h1(c);
  f -= (vec2(h1(c + 3.1), h1(c + 7.7)) - 0.5) * 0.5;
  vec2 dir = normalize(vec2(1.0, -1.0) + (r - 0.5) * 1.1);
  float t = clamp(dot(f, dir), -0.15, 0.15);
  float m = STROKE_AA(f - dir * t, vec2(3.6), 0.042) * step(0.34, r);
  // a second, sparser layer: two-stroke tufts
  vec2 p2 = vW.xz * 1.7 + 5.3; vec2 c2 = floor(p2); vec2 f2 = fract(p2) - 0.5;
  float r2 = h1(c2 + 11.0);
  f2 -= (vec2(h1(c2 + 2.3), h1(c2 + 8.9)) - 0.5) * 0.6;
  vec2 d1 = normalize(vec2(0.55, -1.0)), d2 = normalize(vec2(1.0, -0.4));
  float tuft = max(STROKE_AA(f2 - d1 * clamp(dot(f2, d1), 0.0, 0.1), vec2(1.7), 0.016), STROKE_AA(f2 - d2 * clamp(dot(f2, d2), 0.0, 0.085), vec2(1.7), 0.016)) * step(0.5, r2);
  grass = mix(grass, grass * vec3(0.54, 0.73, 0.5), max(m * fade(0.28), tuft * fade(0.5)) * FINE);
  }
  if (uSeasonOn > 0.5) grass = seasonGrass(grass);   // Seasons
  if (FINE <= 0.0) return grass;
  // flowers: rare specks of palette colour
  vec2 p3 = vW.xz * 2.3 + 1.7; vec2 c3 = floor(p3); vec2 f3 = fract(p3) - 0.5;
  float r3 = h1(c3 + 4.0);
  f3 -= (vec2(h1(c3 + 6.1), h1(c3 + 9.7)) - 0.5) * 0.7;
  float dotm = DOT_AA(f3, vec2(2.3), 0.085) * step(0.93, r3) * fade(0.2);
  vec3 fl = r3 > 0.977 ? uFlowerA : (r3 > 0.953 ? uFlowerB : uFlowerC);
  grass = mix(grass, fl, dotm * FINE);
  // From far off single flowers vanish, so they gather into drifts: looser, bigger specks where a slow noise says so.
  float drift = smoothstep(0.55, 0.75, n2(vW.xz * 0.33 + 41.0));
  vec2 p4 = vW.xz * 1.15 + 7.3; vec2 c4 = floor(p4); vec2 f4 = fract(p4) - 0.5;
  float r4 = h1(c4 + 17.0);
  f4 -= (vec2(h1(c4 + 3.3), h1(c4 + 8.1)) - 0.5) * 0.7;
  float speck = DOT_AA(f4, vec2(1.15), max(0.07, 1.25 / PX)) * step(1.0 - 0.55 * drift, r4) * (1.0 - fade(0.2)) * (1.0 - sandy);
  grass = mix(grass, r4 > 0.85 ? uFlowerA : (r4 > 0.7 ? uFlowerB : uFlowerC), speck * 0.8 * FINE);
  // ... and the deeper meadow carries a few darker tussocks.
  vec2 p5 = vW.xz * 0.9 + 3.1; vec2 c5 = floor(p5); vec2 f5 = fract(p5) - 0.5;
  f5 -= (vec2(h1(c5 + 5.3), h1(c5 + 1.1)) - 0.5) * 0.7;
  float tussock = DOT_AA(f5 * vec2(1.0, 1.7), vec2(0.9, 1.53), max(0.09, 1.4 / PX)) * step(0.62, h1(c5 + 23.0)) * deep * (1.0 - fade(0.3));
  grass = mix(grass, grass * vec3(0.8, 0.9, 0.76), tussock * 0.8 * FINE);
  return grass;
}`;

/**
 * The page's part (composite.ts, PAGE_GROUND): after NOISE and COLOR. `pageGround` gives the town's colour at a pixel, its
 * marked ground shaded; `hidden` says the cloud lies whole over it, and then the ground is only its plain tone (the cloud
 * takes no more from it than a hint of light and dark).
 */
export const PAGE_GROUND_LOOK = /* glsl */ `
uniform vec3 uLight;
uniform float uPx;        // the town's own pixels a world unit (at an eye, a CSS pixel)
uniform float uHatch;
uniform float uHatchSpacing;
uniform float uPencil;
uniform vec3 uCamRight;
uniform vec3 uInkFlat;    // the ink before the grade (linear)
uniform vec3 uSand;
uniform vec3 uSea;
uniform vec3 uSeaDeep;
uniform vec3 uFoam;
uniform vec3 uSeaKeep;
uniform float uSeaY;
uniform vec3 uFlowerA;
uniform vec3 uFlowerB;
uniform vec3 uFlowerC;
${SEA_BY_DEPTH}
${GROUND_UNIFORMS}
${SEASON_UNIFORMS}
vec3 vW;                  // the point shaded, on the ground under the pixel's middle
vec2 gJx, gJy;            // how far a pixel's step to the right, and up, moves it over the ground (columns)
float cssNow = 1.0, pxNow = 1.0;
float gLine = 1.0;        // a pencilled border's width, of a pixel: as fine as the town's own pixels drew it
#define CSS cssNow
#define PX pxNow
float fade(float period){ return clamp((period * PX - 2.5) / 4.0, 0.0, 1.0); }
// How much a pixel spans of something that rises by g a column (the shader's fwidth, and a little wider).
float span(vec2 g){ return abs(dot(g, gJx)) + abs(dot(g, gJy)); }
// A mark's edge is softened over about a pixel, and a mark thinner than that is drawn that wide: the more so the bigger
// the pixel. So that the page's pixels lay the ink the town's finer ones did, a mark is lighter by as much as it is
// wider: \`inkOf\` is the ink across a stroke of half width w, softened over fw; gFine the town's pixel, of the page's.
float gFine = 1.0;
float inkOf(float w, float fw){
  if (w >= fw) return w;
  float t = 0.5 - 0.5 * w / fw;
  return 2.0 * fw * (0.5 - t + t * t * t - 0.5 * t * t * t * t);
}
float lighter(float w, float fw){ return inkOf(w, fw * gFine) / inkOf(w, fw); }
float markFw(vec2 g){ return max(span(g) * 1.2, 1e-5); }
float strokeAA(vec2 v, vec2 k, float w){
  float d = length(v), fw = markFw(v / max(d, 1e-4) * k);
  return (1.0 - smoothstep(w - fw, w + fw, d)) * lighter(w, fw);
}
float dotAA(vec2 v, vec2 k, float w){
  float d = length(v), fw = markFw(v / max(d, 1e-4) * k), l = lighter(w, fw);
  return (1.0 - smoothstep(w - fw, w + fw, d)) * l * l;
}
float ringAA(vec2 v, vec2 k, float r, float w){
  float d = length(v), fw = markFw(v / max(d, 1e-4) * k);
  return (1.0 - smoothstep(w - fw, w + fw, abs(d - r))) * lighter(w, fw);
}
#define DOT_AA(v, k, w) dotAA(v, k, w)
#define STROKE_AA(v, k, w) strokeAA(v, k, w)
#define RING_AA(v, k, r, w) ringAA(v, k, r, w)
// The noise and its slope.
vec3 n2g(vec2 p){
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  vec4 c = texelFetch(tHash, ivec2(i) & ${HASH_CELLS - 1}, 0);
  float a = c.y - c.x, b = c.z - c.x, k = c.x - c.y - c.z + c.w;
  return vec3(c.x + a * u.x + b * u.y + k * u.x * u.y, du * vec2(a + k * u.y, b + k * u.x));
}
float meadowAt(vec2 xz, out float fw){
  vec3 a = n2g(xz * 0.21 + 13.0), b = n2g(xz * 1.7 + 5.0);
  fw = max(span(a.yz * 0.21 + b.yz * 0.272) * gLine, 1e-4);
  return a.x + (b.x - 0.5) * 0.16;
}
${GROUND_MARKS}
${SEA_WILD}
${TONE}
${SEASON_OPEN}
${GRASS_LOOK}

/** Open water at vW: surface.ts's, away from any shore. */
vec3 openWater(bool plain){
  vec3 c = seaByDepth(uSea, vW.xz);
  if (plain) return c * uSeaKeep;
  float m = n2(vW.xz * 0.32 + vec2(uTime * 0.03, 0.0));
  c = mix(c, c * (uSeaDeep / uSea), smoothstep(0.5, 0.8, m) * 0.45);
  c = seaWild(c, vW.xz);
  c *= uSeaKeep;
  vec2 r2 = normalize(uCamRight.xz);
  float fw = span(vec2(-r2.y, r2.x)) * 1.2;
  float near = fade(0.2), far = 1.0 - near, wide = max(0.03, 0.75 / PX);
  if (near * gWildCalm > 0.0) c = mix(c, uFoam, waveMarks(vW.xz - uTime * 0.07, r2, 0.55, 0.1, 0.0, 0.11, 0.08, 0.05, 26.0, 0.014, 1.5, 0.7, 0.45, 0.011, fw) * lighter(0.011, fw) * 0.85 * near * gWildCalm);
  if (far * gWildCalm > 0.0) c = mix(c, uFoam, waveMarks(vW.xz - uTime * 0.155, r2, 1.9, 0.12, 31.0, 0.4, 0.4, 0.2, 5.5, 0.05, 0.9, 0.45, 0.34, wide, fw) * lighter(wide, fw) * 0.7 * far * gWildCalm);
  c = mix(c, uFoam, clamp(gWildFoam, 0.0, 1.0) * 0.9);
  if (uSeasonOn > 0.5) {
    c = greySea(c);
    if (uWet.y > 0.0) c = rainOnWater(c);
  }
  return c * mix(vec3(1.0), ${WATER_SHADE}, grounding(vec3(0.0, 1.0, 0.0)) * uGround);
}

/** Open grass at vW: surface.ts's, lying flat and clear of sand, storm and snow. \`tone\` its colour in the light, id its ink. */
vec3 openGrass(vec3 tone, vec2 id, bool land){
  float sandy = 0.0, pen = 0.0;
  float s = toneOf(vec3(0.0, 1.0, 0.0));
  if (land) {
    // (The strand's border, a column off: seen from far enough back it reaches here, as it does in surface.ts.)
    vec3 a = n2g(vW.xz * 1.9), b = n2g(vW.xz * 6.3);
    float e = 1.0 + (a.x - 0.5) * 0.55 + (b.x - 0.5) * 0.14;
    float fw = max(span(a.yz * 1.045 + b.yz * 0.882) * gLine, 1e-4);
    sandy = 1.0 - smoothstep(0.5 - fw, 0.5 + fw, e);
    pen = (1.0 - smoothstep(0.7, 1.6, abs(e - 0.5) / fw)) * 0.32;
  }
  vec3 col = grassLook(tone, sandy);
  if (sandy > 0.0) col = mix(col, shade(uSand, s) * (0.975 + 0.05 * n2(vW.xz * 0.7)), sandy);
  if (uSeasonOn > 0.5 && uWet.x > 0.0) {
    vec2 jit = (vec2(n2(vW.xz * 2.3), n2(vW.xz * 2.3 + 9.0)) - 0.5) * 0.09;
    float open = 1.0 - smoothstep(0.03, 0.16, heightOver(vW.xz + jit) - vW.y);
    col *= mix(vec3(1.0), uWetTint, uWet.x * mix(0.3, 1.0, open));
  }
  float ang = 0.35 + (h1(id * 91.7) - 0.5) * 0.4;
  float depth = s > 0.95 ? 0.22 : (s > 0.85 ? 0.5 : (s > 0.75 ? 0.8 : 1.0));
  float gnd = grounding(vec3(0.0, 1.0, 0.0)) * uGround;
  col *= mix(vec3(1.0), vec3(0.76, 0.77, 0.9), gnd);
  depth = max(depth, gnd * 1.15);
  if (FINE > 0.0) col *= 1.0 - uHatch * hatchLayer(vW.xz, vec2(cos(ang), sin(ang)), 0.0) * depth * 0.17 * FINE;
  return mix(col, uInkFlat, clamp(pen * uPencil, 0.0, 1.0));
}

/** Puts vW where the pixel's ray (from o along d) meets the level y, and says how far a pixel reaches there. */
void groundUnder(vec3 o, vec3 d, float y){
  float t = (y - o.y) / d.y;
  vec3 p = o + d * t;
  vW = vec3(p.x, y, p.z);
  // (A hair under a whole pixel: the town's finer pixels, averaged, drew a mark's edge that sharp.)
  vec3 sx = uRight * (1.84 / uOut.x), sy = uUp * (1.84 / uOut.y);
#ifdef PERSP
  sx *= t; sy *= t;
  cssNow = uFocal / max(t, 1e-3);
  pxNow = cssNow * uPx;
#else
  cssNow = uCss;
  pxNow = uPx;
#endif
  gJx = sx.xz - d.xz * (sx.y / d.y);
  gJy = sy.xz - d.xz * (sy.y / d.y);
}

#ifdef PAGE_GROUND
// (Platform 36) Where the ground marked for the page meets ground of the same piece that shaded itself, a pixel here and there
// is shaded wrong (its neighbours in the card's block of four had left the shader: it knows no slope), a row of dots with no
// grass drawn over it. Such a one, unlike the shaded one beyond it and marked on its other side, is drawn as that one.
ivec2 seamStep(ivec2 p, ivec2 by, vec3 c, vec2 own){
  vec4 a = texelFetch(tColor, p + by, 0), b = texelFetch(tColor, p - by, 0);
  bool m = a.a > 0.0 && a.a < 3.5 / 255.0, n = b.a > 0.0 && b.a < 3.5 / 255.0;
  if (m == n) return ivec2(0);
  ivec2 to = m ? -by : by;
  vec3 d = abs((m ? b.rgb : a.rgb) - c);
  if (max(d.r, max(d.g, d.b)) < 0.03) return ivec2(0);
  return own == texelFetch(tId, p + by, 0).zw && own == texelFetch(tId, p - by, 0).zw ? to : ivec2(0);
}
#endif

vec4 pageGround(vec2 uv, bool hidden){
  ivec2 size = textureSize(tColor, 0);
#ifdef PAGE_GROUND
  if (FINE <= 0.0) {
    ivec2 p = clamp(ivec2(floor(uv * vec2(size))), ivec2(1), size - 2);
    vec4 c = texelFetch(tColor, p, 0);
    if (c.a <= 0.0) {
      vec2 own = texelFetch(tId, p, 0).zw;
      ivec2 to = seamStep(p, ivec2(0, 1), c.rgb, own);
      if (to == ivec2(0)) to = seamStep(p, ivec2(1, 0), c.rgb, own);
      uv += vec2(to) / vec2(size);
    }
  }
#endif
  vec2 st = uv * vec2(size) - 0.5;
  ivec2 b = ivec2(floor(st));
  vec2 f = st - vec2(b);
  vec4 sum = vec4(0.0);
  vec3 tone = vec3(0.0);
  float sea = 0.0, grass = 0.0;
  ivec2 at = b;
  bool land = false;
  gFine = uOut.x / float(size.x) / 0.92;
  gLine = max(gFine, 0.7);
  // One look at the four together settles most pixels: none of them marked (their alphas nothing), or all of them open
  // sea (the least mark, and it leaves no colour: nothing else drawn is wholly black).
  vec4 four = texture(tColor, uv);
  if (four.a <= 0.0) return four;
  if (four.a < 1.5 / 255.0 && four.r + four.g + four.b <= 0.0) sea = 1.0;
  else {
    // The rest read in one go, with no loop and no branch for each: the reading was dearer than the water's shading.
    vec4 w = vec4(1.0 - f.x, f.x, 1.0 - f.x, f.x) * vec4(1.0 - f.y, 1.0 - f.y, f.y, f.y);
    w *= step(0.0011, w);
    ivec2 q0 = clamp(b, ivec2(0), size - 1), q3 = clamp(b + 1, ivec2(0), size - 1), q1 = ivec2(q3.x, q0.y), q2 = ivec2(q0.x, q3.y);
    vec4 c0 = texelFetch(tColor, q0, 0), c1 = texelFetch(tColor, q1, 0), c2 = texelFetch(tColor, q2, 0), c3 = texelFetch(tColor, q3, 0);
    vec4 kind = floor(vec4(c0.a, c1.a, c2.a, c3.a) * 255.0 + 0.5);
    vec4 isSea = vec4(equal(kind, vec4(${PAGE_SEA}.0))) * w;
    vec4 isGrass = (vec4(equal(kind, vec4(${PAGE_GRASS}.0))) + vec4(equal(kind, vec4(${PAGE_LAWN}.0)))) * w;
    vec4 own = w - isSea - isGrass;
    sea = dot(isSea, vec4(1.0));
    grass = dot(isGrass, vec4(1.0));
    sum = c0 * own.x + c1 * own.y + c2 * own.z + c3 * own.w;
    if (grass > 0.0) {
      tone = c0.rgb * isGrass.x + c1.rgb * isGrass.y + c2.rgb * isGrass.z + c3.rgb * isGrass.w;
      float best = max(max(isGrass.x, isGrass.y), max(isGrass.z, isGrass.w)), its = kind.x;
      at = q0;
      if (isGrass.x < best) {
        if (isGrass.y == best) { at = q1; its = kind.y; }
        else if (isGrass.z == best) { at = q2; its = kind.z; }
        else { at = q3; its = kind.w; }
      }
      land = its == ${PAGE_GRASS}.0;
    }
  }
  if (sea + grass <= 0.0) return sum;
  vec2 ndc = uv * 2.0 - 1.0;
#ifdef PERSP
  vec3 o = uEye, d = uForward + uRight * ndc.x + uUp * ndc.y;
#else
  vec3 o = uEye + uRight * ndc.x + uUp * ndc.y, d = uForward;
#endif
  d.y = min(d.y, -1e-5);
  if (sea > 0.0) {
    groundUnder(o, d, uSeaY);
    sum.rgb += toSrgb(openWater(hidden)) * sea;
  }
  if (grass > 0.0) {
    if (hidden) sum.rgb += tone;
    else {
      // (Its level, from the depth of the grass in the pixel; then the pixel's own ray down to that level.)
      vec2 nq = (vec2(at) + 0.5) / vec2(size) * 2.0 - 1.0;
      float dg = texelFetch(tDepth, at, 0).x;
#ifdef PERSP
      float y = uEye.y + (uForward.y + uRight.y * nq.x + uUp.y * nq.y) * linZ(dg);
#else
      float y = uEye.y + uRight.y * nq.x + uUp.y * nq.y + uForward.y * (uNear + dg * uDepthRange);
#endif
      groundUnder(o, d, y);
      sum.rgb += toSrgb(openGrass(toLinear(tone / grass), texelFetch(tId, at, 0).zw, land)) * grass;
    }
  }
  return sum;
}`;

/** What the page is told of the ground: the surface's own uniforms, by name (render/index.ts shares them). */
export const PAGE_GROUND_UNIFORMS = [
  'uLight', 'uPx', 'uHatch', 'uHatchSpacing', 'uPencil', 'uSand', 'uCamRight', 'uSea', 'uSeaDeep', 'uFoam', 'uSeaKeep', 'uSeaY', 'uFlowerA', 'uFlowerB', 'uFlowerC',
  'tSeaDepth', 'uSeaDepth', 'uSeaRamp', 'uSeaBands', 'uSeaBand6', 'uSeaSwirl', 'uSeaRough', 'uSheet', 'uSheetWay',
  'tHeight', 'tShade', 'uMap', 'uMapRange', 'uGround', 'uSlope', 'uCast',
  'uFine', 'uSeaLook', 'uSeasonOn', 'uSeason', 'uWet', 'uGrassRef', 'uSpringGreen', 'uSpringMix', 'uAutumnGrass', 'uAutumnGrassMix', 'uFrost', 'uSnowCol', 'uWetTint',
] as const;

/** The shader with the ground left to the page (the town pass), or shading it (the page). */
export const withPageGround = (fragment: string): string => `#define PAGE_GROUND 1\n${fragment}`;
