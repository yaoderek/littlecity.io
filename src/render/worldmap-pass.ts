// The one world's flat map on screen (./worldmap.ts draws it): one pass over the finished page. Where each
// pixel's ray meets the sea's level the chart is read; past the world's edge it is parchment under cloud.
// Its opacity is the cross-fade (sea/plan.ts flatFade); once it covers everything the world is not drawn.

import * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import { screenVertex } from './shaders/composite';
import { NOISE } from './shaders/surface';
import { chartMarks, chartPainter, MAP_CLOUD, MAP_PARCH, MAP_SCALE, MAX_MARKS, roseAt, type WorldMapInput } from './worldmap';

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
uniform vec3 uParch;
uniform vec3 uCloud;
uniform vec3 uInk;
uniform float uNight;     // 0 by day, 1 at night: the same chart under a night tint
uniform vec4 uMarks[${MAX_MARKS}];  // x, z (columns), kind (0 home, 1 a great light, 2 the goal), 1 if used
uniform vec3 uRose;       // the compass rose: x, z, radius (columns)
${NOISE}
const float PI = 3.14159265;
// A line d columns from its middle, w pixels wide, at px columns a pixel: 0 to 1.
float ink(float d, float w, float px){ return 1.0 - smoothstep(0.5 * w * px, (0.5 * w + 1.0) * px, abs(d)); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 p3 = uEye + uRight * ndc.x + uUp * ndc.y;
  vec3 hit = p3 + uForward * ((${SEA_Y.toFixed(4)} - p3.y) / min(uForward.y, -1e-4));
  vec2 p = hit.xz;
  float px = max(max(fwidth(p.x), fwidth(p.y)), 1e-4);   // columns a pixel
  vec4 m = texture(tMap, clamp(p / uSize, 0.0, 1.0));
  vec2 o2 = max(-p, p - uSize);
  float out_ = max(o2.x, o2.y);                         // > 0 past the world's edge
  float inside = 1.0 - step(0.0, out_);
  m.a *= inside;
  vec3 graphite = mix(uInk, uParch, 0.45);
  // The unknown: drawn cloud, its billows outlined in pencil and lightly hatched where it is thick.
  float cl = n2(p * 0.045) * 0.6 + n2(p * 0.13 + vec2(9.0, 0.0)) * 0.4;
  vec3 far = mix(uParch, uCloud, 0.2 + 0.55 * smoothstep(0.38, 0.72, cl));
  float cw = max(fwidth(cl), 1e-5);
  float billow = (1.0 - smoothstep(0.4, 1.3, abs(cl - 0.5) / cw)) * 0.5 + (1.0 - smoothstep(0.4, 1.3, abs(cl - 0.64) / cw)) * 0.32;
  float hsp = 2.0;
  float hd = abs(fract((p.x - p.y) / hsp) - 0.5) * hsp * 0.7071;
  float hatch = (1.0 - smoothstep(0.35 * px, 1.1 * px, hd)) * smoothstep(0.6, 0.78, cl) * (1.0 - smoothstep(0.25, 0.5, px / hsp));
  far = mix(far, graphite, clamp(billow * (1.0 - smoothstep(0.6, 2.0, px)) + hatch * 0.22, 0.0, 1.0));
  // Past the edge: the chart's margin, plain parchment.
  vec3 margin = mix(uParch, vec3(1.0), 0.18);
  vec3 col = mix(mix(margin, far, inside), m.rgb, m.a);
  // The world's limit as a chart's border: a fine rule at the edge, a firm one outside it, and between
  // them a band graduated every ten columns (the scale).
  float along = o2.y > o2.x ? p.x : p.y;
  float band = step(1.0, out_) * step(out_, 3.2) * mod(floor(along / 10.0), 2.0);
  col = mix(col, mix(uInk, uParch, 0.25), band * 0.8);
  col = mix(col, uInk, max(ink(out_ - 1.0, 1.0, px), max(ink(out_ - 3.2, 1.0, px), ink(out_ - 4.6, 2.2, px))) * 0.85);
  // The compass rose: eight points, each split light and dark, two rings, and N.
  {
    vec2 v = p - uRose.xy;
    float R = uRose.z;
    float r = length(v);
    float a = 0.0, edge = 0.0;
    vec3 rc = col;
    for (int k = 0; k < 8; k++) {
      bool isMain = (k / 2) * 2 == k;
      float ang = float(k) * PI * 0.25 - PI * 0.5;
      vec2 d = vec2(cos(ang), sin(ang));
      float L = isMain ? R : R * 0.58, Wd = isMain ? R * 0.16 : R * 0.12;
      float al = dot(v, d), sd = dot(v, vec2(-d.y, d.x));
      float lim = Wd * (1.0 - clamp(al / L, 0.0, 1.0));
      float inK = step(0.0, al) * step(al, L) * step(abs(sd), lim);
      if (inK > 0.0 && (isMain || a < 0.5)) {
        rc = sd > 0.0 ? mix(uInk, uParch, 0.2) : mix(uParch, vec3(1.0), 0.3);
        a = isMain ? 1.0 : 0.6;
      }
      edge = max(edge, ink(abs(sd) - lim, 1.0, px) * step(0.0, al) * step(al, L) * (isMain || a < 0.5 ? 1.0 : 0.0));
    }
    col = mix(col, rc, step(0.1, a));
    col = mix(col, uInk, max(edge, max(ink(r - R * 0.72, 1.0, px), ink(r - R * 0.8, 1.0, px)) * 0.9));
    // N, over the north point (north is up the chart: toward z = 0).
    vec2 nq = v - vec2(0.0, -R * 1.22);
    float h = R * 0.13;
    float n = min(min(seg(nq, vec2(-h * 0.6, h), vec2(-h * 0.6, -h)), seg(nq, vec2(-h * 0.6, -h), vec2(h * 0.6, h))), seg(nq, vec2(h * 0.6, h), vec2(h * 0.6, -h)));
    col = mix(col, uInk, ink(n, 1.6, px));
    // A scale bar under it: fifty columns in five, light and dark.
    vec2 sq = v - vec2(-25.0, R * 1.35);
    float inBar = step(0.0, sq.x) * step(sq.x, 50.0) * step(abs(sq.y), R * 0.06);
    col = mix(col, mix(uInk, uParch, 0.2), inBar * mod(floor(sq.x / 10.0), 2.0));
    float frame = step(-px, sq.x) * step(sq.x, 50.0 + px) * ink(abs(sq.y) - R * 0.06, 1.0, px);
    frame = max(frame, step(abs(sq.y), R * 0.06) * max(ink(sq.x, 1.0, px), ink(sq.x - 50.0, 1.0, px)));
    col = mix(col, uInk, frame);
  }
  // The marks, a few pixels across at any zoom: home (a little house), each great light (a warm sun), and
  // the far goal (a faint star, a dotted bearing toward it from home).
  vec2 home = vec2(-1e6);
  for (int i = 0; i < ${MAX_MARKS}; i++) if (uMarks[i].w > 0.5 && uMarks[i].z < 0.5) home = uMarks[i].xy;
  for (int i = 0; i < ${MAX_MARKS}; i++) {
    vec4 mk = uMarks[i];
    if (mk.w < 0.5) continue;
    vec2 q = (p - mk.xy) / px;     // pixels from the mark
    if (mk.z < 0.5) {
      // home: a house, walls and a roof, warm inside, outlined in ink
      float body = step(abs(q.x), 5.0) * step(-1.0, q.y) * step(q.y, 6.0);
      float roof = step(-8.0, q.y) * step(q.y, -1.0) * step(abs(q.x), 7.0 * (q.y + 8.0) / 7.0);
      float fill = max(body, roof);
      float outl = 0.0;
      for (int j = 0; j < 4; j++) {
        vec2 dq = vec2(j == 0 ? 1.0 : j == 1 ? -1.0 : 0.0, j == 2 ? 1.0 : j == 3 ? -1.0 : 0.0) * 1.2;
        vec2 qq = q + dq;
        float b2 = step(abs(qq.x), 5.0) * step(-1.0, qq.y) * step(qq.y, 6.0);
        float r2 = step(-8.0, qq.y) * step(qq.y, -1.0) * step(abs(qq.x), 7.0 * (qq.y + 8.0) / 7.0);
        outl = max(outl, max(b2, r2) * (1.0 - fill));
      }
      col = mix(col, vec3(0.93, 0.62, 0.27), fill);
      col = mix(col, uInk, outl);
    } else if (mk.z < 1.5) {
      // a great light: a warm sun with eight short rays
      float d = length(q);
      float ang = atan(q.y, q.x);
      float ray = step(6.0, d) * step(d, 10.0) * step(0.8, cos(ang * 8.0));
      col = mix(col, vec3(0.91, 0.64, 0.23), max(1.0 - smoothstep(3.6, 4.6, d), ray * 0.9));
      col = mix(col, vec3(0.71, 0.28, 0.18), ink(d - 4.6, 1.1, 1.0));
    } else {
      // the goal: a faint four-point star, and dots along the bearing from home
      float d = length(q);
      float star = (1.0 - smoothstep(0.0, 1.2, min(abs(q.x), abs(q.y)) - 1.2 * (1.0 - d / 11.0))) * step(d, 11.0);
      col = mix(col, uInk, max(star, ink(d - 5.0, 1.0, 1.0)) * 0.4);
      if (home.x > -1e5) {
        vec2 hb = mk.xy - home;
        float len = length(hb);
        vec2 dir = hb / max(len, 1e-3);
        vec2 rel = p - home;
        float t = dot(rel, dir);
        float off = abs(dot(rel, vec2(-dir.y, dir.x))) / px;
        float sp = 14.0 * px;
        float dot_ = 1.0 - smoothstep(0.8, 1.6, length(vec2(off, (fract(t / sp) - 0.5) * 14.0)));
        float fade = step(12.0 * px, t) * step(t, len - 12.0 * px) * (0.45 - 0.25 * clamp(t / len, 0.0, 1.0));
        col = mix(col, uInk, dot_ * fade);
      }
    }
  }
  // Night: the same chart under a night tint, two or three steps darker and bluer.
  col *= mix(vec3(1.0), vec3(0.62, 0.66, 0.82), uNight);
  // The paper's tooth.
  vec2 fc = gl_FragCoord.xy;
  col += ((h1(floor(fc)) - 0.5) * 0.035 + (n2(fc * 0.011) - 0.5) * 0.04) * (1.0 - 0.4 * uNight);
  oColor = vec4(col, uAlpha);
}
`;

export interface WorldMapPass {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly uniforms: Record<string, THREE.IUniform>;
  /** Starts painting the chart again (the mask or the land changed); the old one shows until it is done. */
  begin(input: WorldMapInput): void;
  /** Paints a few more rows (a few milliseconds); true while there is more to do. */
  step(rows?: number): boolean;
  /** A chart exists to show (finishes the one under way at once if there is none yet). */
  ready(): void;
  dispose(): void;
}

/** Rows of the chart painted a frame: about 3 ms on a laptop, the whole chart in about a third of a second. */
const ROWS_A_FRAME = 48;

export function createWorldMapPass(): WorldMapPass {
  let tex: THREE.DataTexture | null = null;
  let job: { painter: ReturnType<typeof chartPainter>; size: number } | null = null;
  const marks = Array.from({ length: MAX_MARKS }, () => new THREE.Vector4());
  const uniforms: Record<string, THREE.IUniform> = {
    tMap: { value: null },
    uSize: { value: 1 },
    uEye: { value: new THREE.Vector3() },
    uRight: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3() },
    uForward: { value: new THREE.Vector3(0, -1, 0) },
    uAlpha: { value: 0 },
    uParch: { value: new THREE.Vector3(...MAP_PARCH.map((c) => c / 255)) },
    uCloud: { value: new THREE.Vector3(...MAP_CLOUD.map((c) => c / 255)) },
    uInk: { value: new THREE.Vector3(0.23, 0.21, 0.19) },
    uNight: { value: 0 },
    uMarks: { value: marks },
    uRose: { value: new THREE.Vector3(0, 0, 0) },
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
      // The marks and the rose are uniforms: they change at once.
      const list = chartMarks(input);
      marks.forEach((v, i) => {
        const k = list[i];
        if (k) v.set(k.x, k.z, k.kind === 'home' ? 0 : k.kind === 'great' ? 1 : 2, 1);
        else v.set(0, 0, 0, 0);
      });
      (uniforms.uRose!.value as THREE.Vector3).set(...roseAt(input.size, list));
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
