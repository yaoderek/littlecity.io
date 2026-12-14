// (Sea 16) Where a first pier would count: runs of three squares of water straight out from the shore that the
// rules' own test passes (`pierFrame`, `liesAt`, `afloat` of src/empire/lights/sea/steps.ts: her hull afloat off
// the pier's end), tried before anything is marked. Pure: the guide marks the nearest (src/ui/lights/guide), and
// the prepared scenes build it (./scenes.ts). Owner: Sea.

import { key, type CellKey } from '@/core/grid';
import { afloat, liesAt, pierFrame } from '@/empire/lights/sea/steps';

export interface P2 {
  x: number;
  z: number;
}

export interface PierGround {
  /** Open sea there (in bounds, the ground at the water's level). */
  water(x: number, z: number): boolean;
  /** Dry land there. */
  land(x: number, z: number): boolean;
  /** A piece stands in that cell. */
  block(c: CellKey): boolean;
}

const SIDES: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Columns a pier's squares keep off where she is berthed (her hull and room to lie). */
export const BERTH_CLEAR = 3.2;

/**
 * The runs of three free squares, shore to sea, that would make her a pier, nearest `near` first. The look's
 * rule (R-D02): only the landward square touches the shore, the seaward one has open water past it, and no
 * other piece touches the run. The rules' test: off its end her hull lies all over water. `berth`: the squares
 * keep clear of where she is berthed, and a run near it is a little preferred (she will lie beside it).
 */
export function pierRuns(g: PierGround, near: P2, o: { reach?: number; berth?: P2 | null } = {}): P2[][] {
  const reach = o.reach ?? 16;
  const free = (x: number, z: number): boolean => g.water(x, z) && !g.block(key(x, 0, z));
  const found: { run: P2[]; score: number }[] = [];
  const cx = Math.floor(near.x), cz = Math.floor(near.z);
  for (let z = cz - reach; z <= cz + reach; z++)
    for (let x = cx - reach; x <= cx + reach; x++) {
      if (!free(x, z)) continue;
      for (const [dx, dz] of SIDES) {
        // (Out from the shore: the land is behind the first square.)
        if (!g.land(x - dx, z - dz)) continue;
        const run = [0, 1, 2].map((i) => ({ x: x + dx * i, z: z + dz * i }));
        if (!run.every((q) => free(q.x, q.z)) || !free(x + dx * 3, z + dz * 3)) continue;
        // Across it: open water both sides of the second and third squares; no piece beside any of them.
        const ax = dz, az = dx;
        if (run.some((q, i) => [1, -1].some((s) => (i > 0 && !g.water(q.x + ax * s, q.z + az * s)) || g.block(key(q.x + ax * s, 0, q.z + az * s))))) continue;
        if (o.berth && run.some((q) => Math.hypot(q.x + 0.5 - o.berth!.x, q.z + 0.5 - o.berth!.z) < BERTH_CLEAR)) continue;
        const cells = run.map((q) => key(q.x, 0, q.z));
        const frame = pierFrame(cells, cells[2]!);
        const built = (c: CellKey): boolean => cells.includes(c) || g.block(c);
        if (!frame || !liesAt(frame).some((l) => afloat(l, g.water, built))) continue;
        const mid = run[1]!, end = run[2]!;
        const score = Math.hypot(mid.x + 0.5 - near.x, mid.z + 0.5 - near.z) + (o.berth ? 0.5 * Math.hypot(end.x + 0.5 - o.berth.x, end.z + 0.5 - o.berth.z) : 0);
        found.push({ run, score });
      }
    }
  found.sort((a, b) => a.score - b.score);
  return found.map((f) => f.run);
}
