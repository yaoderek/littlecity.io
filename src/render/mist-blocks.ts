// (Platform 33) The mist worked out once a block of the page (./shaders/mist-page.ts says why): its two small pictures, the
// third that says where the page may read them, and the paper's slow mottling, drawn each frame after the town and before
// the page. Owner: Render.

import * as THREE from 'three';
import { MIST_BLOCK, mistEasyFragment } from './shaders/mist-page';
import { atEye, MIST_PASS } from './shaders/variants';

export interface MistBlocks {
  /** The page is this many device pixels, `ratio` of them to a CSS pixel. */
  resize(width: number, height: number, ratio: number): void;
  /** Draws them from the town just drawn (the uniforms the page's own). `eye`: seen from an eye, not from above. */
  draw(eye: boolean): void;
  /** Its shaders for one of the two views, built ahead. */
  compile(eye: boolean): Promise<unknown>;
  /** (Platform 33) Its passes for one of the two views, to be drawn once ahead of their time (./first-draws.ts). */
  passes(eye: boolean): { scene: THREE.Scene; target: THREE.WebGLRenderTarget }[];
  dispose(): void;
}

/** Whether the card can hold the pictures (sixteen-bit floats it can draw into); without, the page works all of it out itself. */
export const canBlockMist = (renderer: THREE.WebGLRenderer): boolean => renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');

/** `uniforms`: the page's, which are given the pictures. `fragment`: the page's shader, its MIST_PASS the first pass; `mottle`: the mottling's. */
export function createMistBlocks(renderer: THREE.WebGLRenderer, o: { vertex: string; fragment: string; mottle: string; geometry: THREE.BufferGeometry; uniforms: Record<string, THREE.IUniform>; reversed: boolean }): MistBlocks {
  const plain = { depthBuffer: false, stencilBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace } as const;
  const cloud = new THREE.WebGLRenderTarget(4, 4, { ...plain, count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const easy = new THREE.WebGLRenderTarget(4, 4, { ...plain, type: THREE.UnsignedByteType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const mottle = new THREE.WebGLRenderTarget(4, 4, { ...plain, type: THREE.UnsignedByteType, format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const { uniforms } = o;
  uniforms.tMistTone!.value = cloud.textures[0]!;
  uniforms.tMistField!.value = cloud.textures[1]!;
  uniforms.tMistEasy!.value = easy.texture;
  uniforms.tMottle!.value = mottle.texture;
  const material = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, defines: Record<string, number> = {}): THREE.RawShaderMaterial =>
    new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: o.vertex, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
  const above = material(o.fragment, uniforms, MIST_PASS), eyed = material(o.fragment, uniforms, atEye(MIST_PASS, o.reversed));
  const cells = material(mistEasyFragment, { tMistTone: uniforms.tMistTone!, tMistField: uniforms.tMistField! });
  const waves = material(o.mottle, { uOut: uniforms.uOut!, uPR: uniforms.uPR!, uOrigin: uniforms.uOrigin!, ...(uniforms.tHash ? { tHash: uniforms.tHash } : {}) });
  const camera = new THREE.Camera();
  const sceneOf = (m: THREE.Material): THREE.Scene => {
    const mesh = new THREE.Mesh(o.geometry, m), scene = new THREE.Scene();
    mesh.frustumCulled = mesh.matrixAutoUpdate = scene.matrixAutoUpdate = scene.matrixWorldAutoUpdate = false;
    return scene.add(mesh);
  };
  const scenes = { above: sceneOf(above), eyed: sceneOf(eyed), cells: sceneOf(cells), waves: sceneOf(waves) };
  return {
    resize(width, height, ratio) {
      const block = MIST_BLOCK * Math.max(1, Math.round(ratio));
      const w = Math.max(1, Math.ceil(width / block)), h = Math.max(1, Math.ceil(height / block));
      cloud.setSize(w, h);
      easy.setSize(w, h);
      mottle.setSize(w, h);
      uniforms.uBlockPx!.value = width / w;
    },
    draw(eye) {
      renderer.setRenderTarget(cloud);
      renderer.render(eye ? scenes.eyed : scenes.above, camera);
      renderer.setRenderTarget(easy);
      renderer.render(scenes.cells, camera);
      renderer.setRenderTarget(mottle);
      renderer.render(scenes.waves, camera);
    },
    passes: (eye) => [
      { scene: eye ? scenes.eyed : scenes.above, target: cloud },
      { scene: scenes.cells, target: easy },
      { scene: scenes.waves, target: mottle },
    ],
    compile(eye) {
      return Promise.all([renderer.compileAsync(eye ? scenes.eyed : scenes.above, camera), renderer.compileAsync(scenes.cells, camera), renderer.compileAsync(scenes.waves, camera)]);
    },
    dispose() {
      cloud.dispose();
      easy.dispose();
      mottle.dispose();
      for (const m of [above, eyed, cells, waves]) m.dispose();
    },
  };
}
