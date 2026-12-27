// The block a ball burst on (Platform 37): soot lies on that block's own face, no wider than it, and goes when it does. It hung
// in the air by a fort's guns for a quarter of a minute after the wall it was on had fallen.
// The world is the stage's as last told (./blast.show.ts, each time it changes).

import { CELL_H, key } from '@/core/grid';
import type { World } from '@/core/world';
import type { LifeStage } from '@/life/api';
import { ruinStage } from '@/world/damage';
import type { Face } from './solid';

/** (Platform 37) What lies on the world itself (soot on a block's face): never grown with the view's zoom (../fleet/readable.ts). */
export const LAID = 'laid-scorch';

const worlds = new WeakMap<LifeStage, World>();
export const tellWorld = (stage: LifeStage, w: World): void => void worlds.set(stage, w);

export interface Laid {
  x: number;
  y: number;
  z: number;
  wide: number;
  /** Whether the block it lies on still stands. */
  stands(): boolean;
}

/** Where soot lies for a ball that burst in the block at (x, y, z), on its face looking (nx, nz); null: no such block, or that face is not open. */
export function laidOn(stage: LifeStage, x: number, y: number, z: number, { nx, nz }: Face): Laid | null {
  const cx = Math.floor(x), cy = Math.floor(y / CELL_H), cz = Math.floor(z);
  const up = (a: number, b: number, c: number): boolean => {
    const bl = worlds.get(stage)?.blocks.get(key(a, b, c));
    return !!bl && ruinStage(bl.ruin) < 3;
  };
  if (!up(cx, cy, cz) || up(cx + nx, cy, cz + nz)) return null;
  return { x: cx + 0.5 + nx * 0.5, y: (cy + 0.5) * CELL_H, z: cz + 0.5 + nz * 0.5, wide: Math.min(1, CELL_H) * 0.95, stands: () => up(cx, cy, cz) };
}
