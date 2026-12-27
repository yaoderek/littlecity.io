// The islands just past the first town's own (World 21, landing 11): what grows on them. Owner: World.
//
// Drawn bare, an island of the bands is a green table. These near ones, which stand behind the town as she sails in,
// get woods: groves with clear glades between, thick on the high ground and thinning to the beach, nothing within a
// step of a building or on a shore. Trees only: what is to be found on an island is another's to lay.

import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import { MAT, type Block } from '@/core/world';

/** How near the town an island's middle must be, how much of its grass is under trees at most, columns kept clear round a piece. */
const NEAR = 105, THICK = 0.62, CLEAR = 2;

/** Slow noise, 0 to 1, `s` columns to a swell. */
function swell(seed: number, x: number, z: number, s: number): number {
  const u = x / s, v = z / s, i = Math.floor(u), j = Math.floor(v), e = (t: number): number => t * t * (3 - 2 * t);
  const a = u - i, b = v - j, at = (p: number, q: number): number => rand(seed, 'green', p, q);
  const top = at(i, j) + (at(i + 1, j) - at(i, j)) * e(a), low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * e(a);
  return top + (low - top) * e(b);
}

export function greenLands(o: {
  seed: number;
  size: number;
  height: Uint8Array;
  material: Uint8Array;
  owner: { readonly [c: number]: number };
  lands: readonly { id: number; band: string; x: number; z: number; box: readonly number[]; theirs?: true }[];
  /** The composed town's middle; its own land and its isles' are its own. */
  town: { x: number; z: number; landmass: number };
  blocks: Map<CellKey, Block>;
  nextSeq: number;
}): number {
  const { size, height, material, blocks } = o;
  let seq = o.nextSeq;
  const near = o.lands.filter((l) => l.band !== 'landing' && l.band !== 'capital' && !l.theirs && l.id !== o.town.landmass && Math.hypot(l.x - o.town.x, l.z - o.town.z) < NEAR);
  if (!near.length) return seq;
  const built = new Set<number>();
  for (const [c] of blocks)
    for (let dz = -CLEAR; dz <= CLEAR; dz++) for (let dx = -CLEAR; dx <= CLEAR; dx++) built.add(keyX(c) + dx + (keyZ(c) + dz) * size);
  for (const l of near) {
    const [x0, z0, x1, z1] = l.box as readonly [number, number, number, number];
    for (let z = Math.max(1, z0); z <= Math.min(size - 2, z1); z++) for (let x = Math.max(1, x0); x <= Math.min(size - 2, x1); x++) {
      const c = x + z * size, h = height[c]!;
      if (!h || o.owner[c] !== l.id || material[c] !== MAT.grass || built.has(c)) continue;
      if ([c - 1, c + 1, c - size, c + size].some((n) => height[n] === 0)) continue;
      const grove = swell(o.seed, x, z, 6.5) * 0.75 + swell(o.seed + 1, x, z, 2.6) * 0.25 + Math.min(3, h - 1) * 0.045;
      if (rand(o.seed, 'tree', x, z) < THICK * Math.min(1, Math.max(0, (grove - 0.5) * 6))) blocks.set(key(x, h, z), { kind: 'tree', color: 0, rot: 0, seq: seq++ });
    }
  }
  return seq;
}
