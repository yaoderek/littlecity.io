// (Sea 41) A storm's rain drawn over the finished page, in sheets (./rain-sheets.ts tells where they are,
// shaders/sheets.ts draws them). One draw call, and only while a storm is told near the view. Made for the Empire's
// chart alone; the season's own rain and snow stay ./precip.ts's. Owner: Sea.

import * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { parseColor } from '@/gen/mesh';
import { PALETTE } from '@/style/palette';
import type { Grade } from './grade';
import type { PrecipTargets } from './precip';
import { SHEET, type RainSheets } from './rain-sheets';
import { sheetsFragment, sheetsVertex } from './shaders/sheets';
import { stillScene } from './still-scene';

/** What falls, on a desktop and on a phone: strokes a tile, drops on her and round her; and the tiles (a side, columns each). */
const FULL = { per: 42, drops: 520 } as const;
const PHONE = { per: 16, drops: 160 } as const;
const TILES = 17, TILE = 5;
/** The curtains: sheets at once, and cards along one (5.6 columns apart: shaders/sheets.ts WIDE). */
const BANDS = 4, CARDS = 16, CARD = 5.6;
/** Farther than this past the storm's rim (columns) nothing of it is drawn. */
const FAR = 170;

const rgb = (hex: string): readonly number[] => {
  const [r, g, b] = parseColor(hex);
  return [r / 255, g / 255, b / 255];
};
const INK = rgb(PALETTE.ink);
const VEIL = [0.71, 0.74, 0.83], PALE = [0.95, 0.97, 1];
const GRAPHITE = INK.map((c, i) => c * 0.6 + [0.42, 0.48, 0.62][i]! * 0.4);

/** A curtain's washes (r) and strokes (g) along it, baked once: it comes round again after 32 columns. */
function streaks(): THREE.DataTexture {
  const n = 512, px = new Uint8Array(n * 4);
  const noise = (at: number, cells: number, seed: number): number => {
    const x = (at / n) * cells, i = Math.floor(x), t = x - i;
    return rand(7, 'sheet', seed, i) + (rand(7, 'sheet', seed, (i + 1) % cells) - rand(7, 'sheet', seed, i)) * t * t * (3 - 2 * t);
  };
  const step = (a: number, b: number, v: number): number => Math.min(1, Math.max(0, (v - a) / (b - a)));
  for (let i = 0; i < n; i++) {
    px[i * 4] = 255 * (0.45 + 0.55 * step(0.38, 0.58, noise(i, 29, 1) * 0.6 + noise(i, 86, 2) * 0.4));
    px[i * 4 + 1] = 255 * step(0.7, 0.82, noise(i, 220, 3));
    px[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(px, n, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export interface SheetRain {
  readonly scene: THREE.Scene;
  /** Sets up this frame; false if nothing of the storm is near enough to draw. `x`, `z`: where the view is. */
  update(s: Readonly<RainSheets>, x: number, z: number, grade: Grade, seconds: number, pixelRatio: number): boolean;
  perspective(defines: Record<string, number> | null): void;
  /** What it is drawn with, from above and at the eye, to draw once ahead of its time (./first-draws.ts). */
  materials(defines: Record<string, number>): THREE.Material[];
  dispose(): void;
}

export function createSheetRain(shared: PrecipTargets, phone: boolean, pixelRatio: number): SheetRain {
  const { per, drops } = phone ? PHONE : FULL;
  const curtains = BANDS * CARDS, strokes = TILES * TILES * per;
  const ids = new Float32Array((curtains + strokes + drops) * 6);
  for (let i = 0; i < ids.length; i++) ids[i] = i;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(ids, 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  const u = {
    ...shared,
    uSheet: { value: new THREE.Vector4() },
    uSheetWay: { value: new THREE.Vector4(1, 0, 0, 0) },
    uView: shared.uCanvas,
    uPR: { value: pixelRatio },
    uTime: { value: 0 },
    uLean: { value: 0 },
    uHer: { value: new THREE.Vector2() },
    uSea: { value: SEA_Y },
    uCount: { value: new THREE.Vector4(curtains, strokes, drops, per) },
    uTiles: { value: new THREE.Vector4(0, 0, TILES, TILE) },
    uCards: { value: new THREE.Vector4(0, BANDS, CARDS, 0) },
    tStreaks: { value: streaks() },
    uFlash: { value: 0 },
    uVeil: { value: new THREE.Vector3() },
    uPale: { value: new THREE.Vector3() },
    uGraphite: { value: new THREE.Vector3() },
  };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: sheetsVertex,
    fragmentShader: sheetsFragment,
    uniforms: u,
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  let twin: THREE.RawShaderMaterial | null = null;
  const eyed = (defines: Record<string, number>): THREE.RawShaderMaterial => {
    if (!twin) {
      twin = material.clone();
      twin.uniforms = u;
      twin.defines = { ...defines };
    }
    return twin;
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  const scene = stillScene();
  scene.add(mesh);
  const graded = (v: THREE.Vector3, c: readonly number[], g: Grade): void =>
    void v.set(c[0]! * g.tint[0] + g.lift[0], c[1]! * g.tint[1] + g.lift[1], c[2]! * g.tint[2] + g.lift[2]);

  return {
    scene,
    update(s, x, z, grade, seconds, pr) {
      if (s.k <= 0.01 || Math.hypot(x - s.x, z - s.z) > s.r + FAR) return false;
      const reach = s.r + SHEET.past;
      u.uSheet.value.set(s.x, s.z, s.r, s.k);
      u.uSheetWay.value.set(s.dirX, s.dirZ, s.along, s.aside);
      u.uPR.value = pr;
      u.uTime.value = seconds;
      u.uLean.value = s.lean;
      u.uHer.value.set(s.herX, s.herZ);
      u.uTiles.value.set(Math.floor(s.x / TILE - TILES / 2), Math.floor(s.z / TILE - TILES / 2), TILES, TILE);
      // The sheets over the storm now: from the first whose tail is not yet past its far rim.
      u.uCards.value.set(Math.max(0, Math.floor((-s.along - reach) / SHEET.every)), BANDS, CARDS, Math.floor((s.aside - reach) / CARD));
      u.uFlash.value = Math.min(1, s.flash);
      graded(u.uVeil.value, VEIL, grade);
      graded(u.uPale.value, PALE, grade);
      graded(u.uGraphite.value, GRAPHITE, grade);
      return true;
    },
    perspective(defines) {
      mesh.material = defines ? eyed(defines) : material;
    },
    materials: (defines) => [material, eyed(defines)],
    dispose() {
      geometry.dispose();
      material.dispose();
      twin?.dispose();
      u.tStreaks.value.dispose();
    },
  };
}
