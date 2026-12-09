// The flat map (Derek, 2026-12-10): drawn far enough back, the 3D world gives way to an old sea chart
// seen straight down, north up, edge to edge. One pass over the finished page: where each pixel's ray meets
// the sea's level, the chart painted in ./chart.ts (parchment, the known sea washed blue, coasts, hills,
// woods and towns as little drawn signs, names, routes, the border and the sea monsters) is read; the
// ships are marked on it where they are now, the island the player is on is ringed, and the compass rose
// with its rhumb lines stands in the corner the interface leaves free. Its opacity is the cross-fade
// (plan.ts flatFade); while it covers everything the 3D world is not drawn at all.

import * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import { PALETTE } from '@/style/palette';
import { screenVertex } from '../shaders/composite';
import { NOISE } from '../shaders/surface';
import { CHART_COLS, CHART_MARGIN } from './chart-space';

/** Ships the map marks at once. */
export const FLAT_SHIPS = 16;

const fragment = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D tChart;
uniform sampler2D tNames;     // every name: red the letters, green their halo
uniform sampler2D tNamesFar;  // the chief names, large
uniform sampler2D tLocal;     // the same chart, sharper, over the sea round the focus
uniform sampler2D tLocalNames;
uniform sampler2D tLocalNamesFar;
uniform vec3 uLocal;          // its window: corner (sea columns) and span
uniform float uFar;
uniform vec3 uEye;
uniform vec3 uRight;      // camera right × half width
uniform vec3 uUp;         // camera up × half height
uniform vec3 uForward;
uniform vec2 uOrigin;     // render-space corner of region 0
uniform float uAlpha;
uniform vec2 uOut;        // the canvas, CSS pixels
uniform float uPxPerCol;  // CSS pixels a column spans
uniform vec4 uShips[${FLAT_SHIPS}];   // x, z (render), heading (radians), 1 the player's / 0 another's / −1 none
uniform vec3 uFocus;      // render-space middle of the island the player is on, and its radius (columns)
uniform vec3 uRose;       // CSS pixels from the bottom left of the canvas, and its radius
uniform float uTime;
uniform vec3 uInk;        // sRGB
uniform vec3 uRed;
uniform vec3 uParch;
${NOISE}
float segDist(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y;
  float t = (${SEA_Y.toFixed(4)} - p.y) / min(uForward.y, -1e-4);
  vec3 hit = p + uForward * t;
  vec2 sea = hit.xz - uOrigin;
  vec2 uv = (sea + ${CHART_MARGIN}.0) / ${CHART_COLS}.0;
  vec4 ch = texture(tChart, clamp(uv, 0.0, 1.0));
  vec2 nm = mix(texture(tNames, uv).rg, texture(tNamesFar, uv).rg, uFar);
  // Close in, the sharper layer, blended in over its outer edge so no seam shows.
  vec2 lv = (sea - uLocal.xy) / uLocal.z;
  float inLocal = smoothstep(0.0, 0.06, min(min(lv.x, lv.y), min(1.0 - lv.x, 1.0 - lv.y)));
  if (inLocal > 0.0) {
    ch = mix(ch, texture(tLocal, lv), inLocal);
    nm = mix(nm, mix(texture(tLocalNames, lv).rg, texture(tLocalNamesFar, lv).rg, uFar), inLocal);
  }
  vec3 col = mix(uParch, ch.rgb, ch.a);
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) col = uParch;
  float ink = nm.r, halo = nm.g;
  col = mix(col, uParch, halo * 0.7);
  col = mix(col, uInk, ink);
  vec2 px = vUv * uOut;                       // CSS pixels from the bottom left
  float k = 1.0 / max(uPxPerCol, 1e-3);       // columns per CSS pixel
  // The island the player is on: a red ring drawn round it by hand, breathing a little.
  {
    vec2 d = hit.xz - uFocus.xy;
    // The wobble is noise read round a circle, so it meets itself in the west (noise of the angle jumped there:
    // a straight cut in the ring).
    vec2 around = d / max(length(d), 1e-4);
    float r = uFocus.z * (1.0 + 0.04 * sin(uTime * 2.0)) + (n2(around * 3.0 + 5.0) - 0.5) * 1.5;
    float ring = abs(length(d) - r) / k;
    col = mix(col, uRed, (1.0 - smoothstep(1.0, 2.2, ring)) * 0.85);
  }
  // The ships: a little hull and sail, red for the player's, as big on the page at any zoom.
  for (int i = 0; i < ${FLAT_SHIPS}; i++) {
    vec4 s = uShips[i];
    if (s.w < -0.5) continue;
    vec2 d = (hit.xz - s.xy) / k;              // CSS pixels from the ship, on the map's axes
    float c = cos(s.z), sn = sin(s.z);
    vec2 q = vec2(d.x * c - d.y * sn, d.x * sn + d.y * c);   // its own frame: −y toward its bow
    float hull = max(abs(q.x) - 3.2 + max(0.0, -q.y - 4.0) * 0.8, abs(q.y) - 7.0);
    float sail = max(abs(q.x) - 6.0, abs(q.y + 1.0) - 1.6);
    vec3 mark = s.w > 0.5 ? uRed : uInk;
    col = mix(col, mark, 1.0 - smoothstep(-0.5, 0.5, hull));
    col = mix(col, vec3(0.98, 0.96, 0.9), 1.0 - smoothstep(-0.5, 0.5, sail));
    col = mix(col, uInk, (1.0 - smoothstep(0.0, 1.0, abs(min(hull, sail)))) * 0.8);
  }
  // The compass rose and its rhumb lines, in the corner the interface leaves free.
  {
    vec2 d = (px - uRose.xy) / uRose.z;
    float r = length(d);
    float a = atan(d.x, d.y);                  // 0 up (north), clockwise
    float line = 0.0;
    for (int i = 0; i < 16; i++) {
      float aa = float(i) / 16.0 * 6.2831853;
      vec2 dir = vec2(sin(aa), cos(aa));
      float off = abs(d.x * dir.y - d.y * dir.x) * uRose.z;
      line = max(line, (1.0 - smoothstep(0.3, 0.9, off)) * step(0.0, dot(d, dir)) * step(1.0, r));
    }
    col = mix(col, uInk, line * 0.22);
    if (r < 1.06) {
      col = mix(col, uParch, 0.85 * (1.0 - smoothstep(0.98, 1.02, r)));
      float rings = (1.0 - smoothstep(0.0, 1.2 / uRose.z, abs(r - 1.0))) + (1.0 - smoothstep(0.0, 1.0 / uRose.z, abs(r - 0.82)));
      float sector = 6.2831853 / 16.0;
      float ai = floor(a / sector + 0.5);
      float local = a - ai * sector;
      int idx = int(mod(ai + 16.0, 16.0));
      float len = mod(float(idx), 4.0) < 0.5 ? 0.97 : (mod(float(idx), 2.0) < 0.5 ? 0.66 : 0.42);
      float w = mod(float(idx), 4.0) < 0.5 ? 0.12 : 0.07;
      float inside = step(r, len) * step(abs(local) * r, w * (1.0 - r / len));
      vec3 dark = idx == 0 ? uRed : uInk;
      col = mix(col, local > 0.0 ? dark : mix(uParch, vec3(1.0), 0.3), inside);
      col = mix(col, uInk, clamp(rings, 0.0, 1.0));
      float tick = step(0.82, r) * step(r, 1.0) * (1.0 - smoothstep(0.0, 1.0, abs(fract(a / (6.2831853 / 32.0)) - 0.5) * 6.2831853 / 32.0 * r * uRose.z));
      col = mix(col, uInk, tick * 0.6);
    }
  }
  // The paper's tooth.
  vec2 fc = gl_FragCoord.xy;
  float grain = (h1(floor(fc)) - 0.5) * 0.04 + (n2(fc * 0.011) - 0.5) * 0.05;
  col += grain;
  oColor = vec4(col, uAlpha);
}
`;

export interface FlatMap {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly material: THREE.RawShaderMaterial;
  readonly uniforms: Record<string, THREE.IUniform>;
  dispose(): void;
}

const srgb = (hex: string): THREE.Vector3 => {
  const n = Number.parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

export function createFlatMap(t: { chart: THREE.Texture; names: THREE.Texture; namesFar: THREE.Texture; local: THREE.Texture; localNames: THREE.Texture; localNamesFar: THREE.Texture }): FlatMap {
  const uniforms: Record<string, THREE.IUniform> = {
    tChart: { value: t.chart },
    tNames: { value: t.names },
    tNamesFar: { value: t.namesFar },
    tLocal: { value: t.local },
    tLocalNames: { value: t.localNames },
    tLocalNamesFar: { value: t.localNamesFar },
    uLocal: { value: new THREE.Vector3(0, 0, 1) },
    uFar: { value: 0 },
    uEye: { value: new THREE.Vector3() },
    uRight: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3() },
    uForward: { value: new THREE.Vector3(0, -1, 0) },
    uOrigin: { value: new THREE.Vector2() },
    uAlpha: { value: 0 },
    uOut: { value: new THREE.Vector2(1, 1) },
    uPxPerCol: { value: 1 },
    uShips: { value: Array.from({ length: FLAT_SHIPS }, () => new THREE.Vector4(0, 0, 0, -1)) },
    uFocus: { value: new THREE.Vector3(24, 24, 20) },
    uRose: { value: new THREE.Vector3(100, 100, 54) },
    uTime: { value: 0 },
    uInk: { value: srgb(PALETTE.ink) },
    uRed: { value: srgb('#b8432f') },
    uParch: { value: srgb('#eadcbc') },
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
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene().add(mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    scene,
    camera,
    material,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
