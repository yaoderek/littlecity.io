// The one world's map on screen (./worldmap.ts paints the land): one pass over the finished page. Where each
// pixel's ray meets the sea's level the land is read, and over it lies the same mist as the 3D view's (its
// field, its grey, its mottle on the ground, the lamplight at its edge, seen land faintly through it), so the
// map is the world seen from straight above. Past the world's edge it is mist as deep as it gets: the map
// has no edge, frame or margin. Its opacity is the change between the 3D view and the map (sea/plan.ts
// flatFade, timed); once it covers everything the world is not drawn.

import * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import { MIST_GLSL } from './mist';
import { screenVertex } from './shaders/composite';
import { NOISE } from './shaders/surface';
import { chartPainter, chartWorld, COAST_AT, dirtyRect, MAP_SCALE, type ChartWorld, type WorldMapInput } from './worldmap';

const fragment = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D tMap;
uniform float uSize;      // the world, columns a side
uniform vec3 uEye;
uniform vec3 uRight;      // camera right × half width
uniform vec3 uUp;         // camera up × half height
uniform vec3 uForward;
uniform float uAlpha;
uniform vec3 uInk;
// The page's grade (the composite's): the land is graded as the 3D world's lit faces are.
uniform vec3 uTint;
uniform vec3 uLift;
uniform float uSat;
uniform float uChroma;
uniform float uContrast;
uniform float uGlow;
uniform float uCss;       // CSS pixels a world unit
uniform float uPaperAmt;
${MIST_GLSL}
uniform vec3 uMistCol;
uniform vec3 uLampCol;
${NOISE}
const vec3 LUM = vec3(0.299, 0.587, 0.114);
vec3 grade(vec3 c){
  vec3 g = mix(vec3(dot(c, LUM)), c, uChroma);
  g *= pow(max(dot(g, LUM), 1e-3), uContrast - 1.0);
  g *= uTint;
  return mix(vec3(dot(g, LUM)), g, uSat) + uLift;
}
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 p3 = uEye + uRight * ndc.x + uUp * ndc.y;
  vec3 hit = p3 + uForward * ((${SEA_Y.toFixed(4)} - p3.y) / min(uForward.y, -1e-4));
  vec2 p = hit.xz;
  float px = 1.0 / max(uCss, 1e-3);   // columns a CSS pixel
  vec4 tm = texture(tMap, clamp(p / uSize, 0.0, 1.0));
  vec3 raw = tm.rgb;
  // The coast, inked as the 3D land's outline is: one even line about a pixel and a half wide at any zoom,
  // along the smoothed land's edge (alpha), wavering a little as a pen does.
  {
    float wob = (n2(p * 1.3 + 5.0) - 0.5) * 0.05 + (n2(p * 4.1) - 0.5) * 0.02;
    float cd = abs(tm.a - ${COAST_AT.toFixed(2)} - wob) / max(fwidth(tm.a), 1e-4);
    raw = mix(raw, uInk, (1.0 - smoothstep(0.45, 1.25, cd)) * 0.9);
  }
  // By night the land under the light stays readable: graded as the page is, but kept nearer its own colours.
  vec3 land = mix(grade(raw), raw * vec3(0.66, 0.7, 0.86), 0.6 * clamp(uGlow, 0.0, 1.0));

  // The mist, as the 3D view lays it (shaders/composite.ts, LIGHT_MIST): what no light reaches under one still
  // grey, seen land faintly through it, the lamplight warm where the light ends; past the edge, all mist.
  vec4 m = mistAt(p);
  float lit = m.r, seen = m.g;
  vec2 inner = min(p, uMistSize.x - p);
  seen *= smoothstep(0.5, 2.5, min(inner.x, inner.y));
  float night = clamp(uGlow, 0.0, 1.0);
  vec3 mc0 = uMistCol * uTint + uLift;
  float ml = dot(mc0, LUM);
  float dusk = smoothstep(0.015, 0.06, mc0.r - mc0.b) * (1.0 - night);
  vec3 mc = mix(mc0, vec3(ml * 1.04) * vec3(0.985, 0.99, 1.02) + (mc0 - vec3(ml)) * 0.15, dusk);
  mc = mix(mc, vec3(ml * 0.52) * vec3(0.95, 0.97, 1.05), night);
  float mott = n2(p * 0.045) * 0.55 + n2(p * 0.013 + 7.0) * 0.45;
  float fine = (n2(p * 0.19 + 3.0) - 0.5) * (1.0 - smoothstep(0.04, 0.12, px * 0.19));
  mc *= 1.0 + 0.14 * (mott - 0.5) + 0.05 * fine;
  // Seen: the land's tones as graphite on the grey, faint (sea darker, land lighter, the coast a pencil line).
  float rel = smoothstep(0.1, 0.85, dot(land, LUM) / max(ml * 1.02, 1e-3));
  vec3 pencil = mc * mix(mix(0.8, 0.96, night), mix(1.04, 1.12, night), rel);
  vec3 under = mix(mc, pencil, seen);
  float fogged = 1.0 - lit;
  float rim = (1.0 - smoothstep(0.2, 2.6, gMistEdge)) * step(0.0, gMistEdge);
  vec3 lampDay = mix(mc, uLampCol * uTint + uLift, 0.5);
  vec3 lampNight = uLampCol * vec3(0.8, 0.74, 0.62);
  under = mix(under, mix(lampDay, lampNight, night), rim * rim * mix(0.22, 0.5, night));
  vec3 col = mix(land, under, fogged);
  // The edge of the light is the mist's own edge, no line: a wash's lip just past the border.
  float lip = smoothstep(0.15, 0.55, gMistEdge) * (1.0 - smoothstep(0.7, 1.8, gMistEdge));
  col = mix(col, col * mix(0.93, 0.86, night), lip * fogged);

  // The paper's tooth (as the page has it), its mottle on the ground in the mist so it slides with the map.
  vec2 fc = gl_FragCoord.xy;
  float speck = h1(floor(fc)) - 0.5;
  float mo = mix((n2(fc * 0.011) - 0.5) + 0.6 * (n2(fc * 0.032 + 5.0) - 0.5), (n2(p / px * 0.011) - 0.5) + 0.6 * (n2(p / px * 0.032 + 5.0) - 0.5), fogged);
  col += uPaperAmt * (speck * 0.05 + mo * 0.05) * mix(0.5, 1.0, fogged) * (0.4 + 0.6 * dot(uTint, vec3(0.3333)));
  oColor = vec4(col, uAlpha);
}
`;

/** The page's uniforms the map shares (the same objects, so it is graded and misted as the page is). */
export type MapShared = Record<
  'tMist' | 'tMistOld' | 'uMistSize' | 'uMistReveal' | 'uMistTime' | 'uMistCol' | 'uLampCol' | 'uTint' | 'uLift' | 'uSat' | 'uChroma' | 'uContrast' | 'uGlow' | 'uCss' | 'uInk' | 'uPaperAmt',
  THREE.IUniform
>;

export interface WorldMapPass {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly uniforms: Record<string, THREE.IUniform>;
  /**
   * The land or what stands on it changed: painted again where it changed (all of it the first time); the
   * old picture shows until it is done.
   */
  begin(input: WorldMapInput): void;
  /** Paints a few more rows (about 2 ms); true while there is more to do. */
  step(rows?: number): boolean;
  /** A map exists to show (finishes the one under way at once if there is none yet). */
  ready(): void;
  dispose(): void;
}

/** Rows of the map painted a frame: about 2 ms on a laptop; the whole map (2048 rows) in about two seconds. */
const ROWS_A_FRAME = 16;

export function createWorldMapPass(shared: MapShared): WorldMapPass {
  let tex: THREE.DataTexture | null = null;
  let world: ChartWorld | null = null;
  let job: { painter: ReturnType<typeof chartPainter>; size: number; full: boolean; input: WorldMapInput } | null = null;
  /** What the picture last finished shows. */
  let done: WorldMapInput | null = null;
  let buffer: Uint8ClampedArray | null = null;
  const uniforms: Record<string, THREE.IUniform> = {
    ...shared,
    tMap: { value: null },
    uSize: { value: 1 },
    uEye: { value: new THREE.Vector3() },
    uRight: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3() },
    uForward: { value: new THREE.Vector3(0, -1, 0) },
    uAlpha: { value: 0 },
  };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: screenVertex,
    fragmentShader: fragment,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene().add(mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** Uploads what was painted: all of it, or (a change) only its rows' spans. */
  const upload = (px: Uint8ClampedArray, size: number, rect: [number, number, number, number] | null): void => {
    const w = size * MAP_SCALE;
    if (!tex || tex.image.width !== w) {
      tex?.dispose();
      tex = new THREE.DataTexture(new Uint8Array(px.buffer, px.byteOffset, px.byteLength), w, w, THREE.RGBAFormat, THREE.UnsignedByteType);
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = 4;
      rect = null;
    }
    tex.clearUpdateRanges();
    if (rect) {
      const S = MAP_SCALE;
      for (let y = rect[1] * S; y < rect[3] * S; y++) tex.addUpdateRange((y * w + rect[0] * S) * 4, (rect[2] - rect[0]) * S * 4);
    }
    tex.needsUpdate = true;
    uniforms.tMap!.value = tex;
    uniforms.uSize!.value = size;
  };
  const step = (rows = ROWS_A_FRAME): boolean => {
    if (!job) return false;
    if (!job.painter.step(rows)) return true;
    upload(job.painter.out, job.size, job.full ? null : job.painter.rect);
    done = job.input;
    job = null;
    return false;
  };
  return {
    scene,
    camera,
    uniforms,
    begin(input) {
      // Painted again from what was last finished: only where anything differs since (all of it the first
      // time, or when the world's size changed).
      const rect = done && buffer && done.size === input.size ? dirtyRect(done, input) : null;
      world = chartWorld(input, world);
      if (done && buffer && done.size === input.size && !rect) {
        job = null;
        return;
      }
      const W = input.size * MAP_SCALE;
      if (!buffer || buffer.length !== W * W * 4) buffer = new Uint8ClampedArray(W * W * 4);
      job = { painter: chartPainter(world, buffer, rect ?? undefined), size: input.size, full: !rect, input };
    },
    step,
    ready() {
      if (!tex) while (step(1 << 20));
    },
    dispose() {
      tex?.dispose();
      material.dispose();
      g.dispose();
    },
  };
}
