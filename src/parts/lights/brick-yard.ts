// Bricks, and what the block works grow at their second and third levels (Home 18), meshes only. Owner: Home.
//
//   a sawpit     level 3: a wind engine (the wheel turns, src/life/lights/pieces)
//   a quarry     level 2: a timber gantry with a slab; level 3: a treadwheel crane

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { cached } from './art';
import { YARD } from './work-yard';

export const BRICK = {
  /** Fired brick, and the kiln's older courses. */
  brick: '#c9694a',
  brickDark: '#a9553d',
  band: '#8a4634',
  /** Raw clay, and bricks drying (paler). */
  clay: '#a8785a',
  raw: '#d9a57f',
  coal: '#4a4146',
  fire: '#ffb347',
} as const;
const ROPE = '#d9c7a0';

/** A block of bricks laid in courses: nx × ny × nz bricks, each `s` long, with its base's middle at (x, y, z). */
export function brickStack(b: MeshBuilder, x: number, y: number, z: number, nx: number, ny: number, nz: number, color: string): void {
  const w = 0.052, h = 0.036, d = 0.1;
  b.with({ color, pattern: PATTERN.none, ink: `bricks:${x.toFixed(2)}:${z.toFixed(2)}` }, () => {
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        for (let k = 0; k < nz; k++) {
          const cx = x + (i - (nx - 1) / 2) * (w + 0.006), cz = z + (k - (nz - 1) / 2) * (d + 0.008);
          b.box([cx - w / 2, y + j * h, cz - d / 2], [cx + w / 2, y + (j + 1) * h - 0.003, cz + d / 2], { skip: j === 0 ? ['bottom'] : [] });
        }
  });
}

/** A hook's rope from (x, y0) to y1 at z. */
const rope = (b: MeshBuilder, x: number, y0: number, y1: number, z: number): void => {
  b.with({ color: ROPE, pattern: PATTERN.none, ink: 'rope' }, () => stick(b, [x, y0, z], [x, y1, z], 0.01));
};

/** Level 3, a sawpit's: the wind engine's tower over the shed (its wheel is `windWheelMesh`, turning at ENGINE_TOP). */
export const ENGINE_TOP = 2.35;
export function windEngineMesh(): MeshData {
  return cached('works-wind-engine', () => {
    const b = new MeshBuilder({ ink: 'works-wind-engine' });
    const T = ENGINE_TOP - 0.08, foot = 0.2, head = 0.07;
    const leg = (sx: number, sz: number, k: number): Vec3 => [sx * (foot + (head - foot) * k), 0.95 + (T - 0.95) * k, sz * (foot + (head - foot) * k)];
    b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'engine' }, () => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) stick(b, leg(sx, sz, 0), leg(sx, sz, 1), 0.03);
      for (const k of [0.02, 0.4, 0.75]) {
        for (const s of [-1, 1]) {
          stick(b, leg(-1, s, k), leg(1, s, k), 0.018);
          stick(b, leg(s, -1, k), leg(s, 1, k), 0.018);
        }
      }
      for (const s of [-1, 1]) {
        stick(b, leg(-1, s, 0.02), leg(1, s, 0.4), 0.014);
        stick(b, leg(s, 1, 0.4), leg(s, -1, 0.75), 0.014);
      }
      b.box([-0.12, T - 0.02, -0.12], [0.12, T + 0.02, 0.12]);
      b.box([-0.06, T + 0.02, -0.16], [0.06, T + 0.14, 0.13]);
    });
    // The shaft down into the shed, and the tail vane.
    b.with({ color: YARD.iron, pattern: PATTERN.metal, ink: 'shaft' }, () => stick(b, [0, 0.9, 0], [0, T, 0], 0.014));
    b.with({ color: '#c8503c', pattern: PATTERN.planks, ink: 'vane' }, () => b.box([-0.01, T + 0.0, 0.13], [0.01, T + 0.2, 0.42]));
    return b.build();
  });
}
/** The wind engine's wheel: eight cloth vanes round a hub, facing −Z, its middle at the origin (it turns about Z). */
export function windWheelMesh(): MeshData {
  return cached('works-wind-wheel', () => {
    const b = new MeshBuilder({ ink: 'works-wind-wheel' });
    for (let i = 0; i < 8; i++)
      b.at(rotationZ((i / 8) * Math.PI * 2), () => {
        b.with({ color: YARD.timber, pattern: PATTERN.none, ink: 'spokes' }, () => b.box([-0.012, 0.03, -0.012], [0.012, 0.6, 0.012]));
        b.with({ color: i % 2 ? '#c8503c' : '#f3ead7', pattern: PATTERN.cloth, ink: `vane-${i}` }, () =>
          b.at(compose(translation(0.0, 0.2, 0), rotationY(0.35)), () => b.box([0.0, 0, -0.008], [0.17, 0.38, 0.008])),
        );
      });
    b.with({ color: YARD.iron, pattern: PATTERN.metal, ink: 'hub' }, () => b.at(compose(translation(0, 0, -0.05), rotationX(Math.PI / 2)), () => b.lathe([[0, 0], [0.06, 0], [0.06, 0.09], [0, 0.09]], { segments: 10 })));
    return b.build();
  });
}

/** Level 2, a quarry's: a timber gantry across the rail, a slab hung from it. */
export function gantryMesh(): MeshData {
  return cached('works-gantry', () => {
    const b = new MeshBuilder({ ink: 'works-gantry' });
    b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'gantry' }, () => {
      for (const x of [-0.42, 0.42]) {
        stick(b, [x, 0, -0.2], [x, 1.18, 0], 0.03);
        stick(b, [x, 0, 0.2], [x, 1.18, 0], 0.03);
        stick(b, [x, 0.55, -0.11], [x, 0.55, 0.11], 0.02);
      }
      b.box([-0.5, 1.16, -0.045], [0.5, 1.25, 0.045]);
    });
    b.with({ color: YARD.iron, pattern: PATTERN.metal, ink: 'trolley' }, () => b.box([-0.06, 1.12, -0.06], [0.06, 1.28, 0.06]));
    rope(b, 0, 1.12, 0.86, 0);
    b.with({ color: YARD.cut, pattern: PATTERN.stone, ink: 'slab' }, () => b.box([-0.16, 0.7, -0.1], [0.16, 0.86, 0.1]));
    b.with({ color: ROPE, pattern: PATTERN.none, ink: 'slab-rope' }, () => b.box([-0.014, 0.695, -0.104], [0.014, 0.865, 0.104]));
    return b.build();
  });
}

/** Level 3, a quarry's: the treadwheel crane's mast and long jib (its wheel is `treadWheelMesh`, at TREAD). */
export const TREAD = { y: 0.98, z: 0.0, r: 0.4 } as const;
export function greatCraneMesh(): MeshData {
  return cached('works-great-crane', () => {
    const b = new MeshBuilder({ ink: 'works-great-crane' });
    b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'great-crane' }, () => {
      // Two frames that carry the wheel's axle and the mast.
      for (const x of [-0.2, 0.2]) {
        stick(b, [x * 1.7, 0, -0.34], [x, 1.5, 0], 0.036);
        stick(b, [x * 1.7, 0, 0.34], [x, 1.5, 0], 0.036);
      }
      b.box([-0.26, 1.46, -0.05], [0.26, 1.54, 0.05]);
      b.box([-0.05, 1.5, -0.05], [0.05, 2.05, 0.05]);
      // The jib out over the rock, and its tie.
      stick(b, [0, 1.56, 0], [0, 2.5, 0.92], 0.04);
      stick(b, [0, 2.03, 0], [0, 2.46, 0.9], 0.014);
      stick(b, [0, 2.03, 0], [0, 1.5, -0.42], 0.014);
    });
    rope(b, 0, 2.47, 1.75, 0.92);
    b.with({ color: YARD.cut, pattern: PATTERN.stone, ink: 'great-block' }, () => b.box([-0.15, 1.53, 0.8], [0.15, 1.75, 1.04]));
    b.with({ color: '#c8503c', pattern: PATTERN.cloth, ink: 'pennant' }, () => b.box([-0.006, 2.07, -0.02], [0.006, 2.2, -0.26]));
    return b.build();
  });
}
/** The treadwheel, on its axle along X, its middle at the origin (it turns about X). */
export function treadWheelMesh(): MeshData {
  return cached('works-tread-wheel', () => {
    const b = new MeshBuilder({ ink: 'works-tread-wheel' });
    const R = TREAD.r, n = 14;
    b.with({ color: '#8f6547', pattern: PATTERN.planks, ink: 'tread' }, () => {
      for (let i = 0; i < n; i++) b.at(rotationX((i / n) * Math.PI * 2), () => b.box([-0.13, R - 0.02, -(R * Math.PI) / n], [0.13, R + 0.012, (R * Math.PI) / n]));
      for (const x of [-0.13, 0.13]) for (let i = 0; i < 4; i++) b.at(compose(translation(x, 0, 0), rotationX((i / 4) * Math.PI)), () => b.box([-0.014, -R, -0.022], [0.014, R, 0.022]));
      b.box([-0.24, -0.03, -0.03], [0.24, 0.03, 0.03]);
    });
    return b.build();
  });
}
