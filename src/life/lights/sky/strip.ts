// Where a runway lies (Fighting 48): its middle line, its ends, and whether a point is over it. Pure. Owner: Fighting.
import { CELL_H, DIR4, keyX, keyY, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { wholeCells } from '@/core/whole';
import type { World } from '@/core/world';
import { cellsOfKind } from '@/world/standing';

/** Rows of the hangar, rows in all, squares across; the row a plane stands on. */
export const STRIP = { shed: 3, long: 12, wide: 3, stand: 4.1 } as const;

export interface Strip {
  first: CellKey;
  rot: Dir4;
  /** The middle of its first row, and the ground's height there (world units). */
  x: number;
  y: number;
  z: number;
  /** The way she takes off, and that way in degrees (0 north, 90 west). */
  ax: number;
  az: number;
  heading: number;
}

/** The runway whose first square this is. */
export function stripAt(first: CellKey, rot: Dir4): Strip {
  const [ax, az] = DIR4[rot]!, [sx, sz] = DIR4[((rot + 1) & 3) as Dir4]!;
  return { first, rot, x: keyX(first) + 0.5 + sx, y: keyY(first) * CELL_H, z: keyZ(first) + 0.5 + sz, ax, az, heading: ((Math.atan2(-ax, -az) * 180) / Math.PI + 360) % 360 };
}
/** Every runway standing whole. */
export function stripsOf(world: World): Strip[] {
  const out: Strip[] = [];
  for (const c of cellsOfKind(world, 'runway')) {
    const b = world.blocks.get(c)!;
    if (b.color !== 0) continue;
    const all = wholeCells('runway', c, b.rot as Dir4);
    if (all?.every((o) => world.blocks.get(o)?.kind === 'runway')) out.push(stripAt(c, b.rot as Dir4));
  }
  return out;
}
/** A point along its line (rows from its first), so far to the right of it. */
export const onStrip = (s: Strip, along: number, side = 0): { x: number; z: number } => ({ x: s.x + s.ax * along - s.az * side, z: s.z + s.az * along + s.ax * side });
/** Rows along it and squares to the side of a point. */
export const alongStrip = (s: Strip, x: number, z: number): { along: number; side: number } => ({ along: (x - s.x) * s.ax + (z - s.z) * s.az, side: -(x - s.x) * s.az + (z - s.z) * s.ax });
/** Columns from a point to its edge (0: over it). */
export function offStrip(s: Strip, x: number, z: number): number {
  const { along, side } = alongStrip(s, x, z);
  return Math.hypot(Math.max(0, -0.5 - along, along - STRIP.long + 0.5), Math.max(0, Math.abs(side) - STRIP.wide / 2));
}
