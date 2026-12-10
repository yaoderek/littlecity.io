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
import { chartPainter, MAP_SCALE, MAX_MARKS, type ChartMark, type WorldMapInput } from './worldmap';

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
uniform vec4 uMarks[${MAX_MARKS}];  // x, z (columns), kind (0 home, 1 a great light, 2 the goal, 3 a find, 4 a town's smoke), 1 if used
${NOISE}
const vec3 LUM = vec3(0.299, 0.587, 0.114);
vec3 grade(vec3 c){
  vec3 g = mix(vec3(dot(c, LUM)), c, uChroma);
  g *= pow(max(dot(g, LUM), 1e-3), uContrast - 1.0);
  g *= uTint;
  return mix(vec3(dot(g, LUM)), g, uSat) + uLift;
}
// A line d pixels from its middle, w pixels wide: 0 to 1.
float ink(float d, float w){ return 1.0 - smoothstep(0.5 * w, 0.5 * w + 1.0, abs(d)); }
// Inside a shape whose signed distance (pixels) is d: 0 to 1, a pixel soft.
float fillOf(float d){ return 1.0 - smoothstep(-0.5, 0.5, d); }
float box(vec2 q, vec2 h){ vec2 d = abs(q) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 p3 = uEye + uRight * ndc.x + uUp * ndc.y;
  vec3 hit = p3 + uForward * ((${SEA_Y.toFixed(4)} - p3.y) / min(uForward.y, -1e-4));
  vec2 p = hit.xz;
  float px = 1.0 / max(uCss, 1e-3);   // columns a CSS pixel
  vec3 raw = texture(tMap, clamp(p / uSize, 0.0, 1.0)).rgb;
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
  float rim = smoothstep(0.0, 0.5, lit);
  vec3 lampDay = mix(mc, uLampCol * uTint + uLift, 0.5);
  vec3 lampNight = uLampCol * vec3(0.8, 0.74, 0.62);
  under = mix(under, mix(lampDay, lampNight, night), rim * rim * mix(0.22, 0.5, night));
  vec3 col = mix(land, under, fogged);
  // The edge of the light, drawn: one faint broken pencil line along its half-way (a pixel wide).
  float isoL = 1.0 - smoothstep(0.6, 1.6, abs(lit - 0.5) / max(fwidth(lit), 1e-4));
  float dash = smoothstep(0.42, 0.62, n2(p * 0.3 + 11.0)) * (0.6 + 0.4 * n2(p * 1.7));
  col = mix(col, uInk, isoL * dash * mix(0.24, 0.12, night));

  // The marks, sized in screen pixels: home a little house, each great light a lit lamp, each find seen a
  // pin, the far goal a faint star (over the mist: it is told of, not seen).
  for (int i = 0; i < ${MAX_MARKS}; i++) {
    vec4 mk = uMarks[i];
    if (mk.w < 0.5) continue;
    vec2 q = (p - mk.xy) / px;     // CSS pixels from the mark, y down the screen (north up)
    if (dot(q, q) > 900.0) continue;
    if (mk.z < 0.5) {
      // home: walls and a roof, warm, outlined in ink, a door
      float body = box(q - vec2(0.0, 3.0), vec2(5.0, 4.0));
      float roof = max((abs(q.x) * 9.0 - 7.5 * (q.y + 10.0)) / 11.7, max(-10.0 - q.y, q.y + 1.0));
      float d = min(body, roof);
      col = mix(col, uInk, fillOf(d - 1.4));
      col = mix(col, vec3(0.95, 0.66, 0.33), fillOf(d));
      col = mix(col, vec3(0.84, 0.42, 0.3), fillOf(roof));
      col = mix(col, uInk * 1.2, fillOf(box(q - vec2(0.0, 5.0), vec2(1.3, 2.0))));
    } else if (mk.z < 1.5) {
      // a great light: a warm glow round a little lamp (a cap, a lit glass, a base)
      float d = length(q - vec2(0.0, -1.0));
      col += uLampCol * vec3(1.0, 0.85, 0.55) * exp(-d * d / mix(70.0, 180.0, night)) * mix(0.33, 0.7, night);
      float glass = box(q - vec2(0.0, -0.5), vec2(3.2, 3.6));
      vec2 c = q - vec2(0.0, -6.0);
      float cap = max(abs(c.x) * 0.8 + c.y * 0.6 - 2.6, -c.y - 1.6);
      float base = box(q - vec2(0.0, 4.6), vec2(4.2, 1.2));
      float all_ = min(min(glass, cap), base);
      col = mix(col, uInk, fillOf(all_ - 1.3));
      col = mix(col, uInk * 1.15, fillOf(min(cap, base)));
      col = mix(col, vec3(1.0, 0.86, 0.45), fillOf(glass));
    } else if (mk.z < 2.5) {
      // the goal: a faint four-point star
      float d = length(q);
      float star = min(abs(q.x), abs(q.y)) * 1.0 - 2.2 * (1.0 - d / 10.0);
      float a = fillOf(star) * step(d, 10.0);
      col = mix(col, mix(uInk, vec3(1.0, 0.9, 0.66), 0.85 * night), max(a * 0.5, ink(d - 5.5, 1.0) * 0.3) * mix(1.0, 1.3, night));
    } else if (mk.z > 3.5) {
      // a survivor town's smoke (Towns, Stage 3): a thin wisp rising and leaning off, faint pencil over the mist
      float t = clamp(-q.y / 26.0, 0.0, 1.0);
      float cx = sin(t * 3.4) * 2.4 * t + t * t * 6.0;
      float w = mix(2.2, 6.5, t);
      float d = abs(q.x - cx) - w;
      // Soft-edged (a wash, not a stroke), fading out as it rises.
      float a = (1.0 - smoothstep(-2.5, 1.5, d)) * smoothstep(-27.0, -20.0, q.y) * smoothstep(2.5, -1.0, q.y) * (1.0 - t * 0.55);
      col = mix(col, mix(uInk, mc * 0.55, 0.45), a * 0.5);
    } else if (mistAt(mk.xy).g > 0.5) {
      // a find (where it has been seen): a pin, its point on the place
      vec2 h = q - vec2(0.0, -11.0);
      float head = length(h) - 4.6;
      float stem = max(abs(q.x) - 2.4 * clamp(-q.y / 8.0, 0.0, 1.0), max(q.y, -q.y - 9.0));
      float d = min(head, stem);
      col = mix(col, uInk, fillOf(d - 1.3));
      col = mix(col, vec3(0.86, 0.34, 0.25), fillOf(d));
      col = mix(col, vec3(1.0, 0.97, 0.9), fillOf(length(h - vec2(-1.0, -1.0)) - 1.5));
    }
  }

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
  'tMist' | 'tMistOld' | 'uMistSize' | 'uMistReveal' | 'uMistCol' | 'uLampCol' | 'uTint' | 'uLift' | 'uSat' | 'uChroma' | 'uContrast' | 'uGlow' | 'uCss' | 'uInk' | 'uPaperAmt',
  THREE.IUniform
>;

export interface WorldMapPass {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly uniforms: Record<string, THREE.IUniform>;
  /** Starts painting the land again (it or what stands on it changed); the old one shows until it is done. */
  begin(input: WorldMapInput): void;
  /** The marks (they change at once). */
  mark(list: readonly ChartMark[]): void;
  /** Paints a few more rows (a few milliseconds); true while there is more to do. */
  step(rows?: number): boolean;
  /** A map exists to show (finishes the one under way at once if there is none yet). */
  ready(): void;
  dispose(): void;
}

/** Rows of the map painted a frame: about 2 ms on a laptop, the whole map (1536 rows) in about a second. */
const ROWS_A_FRAME = 24;

export function createWorldMapPass(shared: MapShared): WorldMapPass {
  let tex: THREE.DataTexture | null = null;
  let job: { painter: ReturnType<typeof chartPainter>; size: number } | null = null;
  const marks = Array.from({ length: MAX_MARKS }, () => new THREE.Vector4());
  const uniforms: Record<string, THREE.IUniform> = {
    ...shared,
    tMap: { value: null },
    uSize: { value: 1 },
    uEye: { value: new THREE.Vector3() },
    uRight: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3() },
    uForward: { value: new THREE.Vector3(0, -1, 0) },
    uAlpha: { value: 0 },
    uMarks: { value: marks },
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
  const upload = (px: Uint8ClampedArray, size: number): void => {
    const w = size * MAP_SCALE;
    if (!tex || tex.image.width !== w) {
      tex?.dispose();
      tex = new THREE.DataTexture(new Uint8Array(w * w * 4), w, w, THREE.RGBAFormat, THREE.UnsignedByteType);
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = 4;
    }
    (tex.image.data as Uint8Array).set(px);
    tex.needsUpdate = true;
    uniforms.tMap!.value = tex;
    uniforms.uSize!.value = size;
  };
  const step = (rows = ROWS_A_FRAME): boolean => {
    if (!job) return false;
    if (!job.painter.step(rows)) return true;
    upload(job.painter.out, job.size);
    job = null;
    return false;
  };
  return {
    scene,
    camera,
    uniforms,
    begin(input) {
      job = { painter: chartPainter(input), size: input.size };
    },
    mark(list) {
      marks.forEach((v, i) => {
        const k = list[i];
        if (k) v.set(k.x, k.z, k.kind === 'home' ? 0 : k.kind === 'great' ? 1 : k.kind === 'goal' ? 2 : k.kind === 'smoke' ? 4 : 3, 1);
        else v.set(0, 0, 0, 0);
      });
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

