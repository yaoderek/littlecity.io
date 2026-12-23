// Where a blown-down tower's rubble may lie (Look 06). Owner: Mischief. Pure.
//
// A tower that comes down falls toward the side it was hit on (the ruin keeps the way: world/damage.ts `fall`)
// and lies along the ground there, a few columns out. What stands on those columns decides where its pieces can
// lie, so they belong to what the structure's drawing reads: its content hash covers them (resolve/engine/hash.ts),
// and only a blown-down tower's.

import { DIR4, keyX, keyY, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import type { StructureKind } from '@/core/kinds';
import type { World } from '@/core/world';
import { ruinCause, ruinFall, ruinMending, ruinStage } from './damage';

/** One hollow shaft of masonry on one column: it comes down in one piece, breaking as it lands. */
export const SHAFT_KINDS: ReadonlySet<StructureKind> = new Set<StructureKind>(['tower', 'lighthouse', 'windmill']);

/** How many columns out from its foot a fallen tower lies, at most. */
export const RUBBLE_REACH = 4;

/** The way a structure's shaft came down (0–3 = N, E, S, W), or -1: not a fallen shaft, being mended, or not said (an old save's). */
export function shaftFall(s: { kind: StructureKind; cells: readonly CellKey[] }, world: World): Dir4 | -1 {
  if (!SHAFT_KINDS.has(s.kind)) return -1;
  let low = Infinity;
  let dir = -1;
  for (const c of s.cells) {
    const r = world.blocks.get(c)?.ruin;
    if (!r) continue;
    if (ruinMending(r)) return -1;
    // The lowest block destroyed: the last hit that brought it down.
    if (ruinStage(r) === 3 && ruinCause(r) === 'blast' && keyY(c) < low) {
      low = keyY(c);
      dir = ruinFall(r);
    }
  }
  return dir as Dir4 | -1;
}

/** The columns its rubble may lie on: three wide, out from its foot the way it fell. */
export function rubbleColumns(cell: CellKey, dir: Dir4): [number, number][] {
  const [dx, dz] = DIR4[dir]!;
  const out: [number, number][] = [];
  for (let i = 0; i <= RUBBLE_REACH; i++) for (let j = -1; j <= 1; j++) {
    if (i === 0 && j === 0) continue;
    out.push([keyX(cell) + dx * i - dz * j, keyZ(cell) + dz * i + dx * j]);
  }
  return out;
}
