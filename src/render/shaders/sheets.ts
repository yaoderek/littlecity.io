// (Sea 41) A storm's rain, falling in sheets (../rain-sheets.ts tells where; ../sheet-rain.ts draws it). Empire only.
//
// One draw of three things, each made from its vertex's number as the season's rain is (./weather.ts):
//   curtains  each sheet far off: cards standing along it, gliding with it, streaked as rain is and leaning with
//             the wind. A curtain veils what lies far behind it and hardly what is near it, so the far islands grey out
//             while a ship in the rain, a foe or a masthead's glow stays plain.
//   strokes   the rain itself: long pencil strokes, thick in a sheet, few between two.
//   drops     bursting where they land on her and the ships by her: the deck, the sails (the water's are the sea's own).

import { SHEET } from '../rain-sheets';

const f = (n: number): string => n.toFixed(4);

/** `sheetAt(xz)`, the same sum as ../rain-sheets.ts. */
export const SHEET_AT = /* glsl */ `
uniform vec4 uSheet;     // the storm's middle (x, z), its radius, how far it has come (0: none told)
uniform vec4 uSheetWay;  // the way the sheets glide (x, z); the middle along it from the first front, and across it
float sheetAt(vec2 xz){
  vec2 v = xz - uSheet.xy;
  float rim = 1.0 - smoothstep(uSheet.z - 4.0, uSheet.z + ${f(SHEET.past)}, length(v));
  float aside = v.y * uSheetWay.x - v.x * uSheetWay.y + uSheetWay.w;
  float q = -(dot(v, uSheetWay.xy) + uSheetWay.z + 2.2 * sin(aside * 0.13 + 0.7) + 1.1 * sin(aside * 0.31 + 2.1));
  if (q <= 0.0 || rim <= 0.0) return 0.0;
  float i = floor(q / ${f(SHEET.every)}), d = q - i * ${f(SHEET.every)};
  float body = smoothstep(0.0, 1.6, d) * (1.0 - smoothstep(${f(SHEET.long * 0.5)}, ${f(SHEET.long)}, d));
  return uSheet.w * rim * body * (0.6 + 0.4 * smoothstep(-0.5, 0.4, sin(aside * 0.17 + i * 2.4)));
}`;

/** How far along the view the page's depth is, at the eye. */
const LINE_OF = /* glsl */ `
float lineOf(float dz){
#ifdef REVZ
  return uClip.x * uClip.y / (dz * (uClip.y - uClip.x) + uClip.x);
#else
  return uClip.x + dz * (uClip.y - uClip.x);
#endif
}`;

export const sheetsVertex = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uZOrigin;
uniform vec3 uZAxis;
uniform sampler2D tHeight;
uniform sampler2D tDepth;
uniform vec4 uMap;
uniform float uMapRange;
uniform vec2 uView;      // drawing buffer size, pixels
uniform float uPR;
uniform float uTime;
uniform float uLean;     // columns a second the wind carries the rain
uniform vec2 uHer;
uniform float uSea;      // the waterline
uniform vec4 uCount;     // curtains, strokes, drops; strokes a tile
uniform vec4 uTiles;     // the strokes' first tile (x, z), tiles a side, a tile's side
uniform vec4 uCards;     // the curtains: the first sheet (from the front), sheets, cards along one, the first of them
in float position;
flat out float vKind;    // 0 a curtain, 1 a stroke, 2 a drop
out vec2 vC;
out vec2 vS;             // a curtain: columns along it (its own places), columns up it
out float vA;
out float vTone;
#ifdef PERSP
uniform float uFocal;
uniform vec2 uClip;
out float vLin;
${LINE_OF}
#endif
${SHEET_AT}

uvec3 pcg3d(uvec3 v){
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec4 rnd(ivec2 at, int j){
  uvec3 a = pcg3d(uvec3(uint(at.x + 4096), uint(at.y + 4096), uint(j)));
  uvec3 b = pcg3d(a ^ uvec3(0x9e3779b9u));
  return vec4(vec3(a & 0xffffu) / 65536.0, float(b.x & 0xffffu) / 65536.0);
}
float heightOver(vec2 xz){ return uMap.w - textureLod(tHeight, (xz - uMap.xy) * uMap.z, 0.0).x * uMapRange; }

const float SPEED = 15.0;
const float TALL = 12.5;    // a curtain's height
const float WIDE = 5.6;     // half its width

void main(){
  int id = int(position + 0.5);
  int slot = id / 6, c = id - slot * 6;
  const vec2 CORNERS[6] = vec2[6](vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0));
  vec2 corner = CORNERS[c];
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vC = corner; vS = vec2(0.0); vA = 0.0; vKind = 0.0; vTone = 0.0;
#ifdef PERSP
  vLin = 0.0;
#endif
  vec2 way = uSheetWay.xy, side = vec2(-way.y, way.x);
  vec2 px = 2.0 * uPR / uView;
  int curtains = int(uCount.x + 0.5), strokes = int(uCount.y + 0.5);

  if (slot < curtains) {
#ifdef PERSP
    int across = int(uCards.z + 0.5);
    int k = slot / across, j = slot - k * across;
    if (k >= int(uCards.y + 0.5)) return;
    float n = uCards.x + float(k);
    vec4 r = rnd(ivec2(int(n), int(uCards.w) + j), 7);
    // Its place in the sheet, from the first front (back) and the first line across (aside); then in the world.
    float aside = (uCards.w + float(j) + 0.5 * r.x) * WIDE;
    float back = n * ${f(SHEET.every)} + 3.5 + r.y * 5.0
               + 2.2 * sin(aside * 0.13 + 0.7) + 1.1 * sin(aside * 0.31 + 2.1);
    vec2 at = uSheet.xy + way * (-back - uSheetWay.z) + side * (aside - uSheetWay.w);
    float thick = sheetAt(at);
    if (thick < 0.02) return;
    vec2 to = at - uZOrigin.xz;
    float far = length(to);
    float seen = smoothstep(13.0, 27.0, far);
    if (seen <= 0.0) return;
    vec2 wide = vec2(-to.y, to.x) / max(far, 1e-3);
    float up = corner.y * 0.5 + 0.5;
    vec3 p = vec3(at.x, uSea + up * TALL, at.y);
    p.xz += wide * corner.x * WIDE * 1.15 - way * (uLean / SPEED) * up * TALL;
    vLin = dot(p - uZOrigin, uZAxis);
    if (vLin < uClip.x + 0.1) return;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vS = vec2(aside * 1.7 + corner.x * WIDE * 1.15, up * TALL);
    vA = thick * seen;
    vTone = r.z;
#endif
    return;
  }

  slot -= curtains;
  if (slot >= strokes) {
    // A drop: bursting where it lands, somewhere new each time.
    slot -= strokes;
    vKind = 2.0;
    vec4 r = rnd(ivec2(slot, 0), 3);
    float t = uTime * (2.4 + r.x) + r.y * 7.0, turn = floor(t);
    vec4 q = rnd(ivec2(slot, int(turn) & 4095), 5);
    vec2 at = uHer + (q.xy + q.zw - 1.0) * 9.0;
    if (r.z > 0.12 + 0.88 * sheetAt(at)) return;
    // It bursts on what is drawn there: only where that stands well before the sea (a deck, a sail, a whale's back).
    vec4 on = projectionMatrix * viewMatrix * vec4(at.x, uSea, at.y, 1.0);
    float z = dot(vec3(at.x, uSea, at.y) - uZOrigin, uZAxis);
#ifdef PERSP
    if (z < 3.0) return;
    vec2 uv = on.xy / on.w * 0.5 + 0.5;
    if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return;
    float lz = lineOf(texelFetch(tDepth, ivec2(uv * vec2(textureSize(tDepth, 0))), 0).x);
    if (lz > z - 0.45 || lz < z - 7.0) return;
    vLin = 0.0;
    vec2 half2 = px * clamp((0.1 + 0.08 * q.w) * uFocal / lz, 2.0, 6.0);
    gl_Position = on + vec4((corner + vec2(0.0, 0.6)) * half2 * on.w, 0.0, 0.0);
    vA = 1.0;
#endif
    vTone = t - turn;
    return;
  }

  // A stroke of rain.
  vKind = 1.0;
  int per = int(uCount.w + 0.5), tiles = int(uTiles.z + 0.5);
  int t = slot / per, j = slot - t * per;
  ivec2 tile = ivec2(floor(uTiles.xy + 0.5)) + ivec2(t - (t / tiles) * tiles, t / tiles);
  vec4 r = rnd(tile, j);
  vec2 at = (vec2(tile) + r.xz) * uTiles.w;
  float rim = uSheet.w * (1.0 - smoothstep(uSheet.z - 4.0, uSheet.z + ${f(SHEET.past)}, length(at - uSheet.xy)));
  if (r.w >= rim) return;
  float thick = sheetAt(at);
  if (r.w >= max(thick, 0.1 * rim)) return;
  const float TOP = 11.0;
  float H = TOP - uSea;
  float speed = SPEED * (0.85 + 0.3 * r.z);
  float age = fract(uTime * speed / H + r.y);
  vec3 p = vec3(at.x, TOP - age * H, at.y);
  p.xz += way * uLean * (age - 0.5) * H / speed;
  if (p.y < heightOver(p.xz) + 0.02) return;
  vec3 vel = vec3(way.x * uLean, -speed, way.y * uLean);
  vec3 q = p - normalize(vel) * mix(0.8, 1.9 + 1.1 * r.x, thick);
  vec4 head = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vec4 tail = projectionMatrix * viewMatrix * vec4(q, 1.0);
  float z = dot(p - uZOrigin, uZAxis), zq = dot(q - uZOrigin, uZAxis);
  float along = corner.y * 0.5 + 0.5;
  vA = 0.6 + 0.4 * r.y;
#ifdef PERSP
  if (min(z, zq) < 5.0) return;
  vA *= smoothstep(5.0, 13.0, min(z, zq));
  float grow = clamp(uFocal / z / 40.0, 1.0, 1.8);
  vec2 dir = normalize((head.xy / head.w - tail.xy / tail.w) / px + vec2(1e-5, 0.0));
  vec4 mid = mix(tail, head, along);
  gl_Position = mid + vec4(vec2(-dir.y, dir.x) * px * corner.x * 0.95 * grow * mid.w, 0.0, 0.0);
  vLin = mix(zq, z, along);
#else
  vec2 dir = normalize((mat3(viewMatrix) * vel).xy + vec2(1e-5, 0.0));
  gl_Position = vec4(mix(tail.xy, head.xy, along) + vec2(-dir.y, dir.x) * px * corner.x * 0.9, mix(zq, z, along), 1.0);
#endif
  vTone = step(0.45, fract(r.z * 7.0));   // some strokes catch the light, some are graphite
}
`;

export const sheetsFragment = /* glsl */ `
precision highp float;
precision highp sampler2D;
flat in float vKind;
in vec2 vC;
in vec2 vS;
in float vA;
in float vTone;
out vec4 oColor;
uniform sampler2D tDepth;
uniform vec2 uCanvas;
uniform float uTime;
uniform float uFlash;
uniform sampler2D tStreaks;   // (../sheet-rain.ts) a curtain's washes and strokes along it, 32 columns round
uniform vec3 uVeil;        // a curtain's colour (sRGB, already graded)
uniform vec3 uPale;        // a stroke in the light, a drop
uniform vec3 uGraphite;
#ifdef PERSP
in float vLin;
uniform vec2 uClip;
${LINE_OF}
#endif
void main(){
#ifdef PERSP
  float lz = lineOf(texelFetch(tDepth, ivec2(gl_FragCoord.xy / uCanvas * vec2(textureSize(tDepth, 0))), 0).x);
  if (vLin > lz * 1.002) discard;
  if (vKind < 0.5) {
    // A curtain: washes of rain side by side, each its own strength, a few strokes running down it; the rain's own
    // unevenness falling through. Thin before what is near behind it, thicker the farther that is.
    float behind = 0.14 + 0.86 * smoothstep(0.0, 28.0, lz - vLin);
    vec2 streak = texture(tStreaks, vec2(vS.x * 0.03125, 0.25)).rg;   // how strong its wash is here, and its strokes
    float fall = texture(tStreaks, vec2(vS.y * 0.011 + uTime * 0.09 + streak.r * 0.4, 0.25)).r;
    float wash = streak.r * (0.76 + 0.24 * fall);
    float a = vA * behind * (1.0 - vC.x * vC.x) * (1.0 - smoothstep(-0.2, 1.0, vC.y)) * (wash * 1.25 + streak.g * 0.3) * (1.0 + 0.6 * uFlash);
    a = min(a, 0.66);
    float thread = streak.g;
    oColor = vec4(mix(uVeil * (0.96 + 0.08 * vTone), uPale, max(thread * 0.5, uFlash * 0.8)) * a, a);
    return;
  }
#else
  if (vKind < 0.5) discard;
  if (gl_FragCoord.z > texture(tDepth, gl_FragCoord.xy / uCanvas).x + 0.00003) discard;
#endif
  if (vKind > 1.5) {
    // A drop bursting: two little strokes flung up and out, white with the pencil round them, so they show on canvas too.
    float open = 0.25 + 0.5 * vTone, y = vC.y * 0.5 + 0.5;
    float off = abs(abs(vC.x) - open * (0.2 + 0.8 * y));
    float ends = 1.0 - smoothstep(0.6, 0.95, y);
    float white = (1.0 - smoothstep(0.1, 0.2, off)) * ends, line = (1.0 - smoothstep(0.26, 0.4, off)) * ends * 0.55;
    float a = max(white, line) * (1.0 - vTone * vTone) * vA;
    oColor = vec4(mix(uGraphite, uPale, white) * a, a);
    return;
  }
  // A pencil stroke, lifting at both ends, soft across.
  float a = (1.0 - smoothstep(0.35, 1.0, abs(vC.x))) * smoothstep(-1.0, -0.3, vC.y) * (1.0 - smoothstep(0.6, 1.0, vC.y));
  a *= vA * mix(0.4, 0.5 + 0.3 * uFlash, vTone);
  oColor = vec4(mix(uGraphite, uPale, vTone) * a, a);
}
`;
