// The open sea (design 9.5): one sheet of water round the camera out to the horizon, under every
// region's own water. It is drawn as the terrain draws its sea (the water pattern, the terrain's 'sea'
// ink, open water's shore distance), so where a region's sea ends and this one begins nothing shows:
// the same colour, the same marks (shaders/sea.ts lays them on the sea's own lattice), no seam.
//
// A grid fine near its middle and coarse toward its rim, a hair under the regions' water; rebuilt
// round the camera when the camera has moved far enough. While the sea is first opened its far side is
// drawn back onto the front of the water running out (shaders/sea.ts, uOffset.w = −1).

import * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { PALETTE } from '@/style/palette';
import { SEA_EYE_FAR } from '../eyecam';
import type { PoolMesh } from '../poolmesh';
import type { SeaHost } from './index';

/** `edge` of open water (terrain.gen.ts SEA_FAR): no shore near. */
const OPEN = 4;
/** Under the regions' own water by this much: theirs is drawn, this fills what theirs leaves. */
const UNDER = 0.0006;

export interface SeaPlane {
  /** Keeps the sheet under the camera: round the eye, or round the orbit camera's target at this zoom. */
  follow(at: Vec3, eye: boolean, zoom: number, aspect: number): void;
  show(on: boolean): void;
  dress(fly: boolean): void;
  dispose(): void;
}

/** The sheet's mesh: (2n + 1)² vertices over a square of half-size h round (cx, cz), finest in the middle. */
export function planeMesh(cx: number, cz: number, h: number, n = 80): ReturnType<MeshBuilder['build']> {
  const b = new MeshBuilder({ ink: 'terrain' });
  b.setColor(PALETTE.sea).setPattern(PATTERN.water).setInk('sea').setEdge(OPEN);
  const at = (i: number): number => Math.sign(i) * h * (Math.abs(i) / n) ** 1.45;
  const y = SEA_Y - UNDER;
  for (let j = -n; j < n; j++) {
    for (let i = -n; i < n; i++) {
      const x0 = cx + at(i), x1 = cx + at(i + 1), z0 = cz + at(j), z1 = cz + at(j + 1);
      b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
    }
  }
  return b.build();
}

export function createSeaPlane(host: SeaHost, _made: unknown): SeaPlane {
  const uniforms: Record<string, THREE.IUniform> = { ...host.uniforms, uOffset: { value: new THREE.Vector4(0, 0, 0, -1) } };
  const materials = new Map<boolean, THREE.RawShaderMaterial>();
  const mat = (fly: boolean): THREE.RawShaderMaterial => {
    let m = materials.get(fly);
    if (!m) materials.set(fly, (m = host.twin('surface', fly, uniforms)));
    return m;
  };
  const overlay = host.twin('overlay', false, uniforms);
  const pool: PoolMesh = host.pool(mat(host.wearing().fly), overlay, false);
  // Drawn after everything else that is opaque: most of it is behind something nearer, which the early
  // depth test then skips (the water is the costliest thing on the page).
  pool.mesh.renderOrder = 5;
  let at: { cx: number; cz: number; h: number } | null = null;
  let shown = true;
  return {
    follow(p, eye, zoom, aspect) {
      // How far the sheet must reach: to the eye's far plane, or to past the orbit camera's picture.
      const halfH = 24 / Math.max(1e-3, zoom);
      const need = eye ? SEA_EYE_FAR : Math.max(400, halfH * Math.max(1, aspect) * 1.6, halfH * 6.2);
      const step = Math.max(48, Math.round(need / 8 / 48) * 48);
      const cx = Math.round(p[0] / step) * step, cz = Math.round(p[2] / step) * step;
      if (at && at.cx === cx && at.cz === cz && need <= at.h && need > at.h * 0.5) return;
      at = { cx, cz, h: need * 1.25 };
      pool.pool.clear();
      pool.pool.put('sea', 0, planeMesh(cx, cz, at.h), 0);
      pool.sync();
      pool.mesh.visible = shown;
      pool.overlay.visible = false;
    },
    show(on) {
      shown = on;
      pool.mesh.visible = on && at !== null;
    },
    dress(fly) {
      pool.mesh.material = mat(fly);
    },
    dispose() {
      pool.dispose();
      for (const m of materials.values()) m.dispose();
      overlay.dispose();
    },
  };
}
