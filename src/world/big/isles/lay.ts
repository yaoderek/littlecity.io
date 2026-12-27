// The ordinary islands' things laid in the world (World 23): last of all, on the islands' own ground as it still is.
// Owner: World.

import { key, type CellKey } from '@/core/grid';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import type { Block } from '@/core/world';
import type { Isle, IsleKind, Piece } from './isle';

/** An island in the sea: its own grid's first column there, and its things. */
export interface LaidIsle {
  kind: IsleKind;
  x: number;
  z: number;
  groups: Piece[][];
  /** The ground its things were set on, by the square of its grid (`w` wide). */
  w: number;
  height: Uint8Array;
  /** The open place by its shore (./isle.ts), in the sea's columns. */
  stop?: { x: number; z: number };
}
export const laidAt = (i: Isle, x: number, z: number): LaidIsle => ({ kind: i.kind, x, z, groups: i.groups, w: i.w, height: i.height, ...(i.stop ? { stop: { x: x + i.stop.x, z: z + i.stop.z } } : {}) });

/** Lays an island's groups, each whole or not at all: `free` says whether a column may be built on. Returns the next number. */
export function layIsle(
  i: LaidIsle,
  o: { size: number; height: Uint8Array; blocks: Map<CellKey, Block>; floors: Map<CellKey, FloorKind>; edges: Map<number, EdgeKind>; nextSeq: number },
  free: (x: number, z: number) => boolean,
): number {
  let seq = o.nextSeq;
  const ground = (p: { x: number; z: number }): number => o.height[i.x + p.x + (i.z + p.z) * o.size]!;
  for (const g of i.groups) {
    if (!g.every((p) => free(i.x + p.x, i.z + p.z) && ground(p) === i.height[p.x + p.z * i.w])) continue;
    for (const p of g) {
      const y = ground(p) + (p.at === 'block' ? p.up : 0), c = key(i.x + p.x, y, i.z + p.z);
      if (p.at === 'floor') o.floors.set(c, p.kind);
      else if (p.at === 'edge') o.edges.set(c * 2 + p.side, p.kind);
      else if (!o.blocks.has(c)) o.blocks.set(c, { kind: p.kind, color: p.color, rot: 0, seq: seq++, ...(p.style ? { style: p.style } : {}), ...(p.ruin ? { ruin: p.ruin } : {}) });
    }
  }
  return seq;
}
