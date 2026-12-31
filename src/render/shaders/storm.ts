// (Home 14) The opening's storm sea in the surface shader: the sea itself rising and falling in long swells, a great
// wave, and its white water running up the strand. Compiled only into the Empire's materials (every hook in
// surface.ts is inside `#ifdef SEA_DEPTH`, or `SEA_FLOAT` for the movers' material): Free build never compiles a line of it. Nothing told
// (render/sea-storm.ts), nothing drawn: every hook is behind `uStorm[0].w + uStorm[1].w > 0`. (Platform 28) And
// the hooks are compiled in only while the storm is told (SEA_STORM): render/index.ts `stormCode`.
//
// The water's height is one function of a place and the storm's clock (`stormLift`), read three times:
//   the vertex stage   lifts the sea's own sheet by it (src/gen/terrain: the sheet is gridded, four to a column),
//                      so a swell is a real ridge of the same water, hiding what is behind it and inked at its edge
//   the fragment stage shades the water by its slope in the sea's own flat tones, whitens the crests that break,
//                      and lays the white water round her hull and up the sand
//   her boat           floats on it (render/sea-storm.ts `stormLift`, the same sums in TypeScript: keep the two alike)
//
// uStorm[0]  x, z the way the swells run (unit), z the storm's clock (seconds), w the swell (0 to 1)
// uStorm[1]  x, z where the swells are counted from, z the great wave's crest (columns along from there), w its height
// uStorm[2]  x, z the landing (the water's edge on her course), z its radius, w how far the great wave has broken (0 to 1)
// uStorm[3]  the white water on the strand: x its front (columns past the landing), y how much of it (0 to 1),
//            z how far the sand is wet, w how wet
// uStorm[4]  x, z her hull's middle, z her heading (radians), w the white water round her (0 none to 1)
// uStorm[5]  (Home 16) x 1 on a slow device: the white water's cells from four neighbours, not nine (stormFoamRead), no churned rings

/** Half her hull's length and beam at the waterline (columns), for the white water round her. */
export const STORM_HULL = { half: 1.5, beam: 0.52 } as const;
/** The bank's top over the sea's level, less a hair: over land the sea never stands above it. */
export const STORM_BANK = 0.37;
/**
 * The swells (both stages here, and render/sea-storm.ts): three trains, each its wave number (radians a column), its
 * speed (columns a second), its way (cos, sin from the storm's own), its height (columns, crest to trough) and where in
 * its turn it starts; and the great wave's face and back (columns).
 */
export const STORM_SWELLS = [
  { k: 0.9, speed: 4.2, cos: 1, sin: 0, tall: 0.6, at: 0 },
  { k: 1.45, speed: 3.3, cos: 0.8, sin: 0.6, tall: 0.2, at: 1.7 },
  { k: 2.7, speed: 2.4, cos: 0.82, sin: -0.574, tall: 0.05, at: 4.1 },
] as const;
/** A swell's shape, averaged through its turn (stormWave): taken off it, so the sea keeps its level. */
export const STORM_MEAN = 0.47;
export const STORM_GREAT = { face: 1.9, faceBroken: 1.15, back: 5.2 } as const;
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const [S1, S2, S3] = STORM_SWELLS;

/** Declarations and the water's height, for both stages. */
export const STORM_SHARED = /* glsl */ `
#if defined(SEA_DEPTH) || defined(SEA_FLOAT)
uniform vec4 uStorm[6];
// What stormLift found at the last point: x how near a swell's crest (0 a trough to 1 a crest), y the great wave's
// body there (0 to 1), z how far ahead of the great wave's crest (columns; negative on its back); and where in the
// first swell's turn the point is (radians; a crest at every whole turn).
vec3 gStorm;
float gStormTurn;
// (Platform 28) Compiled in only while the storm is told (SEA_STORM, render/index.ts \`stormCode\`): with it always in,
// though nothing was told, the sea's shading cost the card half as much again every frame (its derivatives and
// registers are paid whether the storm stands or not). Without it the very same picture: nothing told, nothing drawn.
#ifdef SEA_STORM
bool stormOn(){ return uStorm[0].w + uStorm[1].w > 0.0; }
#else
bool stormOn(){ return false; }
#endif
// One swell's shape through its turn: a peaked crest and a long trough, its face steeper than its back (0 to 1).
// (Never the root of a hair less than nothing, at a trough's very bottom: a point of the sheet lost was a hole in the sea.)
float stormWave(float th){ float s = max(0.0, 0.5 + 0.5 * cos(th + 0.45 * (1.0 - cos(th)))); return s * sqrt(s); }
// How far the water stands above the sea's level at a point (columns), \`edge\` its distance from the shore.
float stormLift(vec2 xz, float edge){
  vec4 A = uStorm[0], B = uStorm[1], C = uStorm[2];
  vec2 D = A.xy, q = xz - B.xy;
  float u = dot(q, D), v = dot(q, vec2(-D.y, D.x));
  float dl = length(xz - C.xy);
  // Only round the landing; and against a bank the swell is less (but at the landing itself, where it runs in whole).
  float zone = 1.0 - smoothstep(30.0, 46.0, dl);
  float landing = 1.0 - smoothstep(C.z * 0.45, C.z, dl);
  float env = mix(mix(0.22, 1.0, smoothstep(0.15, 2.6, edge)), 1.0, landing) * zone;
  float t = A.z;
  float th = ${f(S1.k)} * (u - ${f(S1.speed)} * t) + 0.6 * sin(v * 0.21 + 1.0) + 0.22 * sin(v * 0.83 + 2.0);
  float w1 = stormWave(th);
  float w2 = stormWave(${f(S2.k)} * (u * ${f(S2.cos)} + v * ${f(S2.sin)} - ${f(S2.speed)} * t) + ${f(S2.at)});
  float w3 = stormWave(${f(S3.k)} * (u * ${f(S3.cos)} + v * ${f(S3.sin)} - ${f(S3.speed)} * t) + ${f(S3.at)});
  // (They come in sets: taller here, less there, so no crest is a ruled bar across the sea.)
  float group = 0.76 + 0.24 * sin(v * 0.17 + u * 0.06 - t * 0.3);
  float h = A.w * env * (${f(S1.tall)} * group * (w1 - ${STORM_MEAN}) + ${f(S2.tall)} * (w2 - ${STORM_MEAN}) + ${f(S3.tall)} * (w3 - ${STORM_MEAN}));
  // The great wave: a long back, a steep face, steeper as it breaks; its crest wanders a little.
  float d = u - B.z - 0.5 * sin(v * 0.27 + 2.0);
  float front = mix(${f(STORM_GREAT.face)}, ${f(STORM_GREAT.faceBroken)}, C.w), back = ${f(STORM_GREAT.back)};
  float g = d > 0.0 ? (d < front ? 0.5 + 0.5 * cos(d / front * 3.14159265) : 0.0) : (d > -back ? 0.5 + 0.5 * cos(d / back * 3.14159265) : 0.0);
  h += B.w * g * mix(mix(0.45, 1.0, smoothstep(0.15, 2.2, edge)), 1.0, landing) * zone;
  gStorm = vec3(w1 * group, g, d);
  gStormTurn = th;
  // Over land (the sheet runs a column in under the bank) the sea never stands above the bank's top.
  if (edge < 0.3) h = min(h, mix(${STORM_BANK.toFixed(2)}, max(h, ${STORM_BANK.toFixed(2)}), smoothstep(0.05, 0.3, edge)));
  return h;
}
#endif
`;

/**
 * The vertex stage (after the slot's matrix and \`pat\`; \`s\` is the slot): the sea's own sheet lifted (and what lay
 * under it sunk deeper, out of a trough's reach); and, in the
 * movers' material (SEA_FLOAT), whatever lies at the sea's level (an instance standing there: a drifting log, a cask, a
 * ring on the water, a shadow under it) lifted whole with the water under its middle, so it rides the swell and is
 * never left hanging over a trough or sunk under a crest. vFloat: x that lift, y 1 for an instance that floats by its
 * own reckoning (the fragment stage then hides what lay under the sea at rest: STORM_UNDER).
 */
export const STORM_VERTEX_MAIN = /* glsl */ `
#ifdef SEA_DEPTH
  if (stormOn()) {
    if (s == 0 && (abs(pat - 11.0) < 0.5 || abs(pat - 40.0) < 0.5) && n.y > 0.9 && abs(p.y - uSeaY) < 0.02) p.y += stormLift(p.xz, ink.y / 256.0);
    // What lay under the sea at rest (a bank's foot, a stone on the bottom) lies deeper while the storm stands: a
    // trough going by never uncovers a stone's flat top, and a bank runs on down under the water that has left it.
    else if (p.y < uSeaY - 0.005) p.y -= 0.45 * (1.0 - smoothstep(30.0, 46.0, length(p.xz - uStorm[2].xy)));
  }
#endif
#ifdef SEA_FLOAT
  vFloat = vec2(0.0);
  if (s > 0 && stormOn()) {
    // (An instance whose own fourth number is a half floats by its own reckoning: her boat, src/life/lights/opening.)
    if (abs(params.w - 0.5) < 0.1) vFloat.y = 1.0;
    else if (abs(vOrigin.y - uSeaY) < 0.2) {
      vFloat.x = stormLift(vOrigin.xz, 4.0);
      p.y += vFloat.x;
    }
  }
#endif
`;

/** The movers' fragment stage, first thing: what lay under the sea at rest lies under it still, though a trough has gone by over it. */
export const STORM_UNDER = /* glsl */ `
#ifdef SEA_FLOAT
  if (stormOn() && vFloat.y < 0.5 && vW.y - vFloat.x < uSeaY - 0.001) discard;
#endif
`;

/** The fragment stage (after NOISE, band and fade are defined, and the palette's uniforms). */
export const STORM_FRAGMENT = /* glsl */ `
#ifdef SEA_DEPTH
// What stormSea found at the last point: white water to lay (0 to 1) and pencil (0 to 1); how far the water there was
// lifted is gStormLifted (declared in surface.ts, before the grounding that reads it).
float gStormFoam = 0.0;
float gStormInk = 0.0;
// Strokes one apart along x, each w wide (x unbroken, so no hairline where its whole part steps).
float stormStripe(float x, float w){ float fw = min(fwidth(x) * 1.2, 0.3); return 1.0 - smoothstep(w - fw, w + fw, abs(fract(x) - 0.5)); }
// Churned white water's own marks: small rings of the sea's colour in it, as the foam pattern's.
float stormChurn(vec2 xz){
  if (uStorm[5].x > 0.5) return 0.0;
  vec2 p = xz * 5.0 + vec2(uTime * 0.12, uTime * 0.05); vec2 c = floor(p); vec2 f = fract(p) - 0.5;
  float r = h1(c);
  f -= (vec2(h1(c + 2.0), h1(c + 9.0)) - 0.5) * 0.4;
  return (1.0 - smoothstep(0.03, 0.07, abs(length(f) - 0.2))) * step(0.5, r) * fade(0.2);
}
// White water's cells (they drift a little): x how far from the nearest cell's middle, y nothing on the threads between
// cells, rising to about 1 in a cell's middle.
vec2 stormCells(vec2 p, float t){
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = 0.5 + 0.36 * sin(t * 0.7 + 6.2831853 * vec2(h1(i + g), h1(i + g + 31.7)));
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
}
// (Home 16) The same, from the four cells round the nearest corner only (a slow device's: under half the work).
vec2 stormCells4(vec2 p, float t){
  vec2 i = floor(p), f = fract(p), o0 = step(0.5, f) - 1.0;
  float d1 = 8.0, d2 = 8.0;
  for (int y = 0; y <= 1; y++) for (int x = 0; x <= 1; x++) {
    vec2 g = o0 + vec2(float(x), float(y));
    vec2 o = 0.5 + 0.36 * sin(t * 0.7 + 6.2831853 * vec2(h1(i + g), h1(i + g + 31.7)));
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
}
// White water lying on the sea or the sand, \`cover\` of it: 1 whole, with small round holes where the water shows;
// less, the holes open until it is a lace of threads; little, the threads breaking up; 0 none.
/** (Home 15) How steep the surface stands here by its own shape (its rise over its run: from lying, to standing), 0 to 1. */
float gStormSteep = 0.0;
float stormSteep(float y, float from, float to){
  float rise = length(vec2(dFdx(y), dFdy(y))), run = length(vec2(length(dFdx(vW.xz)), length(dFdy(vW.xz))));
  return smoothstep(from, to, rise / max(run, 1e-5));
}
// (Platform 44) Its pattern at a point (stormFoamRead: the cell, its softness, its patches), then as much of it as is asked (stormFoamOf).
// Every white water of the sea lies in the one pattern: read once for all of them, where each read its own, and Direct3D took four
// seconds longer over the shader the opening's first picture waits for.
vec4 gStormCell = vec4(0.0);
void stormFoamRead(vec2 xz, float t){
  // (Its cells of every size: the lattice they lie on is pulled about.)
  vec2 pull = (vec2(n2(xz * 0.55 + 2.0), n2(xz * 0.55 + 9.0)) - 0.5) * 2.8;
  // (Home 16) On a slow device the four nearest cells, not nine: the same pattern, a rare thread out of place.
  vec2 cell = uStorm[5].x > 0.5 ? stormCells4(xz * 2.5 + pull, t) : stormCells(xz * 2.5 + pull, t);
  gStormCell = vec4(cell, max(fwidth(cell.x) * 1.2, 0.01), n2(xz * 0.8 + vec2(t * 0.1, 0.0)));
}
float stormFoamOf(float cover){
  if (cover <= 0.01) return 0.0;
  vec2 cell = gStormCell.xy;
  float aa = gStormCell.z;
  float threads = 1.0 - smoothstep(0.05 + 0.1 * cover - aa, 0.05 + 0.1 * cover + aa, cell.y);
  float hole = mix(0.62, 0.2, smoothstep(0.3, 1.0, cover));
  float body = smoothstep(hole - aa, hole + aa, cell.x) * smoothstep(0.3, 0.55, cover);
  float patchy = smoothstep(0.42 - cover * 0.9, 0.56 - cover * 0.9, gStormCell.w);
  // (Home 15: where the surface stands steep, the sea's sheet drawn up against a bank or a bank's own face, a pattern
  // laid from above is drawn out down it in stripes, and an eye low on the water sees that face square on: there the
  // white water is plain, and thinner.)
  float steep = gStormSteep;
  return mix(max(threads, body) * patchy, 0.45 * smoothstep(0.2, 0.7, cover), steep) * smoothstep(0.0, 0.12, cover);
}
/** The storm's sea at this fragment: its tones by its slope, its breaking crests, the white water round her hull. */
vec3 stormSea(vec3 c, vec2 xz, float edge){
  gStormFoam = 0.0; gStormInk = 0.0; gStormLifted = 0.0;
  if (!stormOn()) return c;
  vec4 A = uStorm[0], B = uStorm[1], C = uStorm[2], W = uStorm[3], H = uStorm[4];
  vec2 D = A.xy, P = vec2(-D.y, D.x);
  float h = stormLift(xz, edge);
  gStormSteep = stormSteep(h, 0.7, 1.8);
  vec3 info = gStorm;
  float turn = gStormTurn;
  gStormLifted = h;
  float e = 0.14;
  float hu = (stormLift(xz + D * e, edge) - h) / e;
  float hv = (stormLift(xz + P * e, edge) - h) / e;
  vec2 q = xz - B.xy;
  float u = dot(q, D), v = dot(q, P), t = A.z;
  float sw = A.w, gr = smoothstep(0.0, 0.25, B.w);
  float strength = clamp(sw + gr, 0.0, 1.0);
  // Flat tones, as everything of the town is shaded, the light from behind the swells. Each swell is drawn in ribbons
  // along its length: its back a step paler toward the crest and paler again just under it, its face a step deeper
  // and deeper again where it is steepest; the ribbons narrow to nothing where the set is low. Their edges wander.
  float idx = floor(turn / 6.2831853 + 0.5);
  float a = turn - idx * 6.2831853;            // radians past the crest (ahead of it +)
  float fwa = clamp(fwidth(a) * 1.2, 0.01, 0.2);
  float group = 0.76 + 0.24 * sin(v * 0.17 + u * 0.06 - t * 0.3);
  float wide = clamp((group - 0.56) / 0.4, 0.0, 1.0) * sw * smoothstep(0.1, 0.9, edge + 4.0 * (1.0 - smoothstep(C.z * 0.45, C.z, length(xz - C.xy))));
  float wn = (n2(xz * 0.7 + 3.0) - 0.5) * 0.5 + (n2(xz * 2.3) - 0.5) * 0.14;
  float ar = a + wn * 0.6;
  vec3 deep = c * (uSeaDeep / uSea);
  vec3 pale = mix(c, uShallow, 0.3);
  float back1 = smoothstep(-1.5 * wide - fwa, -1.5 * wide + fwa, ar) * (1.0 - smoothstep(-0.12 - fwa, -0.12 + fwa, ar));
  float back2 = smoothstep(-0.62 * wide - fwa, -0.62 * wide + fwa, ar) * (1.0 - smoothstep(-0.12 - fwa, -0.12 + fwa, ar));
  float face1 = smoothstep(0.02 - fwa, 0.02 + fwa, ar) * (1.0 - smoothstep(1.7 * wide - fwa, 1.7 * wide + fwa, ar));
  float face2 = smoothstep(0.22 - fwa, 0.22 + fwa, ar) * (1.0 - smoothstep(1.05 * wide - fwa, 1.05 * wide + fwa, ar));
  float on1 = step(0.08, wide) * step(abs(a), 2.7);
  c = mix(c, pale, back1 * on1 * 0.85);
  c = mix(c, mix(c, uShallow, 0.3), back2 * on1);
  c = mix(c, deep, face1 * on1 * 0.6);
  c = mix(c, deep * vec3(0.86, 0.88, 0.96), face2 * on1 * 0.55);
  // The great wave the same, and more: its long back paling up to the crest, its face deep.
  {
    float ahead0 = info.z + wn * 0.5;
    float fw0 = clamp(fwidth(ahead0) * 1.2, 0.01, 0.3);
    float gb1 = smoothstep(-3.4 - fw0, -3.4 + fw0, ahead0) * (1.0 - smoothstep(-0.1 - fw0, -0.1 + fw0, ahead0));
    float gb2 = smoothstep(-1.5 - fw0, -1.5 + fw0, ahead0) * (1.0 - smoothstep(-0.1 - fw0, -0.1 + fw0, ahead0));
    float gf1 = smoothstep(0.0 - fw0, 0.0 + fw0, ahead0) * (1.0 - smoothstep(2.3 - fw0, 2.3 + fw0, ahead0));
    float gf2 = smoothstep(0.2 - fw0, 0.2 + fw0, ahead0) * (1.0 - smoothstep(1.5 - fw0, 1.5 + fw0, ahead0));
    c = mix(c, pale, gb1 * gr * 0.7);
    c = mix(c, mix(c, uShallow, 0.25), gb2 * gr);
    c = mix(c, deep, gf1 * gr * 0.7);
    c = mix(c, deep * vec3(0.8, 0.83, 0.94), gf2 * gr * 0.7);
  }
  // (The smaller seas across them: one soft step by their own slope.)
  vec3 nrm = normalize(vec3(-(hu * D.x + hv * P.x), 1.0, -(hu * D.y + hv * P.y)));
  vec3 L = normalize(vec3(-D.x * 0.9, 1.0, -D.y * 0.9));
  float k = dot(nrm, L) - L.y;
  float fwk = max(fwidth(k) * 1.2, 0.003);
  c = mix(c, deep, smoothstep(0.2 - fwk, 0.2 + fwk, -k + wn * 0.05) * 0.3 * strength * (1.0 - face1 * on1));
  // A swell's crest that breaks, where the set is tall: a sliver of white water from just behind the crest down its
  // face, in lengths that taper to nothing at each end, and the foam it leaves on its back in thin broken lines.
  float seg = v * 0.2 + idx * 3.1, sf = fract(seg);
  float on = step(0.4, h1(vec2(floor(seg), idx))) * smoothstep(0.8, 0.95, group) * step(abs(a), 2.6);
  float taper = sin(sf * 3.14159265);
  float rag = (n2(vec2(v * 2.2, idx * 7.0 + t * 0.6)) - 0.5) + (n2(vec2(v * 6.5, idx * 3.0 - t * 0.9)) - 0.5) * 0.4;
  float reachF = (0.2 + 0.45 * taper + 0.3 * rag) * taper;
  float cap = on * smoothstep(-0.16 - fwa, -0.16 + fwa, a + 0.1 * rag) * (1.0 - smoothstep(reachF - fwa, reachF + fwa, a)) * step(0.12, taper);
  float trailCover = on * taper * 0.42 * smoothstep(-2.0, -0.9, a) * (1.0 - smoothstep(-0.25, -0.1, a));
  // ... and the pencil along the top of every crest, lifting here and there.
  float top = 1.0 - smoothstep(0.0, 1.0, abs(hu) / max(fwidth(hu) * 1.6, 1e-4));
  gStormInk = top * step(abs(a), 0.9) * smoothstep(0.4, 0.62, n2(vec2(v * 0.9, idx + 7.0))) * 0.3 * sw * (1.0 - cap) * fade(0.5);
  // The great wave: white water all along its crest and a way down its face (all of its face as it breaks), its lower
  // edge ragged; streaks of foam drawn down its long back.
  float ahead = info.z;
  float grag = (n2(vec2(v * 1.4, 3.0 + t * 0.5)) - 0.5) + (n2(vec2(v * 4.8, t * 1.1)) - 0.5) * 0.4;
  float face = mix(1.9, 1.15, C.w);
  float down = face * mix(0.3, 1.05, C.w) + 0.35 * grag;
  float fwd = clamp(fwidth(ahead) * 1.2, 0.01, 0.3);
  float lip = smoothstep(-0.3 - 0.2 * grag - fwd, -0.3 - 0.2 * grag + fwd, ahead) * (1.0 - smoothstep(down - fwd, down + fwd, ahead));
  // (Its back behind the crest: white water thinning to lace down it; as it breaks, more of it, further down.)
  float backCover = (1.0 - smoothstep(-0.2 - 3.6 * mix(0.55, 1.0, C.w), -0.2, -ahead - 0.0) ) ;
  backCover = step(ahead, 0.0) * (1.0 - smoothstep(0.0, 1.0, -ahead / (1.6 + 2.4 * C.w))) * mix(0.62, 1.0, C.w) * smoothstep(0.2, 0.6, info.y + 0.3);
  gStormInk = max(gStormInk * (1.0 - lip * gr), top * step(abs(ahead + 0.2), 0.5) * 0.4 * gr * (1.0 - lip));
  // Her hull: froth where her sides meet the sea (more under her bow the harder she is driven), a thin ring off her
  // sides, two lines of wake opening astern with churned water between; and her shade on the water.
  float hull = 0.0, wakeCover = 0.0;
  if (H.w > 0.0) {
    vec2 r = xz - H.xy;
    float sn = sin(H.z), cs = cos(H.z);
    vec2 l = vec2(r.x * cs - r.y * sn, r.x * sn + r.y * cs);   // x abeam, y ahead
    vec2 ab = vec2(${STORM_HULL.beam.toFixed(2)}, ${STORM_HULL.half.toFixed(2)});
    float k0 = length(l / ab), k1 = length(l / (ab * ab));
    float dh = k0 * (k0 - 1.0) / max(k1, 1e-3);
    float wob = (n2(xz * 3.3 + t * 0.9) - 0.5) * 0.12 + (n2(xz * 9.0 - t * 1.4) - 0.5) * 0.05;
    float bow = smoothstep(-0.2, 1.0, l.y / ab.y);
    float froth = 1.0 - smoothstep(0.0, 0.03, dh + wob - (0.035 + 0.14 * H.w * bow));
    // (Her bow wave: a stroke down each side from her stem, standing off her a little, breaking up toward her quarter.)
    float stroke = band(dh + wob * 0.8 - 0.2 - 0.12 * H.w, 0.03) * smoothstep(-0.55, 0.1, l.y / ab.y) * step(0.3, n2(vec2(l.y * 2.6 - t * 1.4, l.x * 2.0))) * H.w;
    float astern = -l.y - ab.y * 0.75;
    if (astern > 0.0) {
      float open = ab.x * 0.85 + 0.14 * astern;
      wakeCover = (1.0 - smoothstep(0.0, 2.0 + 2.5 * H.w, astern)) * (1.0 - smoothstep(open * 0.6, open, abs(l.x) + wob)) * (0.45 + 0.35 * H.w);
    }
    hull = max(froth, stroke);
    c *= 1.0 - (1.0 - smoothstep(0.0, 0.32, dh + wob)) * 0.28;
  }
  // The white water off the strand as the great wave breaks and its washes run back: foam lying in lines along the
  // strand, drifting out and breaking up, churned white close in.
  float apronCover = 0.0;
  float wk2 = max(W.y, C.w);
  if (wk2 > 0.0) {
    vec2 fl = xz - C.xy;
    float su = dot(fl, D), sv = dot(fl, P);
    float r = -su + 0.3 * sin(sv * 1.1 + 0.7) + (n2(xz * 0.7) - 0.5) * 0.9 + 0.07 * sv * sv;
    float reach = 1.5 + 3.5 * wk2;
    apronCover = (1.0 - smoothstep(reach * 0.35, reach, r)) * step(-1.0, r) * wk2;
  }
  if (max(max(trailCover, backCover), max(wakeCover, apronCover)) > 0.01) stormFoamRead(xz, t);
  float crest = max(cap, stormFoamOf(trailCover)) * sw * fade(0.4);
  float great = max(lip, stormFoamOf(backCover)) * gr;
  hull = max(hull, stormFoamOf(wakeCover)) * smoothstep(0.0, 0.15, H.w);
  float foam = clamp(max(max(crest, great), max(hull, stormFoamOf(apronCover))), 0.0, 1.0);
  // (White water is churned: the sea's colour shows in it in little rings.)
  gStormFoam = foam * (1.0 - 0.45 * stormChurn(xz));
  return c;
}
/** The white water on the ground at the landing: thin water running up the sand in lobes behind a white lip, foam left in lines as it drains, the sand left wet. */
vec3 stormWash(vec3 col, vec3 n, inout float pen){
  vec4 A = uStorm[0], C = uStorm[2], W = uStorm[3];
  vec2 D = A.xy, P = vec2(-D.y, D.x), fl = vW.xz - C.xy;
  float su = dot(fl, D), sv = dot(fl, P), t = A.z;
  float lob = 0.3 * sin(sv * 1.7 + 1.3) + 0.15 * sin(sv * 4.1 + 2.0) + (n2(vW.xz * 1.3) - 0.5) * 0.4 + (n2(vW.xz * 4.0) - 0.5) * 0.1 - 0.085 * sv * sv;
  float inside = W.x + lob - su;
  float fwi = max(fwidth(inside) * 1.2, 0.004);
  // (Only the strand: the lowest land's tops and banks.)
  float here = step(0.3, n.y) * step(vW.y, ${(0.8 + 0.04).toFixed(2)});
  // The sand it has wetted: a shade deeper and cooler, drying from its upper edge.
  float wet = smoothstep(0.0, 0.35, W.z + lob * 0.8 - su) * W.w * here;
  col *= mix(vec3(1.0), vec3(0.8, 0.83, 0.92), wet * 0.75);
  float k = smoothstep(0.0, 0.25, W.y) * here;
  // Thin water over the sand behind its front ...
  // (Home 15: a bank's face, even a gentle one, is turned to an eye low on the water while the sand beyond it lies
  // edge on, so what is laid on it from above is drawn out down it: the lobes of the sheet into tall tongues, the
  // foam's pattern into stripes. There the water running down is a soft paler wet with no edge, no lip and no pattern.)
  gStormSteep = stormSteep(vW.y, 0.18, 0.5);
  float level = 1.0 - gStormSteep;
  float sheet = mix(smoothstep(-0.5, 0.7, inside) * 0.55, smoothstep(-fwi, fwi, inside), level) * k;
  col = mix(col, mix(col, uShallow, 0.55) * vec3(0.94, 0.97, 1.03), sheet * 0.7);
  // ... its lip white, and the white water it carries behind the lip: whole as it comes, a lace as it drains.
  float wob = (n2(vW.xz * 2.6 + vec2(t * 0.3, 0.0)) - 0.5) * 0.22;
  float lip = sheet * (1.0 - smoothstep(0.08, 0.12, inside + wob * 0.4)) * level;
  float carried = sheet * W.y * (1.0 - 0.45 * smoothstep(0.0, 2.5, inside));
  if (carried > 0.01) stormFoamRead(vW.xz, t);
  float white = max(lip, mix(carried * 0.5, stormFoamOf(carried), level));
  col = mix(col, uFoam, white * 0.96);
  pen = max(pen * (1.0 - sheet * 0.7), (1.0 - smoothstep(0.5, 1.6, abs(inside) / fwi)) * 0.32 * k * level);
  return col;
}
#endif
`;
