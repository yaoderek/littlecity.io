// (Look 07) Clouds in the world, at the height one flies at: torn wisps and a few with body, drifting on the wind, that hide what
// is behind them, are hidden by what is before them, and can be flown through. Told by ./air.ts, an Empire's only. Owner: Look.
//
//   the shapes   eight torn wisps, worked out once (a density marched through, its light from above) into one picture
//   the cards    each cloud is a few of them, one behind another, laid out along the wind: passed close by they slide over one
//                another as a thing with depth does. Soft where they meet land or wall, and gone before they touch the eye
//   the white    inside one with body the page goes soft white, with streaks while one flies fast; what is near still shows
//   the shadows  every cloud's, on the land and the sea, over the finished page: one picture of the whole field, sliding
//
// The field is one square that repeats, carried by the wind, and only what is near the eye is drawn. From over a town there are
// no cards but at the page's very edge, and only when far out: they never lie between a player and what is built.

import * as THREE from 'three';
import { detail } from './levels';
import { HELP, helpsNow, hungCloud, seenNow, type AirTold } from './air';
import { EDGE_SCALE } from './mist';
import { SUN } from './sky-clouds';

/** The field (columns a side), how far off a cloud is last seen, the most cards at a time. */
const FIELD = 512, FAR = 250, ROOM = 320, TILES = 8;
/** A card this near is the white's to show, and is not drawn. Within `half`, they are drawn at half the page's size and laid over it once: they are soft, and each covers much of the page. */
const CLOSE = { gone: 3.2, full: 11, half: 52 } as const;
/** One hung on a missile's line: seconds it takes to come, stays, and takes to go. */
const HUNG = { comes: 0.6, stays: 40, goes: 6 } as const;
/** The wind they go on (columns a second), as the far ones do. */
const DRIFT = [1.15, 0.5] as const;

const mulberry = (a: number) => (): number => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const smooth = (a: number, b: number, v: number): number => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
type V3 = readonly [number, number, number];
const mixed = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** One card of a cloud: where, from the cloud's middle; half its width; its height for that; which shape; mirrored. */
interface Card { x: number; y: number; z: number; w: number; tall: number; tile: number; flip: number; /** 0 its foot to 1 its crown. */ up: number }
interface Cloud { x: number; y: number; z: number; body: boolean; r: number; high: number; born: number; slow: number; cards: Card[] }

const LONG = Math.hypot(...DRIFT), WIND = [DRIFT[0] / LONG, DRIFT[1] / LONG] as const;

function cloudOf(r: () => number, x: number, y: number, z: number, body: boolean, big?: number): Cloud {
  const size = body ? (big ?? 17 + 10 * r()) : 8 + 11 * r(), n = body ? 9 + Math.floor(r() * 4) : 3 + Math.floor(r() * 3), cards: Card[] = [];
  for (let i = 0; i < n; i++) {
    // Along the wind, thinner across it; the outer ones smaller and torn.
    const a = (r() * 2 - 1) * (body ? 0.85 : 0.9), b = (r() * 2 - 1) * (body ? 0.55 : 0.4), out = Math.abs(a), shred = !body || i >= n - 3;
    const w = size * (shred ? 0.5 + 0.35 * r() : 0.72 - 0.25 * out + 0.15 * r());
    const y = shred ? (r() - 0.4) * 0.35 : (r() - 0.35) * 0.4 * (1 - out * 0.5);
    cards.push({ x: (WIND[0] * a - WIND[1] * b) * size, z: (WIND[1] * a + WIND[0] * b) * size, y: size * y, up: body ? Math.min(1, Math.max(0, 0.42 + y * 1.7)) : 0.72, w, tall: shred ? 0.42 + 0.2 * r() : 0.72 + 0.14 * r(), tile: shred ? 3 + Math.floor(r() * 5) : Math.floor(r() * 3), flip: r() < 0.5 ? -1 : 1 });
  }
  return { x, y, z, body, r: size, high: size * 0.36, born: r(), slow: 70 + 70 * r(), cards };
}

/** The field: a cloud in most of its squares, one in three with body. */
function strewn(): Cloud[] {
  const r = mulberry(733), side = 7, out: Cloud[] = [];
  for (let i = 0; i < side * side; i++) {
    const body = i % 3 === 1, none = r() < 0.12;
    const c = cloudOf(r, ((i % side) + 0.15 + 0.7 * r()) * (FIELD / side), body ? 21 + 13 * r() : 13 + 26 * r() ** 1.3, (Math.floor(i / side) + 0.15 + 0.7 * r()) * (FIELD / side), body);
    if (!none || body) out.push(c);
  }
  return out;
}

const NOISE = /* glsl */ `
float h1(vec3 p){ p = fract(p * vec3(0.1031, 0.1130, 0.1377)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n1(vec3 p){
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;

/** The same kind of noise read from a small picture that repeats (32 of its cells a side): over a whole page, far cheaper. */
const GRAIN = /* glsl */ `
uniform sampler2D tGrain;
float n2(vec2 p){ return texture(tGrain, p / 32.0).x; }`;

/** One shape: r its light, g how thick, a how much of it is there. `uTile` under 3: with body; over: a shred. */
const SHAPE = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform float uTile;
out vec4 oColor;
${NOISE}
float fbm(vec3 p){ return 0.54 * n1(p) + 0.29 * n1(p * 2.13 + 7.0) + 0.17 * n1(p * 4.37 + 3.0); }
float dens(vec3 p){
  float s = uTile * 17.31 + 4.0;
  vec3 warp = vec3(fbm(p * 1.7 + s), fbm(p * 1.7 + s + 31.0), fbm(p * 1.7 + s + 57.0)) - 0.5;
  float d;
  if (uTile < 2.5) {
    vec3 q = p + warp * vec3(0.5, 0.42, 0.4);
    d = 0.0;
    for (int i = 0; i < 6; i++) {
      float f = float(i), a = h1(vec3(f, s, 1.0)), b = h1(vec3(f, s, 2.0));
      vec3 c = vec3((f / 5.0 - 0.5) * 1.1, -0.3 + 0.62 * (0.35 + 0.65 * a) * (1.0 - abs(f / 5.0 - 0.5) * 1.5), (b - 0.5) * 0.4);
      vec3 e = (q - c) / (0.3 + 0.15 * b);
      d = max(d, 1.0 - dot(e, e));
    }
    // (Its foot is flatter, its edges combed out along the wind.)
    d -= smoothstep(-0.25, -0.55, q.y) * 0.8;
    d -= 1.25 * fbm(vec3(p.x * 3.0, p.y * 4.4, p.z * 3.6) + s) * (0.6 + 0.75 * abs(p.x)) - 0.36;
  } else {
    vec3 q = p + warp * vec3(0.3, 0.5, 0.3);
    float bow = 0.2 * sin(q.x * (1.6 + h1(vec3(s))) + s), wide = 0.46 * (1.0 - q.x * q.x * 1.1);
    d = 1.0 - length(vec2(q.y - bow, q.z * 0.8)) / max(wide, 0.02);
    // (Long threads.)
    d -= 1.15 * fbm(vec3(p.x * 2.1 + s, (p.y - bow) * 8.0, p.z * 3.4)) * (0.7 + 0.5 * abs(p.x)) - 0.14;
    d *= 0.55;
  }
  float edge = max(max(abs(p.x), abs(p.y)), abs(p.z));
  return clamp(d, 0.0, 1.0) * (1.0 - smoothstep(0.78, 0.97, edge));
}
void main(){
  vec2 q = vUv * 2.0 - 1.0;
  const int N = 30;
  float through = 1.0, light = 0.0, thick = 0.0;
  for (int i = 0; i < N; i++) {
    vec3 p = vec3(q, 1.0 - (float(i) + 0.5) * 2.0 / float(N));
    float d = dens(p);
    if (d < 0.004) continue;
    float above = 0.0;
    for (int k = 1; k <= 4; k++) above += dens(p + vec3(0.03, 0.13, 0.06) * float(k));
    float a = 1.0 - exp(-d * (uTile < 2.5 ? 0.75 : 0.42));
    light += through * a * exp(-above * 1.15);
    thick += d;
    through *= 1.0 - a;
    if (through < 0.02) break;
  }
  float a = 1.0 - through;
  oColor = vec4(a > 0.001 ? light / a : 0.0, 1.0 - exp(-thick * 0.22), 0.0, a);
}`;

const LINEAR = /* glsl */ `
uniform vec2 uCanvas;
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uNear;
uniform float uDepthRange;
uniform sampler2D tDepth;
uniform sampler2D tId;
// (Nothing drawn: its depth is the farthest there is.)
float wallAt(ivec2 at){
  float d = texelFetch(tDepth, at * textureSize(tDepth, 0) / ivec2(uCanvas), 0).x;
#ifdef REVZ
  return uNear * (uNear + uDepthRange) / (d * uDepthRange + uNear);
#else
  return uNear + d * uDepthRange;
#endif
}
// How far off, straight ahead, what is drawn at a place on the page is; very far where nothing is.
float farAt(vec2 uv){
  vec4 id = texture(tId, uv);
  if (id.z + id.w < 0.002) return 1e5;
  float d = texture(tDepth, uv).x;
#ifdef REVZ
  return uNear * (uNear + uDepthRange) / (d * uDepthRange + uNear);
#else
  return uNear + d * uDepthRange;
#endif
}`;

const TONES = /* glsl */ `
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uDeep;
uniform vec3 uSunCol;
uniform vec3 uHaze;
uniform vec3 uGold;`;

const CARD_VERTEX = /* glsl */ `
precision highp float;
in vec3 position;
in vec4 aAt;      // its middle; half its width
in vec4 aHow;     // its height for that, its shape, mirrored (less than 0) and 1 to 2: how high in its cloud, how much of it
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uEye;
uniform vec3 uForward;
uniform vec3 uUp;
uniform vec3 uSunTo;
out vec2 vTile;
out vec2 vIn;
flat out float vMuch;
flat out float vGold;
flat out float vSide;
flat out float vShred;
out float vHigh;
out vec3 vGrain;
out float vLin;
out vec2 vPage;
void main(){
#ifdef PERSP
  vec3 to = aAt.xyz - uEye;
  float d = max(length(to), 1e-3);
  to /= d;
#else
  vec3 to = uForward;
#endif
  // (It faces the eye and stays upright, but where one looks straight up or down at it.)
  vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), normalize(uUp), smoothstep(0.82, 0.97, abs(to.y))));
  vec3 side = normalize(cross(to, up)), over = cross(side, to);
  vec3 p = aAt.xyz + side * position.x * aAt.w + over * position.y * aAt.w * aHow.x;
  vIn = position.xy;
  vec2 q = vec2(position.x * sign(aHow.z), position.y) * 0.496 + 0.5;
  vTile = (vec2(mod(aHow.y, 4.0), floor(aHow.y / 4.0)) + q) / vec2(4.0, 2.0);
  vShred = step(2.5, aHow.y);
  vHigh = abs(aHow.z) - 1.0 + 0.3 * position.y;
  vGrain = vec3(position.xy * vec2(1.0, aHow.x) * aAt.w * 0.32, aHow.y * 3.7 + aAt.w);
  // (2 more: one that lifts her plane.)
  vGold = step(1.5, aHow.w);
  vMuch = aHow.w - 2.0 * vGold;
  vSide = dot(side, uSunTo);
  vLin = dot(p - uEye, uForward);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vPage = gl_Position.xy / gl_Position.w;
}`;
const CARD_FRAGMENT = /* glsl */ `
precision highp float;
in vec2 vTile;
in vec2 vIn;
flat in float vMuch;
flat in float vGold;
flat in float vSide;
flat in float vShred;
in float vHigh;
in vec3 vGrain;
in float vLin;
in vec2 vPage;
uniform sampler2D tShapes;
uniform float uFar;
uniform float uSoft;
uniform float uTooth;
${TONES}
${LINEAR}
${GRAIN}
float tooth(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
out vec4 oColor;
void main(){
#ifdef PERSP
  // (Before the eye itself there is the white instead.)
  if (vLin < ${CLOSE.gone.toFixed(1)}) discard;
#endif
  vec4 c = texture(tShapes, vTile);
  if (c.a < 0.004) discard;
  // (Near by, small round heads and torn edges the shapes are too coarse to hold; far off they are left out.)
  float fine = smoothstep(9.0, 20.0, vLin) * (1.0 - smoothstep(60.0, 150.0, vLin));
  float curl = fine > 0.0 ? (n2(vGrain.xy + vGrain.z * 5.3) * 0.62 + n2(vGrain.xy * 2.7 + vGrain.z * 3.1) * 0.38 - 0.5) * fine : 0.0;
  c.a = clamp(c.a + curl * 1.1 * (1.0 - abs(2.0 * c.a - 1.0)) * mix(1.0, 0.6, vShred), 0.0, 1.0);
  // (Growing or thinning, it comes and goes from its edges in.)
  // (A shred is never more than a veil; one with body closes toward its middle.)
  float gone = 0.62 * (1.0 - vMuch), a = mix(smoothstep(gone + 0.1, gone + 0.42, c.a), 0.8 * smoothstep(gone * 0.7, gone * 0.7 + 1.0, c.a), vShred) * smoothstep(0.0, 0.25, vMuch);
#ifndef PERSP
  a *= smoothstep(0.8, 1.02, max(abs(vPage.x), abs(vPage.y)));
#endif
  // (Flat at its foot, as they are.)
  a *= mix(smoothstep(-0.2, -0.08, vHigh + curl * 0.12), 1.0, vShred);
  if (a < 0.01) discard;
  float room = wallAt(ivec2(gl_FragCoord.xy)) - vLin;
  a *= smoothstep(0.0, uSoft, room);
#ifdef PERSP
  a *= smoothstep(${CLOSE.gone.toFixed(1)}, ${CLOSE.full.toFixed(1)}, vLin);
#endif
  if (a < 0.01) discard;
  // Its light, in soft steps as the far ones' facets are: lit above and toward the sun, blue where the sky alone lights it.
  // (Told over the whole cloud: its crown lit, its foot in shade, whichever card it is.)
  float l = c.r * 0.5 + 0.52 * clamp(vHigh, 0.0, 1.0) + 0.14 * vSide * vIn.x + curl * 0.3;
  vec3 col = mix(uDeep, uShade, smoothstep(0.2, 0.27, l));
  col = mix(col, mix(uShade, uLit, 0.62), smoothstep(0.38, 0.45, l));
  col = mix(col, uLit, smoothstep(0.57, 0.65, l));
  // (Thin, the light comes through it.)
  col = mix(col, uSunCol, 0.4 * (1.0 - smoothstep(0.1, 0.45, c.g)));
  col = mix(col, uHaze, 0.55 * smoothstep(70.0, uFar, vLin));
  // (Fighting 48: it lifts her. Gold from below, as if the sun stood under it; its crown stays white.)
  if (vGold > 0.5) {
    // (Near by it pales: among them the page is a cloud's white, not a sandstorm.)
    float low = 1.0 - smoothstep(0.22, 0.66, vHigh + curl * 0.25), off = mix(0.2, 1.0, smoothstep(16.0, 46.0, vLin));
    col = mix(col, uGold, 0.8 * low * off);
    col = mix(col, uGold * 1.12, 0.22 * (1.0 - low) * off * (1.0 - smoothstep(0.1, 0.5, c.g)));
  }
  // (The page's own tooth.)
  col *= 1.0 + 0.045 * (tooth(floor(gl_FragCoord.xy * uTooth)) - 0.5);
  a *= 0.94;
  oColor = vec4(col * a, a);
}`;

const WHITE_FRAGMENT = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform vec4 uIn;         // how deep in one; how fast; its clock; -
uniform vec2 uAhead;      // where on the page it flies to
${TONES}
${LINEAR}
${GRAIN}
out vec4 oColor;
void main(){
  float far = farAt(vUv);
  // (What is near still shows: the missile, a wing.)
  vec2 q = (vUv * 2.0 - 1.0 - uAhead) * vec2(uCanvas.x / uCanvas.y, 1.0);
  float r = length(q), t = uIn.z;
  float soft = n2(q * 1.6 - uAhead * t + vec2(t * 0.5, t * 0.3)) * 0.6 + n2(q * 3.9 + vec2(4.0 - t * 0.9, t * 0.7)) * 0.4;
  float a = atan(q.y, q.x) / 6.2831853 * 32.0, lr = log(r + 0.05);
  float streak = uIn.y < 0.01 ? 0.0 : n2(vec2(a * 3.0, lr * 1.3 - t * 5.0)) * n2(vec2(a * 6.0, lr * 2.0 - t * 8.0 + 9.0));
  streak = smoothstep(0.3, 0.52, streak) * uIn.y * smoothstep(0.08, 0.5, r);
  float k = uIn.x * (1.0 - exp(-far * mix(0.09, 0.2, uIn.x)));
  k *= mix(0.72 + 0.4 * soft, 1.0, uIn.x * uIn.x);
  vec3 col = mix(mix(uShade, uLit, 0.55), uLit, smoothstep(0.3, 0.7, soft + 0.25 * vUv.y));
  // (Of the cloud's own light, and softer the less of it there is: by night hardly more than a breath.)
  streak *= mix(0.3, 1.0, smoothstep(0.4, 1.0, uLit.r));
  col = mix(col, min(uLit * 1.25, vec3(1.0)), streak * 0.75);
  k = clamp(max(k, streak * 0.55 * uIn.x) , 0.0, 0.96);
  if (k < 0.004) discard;
  oColor = vec4(col * k, k);
}`;

const SHADE_FRAGMENT = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tField;
uniform vec4 uField;      // how far the wind has carried it, how strong, where the sun throws them for each unit down (x)
uniform vec2 uThrow;
uniform sampler2D tMist;   // the mist's field: r how far the light's edge is, g what is explored (./mist.ts)
uniform vec2 uMistSize;
${LINEAR}
out vec4 oColor;
void main(){
  float z = farAt(vUv);
  if (z > 9e4) discard;
  vec2 ndc = vUv * 2.0 - 1.0;
#ifdef PERSP
  vec3 p = uEye + (uForward + uRight * ndc.x + uUp * ndc.y) * z;
#else
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y + uForward * z;
#endif
  vec2 at = p.xz - uThrow * max(24.0 - p.y, 0.0);
  float k = texture(tField, (at - uField.xy) / ${FIELD.toFixed(1)}).x;
  k = (0.6 * smoothstep(0.1, 0.36, k) + 0.4 * smoothstep(0.36, 0.66, k)) * uField.z;
#ifdef PERSP
  // (As far off as it looks: a narrow lens stands far back, see skyAway in ./shaders/composite.ts.)
  k *= 1.0 - smoothstep(160.0, 420.0, z * min(1.0, length(uUp) / 0.36));
#endif
  // (Look 09) On open land and water only: over whole cloud it lay as a dark patch, cut square where the sea's sheet ends.
  vec4 m = texture(tMist, clamp(p.xz * uMistSize.y, 0.0, 1.0));
  k *= max(1.0 - smoothstep(0.0, 2.5, (m.r * 255.0 - 128.0) / ${EDGE_SCALE.toFixed(1)}), smoothstep(0.1, 0.8, m.g));
  if (k < 0.004) discard;
  // (Laid on as a wash: what it falls on, times a blue.)
  oColor = vec4(mix(vec3(1.0), vec3(0.66, 0.74, 0.90), k), 1.0);
}`;

const LAY_FRAGMENT = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tHalf;
out vec4 oColor;
void main(){
  oColor = texture(tHalf, vUv);
  if (oColor.a < 0.003) discard;
}`;

export interface AirSky {
  /** 0 full day, 1 the middle of dawn or dusk; the light going, 1 gone; 0 day to 1 night. */
  warm: number;
  dim: number;
  night: number;
  /** 0 to 1: a storm shuts the sky: they are grey, and no shadows. */
  storm: number;
}
export interface AirView {
  eye: V3;
  persp: boolean;
  /** Half of what the page spans, in the world, from over a town. */
  half: number;
  w: number;
  h: number;
  seconds: number;
  dt: number;
}

export interface AirClouds {
  /** What it draws, to be drawn once ahead (./first-draws.ts): over the page from over a town and by the eye's lens, and the close ones into their half-size target. */
  ahead(): { name: string; scene: THREE.Scene; target: THREE.WebGLRenderTarget | null }[];
  /** Before the page is drawn: what there is of them now, and the close ones, at half size. */
  ready(renderer: THREE.WebGLRenderer, camera: THREE.Camera, v: AirView, sky: AirSky, told: AirTold): void;
  /** Over the page as it is. */
  lay(renderer: THREE.WebGLRenderer, camera: THREE.Camera): void;
  /** (Platform 37) The page's context came back: their shapes are drawn again. */
  restored(): void;
  /** (For tools) How deep in one the eye is, and how many cards were drawn. */
  now(): { inside: number; cards: number; body: V3 | null };
  dispose(): void;
}

export function createAirClouds(o: { page: Record<string, THREE.IUniform>; revz: boolean; screen: THREE.BufferGeometry; screenVertex: string }): AirClouds {
  const clouds = strewn(), hung = new Map<AirTold['heads'], Cloud[][]>();
  const shapes = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, stencilBuffer: false, colorSpace: THREE.NoColorSpace });
  let made = 0;
  /** Whether the shapes' shader is linked; null: not yet asked for. */
  let linked: boolean | null = null;

  // The field from above, for the shadows: each card a ragged oval along the wind.
  const N = 256, field = new Uint8Array(N * N);
  {
    const r = mulberry(87), wob = Array.from({ length: 24 }, () => [r() * 6.3, 2 + Math.floor(r() * 5), r()]);
    const sum = new Float32Array(N * N), per = N / FIELD;
    clouds.forEach((c, i) => c.cards.forEach((q, j) => {
      const cx = (c.x + q.x) * per, cz = (c.z + q.z) * per, a = q.w * per * 0.95, b = a * (c.body ? 0.66 : 0.36), m = wob[(i * 5 + j) % wob.length]!;
      for (let z = Math.floor(cz - a); z <= cz + a; z++) for (let x = Math.floor(cx - a); x <= cx + a; x++) {
        const dx = x + 0.5 - cx, dz = z + 0.5 - cz, u = (dx * WIND[0] + dz * WIND[1]) / a, v = (dz * WIND[0] - dx * WIND[1]) / b, d = Math.hypot(u, v) * (1 + 0.22 * Math.sin(Math.atan2(v, u) * m[1]! + m[0]!));
        if (d < 1) sum[(((z % N) + N) % N) * N + (((x % N) + N) % N)]! += (1 - d * d) * (c.body ? 0.5 : 0.62);
      }
    }));
    sum.forEach((v, i) => (field[i] = 255 * Math.min(1, v)));
  }
  const fieldTex = new THREE.DataTexture(field, N, N, THREE.RedFormat);
  fieldTex.wrapS = fieldTex.wrapT = THREE.RepeatWrapping;
  fieldTex.minFilter = fieldTex.magFilter = THREE.LinearFilter;
  fieldTex.unpackAlignment = 1;
  fieldTex.needsUpdate = true;

  // The noise the page's fragments read: 32 cells a side, eight texels each, smoothed between.
  const M = 256, grain = new Uint8Array(M * M);
  {
    const r = mulberry(411), at = Float32Array.from({ length: 32 * 32 }, () => r()), cell = (x: number, y: number): number => at[(y & 31) * 32 + (x & 31)]!;
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const i = x >> 3, j = y >> 3, a = smooth(0, 8, x & 7), b = smooth(0, 8, y & 7);
      const n = (cell(i, j) * (1 - a) + cell(i + 1, j) * a) * (1 - b) + (cell(i, j + 1) * (1 - a) + cell(i + 1, j + 1) * a) * b;
      grain[y * M + x] = 255 * (0.5 + (n - 0.5) * 0.88);
    }
  }
  const grainTex = new THREE.DataTexture(grain, M, M, THREE.RedFormat);
  grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
  grainTex.minFilter = grainTex.magFilter = THREE.LinearFilter;
  grainTex.needsUpdate = true;

  const v3 = (): { value: THREE.Vector3 } => ({ value: new THREE.Vector3() });
  const u = {
    tShapes: { value: shapes.texture }, tField: { value: fieldTex }, tGrain: { value: grainTex }, uTile: { value: 0 }, uCanvas: { value: new THREE.Vector2(1, 1) }, uFar: { value: FAR }, uSoft: { value: 5 }, uTooth: { value: 0.5 }, tHalf: { value: null as THREE.Texture | null },
    uLit: v3(), uShade: v3(), uDeep: v3(), uSunCol: v3(), uHaze: v3(), uGold: v3(), uSunTo: { value: new THREE.Vector3(Math.sin(SUN.az), 0, Math.cos(SUN.az)) },
    uIn: { value: new THREE.Vector4() }, uAhead: { value: new THREE.Vector2() }, uField: { value: new THREE.Vector4() },
    // (The sun stands higher for them than it is drawn: a shadow lies near its cloud.)
    uThrow: { value: new THREE.Vector2(-Math.sin(SUN.az), -Math.cos(SUN.az)).multiplyScalar(0.8) },
  };
  for (const n of ['uEye', 'uRight', 'uUp', 'uForward', 'uNear', 'uDepthRange', 'tDepth', 'tId', 'tMist', 'uMistSize']) (u as Record<string, THREE.IUniform>)[n] = o.page[n]!;
  const eyes: Record<string, number> = { PERSP: 1, ...(o.revz ? { REVZ: 1 } : {}) };
  const over: THREE.ShaderMaterialParameters = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const both = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters): THREE.RawShaderMaterial[] =>
    [{}, eyes].map((defines) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: u as Record<string, THREE.IUniform>, defines, ...more }));
  const cardMat = both(CARD_VERTEX, CARD_FRAGMENT, over), layMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: o.screenVertex, fragmentShader: LAY_FRAGMENT, uniforms: u as Record<string, THREE.IUniform>, ...over });
  // (At half size they keep how much of the page they cover.)
  const apart: THREE.ShaderMaterialParameters = { ...over, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const nearMat = both(CARD_VERTEX, CARD_FRAGMENT, apart)[1]!, whiteMat = both(o.screenVertex, WHITE_FRAGMENT, apart)[1]!;
  const half = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, stencilBuffer: false, colorSpace: THREE.NoColorSpace });
  u.tHalf.value = half.texture;
  const shadeMat = both(o.screenVertex, SHADE_FRAGMENT, { ...over, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
  const shapeMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: o.screenVertex, fragmentShader: SHAPE, uniforms: u as Record<string, THREE.IUniform>, depthTest: false, depthWrite: false });

  const hand = (): { g: THREE.InstancedBufferGeometry; fill(from: number, to: number): void } => {
    const g = new THREE.InstancedBufferGeometry(), data = new THREE.InstancedInterleavedBuffer(new Float32Array(ROOM * 8), 8);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    data.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAt', new THREE.InterleavedBufferAttribute(data, 4, 0));
    g.setAttribute('aHow', new THREE.InterleavedBufferAttribute(data, 4, 4));
    g.instanceCount = 0;
    return {
      g,
      fill(from, to) {
        const n = (g.instanceCount = to - from), into = data.array as Float32Array;
        for (let i = 0; i < n; i++) {
          const q = near[from + i]!;
          into.set([q.x, q.y, q.z, q.c.w * q.big, q.c.tall, q.c.tile, q.c.flip * (1 + q.c.up), Math.min(1, q.much) + (q.gold ? 2 : 0)], i * 8);
        }
        if (!n) return;
        data.clearUpdateRanges();
        data.addUpdateRange(0, n * 8);
        data.needsUpdate = true;
      },
    };
  };
  const near: { d: number; c: Card; x: number; y: number; z: number; much: number; gold: boolean; big: number }[] = [];
  const farther = hand(), nearer = hand();
  const still = (...of: THREE.Object3D[]): THREE.Scene => {
    const s = new THREE.Scene();
    s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false;
    return of.length ? s.add(...of) : s;
  };
  const mesh = (geometry: THREE.BufferGeometry, m: THREE.Material, turn: number): THREE.Mesh => {
    const q = new THREE.Mesh(geometry, m);
    q.frustumCulled = q.matrixAutoUpdate = false;
    q.renderOrder = turn;
    return q;
  };
  const shade = mesh(o.screen, shadeMat[0]!, 0), cards = mesh(farther.g, cardMat[0]!, 1), scene = still(shade, cards);
  const close = mesh(nearer.g, nearMat, 0), white = mesh(o.screen, whiteMat, 1), sceneHalf = still(close, white), laying = still(mesh(o.screen, layMat, 0)), shaping = still(mesh(o.screen, shapeMat, 0));

  /** Those hung on a missile's line: since when, and since when it goes (the next was hung, or its time is over). */
  const lone: { n: number; c: Cloud; since: number; goes: number }[] = [];
  const last = { eye: [0, 0, 0] as [number, number, number], v: [0, 0, 0] as [number, number, number], has: false };
  /** (Fighting 48) Those that lift her plane, each made once; and how far they have taken the place of the field's own with body. */
  const lifts = new Map<number, Cloud>();
  let lifting = 0;
  let times = 0, inside = 0, body: V3 | null = null;
  /** How much of the shadows the graphics level gives now (0 to 1). */
  let shading = 1;
  const wrap = (v: number): number => ((((v + FIELD / 2) % FIELD) + FIELD) % FIELD) - FIELD / 2;
  /** (Fighting 53) How far clouds make way for her at a helm now (0 to 1), and where she lay last. */
  let way = 0, her = { x: 0, y: 1, z: 0 };
  /** What is left of a card (or a cloud) so wide at a point: none on the line from the eye to her or close beside it, all of it well off. */
  const left = (x: number, y: number, z: number, r: number, eye: V3): number => {
    if (way <= 0) return 1;
    const dx = her.x - eye[0], dy = her.y - eye[1], dz = her.z - eye[2], l = Math.max(1, dx * dx + dy * dy + dz * dz);
    const t = Math.min(1, Math.max(0, ((x - eye[0]) * dx + (y - eye[1]) * dy + (z - eye[2]) * dz) / l));
    return 1 - way * (1 - smooth(r * 0.8 + 3, r * 0.8 + 11, Math.hypot(x - eye[0] - dx * t, y - eye[1] - dy * t, z - eye[2] - dz * t)));
  };
  const add = (c: Cloud, x: number, z: number, much: number, v: AirView, far: number, gold = false, big = 1): void => {
    if (much <= 0.02) return;
    const [ex, ey, ez] = v.eye, d = Math.hypot(x - ex, z - ez);
    if (v.persp && d > FAR + c.r) return;
    const m = v.persp ? much * (1 - smooth(FAR * 0.72, FAR, d)) : much * far;
    if (m <= 0.02) return;
    for (const q of c.cards) {
      const s = v.persp ? m * left(x + q.x * big, c.y + q.y * big, z + q.z * big, q.w * big, v.eye) : m;
      if (s > 0.02) near.push({ d: (x + q.x * big - ex) ** 2 + (c.y + q.y * big - ey) ** 2 + (z + q.z * big - ez) ** 2, c: q, x: x + q.x * big, y: c.y + q.y * big, z: z + q.z * big, much: s, gold, big });
    }
    if (!v.persp) return;
    if (!c.body) {
      // (A shred is a veil over the eye, and gone.)
      const a = ((ex - x) * WIND[0] + (ez - z) * WIND[1]) / (c.r * 0.95), b = ((ez - z) * WIND[0] - (ex - x) * WIND[1]) / (c.r * 0.5), h = (ey - c.y) / (c.r * 0.34);
      inside = Math.max(inside, 0.4 * m * (1 - way) * (1 - smooth(0.3, 1, Math.hypot(a, b, h))));
      return;
    }
    if (m > 0.7 && (!body || d < Math.hypot(body[0] - ex, body[2] - ez))) body = [x, c.y, z];
    // How deep in it the eye is.
    const a = ((ex - x) * WIND[0] + (ez - z) * WIND[1]) / (c.r * 0.86), b = ((ez - z) * WIND[0] - (ex - x) * WIND[1]) / (c.r * 0.6), h = (ey - c.y) / c.high;
    inside = Math.max(inside, m * (1 - way) * (1 - smooth(0.42, 1, Math.hypot(a, b, h))));
  };

  const tones = (s: AirSky): void => {
    const going = (c: V3): V3 => [c[0] * (1 - 0.64 * s.dim), c[1] * (1 - 0.66 * s.dim), c[2] * (1 - 0.42 * s.dim)];
    const slate = (c: V3): V3 => { const l = (c[0] + c[1] + c[2]) / 3; return mixed(c, [l * 0.52, l * 0.57, l * 0.66], s.storm); };
    // (The sky's own: shaders/day-sky.ts puffLit, puffShade, sunGlow, skyLow; by night the moon's blue.)
    const put = (to: THREE.Vector3, day: V3, warm: V3, night: V3): void => void to.set(...slate(mixed(going(mixed(day, warm, s.warm)), night, s.night)));
    put(u.uLit.value, [1, 0.99, 0.96], [1.08, 0.9, 0.68], [0.45, 0.42, 0.71]);
    put(u.uShade.value, [0.78, 0.86, 0.96], [0.98, 0.68, 0.66], [0.31, 0.28, 0.56]);
    put(u.uDeep.value, [0.62, 0.73, 0.89], [0.74, 0.5, 0.64], [0.21, 0.18, 0.43]);
    put(u.uSunCol.value, [1, 0.99, 0.93], [1.08, 0.82, 0.5], [0.4, 0.37, 0.66]);
    // (By night a lantern's own light, so it still shows.)
    put(u.uGold.value, [1, 0.83, 0.5], [1.06, 0.72, 0.36], [0.98, 0.68, 0.36]);
    put(u.uHaze.value, [0.86, 0.93, 0.97], [1, 0.83, 0.8], [0.27, 0.22, 0.46]);
  };

  return {
    ahead() {
      // (One card of no size: with none the card's program would not be made.)
      const one = hand().g;
      one.instanceCount = 1;
      return [
        { name: 'air', scene: still(mesh(o.screen, shadeMat[0]!, 0), mesh(one, cardMat[0]!, 1)), target: null },
        { name: 'air eye', scene: still(mesh(o.screen, shadeMat[1]!, 0), mesh(one, cardMat[1]!, 1), mesh(o.screen, layMat, 2)), target: null },
        { name: 'air close', scene: still(mesh(one, nearMat, 0), mesh(o.screen, whiteMat, 1)), target: half },
      ];
    },
    restored: () => void (made = 0),
    now: () => ({ inside, cards: farther.g.instanceCount + nearer.g.instanceCount, body }),
    ready(renderer, camera, v, sky, told) {
      times = 0;
      if (made < TILES) {
        // (One shape a frame, (Platform 36) once its shader is linked: the start stood half a second waiting for it here.)
        if (linked === null) {
          linked = false;
          const done = (): void => void (linked = true);
          const bound = renderer.getRenderTarget();
          renderer.setRenderTarget(shapes);
          renderer.compileAsync(shaping, camera).then(done, done);
          renderer.setRenderTarget(bound);
        }
        if (!linked) return;
        const was = renderer.getRenderTarget(), auto = renderer.autoClear;
        renderer.autoClear = false;
        u.uTile.value = made;
        shapes.viewport.set((made % 4) * 256, Math.floor(made / 4) * 256, 256, 256);
        renderer.setRenderTarget(shapes);
        renderer.render(shaping, camera);
        renderer.setRenderTarget(was);
        renderer.autoClear = auto;
        made++;
        return;
      }
      const F = o.page.uForward!.value as THREE.Vector3;
      const slow = told.calm ? 0.3 : 1, dx = v.seconds * DRIFT[0] * slow, dz = v.seconds * DRIFT[1] * slow, [ex, , ez] = v.eye;
      // From over a town they are drawn at the page's edge only, and only from far out.
      const far = v.persp ? 1 : smooth(34, 60, v.half) * (1 - smooth(110, 170, v.half));
      const at = v.persp ? seenNow() : null;
      if (at) {
        // (From one to another it goes over in a moment, so none jumps.)
        const k = way > 0 ? 1 - Math.exp(-5 * v.dt) : 1;
        her = { x: her.x + (at.x - her.x) * k, y: her.y + ((at.y ?? 1) - her.y) * k, z: her.z + (at.z - her.z) * k };
      }
      way = Math.min(1, Math.max(0, way + (at ? 1 : -1) * v.dt * 1.6));
      near.length = 0;
      inside = 0;
      body = null;
      if (v.persp || far > 0) clouds.forEach((c, i) => {
        if ((detail() ? detail()!.airClouds === 2 : told.few) && i % 2) return;
        // (Slowly growing, slowly thinning, never all gone.)
        const much = (0.72 + 0.28 * Math.sin((v.seconds / c.slow + c.born) * Math.PI * 2)) * (c.body ? 1 - lifting : 1);
        add(c, ex + wrap(c.x + dx - ex), ez + wrap(c.z + dz - ez), much, v, far);
      });
      const helps = v.persp ? helpsNow() : null;
      lifting = Math.min(1, Math.max(0, lifting + (helps ? 1 : -1) * v.dt * 1.4));
      if (!helps) {
        if (lifting <= 0) lifts.clear();
      } else for (const l of helps) {
        let c = lifts.get(l.n);
        if (!c) lifts.set(l.n, (c = cloudOf(mulberry(l.n * 613 + 11), l.x, l.y, l.z, true, HELP.size)));
        add(c, l.x, l.z, l.much * (1 - smooth(FAR * 0.5, FAR * 0.66, Math.hypot(l.x - ex, l.z - ez))), v, 1, true, 1 + 0.45 * l.swell);
      }
      const one = hungCloud();
      if (one && one.n !== lone[lone.length - 1]?.n) {
        for (const l of lone) l.goes = Math.min(l.goes, v.seconds);
        const r = mulberry(one.n * 977 + 5);
        lone.push({ n: one.n, c: cloudOf(r, one.x, one.y, one.z, true, 18 + 2 * r()), since: v.seconds, goes: v.seconds + HUNG.stays });
      }
      // (The last is kept, gone or not: it says which was hung last.)
      while (lone.length > 1 && v.seconds > lone[0]!.goes + HUNG.goes) lone.shift();
      if (v.persp) for (const l of lone) add(l.c, l.c.x, l.c.z, smooth(0, HUNG.comes, v.seconds - l.since) * (1 - smooth(0, HUNG.goes, v.seconds - l.goes)), v, 1);
      if (v.persp) {
        let own = hung.get(told.heads);
        if (!own) {
          hung.clear();
          hung.set(told.heads, (own = told.heads.map((h, i) => {
            const r = mulberry(i * 271 + 9);
            return Array.from({ length: 4 }, () => cloudOf(r, 0, h.y + (r() - 0.5) * Math.min(12, h.r * 0.5), 0, false)).map((c, k) => ({ ...c, born: k / 4 + r() * 0.1, x: (r() * 2 - 1) * h.r * 0.75 }));
          })));
        }
        told.heads.forEach((h, i) => {
          if (Math.hypot(h.x - ex, h.z - ez) > FAR + h.r * 2) return;
          // Each comes out of nothing on the wind's side, passes the head, before it or behind it, and is gone past it.
          own![i]!.forEach((c, k) => {
            if ((detail() ? detail()!.airClouds === 2 : told.few) && k % 2) return;
            const span = h.r * 3.4, t = (((v.seconds * LONG * slow) / span + c.born) % 1), a = (t - 0.5) * span;
            add(c, h.x + WIND[0] * a - WIND[1] * c.x, h.z + WIND[1] * a + WIND[0] * c.x, 0.95 * Math.sin(Math.PI * t) ** 0.7, v, 1);
          });
        });
      }
      if (v.persp) {
        // (None behind the eye.)
        let kept = 0;
        for (const q of near) if ((q.x - ex) * F.x + (q.y - v.eye[1]) * F.y + (q.z - ez) * F.z > -q.c.w * q.big) near[kept++] = q;
        near.length = kept;
      }
      near.sort((a, b) => b.d - a.d);
      const from = Math.max(0, near.length - ROOM);
      let split = near.length;
      if (v.persp) {
        // (Worth it only where they cover more than the page between them.)
        let cover = 0;
        while (split > from && near[split - 1]!.d < CLOSE.half ** 2) {
          const q = near[--split]!;
          cover += Math.min(1, (q.c.w ** 2 * q.c.tall) / Math.max(1, q.d));
        }
        if (cover < 1 && inside <= 0.01) split = near.length;
      }
      farther.fill(from, split);
      nearer.fill(split, near.length);
      // How fast the eye goes, and to where on the page.
      const dt = Math.max(1e-3, v.dt), moved = last.has ? [0, 1, 2].map((k) => (v.eye[k]! - last.eye[k]!) / dt) : [0, 0, 0], jump = Math.hypot(...(moved as [number, number, number])) > 300;
      for (let k = 0; k < 3; k++) {
        last.v[k] = jump ? 0 : last.v[k]! + (moved[k]! - last.v[k]!) * Math.min(1, dt * 8);
        last.eye[k] = v.eye[k]!;
      }
      last.has = true;
      const speed = Math.hypot(...last.v), fast = told.calm ? 0 : smooth(8, 45, speed), page = o.page, f = F, R = page.uRight!.value as THREE.Vector3, U = page.uUp!.value as THREE.Vector3;
      const along = last.v[0] * f.x + last.v[1] * f.y + last.v[2] * f.z, to = (a: THREE.Vector3): number => (along > 1 ? Math.max(-1.5, Math.min(1.5, (last.v[0] * a.x + last.v[1] * a.y + last.v[2] * a.z) / along / a.lengthSq())) : 0);
      u.uAhead.value.set(to(R), to(U));
      u.uIn.value.set(inside * (told.calm ? 0.6 : 1), fast, v.seconds % 1000, 0);
      u.uCanvas.value.set(v.w, v.h);
      tones(sky);
      // (Faint, fainter by night, none under a shut sky, none on the map.)
      const k = (v.persp ? 0.62 * (1 - smooth(0.35, 0.7, inside)) : 0.62 * (1 - smooth(120, 230, v.half))) * (1 - 0.65 * sky.night) * (1 - 0.35 * sky.dim) * (1 - sky.storm);
      // (Platform 36) Or where the graphics level has none; they go and come over a second or so.
      shading += Math.sign((detail()?.cloudShade === false ? 0 : 1) - shading) * Math.min(1, dt);
      shading = Math.min(1, Math.max(0, shading));
      u.uField.value.set(dx, dz, k * shading, 0);
      const i = v.persp ? 1 : 0;
      shade.material = shadeMat[i]!;
      cards.material = cardMat[i]!;
      shade.visible = k * shading > 0.02;
      cards.visible = farther.g.instanceCount > 0;
      close.visible = nearer.g.instanceCount > 0;
      white.visible = inside > 0.01;
      times = told.again ?? 1;
      if (!(close.visible || white.visible)) return;
      const w = Math.ceil(v.w / 2), h = Math.ceil(v.h / 2), was = renderer.getRenderTarget(), auto = renderer.autoClear;
      if (half.width !== w || half.height !== h) half.setSize(w, h);
      renderer.autoClear = false;
      u.uCanvas.value.set(w, h);
      u.uTooth.value = 1;
      renderer.setRenderTarget(half);
      for (let k = 0; k < times; k++) {
        renderer.clear(true, false, false);
        renderer.render(sceneHalf, camera);
      }
      renderer.setRenderTarget(was);
      renderer.autoClear = auto;
      u.uCanvas.value.set(v.w, v.h);
      u.uTooth.value = 0.5;
    },
    lay(renderer, camera) {
      for (let k = 0; k < times; k++) {
        if (shade.visible || cards.visible) renderer.render(scene, camera);
        if (close.visible || white.visible) renderer.render(laying, camera);
      }
    },
    dispose() {
      shapes.dispose();
      fieldTex.dispose();
      grainTex.dispose();
      half.dispose();
      farther.g.dispose();
      nearer.g.dispose();
      layMat.dispose();
      nearMat.dispose();
      whiteMat.dispose();
      shapeMat.dispose();
      for (const m of [...cardMat, ...shadeMat]) m.dispose();
    },
  };
}
