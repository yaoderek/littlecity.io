// The land under what falls, and what it lands on (Fighting 38). Owner: Lighthouses.

import { CELL_H, key, SEA_Y, SIZE_Y, type CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { mischiefOf } from '@/life/mischief/director';
import type { ShapePlan } from '@/resolve/plan';
import monuments from '../../wonders/mending/monuments.rules';
import type { FallWorld } from './fall';

export interface Foot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** The land and the sea as they lie from a foot. */
export function landFrom(shape: ShapePlan, { x, y, z, yaw }: Foot): FallWorld {
  const land = shape.terrain, size = land.height.length ** 0.5, c = Math.cos(yaw), s = Math.sin(yaw);
  return {
    sea: SEA_Y - y,
    ground(lx, lz) {
      const gx = Math.floor(x + lx * c + lz * s), gz = Math.floor(z + lz * c - lx * s);
      const h = gx < 0 || gz < 0 || gx >= size || gz >= size ? 0 : land.height[gx + gz * size]!;
      return h > 0 ? h * CELL_H - y : null;
    },
  };
}

/** What a stone lands on is rubble: every block of the world's over the ground there (never hers). */
export function crushOn(stage: LifeStage, shape: ShapePlan, cx: number, cz: number, r: number): void {
  const cells: CellKey[] = [], blocks = shape.world.blocks, land = shape.terrain, size = land.height.length ** 0.5;
  const e = empireOf(stage) as unknown as Empire | null, own = e && contentOf(e, monuments);
  for (let gz = Math.floor(cz - r); gz <= cz + r; gz++) for (let gx = Math.floor(cx - r); gx <= cx + r; gx++) {
    if (gx < 0 || gz < 0 || gx >= size || gz >= size) continue;
    for (let gy = land.height[gx + gz * size]!, top = Math.min(SIZE_Y, gy + 6); gy < top; gy++) {
      const c = key(gx, gy, gz), b = blocks.get(c);
      if (b && (own?.worlds(b.seq) ?? true)) cells.push(c);
    }
  }
  if (cells.length) mischiefOf(stage).crushNow(cells);
}
