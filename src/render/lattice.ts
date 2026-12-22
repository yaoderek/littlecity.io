// (Platform 33) The shaders' noise, worked out once. Owner: Render.
//
// Everything pencilled on the page (washes, grounding, wandering edges, the cloud's billows, the paper) is laid by value
// noise: four random numbers at the corners of a cell, blended. Each corner was hashed again for every pixel, some
// twenty noises a pixel on grass and water, 14.7 million pixels a frame on a 2560 × 1440 screen: 6 of a frame's 21 ms on
// an M5. Here the corners are hashed once, by the card itself with the very same arithmetic, into a picture whose texel
// holds a cell's four corners: one read a noise. Within the picture's own cells the noise is what it was (to a byte);
// past them it repeats, joined without a seam.
//
// Only the Empire's shaders read it (BAKED_NOISE); the Free build's hash as they always have.

import * as THREE from 'three';
import { HASH_CELLS, MIST_CELLS } from './shaders/baked-noise';

const H1 = /* glsl */ `float H(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
const MIST_H = /* glsl */ `float H(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 19.19); return fract(p.x * p.y); }`;

const bakeFragment = (hash: string, cells: number): string => /* glsl */ `
precision highp float;
out vec4 oColor;
${hash}
void main(){
  vec2 i = floor(gl_FragCoord.xy), j = mod(i + 1.0, ${cells.toFixed(1)});
  oColor = vec4(H(i), H(vec2(j.x, i.y)), H(vec2(i.x, j.y)), H(j));
}
`;

export interface Lattice {
  hash: THREE.Texture;
  mist: THREE.Texture;
  /** Draws both pictures (once made, and again when the page's context comes back after being lost). */
  bake(): void;
  dispose(): void;
}

export function createLattice(renderer: THREE.WebGLRenderer, vertexShader: string, screen: THREE.BufferGeometry): Lattice {
  const make = (cells: number): THREE.WebGLRenderTarget =>
    new THREE.WebGLRenderTarget(cells, cells, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace });
  const hash = make(HASH_CELLS), mist = make(MIST_CELLS);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bake = (): void => {
    const was = renderer.getRenderTarget();
    for (const [target, fragment] of [
      [hash, bakeFragment(H1, HASH_CELLS)],
      [mist, bakeFragment(MIST_H, MIST_CELLS)],
    ] as const) {
      const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader: fragment, depthTest: false, depthWrite: false });
      const mesh = new THREE.Mesh(screen, material);
      mesh.frustumCulled = false;
      renderer.setRenderTarget(target);
      renderer.render(new THREE.Scene().add(mesh), camera);
      material.dispose();
    }
    renderer.setRenderTarget(was);
  };
  bake();
  return {
    hash: hash.texture,
    mist: mist.texture,
    bake,
    dispose: () => {
      hash.dispose();
      mist.dispose();
    },
  };
}
