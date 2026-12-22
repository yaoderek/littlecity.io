// The market post (Home 18), meshes only: the Free game's own market stall, and beside it the big scales it goes by: a post
// with a beam, a stack of Blocks in one pan and gold in the other. The beam tips as Blocks grow dear or cheap (the pan of
// Blocks goes down as they grow dear). Origin: the middle of its square's floor; the counter faces south. Owner: Home.

import { S } from '@/core/grid';
import { translation, type Vec3 } from '@/core/mat4';
import { drawStall } from '@/gen/stall/draw';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { PALETTE } from '@/style/palette';
import { cached } from './art';
import { YARD } from './work-yard';

/** The scales, from the stall's middle: the post's foot, the beam's height, each pan's distance along it and drop below. */
export const SCALES = { x: 0.78, z: 0.12, y: 1.16, arm: 0.36, drop: 0.5 } as const;
/** How far the beam tips at the most (radians). */
export const TIP = 0.3;

const ROPE = '#d9c7a0';
const BRASS = '#d9a63a';
/** The Blocks in the pan: the brown of the interface's own picture of them, so they are not taken for the gold. */
const BLOCKS = '#a8713f';

/** What stands still: the stall, the scales' post on its step, a crate of Blocks and a money chest before the counter. */
export function marketPostMesh(): MeshData {
  return cached('market-post', () => {
    const b = new MeshBuilder({ ink: 'market-post' });
    b.at(translation(-0.12, 0, 0), () => drawStall(b, { role: 'market-stall', goods: 'pots', front: S, seed: 0.37, color: 4 }));
    b.at(translation(SCALES.x, 0, SCALES.z), () => {
      b.with({ color: PALETTE.stone, pattern: PATTERN.none, ink: 'step' }, () => b.box([-0.15, 0, -0.15], [0.15, 0.07, 0.15], { skip: ['bottom'] }));
      b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'post' }, () => {
        b.box([-0.032, 0.07, -0.032], [0.032, SCALES.y + 0.06, 0.032], { skip: ['bottom'] });
        for (const s of [-1, 1]) stick(b, [s * 0.12, 0.08, 0], [0, 0.32, 0], 0.017);
      });
      b.with({ color: BRASS, pattern: PATTERN.none, ink: 'finial' }, () => b.lathe([[0.022, SCALES.y + 0.06], [0.045, SCALES.y + 0.1], [0.03, SCALES.y + 0.15], [0, SCALES.y + 0.17]], { segments: 10 }));
    });
    return b.build();
  });
}

/** The beam, its middle on the origin, along X. */
export function beamMesh(): MeshData {
  return cached('market-beam', () => {
    const b = new MeshBuilder({ ink: 'market-beam' });
    b.with({ color: BRASS, pattern: PATTERN.none, ink: 'beam' }, () => {
      b.box([-SCALES.arm - 0.03, -0.018, -0.02], [SCALES.arm + 0.03, 0.018, 0.02]);
      b.box([-0.045, -0.045, -0.034], [0.045, 0.045, 0.034]);
    });
    return b.build();
  });
}

const pan = (b: MeshBuilder): void => {
  const y = -SCALES.drop, r = 0.17;
  b.with({ color: ROPE, pattern: PATTERN.none, ink: 'cords' }, () => {
    for (const [x, z] of [[-r, 0], [r, 0], [0, r]] as [number, number][]) stick(b, [0, 0, 0], [x * 0.95, y + 0.02, z * 0.95] as Vec3, 0.008);
  });
  b.with({ color: BRASS, pattern: PATTERN.none, ink: 'pan' }, () => b.lathe([[0, y - 0.03], [0.1, y - 0.025], [r, y + 0.015], [r - 0.012, y + 0.02], [0, y - 0.012]], { segments: 14 }));
};

/** A pan hung from the origin: the Blocks' (three squared blocks, the interface's own picture of them), or the gold's. */
export function panMesh(of: 'blocks' | 'gold'): MeshData {
  return cached(`market-pan-${of}`, () => {
    const b = new MeshBuilder({ ink: `market-pan-${of}` });
    pan(b);
    const y = -SCALES.drop - 0.005;
    if (of === 'blocks') {
      b.with({ color: BLOCKS, pattern: PATTERN.none, ink: 'blocks' }, () => {
        b.box([-0.105, y, -0.05], [-0.005, y + 0.09, 0.05]);
        b.box([0.005, y, -0.05], [0.105, y + 0.09, 0.05]);
        b.box([-0.05, y + 0.093, -0.05], [0.05, y + 0.18, 0.05]);
      });
    } else {
      b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: 'gold' }, () => {
        for (const [x, z, n] of [[-0.055, 0.01, 4], [0.05, 0.03, 3], [0.0, -0.05, 5]] as const)
          for (let i = 0; i < n; i++) b.at(translation(x + (i % 2) * 0.006, y + i * 0.024, z), () => b.lathe([[0.043, 0], [0.043, 0.021], [0, 0.021]], { segments: 10 }));
      });
    }
    return b.build();
  });
}
