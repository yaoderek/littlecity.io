// The one world's flat map on screen (./worldmap.ts draws it): one pass over the finished page. Where each
// pixel's ray meets the sea's level the chart is read; past the world's edge it is parchment under cloud.
// Its opacity is the cross-fade (sea/plan.ts flatFade); once it covers everything the world is not drawn.

import * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import { screenVertex } from './shaders/composite';
import { NOISE } from './shaders/surface';
import { MAP_CLOUD, MAP_PARCH, MAP_SCALE, worldMapPixels, type WorldMapInput } from './worldmap';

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
${NOISE}
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y;
  vec3 hit = p + uForward * ((${SEA_Y.toFixed(4)} - p.y) / min(uForward.y, -1e-4));
  vec2 uv = hit.xz / uSize;
  vec4 m = texture(tMap, clamp(uv, 0.0, 1.0));
  // The unknown, inside the world and past its edge alike: parchment under soft cloud.
  vec2 out_ = max(-uv, uv - 1.0) * uSize;
  m.a *= 1.0 - smoothstep(0.0, 3.0, max(out_.x, out_.y));
  float cloud = n2(hit.xz * 0.05) * 0.6 + n2(hit.xz * 0.17 + vec2(9.0, 0.0)) * 0.4;
  vec3 far = mix(uParch, uCloud, 0.35 + 0.45 * cloud);
  vec3 col = mix(far, m.rgb, m.a);
  // The paper's tooth.
  vec2 fc = gl_FragCoord.xy;
  col += (h1(floor(fc)) - 0.5) * 0.035 + (n2(fc * 0.011) - 0.5) * 0.04;
  oColor = vec4(col, uAlpha);
}
`;

export interface WorldMapPass {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly uniforms: Record<string, THREE.IUniform>;
  /** Paints the chart again (call when the mask or the land changed, and only while the map shows). */
  paint(input: WorldMapInput): void;
  dispose(): void;
}

export function createWorldMapPass(): WorldMapPass {
  let tex: THREE.DataTexture | null = null;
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
  return {
    scene,
    camera,
    uniforms,
    paint(input) {
      const px = worldMapPixels(input);
      const w = input.size * MAP_SCALE;
      if (!tex || tex.image.width !== w) {
        tex?.dispose();
        tex = new THREE.DataTexture(new Uint8Array(px.buffer), w, w, THREE.RGBAFormat, THREE.UnsignedByteType);
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = true;
        tex.anisotropy = 4;
      } else (tex.image.data as Uint8Array).set(px);
      tex.needsUpdate = true;
      uniforms.tMap!.value = tex;
      uniforms.uSize!.value = input.size;
    },
    dispose() {
      tex?.dispose();
      material.dispose();
      g.dispose();
    },
  };
}
