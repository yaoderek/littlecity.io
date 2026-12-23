// The brickworks' yard and what the works grow at their second and third levels (Home 18), meshes only. Owner: Home.
// Frames as ./work-yard.ts: on the floor, the yard's first square's middle at the origin, +Z along the yard (toward the
// kiln, the shed's far end, or the rock).
//
//   brick yard   a bottle kiln round the works' tower (it hides the tower whole), its fire mouth on the yard's side, coal
//                by it; the moulding bench and the clay heap on the near square; bricks drying in rows between
//   level 2      a second pair of hands' worth of gear, seen from across the town: a sawpit's loading crane with a log in
//                its sling; a quarry's timber gantry with a slab; a brickworks' long drying shed
//   level 3      its landmark, tall and moving: a sawpit's wind engine (the wheel turns, src/life/lights/pieces); a quarry's
//                treadwheel crane; a brickworks' tall stack over the kiln

import { CELL_H } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { PALETTE } from '@/style/palette';
import { cached } from './art';
import { drawLog, YARD } from './work-yard';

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

/** The bottle kiln's top (where its smoke leaves), over a tower of `storeys`. */
export const kilnTop = (storeys: number): number => storeys * CELL_H + 0.98;

/** The brick yard whole: the kiln stands on the square two along (z = `at`, the tower's). */
export function drawBrickYard(b: MeshBuilder, storeys: number, seed: number, at = 2): void {
  const H = storeys * CELL_H;
  b.at(translation(0, 0, at), () => {
    b.with({ color: BRICK.brick, pattern: PATTERN.brick, ink: 'kiln' }, () =>
      b.lathe([[0.485, 0], [0.485, H * 0.55], [0.47, H + 0.06], [0.43, H + 0.24], [0.34, H + 0.44], [0.235, H + 0.66], [0.19, H + 0.84], [0.185, H + 0.94]], { segments: 18 }),
    );
    // Iron bands round its belly, and the lip.
    b.with({ color: BRICK.band, pattern: PATTERN.none, ink: 'kiln-bands' }, () => {
      for (const y of [H * 0.5, H + 0.02]) b.lathe([[0.485, y], [0.505, y + 0.01], [0.505, y + 0.05], [0.475, y + 0.06]], { segments: 18 });
      b.lathe([[0.185, H + 0.9], [0.225, H + 0.92], [0.225, H + 0.98], [0.15, H + 0.98], [0.13, H + 0.9]], { segments: 14 });
    });
    // The fire mouth, on the yard's side: an arch of dark brick, the fire in it.
    b.at(translation(0, 0, -0.47), () => {
      b.with({ color: BRICK.band, pattern: PATTERN.brick, ink: 'mouth' }, () => {
        b.box([-0.17, 0, -0.07], [-0.1, 0.27, 0.08], { skip: ['bottom'] });
        b.box([0.1, 0, -0.07], [0.17, 0.27, 0.08], { skip: ['bottom'] });
        b.box([-0.17, 0.25, -0.07], [0.17, 0.33, 0.08]);
      });
      b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'mouth-dark' }, () => b.box([-0.1, 0, 0.0], [0.1, 0.25, 0.03], { skip: ['bottom'] }));
      b.with({ color: BRICK.fire, pattern: PATTERN.glow, ink: 'mouth-fire' }, () => b.box([-0.075, 0.01, -0.015], [0.075, 0.12, 0.0], { skip: ['bottom'] }));
    });
  });
  // Coal by the mouth.
  b.with({ color: BRICK.coal, pattern: PATTERN.rock, ink: 'coal' }, () => b.at(translation(-0.32, 0, at - 0.72), () => b.lathe([[0.13, 0], [0.1, 0.06], [0.05, 0.1], [0, 0.11]], { segments: 8 })));
  // Bricks drying on boards, between the bench and the kiln.
  b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'boards' }, () => {
    for (const z of [0.42, 0.66]) b.box([-0.12, 0, z - 0.07], [0.42, 0.018, z + 0.07], { skip: ['bottom'] });
  });
  for (const z of [0.42, 0.66])
    b.with({ color: BRICK.raw, pattern: PATTERN.none, ink: 'drying' }, () => {
      for (let i = 0; i < 6; i++) b.box([-0.09 + i * 0.085 - 0.022, 0.018, z - 0.055], [-0.09 + i * 0.085 + 0.022, 0.06, z + 0.055], { skip: ['bottom'] });
    });
  // The clay heap, wet, with a spade in it, and the moulding bench.
  b.at(translation(-0.27, 0, -0.2), () => {
    b.with({ color: BRICK.clay, pattern: PATTERN.earth, ink: 'clay' }, () => b.lathe([[0.19, 0], [0.17, 0.07], [0.09, 0.15], [0, 0.17]], { segments: 9 }));
    b.with({ color: YARD.timber, pattern: PATTERN.none, ink: 'spade' }, () => stick(b, [0.05, 0.1, 0], [0.13, 0.42, 0.05 + (seed - 0.5) * 0.05], 0.014));
  });
  b.at(translation(0.26, 0, -0.12), () => {
    b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'bench' }, () => {
      b.box([-0.13, 0.17, -0.24], [0.13, 0.2, 0.24]);
      for (const x of [-0.1, 0.1]) for (const z of [-0.2, 0.2]) b.box([x - 0.016, 0, z - 0.016], [x + 0.016, 0.17, z + 0.016], { skip: ['bottom'] });
    });
    b.with({ color: BRICK.raw, pattern: PATTERN.none, ink: 'mould' }, () => {
      b.box([-0.06, 0.2, -0.15], [0.06, 0.235, -0.04]);
      b.box([-0.06, 0.2, 0.02], [0.06, 0.235, 0.13]);
    });
  });
}

/** The fired bricks stacked by the bench: `n` (0–6) layers. */
export function bricksMesh(n: number): MeshData {
  const k = Math.max(0, Math.min(6, Math.round(n)));
  return cached(`brick-stack-${k}`, () => {
    const b = new MeshBuilder({ ink: 'brick-stack' });
    b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'pallet' }, () => b.box([-0.13, 0, -0.12], [0.13, 0.022, 0.12], { skip: ['bottom'] }));
    if (k > 0) brickStack(b, 0, 0.022, 0, 4, k, 2, BRICK.brick);
    return b.build();
  });
}

/** A hook's rope from (x, y0) to y1 at z. */
const rope = (b: MeshBuilder, x: number, y0: number, y1: number, z: number): void => {
  b.with({ color: ROPE, pattern: PATTERN.none, ink: 'rope' }, () => stick(b, [x, y0, z], [x, y1, z], 0.01));
};

/** Level 2, a sawpit's: a post crane by the shed's outer corner, its jib over the logs, a log in the sling. */
export function sawCraneMesh(): MeshData {
  return cached('works-saw-crane', () => {
    const b = new MeshBuilder({ ink: 'works-saw-crane' });
    b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'crane' }, () => {
      b.box([-0.035, 0, -0.035], [0.035, 1.5, 0.035], { skip: ['bottom'] });
      stick(b, [0, 1.42, -0.1], [0, 1.52, 0.62], 0.032);
      stick(b, [0, 0.95, 0], [0, 1.47, 0.42], 0.022);
      stick(b, [-0.14, 0.02, 0.0], [0, 0.34, 0], 0.02);
      stick(b, [0.14, 0.02, 0.0], [0, 0.34, 0], 0.02);
    });
    rope(b, 0, 1.5, 1.05, 0.58);
    b.with({ color: ROPE, pattern: PATTERN.none, ink: 'sling' }, () => {
      stick(b, [0, 1.06, 0.58], [-0.18, 0.93, 0.58], 0.008);
      stick(b, [0, 1.06, 0.58], [0.18, 0.93, 0.58], 0.008);
    });
    b.at(compose(translation(0, 0.88, 0.58), rotationY(Math.PI / 2)), () => drawLog(b, 0, 0, -0.27, 0.27, 0.06));
    return b.build();
  });
}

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

/** Level 2, a brickworks': an open drying shed over the drying rows, bricks on its shelves. */
export function dryingShedMesh(): MeshData {
  return cached('works-drying-shed', () => {
    const b = new MeshBuilder({ ink: 'works-drying-shed' });
    const x0 = -0.2, x1 = 0.47, z0 = 0.3, z1 = 0.98, E = 0.72;
    b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'dry-frame' }, () => {
      for (const x of [x0 + 0.03, x1 - 0.03]) for (const z of [z0 + 0.03, z1 - 0.03]) b.box([x - 0.024, 0, z - 0.024], [x + 0.024, E, z + 0.024], { skip: ['bottom'] });
      for (const y of [0.24, 0.46]) b.box([x0, y - 0.012, z0], [x1, y + 0.012, z1]);
    });
    b.with({ color: BRICK.raw, pattern: PATTERN.none, ink: 'dry-bricks' }, () => {
      for (const y of [0.252, 0.472]) for (let i = 0; i < 6; i++) for (const z of [0.42, 0.6, 0.78]) b.box([x0 + 0.075 + i * 0.1, y, z - 0.06], [x0 + 0.12 + i * 0.1, y + 0.05, z + 0.06], { skip: ['bottom'] });
    });
    // One long slope of tiles, falling away from the house's side.
    const w = x1 - x0 + 0.16, a = 0.28;
    b.with({ color: BRICK.brickDark, pattern: PATTERN.shingles, ink: 'dry-roof' }, () =>
      b.at(compose(translation((x0 + x1) / 2, E + 0.09, (z0 + z1) / 2), rotationZ(-a)), () => b.box([-w / 2, -0.02, -(z1 - z0) / 2 - 0.06], [w / 2, 0.022, (z1 - z0) / 2 + 0.06])),
    );
    return b.build();
  });
}

/** Level 3, a brickworks': the tall stack that goes up out of the kiln's neck (its foot at the origin, the kiln's lip). */
export const STACK_TALL = 1.25;
export function tallStackMesh(): MeshData {
  return cached('works-tall-stack', () => {
    const b = new MeshBuilder({ ink: 'works-tall-stack' });
    b.with({ color: BRICK.brick, pattern: PATTERN.brick, ink: 'stack' }, () => b.lathe([[0.2, -0.1], [0.17, 0.35], [0.13, STACK_TALL - 0.1]], { segments: 14 }));
    b.with({ color: '#f3ead7', pattern: PATTERN.brick, ink: 'stack-ring' }, () => b.lathe([[0.15, STACK_TALL - 0.36], [0.152, STACK_TALL - 0.36], [0.143, STACK_TALL - 0.22], [0.13, STACK_TALL - 0.22]], { segments: 14 }));
    b.with({ color: BRICK.band, pattern: PATTERN.none, ink: 'stack-lip' }, () => b.lathe([[0.13, STACK_TALL - 0.12], [0.18, STACK_TALL - 0.07], [0.18, STACK_TALL], [0.1, STACK_TALL], [0.09, STACK_TALL - 0.08]], { segments: 14 }));
    return b.build();
  });
}
