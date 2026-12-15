// The chart's regions, found by file name: every `./<id>.region.ts` (./region.ts). Owner: World.

import { BLOCK } from '../chart';
import type { Region } from './region';

const modules = import.meta.glob<{ default: Region }>('./*.region.ts', { eager: true });

/** Every region with a table, sorted by id. */
export const REGIONS: readonly Region[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => (a.id < b.id ? -1 : 1));

/** The region a column lies in, or null (the near sea, or a block with no table yet). */
export function regionOf(x: number, z: number): Region | null {
  const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK);
  return REGIONS.find((r) => r.block[0] === bx && r.block[1] === bz) ?? null;
}

export type { Region, RoadLight } from './region';
