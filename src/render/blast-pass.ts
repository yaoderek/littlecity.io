// (Look 07) The missile's blast, drawn (told by ./blasts.ts). Owner: Look.
//
//   the lobes    solid billows (a ball with round heads all over it, made once), many of each at a time. Each pixel asks how hot
//                it is: the lobe's own heat, more in the clefts between its heads. Hot enough and it is fire, in flat tones from
//                near white to deep red, its own light; cooler, it is smoke, in flat tones by the sun, lit from within by what
//                still burns. All share one ink: one shape with one outline, and nothing shows through where two meet
//   the pieces   stones, beams and sparks
//   the light    over the finished page, once a pixel: what faces the flash goes white, what faces the fire is lit by it in
//                steps, and the mark it leaves is laid on whatever stands there, a wall or the ground
//   the air      a thin shell of it, and the star of the flash
//
// The first two are drawn with the town (its ink, its mist and its evening are theirs too), the rest over the page.

import * as THREE from 'three';
import { LOBE, MARKS, PIECE, type BlastPicture } from './blasts';

const mulberry = (a: number) => (): number => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** A ball cut in triangles: `cut` times each edge in two. */
function sphere(cut: number): { at: number[][]; tri: number[] } {
  const p = (1 + Math.sqrt(5)) / 2;
  const at = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]].map((v) => {
    const l = Math.hypot(...v);
    return v.map((q) => q / l);
  });
  let tri = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let c = 0; c < cut; c++) {
    const mids = new Map<number, number>(), out: number[] = [];
    const mid = (a: number, b: number): number => {
      const k = Math.min(a, b) * 65536 + Math.max(a, b);
      let m = mids.get(k);
      if (m === undefined) {
        const v = at[a]!.map((q, i) => q + at[b]![i]!), l = Math.hypot(...v);
        mids.set(k, (m = at.push(v.map((q) => q / l)) - 1));
      }
      return m;
    };
    for (let i = 0; i < tri.length; i += 3) {
      const [a, b, d] = [tri[i]!, tri[i + 1]!, tri[i + 2]!], x = mid(a, b), y = mid(b, d), z = mid(d, a);
      out.push(a, x, z, b, y, x, d, z, y, x, y, z);
    }
    tri = out;
  }
  return { at, tri };
}

interface Billow { position: Float32Array; normal: Float32Array; swell: Float32Array; index: Uint16Array }
/** A billow about 1 in radius: round heads of two sizes all over it, deep clefts between. `swell`: how far out each point is (0 the deepest cleft, 1 the top of a head). */
function* billow(seed: number, cut: number): Generator<void, Billow> {
  const r = mulberry(seed * 977 + 5), { at, tri } = sphere(cut);
  const heads = (n: number, wide: number, high: number): number[][] =>
    Array.from({ length: n }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.399963 + r() * 0.9, e = Math.sqrt(1 - y * y);
      const v = [Math.cos(a) * e + (r() - 0.5) * wide * 0.5, y + (r() - 0.5) * wide * 0.5, Math.sin(a) * e + (r() - 0.5) * wide * 0.5], l = Math.hypot(...v);
      return [v[0]! / l, v[1]! / l, v[2]! / l, wide * (0.75 + 0.5 * r()), high * (0.7 + 0.6 * r())];
    });
  const great = heads(19, 0.66, 0.42), little = heads(110, 0.29, 0.19);
  const out = (v: readonly number[], hs: number[][]): number => {
    let best = 0;
    for (const h of hs) {
      const x = v[0]! - h[0]!, y = v[1]! - h[1]!, z = v[2]! - h[2]!, d = Math.sqrt(x * x + y * y + z * z) / h[3]!;
      if (d < 1) best = Math.max(best, h[4]! * Math.sqrt(1 - d * d));
    }
    return best;
  };
  const n = at.length, position = new Float32Array(n * 3), normal = new Float32Array(n * 3), swell = new Float32Array(n);
  for (const [i, v] of at.entries()) {
    if (i % 256 === 255) yield;
    const g = out(v, great), l = out(v, little), d = 0.6 + g + l;
    for (let k = 0; k < 3; k++) position[i * 3 + k] = v[k]! * d;
    swell[i] = Math.min(1, g / 0.42) * 0.66 + Math.min(1, l / 0.19) * 0.34;
  }
  yield;
  const p = (i: number, k: number): number => position[i * 3 + k]!;
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, c] = [tri[i]!, tri[i + 1]!, tri[i + 2]!];
    const u = [0, 1, 2].map((k) => p(b, k) - p(a, k)), w = [0, 1, 2].map((k) => p(c, k) - p(a, k));
    const m = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normal[v * 3 + k]! += m[k]!;
  }
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(normal[i * 3]!, normal[i * 3 + 1]!, normal[i * 3 + 2]!) || 1;
    for (let k = 0; k < 3; k++) normal[i * 3 + k]! /= l;
  }
  return { position, normal, swell, index: new Uint16Array(tri) };
}

/** The small heads on the heads, for the tones: a box of round cells that tiles, how far each point is up the nearest of them (0 between, 1 on top). */
const CURLS = 32;
function* curls(cells = 4): Generator<void, Uint8Array<ArrayBuffer>> {
  const n = CURLS, r = mulberry(4021), at = Array.from({ length: cells ** 3 * 3 }, r), data = new Uint8Array(n ** 3), wrap = (v: number): number => (v + cells) % cells;
  for (let z = 0, o = 0; z < n; z++) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o++) {
      const px = ((x + 0.5) / n) * cells, py = ((y + 0.5) / n) * cells, pz = ((z + 0.5) / n) * cells, cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz);
      let best = 9;
      for (let k = cz - 1; k <= cz + 1; k++) for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
        const h = ((wrap(k) * cells + wrap(j)) * cells + wrap(i)) * 3, a = i + at[h]! - px, b = j + at[h + 1]! - py, c = k + at[h + 2]! - pz;
        best = Math.min(best, a * a + b * b + c * c);
      }
      data[o] = 255 * Math.max(0, 1 - best * 1.15);
    }
    yield;
  }
  return data;
}

/**
 * (Platform 38) What every blast is made of, the same each time: worked out a slice a frame while nothing flies (`blastAhead`), else
 * when a blast is asked for. It was 75 ms of the frame the first missile left in.
 */
const LOOKS = 3, GREAT_CUT = 4, SMALL_CUT = 3;
const steps = <V>(make: () => Generator<void, V>): (() => V) & { on(till: number): boolean } => {
  let going: Generator<void, V> | null = null, made: V | null = null;
  const on = (till: number): boolean => {
    while (made === null) {
      const s = (going ??= make()).next();
      if (s.done) [made, going] = [s.value, null];
      else if (performance.now() >= till) return false;
    }
    return true;
  };
  return Object.assign((): V => (on(Infinity), made!), { on });
};
const curlsMade = steps(() => curls()), littleMade = steps(() => billow(5, 2));
const greatMade = new Map([SMALL_CUT, GREAT_CUT].map((cut) => [cut, Array.from({ length: LOOKS }, (_, i) => steps(() => billow(i + 1, cut)))] as const));
const all = [curlsMade, littleMade, ...[...greatMade.values()].flat()];
/** Goes on with all of it for `ms`; whether it is all there. */
export function blastAhead(ms: number): boolean {
  const till = performance.now() + ms;
  return all.every((m) => m.on(till) && performance.now() < till);
}
function curlsPicture(data: Uint8Array<ArrayBuffer>): THREE.Data3DTexture {
  const n = CURLS;
  const t = new THREE.Data3DTexture(data, n, n, n);
  t.format = THREE.RedFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** A broken stone, about 1 across: a lump with flat faces, longer one way than another. */
function stone(seed: number): { position: Float32Array; normal: Float32Array } {
  const r = mulberry(seed * 31 + 7), { at, tri } = sphere(1), c = at.map((v) => {
    const k = 0.44 + 0.13 * r(), box = Math.max(Math.abs(v[0]!), Math.abs(v[1]!), Math.abs(v[2]!));
    return [(v[0]! / box) * k * 1.05, (v[1]! / box) * k * 0.8, (v[2]! / box) * k];
  });
  const position: number[] = [], normal: number[] = [];
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, d] = [c[tri[i]!]!, c[tri[i + 1]!]!, c[tri[i + 2]!]!];
    const u = b.map((q, k) => q - a[k]!), w = d.map((q, k) => q - a[k]!);
    const m = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!], l = Math.hypot(...m) || 1;
    for (const v of [a, b, d]) {
      position.push(...v);
      normal.push(...m.map((q) => q / l));
    }
  }
  return { position: new Float32Array(position), normal: new Float32Array(normal) };
}

/** How the town's depth is kept: see shaders/surface.ts (reversed, straight, or the builder's own). */
const DEPTH_OUT = /* glsl */ `
#if defined(PERSP) && !defined(REVZ)
  gl_FragDepth = clamp((vLin - uNear) / uDepthRange, 0.0, 1.0);
#endif`;
const LIN = /* glsl */ `
#if defined(PERSP) && !defined(REVZ)
  vLin = dot(p - uEye, uForward);
#endif`;

/** The ink the whole blast shares, as the id picture holds it. */
const INK = [0x5a / 255, 0x2c / 255] as const;
const INK_GLSL = `vec2(${INK[0].toFixed(6)}, ${INK[1].toFixed(6)})`;

const lobeVertex = /* glsl */ `
precision highp float;
in vec3 position;
in vec3 normal;
in float swell;
in vec4 aAt;
in vec4 aLook;
in vec4 aLean;
in vec4 aTurn;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uEye;
uniform vec3 uForward;
out vec3 vN;
out vec3 vP;
out float vSwell;
out vec3 vAt;
flat out vec4 vLook;
flat out vec4 vLean;
flat out float vTorn;
#if defined(PERSP) && !defined(REVZ)
out float vLin;
#endif
mat3 turned(float a, float b){
  float c = cos(a), s = sin(a), d = cos(b), e = sin(b);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) * mat3(1.0, 0.0, 0.0, 0.0, d, e, 0.0, -e, d);
}
void main(){
  if (aAt.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  mat3 m = turned(aTurn.x, aTurn.y);
  // (Tall in the world; less than 0: long along its own axis, as a trail's are.)
  vec3 own = vec3(1.0, aLook.x < 0.0 ? -aLook.x : 1.0, 1.0), squash = vec3(1.0, max(aLook.x, 0.0) + step(aLook.x, 0.0), 1.0);
  float big = aAt.w;
#ifdef PERSP
  // (A trail is not drawn where it passes the eye.)
  if (aLook.x < 0.0) {
    big *= smoothstep(11.0, 27.0, distance(aAt.xyz, uEye));
    if (big < 0.25 * aAt.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  }
#endif
  vec3 p = (m * (position * own)) * squash * big + aAt.xyz;
  vN = (m * (normal / own)) / squash;
  vP = position * 2.3 + aTurn.w * 7.0;
  vAt = p;
  vSwell = swell;
  vLook = aLook;
  vLean = aLean;
  vTorn = aTurn.z;
  ${LIN}
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const lobeFragment = (outs: string): string => /* glsl */ `
precision highp float;
precision highp sampler3D;
uniform sampler3D tCurls;
in vec3 vN;
in vec3 vP;
in float vSwell;
in vec3 vAt;
flat in vec4 vLook;
flat in vec4 vLean;
flat in float vTorn;
#if defined(PERSP) && !defined(REVZ)
in float vLin;
uniform float uNear;
uniform float uDepthRange;
#endif
uniform vec3 uLight;
uniform vec4 uFire;       // the heart of the fire, and how strongly it lights the smoke
uniform float uMoon;      // how far it is night
${outs}
// A slow grain in three ways at once: three waves, cheap, and never the same twice across a lobe.
float grain(vec3 p){
  return (sin(p.x * 2.1 + sin(p.y * 1.7) * 1.3) + sin(p.y * 2.7 + sin(p.z * 1.9 + 2.0) * 1.2) + sin(p.z * 2.3 + sin(p.x * 2.2 + 4.0) * 1.4)) / 3.0;
}
void main(){
  float g = grain(vP);
  // (Small heads upon the heads, finer still on them: the edges of the tones curl.)
  float curl = texture(tCurls, vP * 0.21).x * 0.68 + texture(tCurls, vP * 0.47 + 0.3).x * 0.32 - 0.56;
  if (vTorn > 0.0 && vSwell * 0.7 + 0.3 * (0.5 + 0.5 * grain(vP * 1.9)) < vTorn) discard;
  vec3 n = normalize(vN);
  vec3 mass = normalize(mix(n, vLean.xyz, 0.3 * step(0.01, dot(vLean.xyz, vLean.xyz))));
  // How hot: the lobe's own heat, more down in the clefts, less out on the heads.
  float hot = vLook.y + (0.56 - vSwell) * mix(0.72, 0.26, smoothstep(0.55, 0.95, vLook.y)) * smoothstep(0.02, 0.35, vLook.y) + g * 0.05 - curl * mix(0.36, 0.28, smoothstep(0.6, 1.0, vLook.y)) * smoothstep(0.02, 0.35, vLook.y);
  float sun = dot(mass, uLight) * 0.5 + 0.5 + (vSwell - 0.55) * 0.42 + g * 0.03 + curl * 0.3;
#ifdef SMALL
  // (Fighting 41) So small, it is seen from above and whole: its tops are light and its undersides dark whatever the sun's side.
  sun = sun * 0.72 + 0.12 + 0.3 * n.y;
#endif
  vec3 col;
  float glow = 0.0;
  if (hot > 0.36) {
    col = vec3(0.70, 0.17, 0.13);
    if (hot > 0.47) col = vec3(0.90, 0.31, 0.16);
    if (hot > 0.60) col = vec3(0.98, 0.53, 0.20);
    if (hot > 0.76) col = vec3(1.0, 0.76, 0.36);
    if (hot > 0.95) col = vec3(1.0, 0.94, 0.70);
    glow = 1.0;
  } else {
    // Smoke, dust or spray: four flat tones, dark to light, by the sun.
    vec3 a, b;
    if (vLook.w > 1.5) { a = vec3(0.60, 0.75, 0.82); b = vec3(0.98, 0.99, 0.98); }
    else if (vLook.w > 0.5) { a = vec3(0.60, 0.50, 0.42); b = vec3(0.95, 0.88, 0.77); }
    else {
      a = mix(vec3(0.24, 0.19, 0.21), vec3(0.60, 0.58, 0.61), vLook.z);
      b = mix(vec3(0.66, 0.58, 0.54), vec3(0.96, 0.93, 0.89), vLook.z);
    }
    float tone = sun > 0.84 ? 1.0 : sun > 0.64 ? 0.66 : sun > 0.40 ? 0.32 : 0.0;
    col = mix(a, b, tone);
    // (By night the page's own dark would leave it black: the moon keeps its lit sides.)
    col = mix(col, min(col * (1.5 + 1.3 * tone) + 0.05, vec3(1.0)), uMoon);
    // What still burns lights the smoke round it, from its own side.
    vec3 way = uFire.xyz - vAt;
    float far = length(way);
    float warm = uFire.w * vLean.w * (0.35 + 0.65 * smoothstep(-0.2, 0.7, dot(n, way / max(far, 1e-3)))) + smoothstep(0.24, 0.36, hot) * 0.5;
    float step_ = warm > 0.62 ? 0.72 : warm > 0.36 ? 0.45 : warm > 0.17 ? 0.2 : 0.0;
    col = mix(col, vec3(0.93, 0.42, 0.22) * (0.62 + 0.45 * tone), step_);
    glow = step_ * 0.8;
  }
  oColor = vec4(col, glow);
  // (No crease is inked inside it: the tones say its shape.)
  oId = vec4(0.5, 0.5, ${INK_GLSL});
  ${DEPTH_OUT}
}`;

const pieceVertex = /* glsl */ `
precision highp float;
in vec3 position;
in vec3 normal;
in vec4 aAt;
in vec4 aLook;
in vec4 aLean;
in vec4 aTurn;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uEye;
uniform vec3 uForward;
out vec3 vN;
out vec3 vVN;
out vec3 vP;
flat out vec4 vLean;
flat out vec4 vTurn;
#if defined(PERSP) && !defined(REVZ)
out float vLin;
#endif
vec3 turn(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  if (aAt.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  // (Longer one way: narrower the others, so a beam is a beam and a spark a streak.)
  vec3 k = vec3(1.0, 1.0, aLean.x) / vec3(sqrt(max(aLean.x, 1.0)), sqrt(max(aLean.x, 1.0)), 1.0);
  float big = aAt.w;
#ifdef PERSP
  // (One that comes by the eye never fills the page.)
  if (aTurn.x < 1.5) big *= min(1.0, distance(aAt.xyz, uEye) / (4.0 * aAt.w * max(aLean.x, 1.0)));
#endif
  vec3 p = turn(aLook, position * k * big) + aAt.xyz;
  vN = turn(aLook, normal / k);
  vVN = mat3(viewMatrix) * vN;
  vP = position + aTurn.y;
  vLean = aLean;
  vTurn = aTurn;
  ${LIN}
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const pieceFragment = (outs: string): string => /* glsl */ `
precision highp float;
in vec3 vN;
in vec3 vVN;
in vec3 vP;
flat in vec4 vLean;
flat in vec4 vTurn;
#if defined(PERSP) && !defined(REVZ)
in float vLin;
uniform float uNear;
uniform float uDepthRange;
#endif
uniform vec3 uLight;
${outs}
void main(){
  vec3 n = normalize(vN);
  float s = dot(n, uLight);
  vec3 col = vLean.yzw * (s > 0.45 ? 1.0 : s > -0.1 ? 0.8 : 0.62);
  float heat = vTurn.x;
  float glow = 0.0;
  if (heat > 1.5) { col = heat > 2.5 ? vec3(1.0, 0.95, 0.74) : heat > 1.9 ? vec3(1.0, 0.72, 0.3) : vec3(0.95, 0.4, 0.18); glow = 1.0; }
  else if (heat > 0.0) {
    // Burning: charred, with fire in its cracks, wider the hotter it is.
    float crack = abs(sin(vP.x * 7.0 + sin(vP.y * 9.0) * 1.4) + sin(vP.z * 8.0 + sin(vP.x * 6.0 + 2.0) * 1.3));
    float wide = heat * 0.72 - crack;
    col = mix(col, vec3(0.2, 0.15, 0.14) * (s > 0.45 ? 1.6 : 1.0), 0.75 * smoothstep(0.0, 0.5, heat));
    if (wide > 0.0) { col = wide > 0.42 ? vec3(1.0, 0.78, 0.36) : wide > 0.16 ? vec3(0.98, 0.5, 0.18) : vec3(0.84, 0.25, 0.14); glow = 1.0; }
  }
  oColor = vec4(col, glow);
  oId = vec4(normalize(vVN).xy * 0.5 + 0.5, ${INK[0].toFixed(6)}, (${Math.round(INK[1] * 255)}.0 + 1.0 + vTurn.y) / 255.0);
  ${DEPTH_OUT}
}`;
export const TWO_OUT = 'layout(location = 0) out vec4 oColor;\nlayout(location = 1) out vec4 oId;';

const PLACE = /* glsl */ `
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uNear;
uniform float uDepthRange;
uniform sampler2D tDepth;
uniform sampler2D tId;
// The point of the world under a pixel; w 0 where nothing was drawn.
vec4 placeAt(vec2 uv, out vec4 id){
  id = texture(tId, uv);
  float d = texture(tDepth, uv).x;
  vec2 ndc = uv * 2.0 - 1.0;
#ifdef PERSP
#ifdef REVZ
  float z = uNear * (uNear + uDepthRange) / (d * uDepthRange + uNear);
#else
  float z = uNear + d * uDepthRange;
#endif
  vec3 p = uEye + (uForward + uRight * ndc.x + uUp * ndc.y) * z;
#else
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y + uForward * (uNear + d * uDepthRange);
#endif
  return vec4(p, step(0.002, id.z + id.w));
}
vec3 faceOf(vec4 id){
  vec2 xy = id.xy * 2.0 - 1.0;
  return normalize(normalize(uRight) * xy.x + normalize(uUp) * xy.y - normalize(uForward) * sqrt(max(0.0, 1.0 - dot(xy, xy))));
}
bool ours(vec4 id){ return abs(id.z - ${INK[0].toFixed(6)}) < 0.002 && abs(id.w - ${INK[1].toFixed(6)}) < 0.002; }`;

const lightFragment = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform vec4 uFire;
uniform vec3 uTint;
uniform float uReach;
uniform vec4 uFlash;      // where, and how white
uniform float uDark;
uniform vec4 uScorch[MARKS]; // where, and its radius
uniform vec2 uBurnt[MARKS];  // how black, how much glows
uniform float uClock;
out vec4 oColor;
${PLACE}
float h1(vec3 p){ p = fract(p * vec3(0.1031, 0.1130, 0.1377)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n1(vec3 p){
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main(){
  vec4 id;
  vec4 at = placeAt(vUv, id);
  vec4 o = vec4(0.0);
  bool own = ours(id);
  if (at.w > 0.5) {
    vec3 n = faceOf(id);
    for (int i = 0; i < MARKS; i++) {
      if (uScorch[i].w <= 0.0 || own || at.y <= 0.47) continue;  // (The sea keeps no mark.)
      float d = length(at.xyz - uScorch[i].xyz) / uScorch[i].w;
      if (d < 1.0) {
        float rag = d + (n1(at.xyz * 1.1) - 0.5) * 0.5 + (n1(at.xyz * 3.7) - 0.5) * 0.24;
        float k = rag < 0.5 ? 0.88 : rag < 0.68 ? 0.64 : rag < 0.84 ? 0.3 : 0.0;
        k *= uBurnt[i].x;
        o = vec4(vec3(0.16, 0.125, 0.12), 1.0) * k + o * (1.0 - k);
        // Embers in it: specks that breathe and go out one by one.
        float e = n1(at.xyz * 5.3 + 11.0), lives = n1(at.xyz * 2.1 + 5.0);
        if (uBurnt[i].y > 0.0 && rag < 0.7 && e > 0.78 - 0.1 * uBurnt[i].y && lives < uBurnt[i].y) {
          float b = 0.75 + 0.25 * sin(uClock * 2.3 + lives * 40.0);
          o = vec4(mix(vec3(0.86, 0.27, 0.12), vec3(1.0, 0.66, 0.26), step(0.84, e)) * b, 1.0);
        }
      }
    }
    if (!own && uFire.w > 0.0) {
      // The fire's light, in three steps.
      vec3 way = uFire.xyz - at.xyz;
      float d = length(way), f = 1.0 - d / uReach;
      float k = f <= 0.0 ? 0.0 : uFire.w * f * (0.25 + 0.75 * max(0.0, dot(n, way / max(d, 1e-3))));
      k = 0.13 * smoothstep(0.04, 0.2, k) + 0.15 * smoothstep(0.2, 0.42, k) + 0.18 * smoothstep(0.42, 0.75, k);
      o.rgb = o.rgb * (1.0 - k * 0.7) + uTint * k;
      o.a = 1.0 - (1.0 - o.a) * (1.0 - k * 0.7);
    }
    if (uFlash.w > 0.0) {
      vec3 way = uFlash.xyz - at.xyz;
      float d = length(way), f = max(0.0, 1.0 - d / 85.0);
      float k = uFlash.w * f * f * (0.18 + 0.95 * max(0.0, dot(n, way / max(d, 1e-3))));
      k = own ? 0.0 : 0.25 * smoothstep(0.02, 0.16, k) + 0.4 * smoothstep(0.14, 0.34, k) + 0.35 * smoothstep(0.34, 0.46, k);
      o = vec4(vec3(1.0, 0.995, 0.96) * k, k) + o * (1.0 - k);
    }
  }
  if (uFlash.w > 0.0) {
    float k = 0.2 * uFlash.w;
    o = vec4(vec3(1.0, 0.99, 0.94) * k, k) + o * (1.0 - k);
  }
  o = vec4(vec3(0.07, 0.05, 0.08) * uDark, uDark) + o * (1.0 - uDark);
  if (o.a < 0.003) discard;
  oColor = o;
}`;

const shellVertex = /* glsl */ `
precision highp float;
in vec3 position;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec4 uShell;
uniform vec3 uFlashAt;
uniform vec3 uEye;
out vec3 vN;
out vec3 vAt;
void main(){
  vN = position;
  vAt = position * uShell.x + uFlashAt;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
}`;
const shellFragment = /* glsl */ `
precision highp float;
in vec3 vN;
in vec3 vAt;
uniform vec4 uShell;      // its radius, how much of it
uniform vec2 uCanvas;
out vec4 oColor;
${PLACE}
void main(){
  vec4 id;
  vec4 at = placeAt(gl_FragCoord.xy / uCanvas, id);
#ifdef PERSP
  vec3 look = normalize(vAt - uEye);
#else
  vec3 look = normalize(uForward);
#endif
  if (at.w > 0.5 && dot(at.xyz - vAt, look) < 0.0) discard;
  // Thin: only where one looks along it is there air enough to see.
  float rim = 1.0 - abs(dot(normalize(vN), look));
  float k = rim > 0.93 ? 0.62 : rim > 0.8 ? 0.26 : rim > 0.62 ? 0.09 : 0.0;
  k *= uShell.y;
  if (k < 0.004) discard;
  oColor = vec4(vec3(1.0, 0.99, 0.96) * k, k);
}`;

const starVertex = /* glsl */ `
precision highp float;
in vec3 position;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uFlashAt;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec2 uStar;       // how wide, how turned
flat out float vRing;
void main(){
  float c = cos(uStar.y), s = sin(uStar.y);
  vec2 q = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * uStar.x;
  vRing = position.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(uFlashAt + normalize(uRight) * q.x + normalize(uUp) * q.y, 1.0);
}`;
const starFragment = /* glsl */ `
precision highp float;
flat in float vRing;
out vec4 oColor;
void main(){ oColor = vRing > 0.5 ? vec4(1.0, 0.86, 0.5, 1.0) : vec4(1.0, 0.998, 0.97, 1.0); }`;

/** A sharp star, 1 in radius: a few long thin rays and many short ones out of a small round heart, a hair of gold at their edges. */
function star(): Float32Array {
  const out: number[] = [];
  for (const [ring, wide] of [[1, 1], [0, 0]] as const) {
    const r = mulberry(91), edge = wide * 0.012, n = 17;
    const heart = 0.12 + edge;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2;
      out.push(0, 0, ring, Math.cos(a) * heart, Math.sin(a) * heart, ring, Math.cos(b) * heart, Math.sin(b) * heart, ring);
    }
    for (let i = 0; i < n; i++) {
      const a = ((i + (r() - 0.5) * 0.55) / n) * Math.PI * 2, long = i % 4 === 0, far = (long ? 0.78 + 0.22 * r() : 0.26 + 0.24 * r()) + edge * 3, half = (long ? 0.03 : 0.024) + 0.012 * r() + edge;
      const c = Math.cos(a), q = Math.sin(a);
      out.push(-q * half, c * half, ring, q * half, -c * half, ring, c * far, q * far, ring);
    }
  }
  return new Float32Array(out);
}

export interface BlastPass {
  /** The great lobes it has room for (numbers): 0, a light alone (Fighting 41). */
  readonly room: number;
  /** Its solid things, in the town's own picture. */
  readonly solid: THREE.Object3D;
  /** Its shaders, for whoever builds them ahead: [what, at an eye]. */
  ahead(eye: boolean): { solid: THREE.Scene; over: THREE.Scene };
  /** Takes what is told now, for this eye. False: nothing of it is to be drawn. */
  take(p: BlastPicture | null, eye: readonly [number, number, number], persp: boolean, night: number): boolean;
  /** What is drawn over the page; null: nothing. `lights` is the page-wide part, `air` the shell and the star. */
  over(persp: boolean, w: number, h: number): THREE.Scene | null;
  dispose(): void;
}

export interface BlastFrom {
  light: { value: THREE.Vector3 };
  /** The page's uniforms (its camera, its depth and its ids). */
  page: Record<string, THREE.IUniform>;
  revz: boolean;
  /** The town's shaders as the town's target takes them. */
  town(fragment: string): string;
  /** A triangle over the screen, and its vertex shader. */
  screen: THREE.BufferGeometry;
  screenVertex: string;
}

export function createBlastPass(o: BlastFrom, room: BlastPicture): BlastPass {
  // (Fighting 41) A picture with no room for solid things: the light, the star and the shell alone, and no shape made.
  const whole = room.big.length > 0, marks = room.marks ? MARKS : 1, cut = room.marks ? SMALL_CUT : GREAT_CUT;
  const u = {
    uLight: o.light,
    uFire: { value: new THREE.Vector4() },
    uTint: { value: new THREE.Vector3(1, 0.56, 0.24) },
    uReach: { value: 1 },
    uFlash: { value: new THREE.Vector4() },
    uFlashAt: { value: new THREE.Vector3() },
    uDark: { value: 0 },
    uScorch: { value: Array.from({ length: marks }, () => new THREE.Vector4()) },
    uBurnt: { value: Array.from({ length: marks }, () => new THREE.Vector2()) },
    uShell: { value: new THREE.Vector4() },
    uStar: { value: new THREE.Vector2() },
    uCanvas: { value: new THREE.Vector2(1, 1) },
    uClock: { value: 0 },
    uMoon: { value: 0 },
    tCurls: { value: whole ? curlsPicture(curlsMade()) : new THREE.DataTexture(new Uint8Array(4), 1, 1) },
  };
  for (const n of ['uEye', 'uRight', 'uUp', 'uForward', 'uNear', 'uDepthRange', 'tDepth', 'tId']) (u as Record<string, THREE.IUniform>)[n] = o.page[n]!;
  const eyes: Record<string, number> = { PERSP: 1, ...(o.revz ? { REVZ: 1 } : {}) };
  const both = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}): [THREE.RawShaderMaterial, THREE.RawShaderMaterial] =>
    [{}, eyes].map((defines) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: u as Record<string, THREE.IUniform>, defines: { ...defines, ...(fragmentShader === lightFragment ? { MARKS: marks } : {}), ...(room.marks ? { SMALL: 1 } : {}) }, ...more })) as [THREE.RawShaderMaterial, THREE.RawShaderMaterial];
  const washed: THREE.ShaderMaterialParameters = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const lobeMat = both(lobeVertex, o.town(lobeFragment(TWO_OUT))), pieceMat = both(pieceVertex, o.town(pieceFragment(TWO_OUT)));
  const lightMat = both(o.screenVertex, lightFragment, washed), shellMat = both(shellVertex, shellFragment, { ...washed, side: THREE.DoubleSide }), starMat = both(starVertex, starFragment, { ...washed, side: THREE.DoubleSide });

  const solid = new THREE.Group();
  solid.matrixAutoUpdate = false;
  interface Drawn { mesh: THREE.Mesh; g: THREE.InstancedBufferGeometry; data: THREE.InstancedInterleavedBuffer; look: number; looks: number }
  const drawn = (shape: { position: Float32Array; normal: Float32Array; swell?: Float32Array; index?: Uint16Array }, size: number, many: number, mat: THREE.Material, look: number, looks: number): Drawn => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(shape.position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(shape.normal, 3));
    if (shape.swell) g.setAttribute('swell', new THREE.BufferAttribute(shape.swell, 1));
    if (shape.index) g.setIndex(new THREE.BufferAttribute(shape.index, 1));
    const data = new THREE.InstancedInterleavedBuffer(new Float32Array(many * size), size);
    data.setUsage(THREE.DynamicDrawUsage);
    ['aAt', 'aLook', 'aLean', 'aTurn'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(data, 4, i * 4)));
    g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    solid.add(mesh);
    return { mesh, g, data, look, looks };
  };
  const bigs = room.big.length / LOBE, smalls = room.small.length / LOBE, many = room.pieces.length / PIECE;
  const great = !whole ? [] : Array.from({ length: LOOKS }, (_, i) => drawn(greatMade.get(cut)![i]!(), LOBE, bigs, lobeMat[0], i, LOOKS));
  const little = !whole ? [] : [drawn(littleMade(), LOBE, smalls, lobeMat[0], 0, 1)];
  const stones = !whole ? [] : [drawn(stone(3), PIECE, many, pieceMat[0], 0, 1)];

  // The nearest first: what they hide behind them is then not worked out.
  const order: number[] = [], far = new Float32Array(Math.max(bigs, smalls, many));
  const put = (to: Drawn[], from: Float32Array, n: number, size: number, eye: readonly [number, number, number]): void => {
    order.length = 0;
    for (let i = 0; i < n; i++) {
      if (from[i * size + 3]! <= 0) continue;
      far[i] = (from[i * size]! - eye[0]) ** 2 + (from[i * size + 1]! - eye[1]) ** 2 + (from[i * size + 2]! - eye[2]) ** 2;
      order.push(i);
    }
    order.sort((a, b) => far[a]! - far[b]!);
    for (const d of to) {
      let k = 0;
      const into = d.data.array as Float32Array;
      for (const i of order) {
        if (d.looks > 1 && Math.round(from[i * size + 15]!) % d.looks !== d.look) continue;
        for (let q = 0; q < size; q++) into[k * size + q] = from[i * size + q]!;
        k++;
      }
      d.g.instanceCount = k;
      d.mesh.visible = k > 0;
      if (!k) continue;
      d.data.clearUpdateRanges();
      d.data.addUpdateRange(0, k * size);
      d.data.needsUpdate = true;
    }
  };

  const still = (): THREE.Scene => {
    const s = new THREE.Scene();
    s.matrixAutoUpdate = false;
    s.matrixWorldAutoUpdate = false;
    return s;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, turn: number): THREE.Mesh => {
    const q = new THREE.Mesh(g, m);
    q.frustumCulled = false;
    q.matrixAutoUpdate = false;
    q.renderOrder = turn;
    return q;
  };
  const ball = new THREE.BufferGeometry(), sharp = new THREE.BufferGeometry();
  {
    const s = sphere(4);
    ball.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.at.flat()), 3));
    ball.setIndex(new THREE.BufferAttribute(new Uint16Array(s.tri), 1));
    sharp.setAttribute('position', new THREE.BufferAttribute(star(), 3));
  }
  const overScene = still(), lights = mesh(o.screen, lightMat[0], 0), shell = mesh(ball, shellMat[0], 1), flash = mesh(sharp, starMat[0], 2);
  overScene.add(lights, shell, flash);
  const lastEye: [number, number, number] = [0, 0, 0];
  let any = false;
  return {
    room: room.big.length,
    solid,
    ahead(eye) {
      const i = eye ? 1 : 0, a = still(), b = still();
      // (Nothing is seen of them: no instance, a star and a shell of no size, a page left as it is.)
      const none = (g: THREE.InstancedBufferGeometry, m: THREE.Material): THREE.Mesh => {
        const c = g.clone();
        c.instanceCount = 1;
        return mesh(c, m, 0);
      };
      if (whole) a.add(none(little[0]!.g, lobeMat[i]), none(stones[0]!.g, pieceMat[i]));
      b.add(mesh(o.screen, lightMat[i], 0), mesh(ball, shellMat[i], 1), mesh(sharp, starMat[i], 2));
      return { solid: a, over: b };
    },
    take(p, eye, persp, night) {
      u.uMoon.value = night;
      const burnt = p ? (p.marks ?? [p.scorch]) : [], marked = burnt.some((q) => q.k > 0 && q.r > 0);
      any = p !== null && (marked || p.fire.k > 0 || p.bigs + p.smalls + p.thrown > 0 || p.scorch.k > 0 || p.flash.star > 0 || p.flash.dark > 0);
      if (!p || !any) {
        for (const d of [...great, ...little, ...stones]) d.mesh.visible = false;
        return false;
      }
      const moved = Math.hypot(eye[0] - lastEye[0], eye[1] - lastEye[1], eye[2] - lastEye[2]) > 4;
      if (p.fresh || moved) {
        p.fresh = false;
        for (let k = 0; k < 3; k++) lastEye[k] = eye[k]!;
        put(great, p.big, p.bigs, LOBE, eye);
        put(little, p.small, p.smalls, LOBE, eye);
        put(stones, p.pieces, p.thrown, PIECE, eye);
      }
      const i = persp ? 1 : 0;
      for (const d of [...great, ...little]) d.mesh.material = lobeMat[i];
      for (const d of stones) d.mesh.material = pieceMat[i];
      u.uFire.value.set(p.fire.x, p.fire.y, p.fire.z, p.fire.k);
      u.uTint.value.set(...p.fire.tint);
      u.uReach.value = p.fire.reach;
      u.uFlash.value.set(p.flash.x, p.flash.y, p.flash.z, p.flash.white);
      u.uFlashAt.value.set(p.flash.x, p.flash.y, p.flash.z);
      u.uDark.value = p.flash.dark;
      for (let k = 0; k < marks; k++) {
        const q = burnt[k];
        u.uScorch.value[k]!.set(q?.x ?? 0, q?.y ?? 0, q?.z ?? 0, q && q.k > 0 ? q.r : 0);
        u.uBurnt.value[k]!.set(q?.k ?? 0, q?.glow ?? 0);
      }
      u.uShell.value.set(p.shell.r, p.shell.k, 0, 0);
      u.uStar.value.set(p.flash.star, p.flash.turn);
      u.uClock.value = p.clock;
      lights.visible = p.fire.k > 0 || marked || p.flash.white > 0 || p.flash.dark > 0;
      shell.visible = p.shell.r > 0 && p.shell.k > 0;
      flash.visible = p.flash.star > 0;
      return true;
    },
    over(persp, w, h) {
      if (!any || !(lights.visible || shell.visible || flash.visible)) return null;
      const i = persp ? 1 : 0;
      lights.material = lightMat[i];
      shell.material = shellMat[i];
      flash.material = starMat[i];
      u.uCanvas.value.set(w, h);
      return overScene;
    },
    dispose() {
      for (const m of [...lobeMat, ...pieceMat, ...lightMat, ...shellMat, ...starMat]) m.dispose();
      for (const d of [...great, ...little, ...stones]) d.g.dispose();
      ball.dispose();
      u.tCurls.value.dispose();
      sharp.dispose();
    },
  };
}
