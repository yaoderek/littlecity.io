import{d as e,i as t}from"./chart-CK_ECk2Q.js";var n={half:1.5,beam:.52},r=.37,i=[{k:.9,speed:4.2,cos:1,sin:0,tall:.6,at:0},{k:1.45,speed:3.3,cos:.8,sin:.6,tall:.2,at:1.7},{k:2.7,speed:2.4,cos:.82,sin:-.574,tall:.05,at:4.1}],a=.47,o={face:1.9,faceBroken:1.15,back:5.2},s=e=>Number.isInteger(e)?e.toFixed(1):String(e),[c,l,u]=i,d=`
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
  float th = ${s(c.k)} * (u - ${s(c.speed)} * t) + 0.6 * sin(v * 0.21 + 1.0) + 0.22 * sin(v * 0.83 + 2.0);
  float w1 = stormWave(th);
  float w2 = stormWave(${s(l.k)} * (u * ${s(l.cos)} + v * ${s(l.sin)} - ${s(l.speed)} * t) + ${s(l.at)});
  float w3 = stormWave(${s(u.k)} * (u * ${s(u.cos)} + v * ${s(u.sin)} - ${s(u.speed)} * t) + ${s(u.at)});
  // (They come in sets: taller here, less there, so no crest is a ruled bar across the sea.)
  float group = 0.76 + 0.24 * sin(v * 0.17 + u * 0.06 - t * 0.3);
  float h = A.w * env * (${s(c.tall)} * group * (w1 - ${a}) + ${s(l.tall)} * (w2 - ${a}) + ${s(u.tall)} * (w3 - ${a}));
  // The great wave: a long back, a steep face, steeper as it breaks; its crest wanders a little.
  float d = u - B.z - 0.5 * sin(v * 0.27 + 2.0);
  float front = mix(${s(o.face)}, ${s(o.faceBroken)}, C.w), back = ${s(o.back)};
  float g = d > 0.0 ? (d < front ? 0.5 + 0.5 * cos(d / front * 3.14159265) : 0.0) : (d > -back ? 0.5 + 0.5 * cos(d / back * 3.14159265) : 0.0);
  h += B.w * g * mix(mix(0.45, 1.0, smoothstep(0.15, 2.2, edge)), 1.0, landing) * zone;
  gStorm = vec3(w1 * group, g, d);
  gStormTurn = th;
  // Over land (the sheet runs a column in under the bank) the sea never stands above the bank's top.
  if (edge < 0.3) h = min(h, mix(${r.toFixed(2)}, max(h, ${r.toFixed(2)}), smoothstep(0.05, 0.3, edge)));
  return h;
}
#endif
`,f=`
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
`,p=`
#ifdef SEA_FLOAT
  if (stormOn() && vFloat.y < 0.5 && vW.y - vFloat.x < uSeaY - 0.001) discard;
#endif
`,m=`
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
    vec2 ab = vec2(${n.beam.toFixed(2)}, ${n.half.toFixed(2)});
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
  float here = step(0.3, n.y) * step(vW.y, ${(.8+.04).toFixed(2)});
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
`,h=null,g=!1;function _(e){g=e}function v(){return g}var y=!1;function b(e){y=e}function x(){return y}function S(e){h=e}function ee(){return h}function C(e,t){if(e)t[0].set(e.dirX,e.dirZ,e.t,e.swell),t[1].set(e.ox,e.oz,e.greatAt,e.great),t[2].set(e.landX,e.landZ,e.landR,e.broken),t[3].set(e.wash,e.washK,e.wet,e.wetK),t[4].set(e.hullX,e.hullZ,e.hullYaw,e.hullK),t[5]?.set(e.cheap??0,0,0,0);else for(let e of t)e.set(0,0,0,0)}var w=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},T=(e,t,n)=>e+(t-e)*n,E=e=>{let t=Math.max(0,.5+.5*Math.cos(e+.45*(1-Math.cos(e))));return t*Math.sqrt(t)};function D(e,t,n,s){let c=t-e.ox,l=n-e.oz,u=c*e.dirX+l*e.dirZ,d=c*-e.dirZ+l*e.dirX,f=Math.hypot(t-e.landX,n-e.landZ),p=1-w(30,46,f),m=1-w(e.landR*.45,e.landR,f),h=T(T(.22,1,w(.15,2.6,s)),1,m)*p,g=e.t,[_,v,y]=i,b=E(_.k*(u-_.speed*g)+.6*Math.sin(d*.21+1)+.22*Math.sin(d*.83+2)),x=E(v.k*(u*v.cos+d*v.sin-v.speed*g)+v.at),S=E(y.k*(u*y.cos+d*y.sin-y.speed*g)+y.at),ee=.76+.24*Math.sin(d*.17+u*.06-g*.3),C=e.swell*h*(_.tall*ee*(b-a)+v.tall*(x-a)+y.tall*(S-a)),D=u-e.greatAt-.5*Math.sin(d*.27+2),O=T(o.face,o.faceBroken,e.broken),k=o.back,A=D>0?D<O?.5+.5*Math.cos(D/O*Math.PI):0:D>-k?.5+.5*Math.cos(D/k*Math.PI):0;return C+=e.great*A*T(T(.45,1,w(.15,2.2,s)),1,m)*p,s<.3&&(C=Math.min(C,T(r,Math.max(C,r),w(.05,.3,s)))),C}var O=2048,k=1024,A=(e,t,n)=>`
uniform highp sampler2D ${t};
float ${e}(vec2 p){
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  vec4 c = texelFetch(${t}, ivec2(i) & ${n-1}, 0);
  vec2 m = mix(c.xz, c.yw, f.x);
  return mix(m.x, m.y, f.y);
}
`,te=e=>`#define BAKED_NOISE 1\n${e}`,ne=.32,j=.035,re=.4,M={near:.42,far:.52,round:[24,44],map:.14},ie=.4,N=.6,P=e=>e===0?0:e===1?N:1,ae=-.75,oe=.95,se=.22,F=1.1,ce=5.5;function le(e,t,n){if(n<=0)return;let r=new Float32Array(t),i=new Float32Array(t),a=2*n+1;for(let o=0;o<3;o++)for(let o=0;o<2;o++){let s=o===0?1:t;for(let c=0;c<t;c++){let l=o===0?c*t:c;for(let n=0;n<t;n++)r[n]=e[l+n*s];let u=0;for(let e=-n;e<=n;e++)u+=r[e<0?0:e>=t?t-1:e];for(let e=0;e<t;e++){i[e]=u/a;let o=e+n+1,s=e-n;u+=r[o>=t?t-1:o]-r[s<0?0:s]}for(let n=0;n<t;n++)e[l+n*s]=i[n]}}}function ue(e,t){let n=(e,t)=>{let n=e*374761393+t*668265263|0;return n=Math.imul(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296},r=Math.floor(e),i=Math.floor(t),a=e-r,o=t-i,s=a*a*(3-2*a),c=o*o*(3-2*o),l=n(r,i),u=n(r+1,i),d=n(r,i+1),f=n(r+1,i+1);return l+(u-l)*s+(d-l)*c+(l-u-d+f)*s*c}var I=1.5,L=2.5;function R(e,t,n){let r=Math.min(t,n,e-t,e-n);if(r>=5.2)return 1;let i=(ue(t*.11,n*.11)-.5)*1.6+(ue(t*.31+17,n*.31)-.5)*.8,a=Math.min(1,Math.max(0,(r+i-I)/L));return a*a*(3-2*a)}function de(e,t,n,r,i){let a=0;r[0]=0,i[0]=-1/0,i[1]=1/0;for(let n=1;n<t;n++){if(e[n]===1/0)continue;if(e[r[a]]===1/0){r[a]=n;continue}let t=(e[n]+n*n-(e[r[a]]+r[a]*r[a]))/(2*n-2*r[a]);for(;t<=i[a];)a--,t=(e[n]+n*n-(e[r[a]]+r[a]*r[a]))/(2*n-2*r[a]);a++,r[a]=n,i[a]=t,i[a+1]=1/0}if(e[r[0]]===1/0)for(let e=0;e<t;e++)n[e]=1/0;else{a=0;for(let o=0;o<t;o++){for(;i[a+1]<o;)a++;n[o]=(o-r[a])*(o-r[a])+e[r[a]]}}}function z(e,t){let n=new Float64Array(e*e);for(let r=0;r<e*e;r++)n[r]=t(r)?0:1/0;let r=new Float64Array(e),i=new Float64Array(e),a=new Int32Array(e),o=new Float64Array(e+1);for(let t=0;t<2;t++){let s=t===0?1:e;for(let c=0;c<e;c++){let l=t===0?c*e:c;for(let t=0;t<e;t++)r[t]=n[l+t*s];de(r,e,i,a,o);for(let t=0;t<e;t++)n[l+t*s]=i[t]}}for(let t=0;t<e*e;t++)n[t]=Math.sqrt(n[t]);return n}function B(e,t){let n=z(e,t),r=z(e,e=>!t(e)),i=new Float32Array(e*e);for(let a=0;a<e*e;a++){let e=t(a)?-(Math.min(r[a],8.9375)-.5):Math.min(n[a],8.9375)-.5;i[a]=Math.max(-7.9375,Math.min(7.9375,e))}return i}[0,1,2,3,4,5].map(e=>[Math.cos(e*Math.PI/3)*F,Math.sin(e*Math.PI/3)*F]);function V(e,t){let n=new Uint8Array(e*e),r=new Float32Array(e*e);for(let i=0;i<e;i++)for(let a=0;a<e;a++){let o=i*e+a,s=t[o]??0;r[o]=P(s),s===2&&R(e,a+.5,i+.5)>=.5&&(n[o]=1)}let i=B(e,e=>n[e]===1),a=new Float32Array(e*e);for(let t=0;t<e*e;t++)a[t]=n[t];le(a,e,6),le(r,e,2);let o=new Uint8Array(e*e*4);for(let t=0;t<e*e;t++){let s=t%e,c=(t-s)/e,l=R(e,s+.5,c+.5);o[t*4]=Math.max(0,Math.min(255,Math.round(128+i[t]*16))),o[t*4+1]=Math.round(Math.max(n[t],r[t]*l)*255),o[t*4+2]=Math.round(Math.min(1,a[t]*2)*l*255),o[t*4+3]=n[t]?255:0}return o}function fe(e,t,n,r,i=[0,0,e,e]){let a=[r[0]-6,r[1]-6,r[2]+6,r[3]+6],o=Math.max(0,a[0]-7),s=Math.max(0,a[1]-7),c=Math.min(e,a[2]+7),l=Math.min(e,a[3]+7),u=c-o,d=l-s,f=new Float32Array(u*d);for(let n=0;n<d;n++)for(let r=0;r<u;r++)f[n*u+r]=P(t[(n+s)*e+r+o]??0);for(let e=0;e<3;e++)for(let e=0;e<2;e++){let t=e===0?u:d,n=e===0?d:u,r=new Float32Array(t),i=new Float32Array(t);for(let a=0;a<n;a++){let n=t=>e===0?a*u+t:t*u+a;for(let e=0;e<t;e++)r[e]=f[n(e)];let o=0;for(let e=-2;e<=2;e++)o+=r[e<0?0:e>=t?t-1:e];for(let e=0;e<t;e++){i[e]=o/5;let n=e+2+1,a=e-2;o+=r[n>=t?t-1:n]-r[a<0?0:a]}for(let e=0;e<t;e++)f[n(e)]=i[e]}}let p=Math.max(i[0],a[0]),m=Math.max(i[1],a[1]),h=Math.min(i[2],a[2]),g=Math.min(i[3],a[3]),_=i[2]-i[0];for(let t=m;t<g;t++)for(let r=p;r<h;r++){let a=(t-i[1])*_+r-i[0],c=+(n[a*4+3]>127);n[a*4+1]=Math.round(Math.max(c,f[(t-s)*u+r-o]*R(e,r+.5,t+.5))*255)}return[p,m,h,g]}var H=(e,[t,n,r,i],a)=>[Math.max(0,t-a),Math.max(0,n-a),Math.min(e,r+a),Math.min(e,i+a)],pe=(e,t)=>H(e,t,6),U=(e,t)=>H(e,t,K);function W(e,t,n){let r=e,i=e,a=-1,o=-1,s=!1,c=e,l=e,u=-1,d=-1,f=(f,p)=>{for(let m=f;m<p;m++){if(t[m]===n[m])continue;let f=m%e,p=(m-f)/e;f<r&&(r=f),f>a&&(a=f),p<i&&(i=p),p>o&&(o=p),t[m]===2!=(n[m]===2)&&(s=!0,f<c&&(c=f),f>u&&(u=f),p<l&&(l=p),p>d&&(d=p))}},p=e*e,m=t.byteOffset%4==0&&n.byteOffset%4==0?p>>2:0,h=new Uint32Array(t.buffer,m?t.byteOffset:0,m),g=new Uint32Array(n.buffer,m?n.byteOffset:0,m);for(let e=0;e<m;e++)h[e]!==g[e]&&f(e*4,e*4+4);return f(m*4,p),a<0?null:{rect:[r,i,a+1,o+1],clear:s,lit:[c,l,u+1,d+1]}}function G(e,t,n,r){if(r<=0)return;let i=2*r+1,a=Math.max(t,n),o=new Float32Array(a),s=new Float32Array(a);for(let a=0;a<3;a++)for(let a=0;a<2;a++){let c=a===0?t:n,l=a===0?n:t,u=a===0?1:t;for(let n=0;n<l;n++){let l=a===0?n*t:n;for(let t=0;t<c;t++)o[t]=e[l+t*u];let d=0;for(let e=-r;e<=r;e++)d+=o[e<0?0:e>=c?c-1:e];for(let e=0;e<c;e++){s[e]=d/i;let t=e+r+1,n=e-r;d+=o[t>=c?c-1:t]-o[n<0?0:n]}for(let t=0;t<c;t++)e[l+t*u]=s[t]}}}function me(e,t){let n=!1;for(let e=0;e<t.length&&!n;e++)t[e]&&(n=!0);let r=new Uint8Array(e*e*4);if(new Uint32Array(r.buffer).fill(new Uint32Array(ge(e).slice().buffer)[0]),!n)return r;let i=W(e,new Uint8Array(e*e),t);return i&&_e(e,t,i.rect,r),r}var he=new Map;function ge(e){let t=he.get(e);if(!t){let n=Math.min(e,4*K);he.set(e,t=V(n,new Uint8Array(n*n)).slice((Math.floor(n/2)*n+Math.floor(n/2))*4,(Math.floor(n/2)*n+Math.floor(n/2))*4+4))}return t}var K=19;function _e(e,t,n,r){let[i,a,o,s]=n,c=Math.max(0,i-2*K),l=Math.max(0,a-2*K),u=Math.min(e,o+2*K),d=Math.min(e,s+2*K),f=u-c,p=d-l,m=new Uint8Array(f*p),h=new Float32Array(f*p),g=new Float32Array(f*p);for(let n=0;n<p;n++)for(let r=0;r<f;r++){let i=r+c,a=n+l,o=t[a*e+i]??0;g[n*f+r]=P(o),o===2&&R(e,i+.5,a+.5)>=.5&&(m[n*f+r]=1,h[n*f+r]=1)}G(h,f,p,6),G(g,f,p,2);let _=U(e,n),v=8.9375**2,y=ve(m,f,p,1,10),b=ve(m,f,p,0,10);for(let t=_[1];t<_[3];t++)for(let n=_[0];n<_[2];n++){let i=(t-l)*f+(n-c),a=t*e+n,o=R(e,n+.5,t+.5),s=m[i],u=s?b:y,d=v;for(let e=Math.max(0,n-c-9),r=Math.min(f-1,n-c+9),i=(t-l)*f;e<=r;e++){let t=u[i+e];if(t>9)continue;let r=e+c-n,a=r*r+t*t;a<d&&(d=a)}let p=Math.sqrt(d)-.5,_=Math.max(-7.9375,Math.min(7.9375,s?-p:p));r[a*4]=Math.max(0,Math.min(255,Math.round(128+_*16))),r[a*4+1]=Math.round(Math.max(s,g[i]*o)*255),r[a*4+2]=Math.round(Math.min(1,h[i]*2)*o*255),r[a*4+3]=s?255:0}return _}function ve(e,t,n,r,i){let a=new Uint8Array(t*n);for(let o=0;o<t;o++){let s=i;for(let c=o;c<t*n;c+=t)a[c]=s=e[c]===r?0:Math.min(i,s+1);s=i;for(let c=(n-1)*t+o;c>=0;c-=t)s=e[c]===r?0:Math.min(i,s+1),s<a[c]&&(a[c]=s)}return a}var ye=2.5,be=16;function xe(e){be=e===null?16:q+(16-q)*Math.max(0,Math.min(1,e))}var q=2.2,J=t.map(e),Y={reach:300,fade:25,near:.72,far:.5,close:35},X=e(t.find(e=>e.id===`world-tree`)),Se=6,Ce=(e,t,n)=>n===Se&&e>=X[0]&&t>=X[1]&&e<X[2]&&t<X[3],Z=e(t.find(e=>e.id===`great-lighthouse`)),we=620,Te=1.7,Q=[];function Ee(e){Q=e.slice(0,6)}function De(e,t,n){if(v())return 0;let r=0;for(let i of[J,Q])for(let[a,o,s,c]of i)Math.hypot(Math.max(a-e,0,e-s),Math.max(o-t,0,t-c))<(a===Z[0]&&o===Z[1]?we:Y.reach)&&n[r++].set(a,o,s,c);return r}var Oe=e=>`${e.id??`${e.x},${e.z},${+!!e.great}`}@${e.reach??``}`;function ke(e,t,n,r=[],i=[],[a,o,s,c]=[0,0,e,e]){let l=0,u=0,d=0,f=0,p=[];for(let r=o;r<c;r++)for(let i=a;i<s;i++){let a=r*e+i,o=n[a]===2;t[a]===2!==o&&(o?l++:u++,d+=i+.5,f+=r+.5,p.push(i,r))}if(l+u===0)return null;let m=l>=u,h=new Set((m?r:i).map(Oe)),g=(m?i:r).filter(e=>!h.has(Oe(e))),_=g.find(e=>e.great)??g[0],v=_?_.x+.5:d/(l+u),y=_?_.z+.5:f/(l+u),b=0;for(let e=0;e<p.length;e+=2)b=Math.max(b,Math.hypot(p[e]+.5-v,p[e+1]+.5-y));let x=b+6+1,S=_?!!_.great:x>12;return{x:v,z:y,reach:x,grow:m,seconds:_?.spread??(_?.id===`fire`?3:S?2.5:1.7)}}var $=null,Ae=e=>void($=e);function je(e,t){if($&&e.grow&&Math.hypot($.x-e.x,$.z-e.z)<4)return{radius:Math.min($.radius,e.reach+3),done:!1};let n=Math.min(1,Math.max(0,t/e.seconds)),r=1-(1-n)**3,i=e.reach+3;return{radius:e.grow?r*i:(1-r)*i,done:n>=1}}function Me(e,t,n){let r=Math.min(1,Math.max(0,(n-(t-3))/3)),i=r*r*(3-2*r);return e.grow?1-i:i}var Ne=`
uniform sampler2D tMist;     // The Lights: the mist's field (render/mist.ts): r the light's edge, g seen, b lamplight
uniform sampler2D tMistOld;  // ... as it was before the light last changed
uniform vec2 uMistSize;      // the world's size in columns, and one over it
uniform vec4 uMistReveal;    // the light's front: its lamp (x, z, columns), its radius, and 1 growing, -1 closing, 0 still
uniform float uMistTime;     // seconds: the edge's outline drifts, slowly
uniform vec4 uMistLamps[4]; // ships parting the cloud: x, z (columns), reach, 1 if there
uniform vec4 uMistWonders[${J.length+6}]; // (Slice 01c) the boxes of the wonders in reach of the eye (wondersNear): x0, z0, x1, z1 (columns)
uniform int uMistWonderN;    // ... and how many
uniform vec4 uMistSky;       // the weather on it: the wind's carry of the banks (x, z, columns), fog, rain
uniform vec3 uCloudLit;      // the cloud's sunlit tops, its shaded undersides, its rim (render/cloud.ts)
uniform vec3 uCloudShade;
uniform vec4 uCloudRim;
// Sea, orders 03 and 03e: the sea while an Empire's is up (render/index.ts sets them from render/cloud.ts
// seaLook). Each lit light's x, z and reach (columns), w 1 for a light told; how heavy the sea is (x, 0 to 1)
// and whether a sea is told at all (y); her lamp's reach in columns (0: no lamp out). All zero: no sea.
uniform vec4 uSeaLights[4];
uniform vec2 uSeaHeavy;
uniform float uSeaLamp;
uniform vec4 uMistStorm;     // (Slice 08) a storm over her: its water's colour, and how far it has come (render/gloom.ts)
// Columns from the border of the clear land at the last point mistAt read (negative inside, the drift in it).
float gMistEdge;
float mistH(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 19.19); return fract(p.x * p.y); }
#ifdef BAKED_NOISE
${A(`mistN`,`tMistHash`,k)}
#else
float mistN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mistH(i), mistH(i + vec2(1.0, 0.0)), f.x), mix(mistH(i + vec2(0.0, 1.0)), mistH(i + vec2(1.0, 1.0)), f.x), f.y); }
#endif
// The edge's distance read between column middles (signed columns, inside negative).
// 1 while a sea is told. Nothing told: no dark, the picture as it always was.
float seaOn(){ return step(0.5, uSeaHeavy.y); }
// Columns past lit water at the last point mistAt read (negative inside it; 0 when nothing is told), and the
// boat's lamp there (0 to 1: the pool of warm light round her).
float gSeaEdge;
float gSeaPool;
// What has been explored there (the field's g), for the veil's own tone over it.
float gSeaSeen;
// (Sea 49) How far it lies in an area discovered (0 to 1), and the field's one number read as both.
float gSeaKnown;
float mistSeen(float g){ return min(1.0, g * ${(1/N).toFixed(4)}); }
float mistKnown(float g){ return smoothstep(${.6599999999999999.toFixed(2)}, 0.96, g); }
float seaEdge(vec2 xz){
  if (uSeaHeavy.y < 0.5) return 0.0;
  float best = 99.0;
  for (int i = 0; i < 4; i++) {
    float reach = uSeaLights[i].z;
    if (reach < 0.5) continue;
    best = min(best, length(xz - uSeaLights[i].xy) - reach);
  }
  // (The line between lit water and the dark wanders a little, like everything of cloud.)
  return best + (mistN(xz * 0.21 + 3.7) - 0.5) * 3.0;
}
// Sea 03e. How much of lit water a look from \`eye\` along \`dir\` passes over (columns on the ground, dir of any
// length), 0 to 1: 1 from inside lit water whichever way she looks, and from the dark toward a lit light across
// the width of its water. The far cloud seen that way is sunlit (mistTone).
float seaAcross(vec2 eye, vec2 dir){
  if (uSeaHeavy.y < 0.5) return 0.0;
  vec2 d = dir / max(length(dir), 1e-4);
  float best = 0.0;
  for (int i = 0; i < 4; i++) {
    float reach = uSeaLights[i].z;
    if (reach < 0.5) continue;
    vec2 v = uSeaLights[i].xy - eye;
    float inside = 1.0 - smoothstep(reach * 0.85, reach * 1.25, length(v));
    float across = smoothstep(-0.1, 0.3, dot(v, d) / max(length(v), 1e-3)) * (1.0 - smoothstep(reach * 0.6, reach * 1.5, abs(v.x * d.y - v.y * d.x)));
    best = max(best, max(inside, across));
  }
  return best;
}
float seaHeavy(){ return uSeaHeavy.x * seaOn(); }
// How near her boat a point is while she is at the helm, 0 to 1: the water round her is always clear. (It was the reverse, the dark
// water laid deep round her as her lamp ran out, a warning to turn back. Nothing at sea says that any more, and where an area waited
// to be discovered, under a fort's fire, the whole sea was umber over her hull: Derek, 2026-12-30, "submerged in this yellow muck".)
float seaNear(vec2 xz){
  if (uSeaLamp <= 0.0) return 0.0;
  return 1.0 - smoothstep(${M.round[0].toFixed(1)}, ${M.round[1].toFixed(1)}, length(xz - uMistLamps[0].xy));
}
// How far into the dark a point is, 0 to 1 (full at the first lamp's end).
float seaDark(){ return smoothstep(0.0, 42.0, gSeaEdge); }
// Sea, order 03b. The water itself turns sooner than the cloud: lit water ends along a soft line a few columns
// deep, like a bank's edge, and past it the sea is dusk water at once (a wide wash from blue to plum would pass
// through slate). 0 to 1.
float seaDusk(){ return smoothstep(0.0, 7.0, gSeaEdge); }
// ... and the veil that carries that colour closes in the first two columns (a thin warm veil over blue water
// is lilac-grey: the soft line is one of colour, peach to umber, under a veil already whole).
float seaShut(){ return smoothstep(0.0, 2.5, gSeaEdge); }
// The long swells of a heavy sea at a point, -1 (a trough) to 1 (a crest): they roll on a column a second.
float seaSwell(vec2 xz){ return sin(dot(xz, vec2(0.33, 0.21)) - uMistTime * 0.42 + mistN(xz * 0.11) * 2.2); }
// The point mistAt last read (columns), for the tone of the water there.
vec2 gSeaAt;
float seaPool(vec2 xz){
  // (Her lamp is the first of the lamps that part the cloud: where she is.)
  if (uSeaLamp <= 0.0) return 0.0;
  float d = length(xz - uMistLamps[0].xy);
  return (1.0 - smoothstep(uSeaLamp * 0.15, uSeaLamp, d)) * mix(0.55, 1.0, clamp((uSeaLamp - ${q.toFixed(1)}) / ${13.8.toFixed(1)}, 0.0, 1.0));
}
// Sea 03e. How sunlit the far cloud is at the last point mistAt read, 0 to 1. mistAt sets it from her lamp
// (seaCalm: the view from above, and the map); a view with an eye sets it after mistAt from where it looks
// (seaAcross: shaders/composite.ts).
float gSeaCalm;
// (Slice 03d) How much a view with an eye stands in lit water (shaders/composite.ts sets it): from there the dark
// water she has explored is warm light cloud, not umber. 0 for every other view.
float gSeaFair = 0.0;
// How whole her lamp is, 0 to 1: 1 in lit water (and with no boat out), falling as she sails into the dark
// (the lamp's reach is what the view is told of her: setLampReach).
float seaCalm(){
  return uSeaLamp <= 0.0 ? 1.0 : smoothstep(0.45, 0.95, clamp((uSeaLamp - ${q.toFixed(1)}) / ${13.8.toFixed(1)}, 0.0, 1.0));
}
float mistFar(sampler2D t, vec2 xz){ return (texture(t, clamp(xz * uMistSize.y, 0.0, 1.0)).r * 255.0 - 128.0) / ${16 .toFixed(1)}; }
// ... smoothed over a hexagon EDGE_ROUND round the point, so the edge's corners round off like cloud.
float mistRound(sampler2D t, vec2 xz){
  float s = 2.0 * mistFar(t, xz);
${[0,1,2,3,4,5].map(e=>`  s += mistFar(t, xz + vec2(${(Math.cos(e*Math.PI/3)*F).toFixed(4)}, ${(Math.sin(e*Math.PI/3)*F).toFixed(4)}));`).join(`
`)}
  return s / 8.0;
}
// Soft overlapping lobes, drifting very slowly: the outline of cloud resting against the land (about -1 to 1).
float mistBillow(vec2 xz){
  vec2 q = (xz - uMistSky.xy) * 0.42 + vec2(uMistTime * 0.012, -uMistTime * 0.008);
  float n = mistN(q) * 0.6 + mistN(q * 2.1 + 5.3) * 0.3 + mistN(q * 4.3 - 2.1) * 0.1;
  return clamp((n - 0.5) * 2.4, -1.0, 1.0);
}
// Ships part the cloud round them as they go (setLamps): within a ship's reach the ground counts as explored
// now, every frame, its bank billowed like the rest; no border, nothing owned. 0 to 1.
// (Slice 01c) A wonder's piece (a point over the water, \`fogY\` the waterline) within its sight of the eye: how much
// of the cloud over it is let through (0: none).
// (World 24) The last ring, a mile of wall with a sea inside it: how far across it a point lies from the eye, 0 its near wall, 1 its far one; -1: not on it.
float greatDeep(vec3 wp, vec2 eye){
  if (wp.x < ${Z[0].toFixed(1)} || wp.z < ${Z[1].toFixed(1)} || wp.x >= ${Z[2].toFixed(1)} || wp.z >= ${Z[3].toFixed(1)}) return -1.0;
  vec2 mid = vec2(${((Z[0]+Z[2])/2).toFixed(1)}, ${((Z[1]+Z[3])/2).toFixed(1)}), to = mid - eye;
  return clamp(0.5 + dot(wp.xz - mid, to / max(length(to), 1.0)) / 210.0, 0.0, 1.0);
}
#define SIL_CLOSE ${Y.close.toFixed(1)}
float mistWonder(vec3 wp, vec2 eye, float fogY){
  if (wp.y < fogY + 0.6) return 0.0;
  float inside = 0.0;
  for (int i = 0; i < uMistWonderN; i++) {
    vec4 b = uMistWonders[i];
    if (wp.x >= b.x && wp.z >= b.y && wp.x < b.z && wp.z < b.w) inside = 1.0;
  }
  float d = length(wp.xz - eye);
  bool great = wp.x >= ${Z[0].toFixed(1)} && wp.z >= ${Z[1].toFixed(1)} && wp.x < ${Z[2].toFixed(1)} && wp.z < ${Z[3].toFixed(1)};
  float reach = great ? ${we.toFixed(1)} : ${Y.reach.toFixed(1)};
  return inside * mix(${Y.near.toFixed(2)}, ${Y.far.toFixed(2)}, smoothstep(40.0, ${Y.reach.toFixed(1)}, d))
    * (1.0 - smoothstep(reach - ${Y.fade.toFixed(1)}, reach, d));
}
// (Platform 33) How far a point is from the nearest ship's clearing (columns; negative inside it, before its billows).
float mistLampAway(vec2 xz){
  float d = 99.0;
  for (int i = 0; i < 4; i++) if (uMistLamps[i].w > 0.5) d = min(d, length(xz - uMistLamps[i].xy) - uMistLamps[i].z);
  return d;
}
float mistLampSeen(vec2 xz){
  float s = 0.0;
  if (mistLampAway(xz) > 1.4) return s;
  float b = mistBillow(xz * 1.3 + 4.0) * 1.3;
  for (int i = 0; i < 4; i++) {
    vec4 L = uMistLamps[i];
    if (L.w < 0.5) continue;
    float d = length(xz - L.xy) + b;
    s = max(s, 1.0 - smoothstep(L.z - 3.0, L.z, d));
  }
  return s;
}
// A spreading light's front, where it is now: a faint brightening along the bank as it rolls back.
float gMistGlint;
// How much mist lies over a point (call after mistAt, which sets gMistEdge): 1 over the unexplored, a thin
// veil over explored land, next to nothing over explored open water (water: 0 to 1), a denser lip of veil in
// the first column outside the build border so the border reads at a glance. \`lamps\`: the ships' clearings
// (mistLampSeen, or 0). The light's own clearing is the caller's (1 - lit).
float mistCover(vec2 xz, float seen, float night, float water, float lamps){
  float s = seen > 0.0 ? smoothstep(0.1, 0.9, seen + mistBillow(xz * 0.8 + 11.0) * 0.15 * min(1.0, seen * 5.0)) : 0.0;
  s = max(s, lamps);
  // (Fog thickens the veil, over land and water.)
  float veil = mix(mix(${ne.toFixed(2)}, ${re.toFixed(2)}, night), ${j.toFixed(2)}, water) + 0.22 * uMistSky.z;
  // Sea, order 03. Past lit water the explored sea lies under a deeper veil (the water deepens in tone), but for
  // the pool of her lamp; in a heavy sea long swells roll through it (bands of that veil, a column a second).
  // (03b: the veil there is the dark water's own colour, laid deep: umber by the lit edge, plum far out, never the
  // day's blue greyed. mistTone gives it its colour; the swells are light and shade in it.)
  // (Sea 25: a thin bright haze, SEEN_SEA, no longer the dark water laid deep.)
  float dk = seaDark();
  float here = seaNear(xz);
  float lane = ${(M.near-j).toFixed(3)} * seaShut() + ${(M.far-M.near).toFixed(3)} * dk;
  float haze = 1.0 - ${.9.toFixed(2)} * max(gSeaKnown, here);
  veil *= haze;
  veil += haze * water * (1.0 - 0.7 * gSeaPool) * (lane + seaHeavy() * 0.04 * seaSwell(xz) * smoothstep(0.0, 6.0, gSeaEdge));
  // (Slice 03d) Seen from lit water (gSeaFair) that veil closes a little more, as the bank does: through it a sixth
  // of the blue showed and dimmed the bank's foot into a dusty band round the lit water. (Sea 25: never whole, or
  // her explored lane is gone from the home harbour.)
  veil = mix(veil, ${M.far.toFixed(2)}, haze * water * gSeaFair * seaShut() * (1.0 - gSeaPool));
  // Inside lit water the cloud stands thin over the sea (it shows through a little); her lamp washes the water warm.
  float thin = (1.0 - smoothstep(-8.0, 0.0, gSeaEdge)) * seaOn() * water;
  // (03e: half as much as it did. A sixth of a deep blue sea through cream cloud greyed it.)
  float cover = mix(1.0 - 0.08 * thin, veil, s);
  cover = max(cover, gSeaPool * (0.22 + 0.3 * dk) * water);
  // (Lit water is warmer: the cloud's own warm cream laid very thinly over it.)
  cover = max(cover, 0.11 * thin);
  // (No denser lip at the border any more, art-3 fix 15: it read as a pale ring lying on the player's grass.
  // The border is where full colour meets the veil, the cloud's rim along it.)
  return cover;
}
// The mist's colour (Derek, 2026-12-09: cosy, "MORE cast"; Sky's clouds): warm luminous cloud, its colours
// following the day (render/cloud.ts, uCloud*): billows from their shaded undersides to their sunlit tops
// (mott, about 0 to 1), near the light's edge the bank lit from above (its top bright with a sun-warmed rim,
// its underside toward the land in the shade colour), a faint brightening along a spreading light's front.
// Call after mistAt.
vec3 mistTone(float mott){
  float d = gMistEdge;
  float under = (1.0 - smoothstep(0.2, 1.3, d)) * smoothstep(-0.6, 0.3, d);
  float top = smoothstep(1.0, 1.9, d) * (1.0 - smoothstep(2.4, 4.0, d));
  float lift = clamp(0.62 + (mott - 0.5) * 1.2 + 0.25 * top - 0.4 * under, 0.0, 1.0);
  vec3 cLit = uCloudLit, cShade = uCloudShade, cRim = uCloudRim.rgb;
  // Sea, order 03. The dark past lit water is dusk, never grey: the cloud's tops go to dusk rose and then to
  // umber, its undersides to plum, its rim to gold, by how far out the point is (and with the hour: at night
  // they keep under the night's own cloud). Inside lit water the cloud is a little warmer.
  // (03b: warm, not pink. The tops are the dusk's gold-peach going to amber and umber, the undersides a dusty
  // rose-brown going to plum: no salmon, no mauve.)
  float dk = seaDark();
  float on = seaOn();
  float mean = dot(cLit, vec3(0.3333));
  float hour = clamp(mean / 0.9, 0.3, 1.0);
  // Sea 03e. While the Empire's sea is up the cloud is warm through and through. By day its undersides are
  // peach, never lavender (lavender laid over the sea's blue was lilac-grey on slate, the first minute of the
  // game): the same lightness, its red and blue changed about. By night it is plum, never blue-violet. (Rain
  // keeps the undersides it was given: a storm may brood.)
  float nightK = on * (1.0 - smoothstep(0.4, 0.75, mean));
  cShade = mix(cShade, vec3(max(cShade.r, cShade.b) * 1.06, cShade.g * 0.98, min(cShade.r, cShade.b) * 0.86), on * (1.0 - uMistSky.w));
  cLit = mix(cLit, vec3(0.37, 0.26, 0.46), nightK);
  cShade = mix(cShade, vec3(0.24, 0.16, 0.32), nightK);
  cRim = mix(cRim, vec3(0.62, 0.45, 0.66), nightK);
  // The far cloud. Seen from lit water, or across it from the dark (gSeaCalm), it is light over a sunny sea,
  // cream going to peach with a soft amber underside: the rust and umber band read as a dust storm over a sunny
  // town. Seen out over the dark it keeps the dusk's amber and umber over plum, as 03b laid it.
  float calm = gSeaCalm;
  vec3 farLit = mix(mix(vec3(0.97, 0.81, 0.62), vec3(0.83, 0.61, 0.44), smoothstep(0.45, 1.0, dk)), mix(vec3(1.0, 0.93, 0.83), vec3(1.0, 0.87, 0.73), dk), calm) * hour;
  vec3 farShade = mix(mix(vec3(0.78, 0.58, 0.55), vec3(0.52, 0.35, 0.41), smoothstep(0.3, 1.0, dk)), mix(vec3(0.96, 0.82, 0.69), vec3(0.93, 0.72, 0.54), dk), calm) * hour;
  cLit = mix(cLit, mix(farLit, vec3(0.34, 0.23, 0.4), nightK), smoothstep(0.0, 0.5, dk));
  cShade = mix(cShade, mix(farShade, vec3(0.21, 0.14, 0.28), nightK), smoothstep(0.0, 0.5, dk));
  cRim = mix(cRim, mix(vec3(0.99, 0.8, 0.5) * mix(hour, 1.0, 0.5), vec3(0.62, 0.45, 0.66), nightK), dk);
  float warm = (1.0 - smoothstep(-8.0, 0.0, gSeaEdge)) * seaOn();
  vec3 c = mix(cShade, cLit, lift) * mix(vec3(1.0), vec3(1.03, 1.0, 0.94), warm);
  c = mix(c, cRim, uCloudRim.a * top * smoothstep(0.45, 0.75, mott + 0.2));
  // Over what she has explored out there the veil is a lane of thin sunlit haze (Sea 25, below).
  float du = seaDusk();
  float sw = seaSwell(gSeaAt) * seaHeavy() * smoothstep(0.0, 6.0, gSeaEdge);
  // (Slice 03d) ... but from the helm on lit water that umber was a muddy band arcing round the lit water where it
  // meets the bank, and a brown wedge along her way out. Seen from there it is the sunlit cloud's own tone, a shade
  // more apricot: the blue fades into the bank through light warm tones only, never darker than the cloud. (By the lit
  // edge a touch peachier still, so the blue showing through the closing veil warms instead of greying.)
  vec3 fair = c * mix(vec3(1.0, 0.945, 0.86), vec3(1.0, 0.96, 0.9), smoothstep(0.0, 0.9, du));
  // (Sea 25) Explored water is no longer the dark water's umber and plum: the haze over it is a sunlit cream, even
  // (no shaded undersides: the bank is thinned there), a shade more apricot far out, the swells light and shade in it.
  // By night the night's cloud. So her track is a lighter lane through the bank, never a dark stain.
  vec3 lane = mix(vec3(1.0, 0.95, 0.84) * hour, vec3(0.36, 0.25, 0.42), nightK) * mix(vec3(1.0), vec3(0.99, 0.93, 0.84), smoothstep(0.3, 1.0, dk));
  lane = lane * (1.0 + 0.08 * sw) + vec3(0.02, 0.012, 0.0) * max(sw, 0.0);
  c = mix(c, mix(lane, fair, gSeaFair), 0.94 * smoothstep(0.0, 1.5, gSeaEdge) * smoothstep(0.3, 0.9, gSeaSeen) * (1.0 - gSeaPool));
  // Her lamp: warm gold on the water and on the mist round her.
  c = mix(c, vec3(1.0, 0.84, 0.56) * mix(hour, 1.0, 0.6), gSeaPool * 0.7);
  // (Slice 08) Under a storm none of that is warm or plum: slate cloud, and over explored water the slate sea's own tone.
  if (uMistStorm.w > 0.0) {
    float onSea = smoothstep(0.0, 1.5, gSeaEdge) * smoothstep(0.3, 0.9, gSeaSeen);
    vec3 slate = mix(mix(uCloudShade, uCloudLit, lift), uMistStorm.rgb * (1.0 + 0.12 * sw), max(onSea, gSeaPool));
    c = mix(c, slate, uMistStorm.w);
  }
  return c + gMistGlint * 0.06;
}
// Sea 03e. The whole bank's tone at another point than the one mistAt read (the bank behind a hill that stands
// in it: shaders/composite.ts), the last point's own numbers left as they were. One read of the field (what is
// explored there, so dark water behind a hill is dark water); the bank is taken as well past the light's border.
vec3 mistToneBehind(vec2 xz, float mott){
  float e = gMistEdge, se = gSeaEdge, sp = gSeaPool, ss = gSeaSeen, gl = gMistGlint;
  vec2 sa = gSeaAt;
  vec2 mu = xz * uMistSize.y;
  vec2 outside = max(-mu, mu - 1.0);
  gMistEdge = 8.0;
  gMistGlint = 0.0;
  gSeaEdge = seaEdge(xz);
  gSeaPool = seaPool(xz);
  gSeaAt = xz;
  gSeaSeen = max(outside.x, outside.y) > 0.0 ? 0.0 : mistSeen(texture(tMist, mu).g);
  vec3 c = mistTone(mott);
  gMistEdge = e; gSeaEdge = se; gSeaPool = sp; gSeaSeen = ss; gMistGlint = gl; gSeaAt = sa;
  return c;
}
// (Platform 33) The cloud lies whole over a point: nothing near it is lit, seen or passed by a ship, so nothing of what
// stands there shows but a breath of its light and dark. (Told before mistAt, so that what it hides need not be drawn.)
bool mistWhole(vec2 xz){
  vec2 mu = xz * uMistSize.y;
  vec2 outside = max(-mu, mu - 1.0);
  if (max(outside.x, outside.y) > 0.0) return true;
  vec4 m = texture(tMist, mu);
  if (m.r < ${(216/255).toFixed(4)} || m.g > 0.012) return false;
  if (uMistReveal.w != 0.0 && texture(tMistOld, mu).r < ${(216/255).toFixed(4)}) return false;
  return mistLampAway(xz) > 1.4;
}
// How clear the light is so far from its border (columns, mistAt's gMistEdge): 1 inside, 0 under the cloud.
float mistLit(float edge){
  // (Fog softens the border further, about its middle, so the half-way stays where it was.)
  float fogW = 0.45 * uMistSky.z;
  return 1.0 - smoothstep(${ae.toFixed(2)} - fogW, ${oe.toFixed(2)} + fogW, edge);
}
vec4 mistAt(vec2 xz){
  vec2 mu = xz * uMistSize.y;
  vec2 cuv = clamp(mu, 0.0, 1.0);
  vec4 m = texture(tMist, cuv);
  // (Platform 33: far from the light's edge nothing reads how far, only which side: one look at the field, not eight.)
  float d = mistFar(tMist, xz);
  bool far = uMistReveal.w == 0.0 && (d > ${ce.toFixed(1)} || d < -3.5);
  if (!far) d = mistRound(tMist, xz);
  gMistGlint = 0.0;
  if (uMistReveal.w != 0.0) {
    float r = length(xz - uMistReveal.xy);
    float k = smoothstep(uMistReveal.z - ${3 .toFixed(1)}, uMistReveal.z, r);
    vec4 o = texture(tMistOld, cuv);
    float dOld = mistRound(tMistOld, xz);
    float share = uMistReveal.w > 0.0 ? 1.0 - k : k;
    // (Only the light's edge waits for its front: what is explored is always the newest.)
    float gNow = m.g;
    m = mix(o, m, share);
    m.g = gNow;
    d = mix(dOld, d, share);
    // (The bank rolls back eased; along it a faint brightening while it moves.)
    gMistGlint = step(0.0, uMistReveal.w) * (1.0 - smoothstep(0.0, 3.0, abs(r - uMistReveal.z + 1.0)));
  }
  vec2 outside = max(-mu, mu - 1.0);
  if (max(outside.x, outside.y) > 0.0) { m = vec4(0.0); d = 8.0; }
  gMistEdge = far ? d : d + mistBillow(xz) * ${se.toFixed(3)};
  gSeaEdge = seaEdge(xz);
  gSeaPool = seaPool(xz);
  gSeaAt = xz;
  gSeaKnown = mistKnown(m.g);
  m.g = mistSeen(m.g);
  gSeaSeen = m.g;
  gSeaCalm = seaCalm();
  m.r = mistLit(gMistEdge);
  return m;
}
`;function Pe(e,t,n,r=30){let i=new Uint8Array(e*e);for(let a=0;a<e;a++)for(let o=0;o<e;o++){let s=Math.hypot(o+.5-t,a+.5-n);i[a*e+o]=s<=r?2:+(s<=r+8)}return{size:e,bytes:i,version:1,lights:[{x:t,z:n,great:!0}]}}export{d as $,_e as A,O as B,R as C,me as D,W as E,xe as F,v as G,A as H,Ee as I,_ as J,ee as K,Pe as L,ke as M,fe as N,V as O,pe as P,m as Q,Ce as R,B as S,Ae as T,te as U,k as V,x as W,D as X,S as Y,C as Z,ne as _,L as a,J as b,be as c,ie as d,p as et,M as f,Q as g,Te as h,F as i,U as j,Me as k,Ne as l,ye as m,I as n,se as o,N as p,b as q,oe as r,q as s,ae as t,f as tt,ce as u,re as v,je as w,Y as x,j as y,De as z};