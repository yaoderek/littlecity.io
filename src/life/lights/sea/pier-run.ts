// (Sea 16) Where a first pier would count: runs of three squares of water straight out from the shore that the
// rules' own test passes (`pierFrame`, `liesAt`, `afloat` of src/empire/lights/sea/steps.ts: her hull afloat
// alongside the pier's head), tried before anything is marked. Pure: the guide marks the nearest
// (src/ui/lights/guide), and the prepared scenes build it (./scenes.ts). (Sea 16b) Nearest as she would be
// brought round to it, over water: never a run a short line away across a spit she would sail all round.
// Owner: Sea.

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

/** Columns a pier's squares keep off the wreck where she lies on the beach (under and beside her hull). */
export const WRECK_CLEAR = 3;

/**
 * The runs of three free squares, shore to sea, that would make her a pier, nearest `near` (the wreck) first:
 * by the way over water from the sea beside her to the run's head (its seaward square), the straight line only
 * between runs equally far. A run she cannot reach by water at all is never offered. The look's rule (R-D02):
 * only the landward square touches the shore, the seaward one has open water past it, and no other piece
 * touches the run. The rules' test: her hull lies all over water alongside its head. `berth`: unused since
 * Sea 16b (she lies alongside whichever pier is built); kept for the guide's call.
 */
export function pierRuns(g: PierGround, near: P2, o: { reach?: number; berth?: P2 | null } = {}): P2[][] {
  const reach = o.reach ?? 16;
  const free = (x: number, z: number): boolean => g.water(x, z) && !g.block(key(x, 0, z));
  const found: { run: P2[]; score: number }[] = [];
  const cx = Math.floor(near.x), cz = Math.floor(near.z);
  const way = wayOver(g, near, reach + 4);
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
        if (run.some((q) => Math.hypot(q.x + 0.5 - near.x, q.z + 0.5 - near.z) < WRECK_CLEAR)) continue;
        const cells = run.map((q) => key(q.x, 0, q.z));
        const frame = pierFrame(cells, cells[2]!);
        const built = (c: CellKey): boolean => cells.includes(c) || g.block(c);
        if (!frame || !liesAt(frame).some((l) => afloat(l, g.water, built))) continue;
        const mid = run[1]!, end = run[2]!;
        const steps = way(end.x, end.z);
        if (steps === null) continue;
        found.push({ run, score: steps + 0.01 * Math.hypot(mid.x + 0.5 - near.x, mid.z + 0.5 - near.z) });
      }
    }
  found.sort((a, b) => a.score - b.score);
  return found.map((f) => f.run);
}

/**
 * Steps over open water (no piece in it) from the sea beside `near` to each square within `reach` of it, by
 * sides and corners alike: null where no water way reaches. The way starts from the water nearest her (she lies
 * on the sand; within three columns), each start counted as far as it is from her.
 */
export function wayOver(g: PierGround, near: P2, reach: number): (x: number, z: number) => number | null {
  const cx = Math.floor(near.x), cz = Math.floor(near.z), n = reach * 2 + 1;
  const at = (x: number, z: number): number => (x - cx + reach) + (z - cz + reach) * n;
  const inBox = (x: number, z: number): boolean => Math.abs(x - cx) <= reach && Math.abs(z - cz) <= reach;
  const open = (x: number, z: number): boolean => inBox(x, z) && g.water(x, z) && !g.block(key(x, 0, z));
  const dist = new Float32Array(n * n).fill(Infinity);
  const todo: [number, number][] = [];
  // (From the water nearest her only: never from a lake behind the sand, or the sea across a spit.)
  let first = Infinity;
  for (let z = cz - 3; z <= cz + 3; z++) for (let x = cx - 3; x <= cx + 3; x++) if (open(x, z)) first = Math.min(first, Math.hypot(x + 0.5 - near.x, z + 0.5 - near.z));
  for (let z = cz - 3; z <= cz + 3; z++)
    for (let x = cx - 3; x <= cx + 3; x++) {
      const d = Math.hypot(x + 0.5 - near.x, z + 0.5 - near.z);
      if (d <= Math.min(3, first + 0.75) && open(x, z)) [dist[at(x, z)], todo[todo.length]] = [d, [x, z]];
    }
  // (A few hundred squares: the nearest not yet settled, found by a plain look along the list.)
  const done = new Uint8Array(n * n);
  while (todo.length) {
    let k = 0;
    for (let i = 1; i < todo.length; i++) if (dist[at(...todo[i]!)]! < dist[at(...todo[k]!)]!) k = i;
    const [x, z] = todo[k]!;
    todo[k] = todo[todo.length - 1]!;
    todo.pop();
    const i0 = at(x, z);
    if (done[i0]) continue;
    done[i0] = 1;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dz) || !open(x + dx, z + dz)) continue;
        // (By a corner only past open water on both sides: never through a gap between two pieces of land.)
        if (dx && dz && !(open(x + dx, z) && open(x, z + dz))) continue;
        const j = at(x + dx, z + dz), d = dist[i0]! + (dx && dz ? Math.SQRT2 : 1);
        if (d < dist[j]!) [dist[j], todo[todo.length]] = [d, [x + dx, z + dz]];
      }
  }
  return (x, z) => (inBox(x, z) && Number.isFinite(dist[at(x, z)]!) ? dist[at(x, z)]! : null);
}
