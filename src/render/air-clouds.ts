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
import type { AirTold } from './air';
import { SUN } from './sky-clouds';

/** The field (columns a side), how far off a cloud is last seen, the most cards at a time. */
const FIELD = 512, FAR = 250, ROOM = 320, TILES = 8;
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

function cloudOf(r: () => number, x: number, y: number, z: number, body: boolean): Cloud {
  const size = body ? 17 + 10 * r() : 8 + 11 * r(), n = body ? 9 + Math.floor(r() * 4) : 3 + Math.floor(r() * 3), cards: Card[] = [];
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
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uNear;
uniform float uDepthRange;
uniform sampler2D tDepth;
uniform sampler2D tId;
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
uniform vec3 uHaze;`;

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
  vMuch = aHow.w;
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
flat in float vSide;
flat in float vShred;
in float vHigh;
in vec3 vGrain;
in float vLin;
in vec2 vPage;
uniform sampler2D tShapes;
uniform vec2 uCanvas;
uniform float uFar;
uniform float uSoft;
${TONES}
${LINEAR}
${NOISE}
out vec4 oColor;
void main(){
#ifdef PERSP
  // (Before the eye itself there is the white instead.)
  if (vLin < 3.0) discard;
#endif
  vec4 c = texture(tShapes, vTile);
  if (c.a < 0.004) discard;
  // (Near by, small round heads and torn edges the shapes are too coarse to hold; far off they are left out.)
  float fine = smoothstep(9.0, 20.0, vLin) * (1.0 - smoothstep(60.0, 150.0, vLin));
  float curl = fine > 0.0 ? (n1(vGrain) * 0.62 + n1(vGrain * 2.7 + 5.0) * 0.38 - 0.5) * fine : 0.0;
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
  float room = farAt(gl_FragCoord.xy / uCanvas) - vLin;
  a *= smoothstep(0.0, uSoft, room);
#ifdef PERSP
  a *= smoothstep(3.0, 11.0, vLin);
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
  // (The page's own tooth.)
  col *= 1.0 + 0.045 * (h1(vec3(floor(gl_FragCoord.xy * 0.5), 1.0)) - 0.5);
  a *= 0.94;
  oColor = vec4(col * a, a);
}`;

const WHITE_FRAGMENT = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform vec4 uIn;         // how deep in one; how fast; its clock; -
uniform vec2 uAhead;      // where on the page it flies to
uniform vec2 uCanvas;
${TONES}
${LINEAR}
${NOISE}
out vec4 oColor;
void main(){
  float far = farAt(vUv);
  // (What is near still shows: the missile, a wing.)
  vec2 q = (vUv * 2.0 - 1.0 - uAhead) * vec2(uCanvas.x / uCanvas.y, 1.0);
  float r = length(q), t = uIn.z;
  float soft = n1(vec3(q * 1.6 - uAhead * t, t * 0.9)) * 0.6 + n1(vec3(q * 3.9, t * 1.7 + 4.0)) * 0.4;
  float a = atan(q.y, q.x), lr = log(r + 0.05);
  float streak = uIn.y < 0.01 ? 0.0 : n1(vec3(cos(a) * 13.0, sin(a) * 13.0, lr * 1.3 - t * 5.0)) * n1(vec3(cos(a) * 31.0, sin(a) * 31.0, lr * 2.0 - t * 8.0));
  streak = smoothstep(0.3, 0.52, streak) * uIn.y * smoothstep(0.08, 0.5, r);
  float k = uIn.x * (1.0 - exp(-far * mix(0.09, 0.2, uIn.x)));
  k *= mix(0.72 + 0.4 * soft, 1.0, uIn.x * uIn.x);
  vec3 col = mix(mix(uShade, uLit, 0.55), uLit, smoothstep(0.3, 0.7, soft + 0.25 * vUv.y));
  col = mix(col, vec3(1.0) * max(max(uLit.r, uLit.g), uLit.b), streak * 0.75);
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
  k *= 1.0 - smoothstep(160.0, 420.0, z);
#endif
  if (k < 0.004) discard;
  // (Laid on as a wash: what it falls on, times a blue.)
  oColor = vec4(mix(vec3(1.0), vec3(0.66, 0.74, 0.90), k), 1.0);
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
  /** Its shaders, built ahead. */
  ahead(eye: boolean): THREE.Scene;
  /** Draws them over the page as it is. */
  draw(renderer: THREE.WebGLRenderer, camera: THREE.Camera, v: AirView, sky: AirSky, told: AirTold): void;
  /** (For tools) How deep in one the eye is, and how many cards were drawn. */
  now(): { inside: number; cards: number; body: V3 | null };
  dispose(): void;
}

export function createAirClouds(o: { page: Record<string, THREE.IUniform>; revz: boolean; screen: THREE.BufferGeometry; screenVertex: string }): AirClouds {
  const clouds = strewn(), hung = new Map<AirTold['heads'], Cloud[][]>();
  const shapes = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, stencilBuffer: false, colorSpace: THREE.NoColorSpace });
  let made = 0;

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

  const v3 = (): { value: THREE.Vector3 } => ({ value: new THREE.Vector3() });
  const u = {
    tShapes: { value: shapes.texture }, tField: { value: fieldTex }, uTile: { value: 0 }, uCanvas: { value: new THREE.Vector2(1, 1) }, uFar: { value: FAR }, uSoft: { value: 5 },
    uLit: v3(), uShade: v3(), uDeep: v3(), uSunCol: v3(), uHaze: v3(), uSunTo: { value: new THREE.Vector3(Math.sin(SUN.az), 0, Math.cos(SUN.az)) },
    uIn: { value: new THREE.Vector4() }, uAhead: { value: new THREE.Vector2() }, uField: { value: new THREE.Vector4() },
    // (The sun stands higher for them than it is drawn: a shadow lies near its cloud.)
    uThrow: { value: new THREE.Vector2(-Math.sin(SUN.az), -Math.cos(SUN.az)).multiplyScalar(0.8) },
  };
  for (const n of ['uEye', 'uRight', 'uUp', 'uForward', 'uNear', 'uDepthRange', 'tDepth', 'tId']) (u as Record<string, THREE.IUniform>)[n] = o.page[n]!;
  const eyes: Record<string, number> = { PERSP: 1, ...(o.revz ? { REVZ: 1 } : {}) };
  const over: THREE.ShaderMaterialParameters = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const both = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters): THREE.RawShaderMaterial[] =>
    [{}, eyes].map((defines) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: u as Record<string, THREE.IUniform>, defines, ...more }));
  const cardMat = both(CARD_VERTEX, CARD_FRAGMENT, over), whiteMat = both(o.screenVertex, WHITE_FRAGMENT, over);
  const shadeMat = both(o.screenVertex, SHADE_FRAGMENT, { ...over, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
  const shapeMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: o.screenVertex, fragmentShader: SHAPE, uniforms: u as Record<string, THREE.IUniform>, depthTest: false, depthWrite: false });

  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  const data = new THREE.InstancedInterleavedBuffer(new Float32Array(ROOM * 8), 8);
  data.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aAt', new THREE.InterleavedBufferAttribute(data, 4, 0));
  g.setAttribute('aHow', new THREE.InterleavedBufferAttribute(data, 4, 4));
  g.instanceCount = 0;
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
  const shade = mesh(o.screen, shadeMat[0]!, 0), cards = mesh(g, cardMat[0]!, 1), white = mesh(o.screen, whiteMat[0]!, 2), scene = still(shade, cards, white), shaping = still(mesh(o.screen, shapeMat, 0));

  const near: { d: number; c: Card; x: number; y: number; z: number; much: number }[] = [];
  const last = { eye: [0, 0, 0] as [number, number, number], v: [0, 0, 0] as [number, number, number], has: false };
  let inside = 0, body: V3 | null = null;
  const wrap = (v: number): number => ((((v + FIELD / 2) % FIELD) + FIELD) % FIELD) - FIELD / 2;
  const add = (c: Cloud, x: number, z: number, much: number, v: AirView, far: number): void => {
    if (much <= 0.02) return;
    const [ex, ey, ez] = v.eye, d = Math.hypot(x - ex, z - ez);
    if (v.persp && d > FAR + c.r) return;
    const m = v.persp ? much * (1 - smooth(FAR * 0.72, FAR, d)) : much * far;
    if (m <= 0.02) return;
    for (const q of c.cards) near.push({ d: (x + q.x - ex) ** 2 + (c.y + q.y - ey) ** 2 + (z + q.z - ez) ** 2, c: q, x: x + q.x, y: c.y + q.y, z: z + q.z, much: m });
    if (!v.persp) return;
    if (!c.body) {
      // (A shred is a veil over the eye, and gone.)
      const a = ((ex - x) * WIND[0] + (ez - z) * WIND[1]) / (c.r * 0.95), b = ((ez - z) * WIND[0] - (ex - x) * WIND[1]) / (c.r * 0.5), h = (ey - c.y) / (c.r * 0.34);
      inside = Math.max(inside, 0.4 * m * (1 - smooth(0.3, 1, Math.hypot(a, b, h))));
      return;
    }
    if (m > 0.7 && (!body || d < Math.hypot(body[0] - ex, body[2] - ez))) body = [x, c.y, z];
    // How deep in it the eye is.
    const a = ((ex - x) * WIND[0] + (ez - z) * WIND[1]) / (c.r * 0.86), b = ((ez - z) * WIND[0] - (ex - x) * WIND[1]) / (c.r * 0.6), h = (ey - c.y) / c.high;
    inside = Math.max(inside, m * (1 - smooth(0.42, 1, Math.hypot(a, b, h))));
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
    put(u.uHaze.value, [0.86, 0.93, 0.97], [1, 0.83, 0.8], [0.27, 0.22, 0.46]);
  };

  return {
    ahead: (eye) => still(mesh(o.screen, shadeMat[eye ? 1 : 0]!, 0), mesh(g, cardMat[eye ? 1 : 0]!, 1), mesh(o.screen, whiteMat[eye ? 1 : 0]!, 2)),
    now: () => ({ inside, cards: g.instanceCount, body }),
    draw(renderer, camera, v, sky, told) {
      if (made < TILES) {
        // (One shape a frame.)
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
      const slow = told.calm ? 0.3 : 1, dx = v.seconds * DRIFT[0] * slow, dz = v.seconds * DRIFT[1] * slow, [ex, , ez] = v.eye;
      // From over a town they are drawn at the page's edge only, and only from far out.
      const far = v.persp ? 1 : smooth(34, 60, v.half) * (1 - smooth(110, 170, v.half));
      near.length = 0;
      inside = 0;
      body = null;
      if (v.persp || far > 0) clouds.forEach((c, i) => {
        if (told.few && i % 2) return;
        // (Slowly growing, slowly thinning, never all gone.)
        const much = 0.72 + 0.28 * Math.sin((v.seconds / c.slow + c.born) * Math.PI * 2);
        add(c, ex + wrap(c.x + dx - ex), ez + wrap(c.z + dz - ez), much, v, far);
      });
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
            if (told.few && k % 2) return;
            const span = h.r * 3.4, t = (((v.seconds * LONG * slow) / span + c.born) % 1), a = (t - 0.5) * span;
            add(c, h.x + WIND[0] * a - WIND[1] * c.x, h.z + WIND[1] * a + WIND[0] * c.x, 0.95 * Math.sin(Math.PI * t) ** 0.7, v, 1);
          });
        });
      }
      near.sort((a, b) => b.d - a.d);
      const n = Math.min(ROOM, near.length), from = near.length - n, into = data.array as Float32Array;
      for (let i = 0; i < n; i++) {
        const q = near[from + i]!;
        into.set([q.x, q.y, q.z, q.c.w, q.c.tall, q.c.tile, q.c.flip * (1 + q.c.up), q.much], i * 8);
      }
      g.instanceCount = n;
      if (n) {
        data.clearUpdateRanges();
        data.addUpdateRange(0, n * 8);
        data.needsUpdate = true;
      }
      // How fast the eye goes, and to where on the page.
      const dt = Math.max(1e-3, v.dt), moved = last.has ? [0, 1, 2].map((k) => (v.eye[k]! - last.eye[k]!) / dt) : [0, 0, 0], jump = Math.hypot(...(moved as [number, number, number])) > 300;
      for (let k = 0; k < 3; k++) {
        last.v[k] = jump ? 0 : last.v[k]! + (moved[k]! - last.v[k]!) * Math.min(1, dt * 8);
        last.eye[k] = v.eye[k]!;
      }
      last.has = true;
      const speed = Math.hypot(...last.v), fast = told.calm ? 0 : smooth(8, 45, speed), page = o.page, f = page.uForward!.value as THREE.Vector3, R = page.uRight!.value as THREE.Vector3, U = page.uUp!.value as THREE.Vector3;
      const along = last.v[0] * f.x + last.v[1] * f.y + last.v[2] * f.z, to = (a: THREE.Vector3): number => (along > 1 ? Math.max(-1.5, Math.min(1.5, (last.v[0] * a.x + last.v[1] * a.y + last.v[2] * a.z) / along / a.lengthSq())) : 0);
      u.uAhead.value.set(to(R), to(U));
      u.uIn.value.set(inside * (told.calm ? 0.6 : 1), fast, v.seconds % 1000, 0);
      u.uCanvas.value.set(v.w, v.h);
      tones(sky);
      // (Faint, fainter by night, none under a shut sky, none on the map.)
      const k = (v.persp ? 0.62 * (1 - smooth(0.35, 0.7, inside)) : 0.62 * (1 - smooth(120, 230, v.half))) * (1 - 0.65 * sky.night) * (1 - 0.35 * sky.dim) * (1 - sky.storm);
      u.uField.value.set(dx, dz, k, 0);
      const i = v.persp ? 1 : 0;
      shade.material = shadeMat[i]!;
      cards.material = cardMat[i]!;
      white.material = whiteMat[i]!;
      shade.visible = k > 0.02;
      cards.visible = n > 0;
      white.visible = inside > 0.01;
      if (shade.visible || cards.visible || white.visible) renderer.render(scene, camera);
    },
    dispose() {
      shapes.dispose();
      fieldTex.dispose();
      g.dispose();
      shapeMat.dispose();
      for (const m of [...cardMat, ...whiteMat, ...shadeMat]) m.dispose();
    },
  };
}
