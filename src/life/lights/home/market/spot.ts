// Where a market post stood when the rules put it up themselves (Home 18; Home 30: an old save's is set down there, and the
// prepared scenes put theirs there): the bare square of land nearest the shore end of her pier (or her quay), on the
// ground, off every path, clear of the landing's fire, wreck and cargo. Built over, it is put up on the next one. Owner: Home. Pure.

import { columnIndex, inColumnBounds, key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import type { Producer } from '@/empire/lights-api';
import { layBeach } from '@/life/lights/beach';
import type { Landing } from '@/life/lights/empire';
import { islandOf } from '@/terrain/land';

/** How far from the pier's head it is looked for (columns). */
const REACH = 12;
/** A pier farther than this from the landing's fire is another town's. */
const HOME_REACH = 40;

/** What it stands clear of: a place and how far round it. */
export interface KeepOff {
  x: number;
  z: number;
  r: number;
}

/** The landing's beach: the wreck on the sand, its cargo, the settlers' places, and the fire. */
export function beachKeepOff(terrain: Terrain, landing: Landing, seed: number): KeepOff[] {
  const b = layBeach(terrain, landing, seed);
  return [
    { x: b.wreck.x, z: b.wreck.z, r: 4.5 },
    { x: landing.fire.x + 0.5, z: landing.fire.z + 0.5, r: 3.5 },
    ...[...b.pile.map((p) => p.at), ...b.strewn.map((p) => p.at), ...b.stand].map((p) => ({ x: p.x, z: p.z, r: 2 })),
  ];
}

const free = (w: World, height: ArrayLike<number>, x: number, z: number): CellKey | null => {
  if (!inColumnBounds(x, z)) return null;
  const h = height[columnIndex(x, z)]!;
  if (h <= 0) return null;
  const c = key(x, h, z);
  return w.blocks.has(c) || w.floors.has(c) ? null : c;
};

/** Its square now: `was` for as long as that is bare; null: no pier, or no bare ground by it. */
export function postSpot(world: World, terrain: Terrain, producers: readonly Pick<Producer, 'kind' | 'at'>[], was: CellKey | null = null, off: readonly KeepOff[] = [], home: { x: number; z: number } | null = null): CellKey | null {
  const height = islandOf(world, terrain).height;
  if (was !== null && free(world, height, keyX(was), keyZ(was)) === was) return was;
  // (Her landing's own: not the pier of a settlement over the water.)
  const far = (p: Pick<Producer, 'at'>): number => (home ? Math.hypot(keyX(p.at) - home.x, keyZ(p.at) - home.z) : 0);
  const own = producers.filter((p) => (p.kind === 'pier' || p.kind === 'quay') && far(p) <= HOME_REACH);
  const pier = own.sort((a, b) => far(a) - far(b)).find((p) => p.kind === 'pier') ?? own[0];
  if (!pier) return null;
  const px = keyX(pier.at), pz = keyZ(pier.at);
  let best: CellKey | null = null, bd = Infinity;
  for (let dz = -REACH; dz <= REACH; dz++)
    for (let dx = -REACH; dx <= REACH; dx++) {
      const x = px + dx, z = pz + dz, c = free(world, height, x, z);
      if (c === null || off.some((o) => Math.hypot(x + 0.9 - o.x, z + 0.5 - o.z) < o.r)) continue;
      // Room round it: a step down or a house right beside it counts against a square.
      let tight = 0;
      for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (free(world, height, x + ax, z + az) === null) tight++;
      const d = Math.hypot(dx, dz) + tight * 0.8;
      if (d < bd) [bd, best] = [d, c];
    }
  return best;
}
