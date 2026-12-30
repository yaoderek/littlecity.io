// Goldacre (World 26): Derek's own wheat fields from Global Village (after a post by 小鱼), set into the hillside of a
// continent, as a port of the far sea. Owner: World.
//
// The post stands as it was built: a round bowl of golden terraces falling from a wooded ridge, the timber village down the
// middle of it, its sandbar and pier. The fields go on from it both ways: west over the whole flank of the hill to a second
// mill and a barnyard, east to a farm above the shore. From the sea it is one gold hillside under a dark line of trees.

import type { CellKey } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import type { NearPlace, NearThing } from '@/world/big/near-places';
import { attempt, each, styledAt } from '../../../wonders/kit';
import { CODES } from '../codes';
import { port } from '../heart';

const A = 96;
const OX = 33, OZ = 24;
/** The village's own timber houses: their style and two colours. */
const TIMBER = 4, WARM = [5, 6] as const;

const ease = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** The ridge the wood stands on, along the hill. */
const crest = (x: number): number => 33 + 2.2 * Math.sin((x - 34) * 0.1);
const WEST = 7, EAST = 90;

function around(x: number, z: number): number {
  if (x < WEST || x > EAST) return 0;
  // (East of the village the fishing hamlet that is there already keeps its shore.)
  if (x > 73 && z < 45) return 0;
  const top = 9.4 * Math.min(1, 0.12 + ease((x - WEST) / 20)) * Math.min(1, 0.2 + ease((EAST + 1 - x) / 20)), c = crest(x), s = z - c;
  if (s < 0) {
    const h = top + s * 0.62;
    return h < 2.2 ? 0 : h;
  }
  const shore = 62 + 2.2 * Math.sin(x * 0.21) - 9 * (1 - ease((x - WEST) / 13)) - 5 * ease((x - 80) / 10);
  if (z > shore) return 0;
  // Terraces: long folds across the slope, so that their edges run in curves, not in rows.
  const fold = 0.9 * Math.sin(x * 0.23 + z * 0.07) * Math.min(1, s / 6);
  return Math.max(1, Math.min(top, 1 + (top - 0.6) * (1 - s / (shore - c + 1)) ** 0.92 + fold));
}
/** The water before it: what the coast had there is open sea now. */
const harbour = (x: number, z: number): boolean => x >= 12 && x < 88 && z >= 54 && z < 86;

/** Two lanes down the new fields, winding, and one along them to the village. */
const laneW = (z: number): number => Math.round(23 + 3 * Math.sin(z * 0.16));
const laneE = (z: number): number => Math.round(81 + 1.6 * Math.sin(z * 0.2));
const along = (x: number): number => Math.round(48 + 2 * Math.sin(x * 0.18));

const LAMPS: readonly (readonly [number, number])[] = [[60.4, 60.4], [64.6, 60.4], [58.5, 65.5], [66.5, 65.5], [24.5, 60.4]];
const THINGS: readonly NearThing[] = [
  { kind: 'goods', x: 60.5, z: 65.4, look: 0 },
  { kind: 'goods', x: 64.6, z: 65.4, look: 1 },
  { kind: 'hay', x: 56.5, z: 60.5, look: 0 },
  { kind: 'hay', x: 19.5, z: 50.5, look: 1 },
  { kind: 'hay', x: 17.5, z: 52.5, look: 0 },
  { kind: 'hay', x: 28.5, z: 44.5, look: 1 },
  { kind: 'hay', x: 84.5, z: 50.5, look: 0 },
  { kind: 'afloat', x: 57, z: 68, yaw: 1.2, look: 2 },
  { kind: 'afloat', x: 50, z: 67.6, yaw: 1.7, look: 0 },
  { kind: 'afloat', x: 58.6, z: 62.4, yaw: 0.3, look: 4 },
  ...LAMPS.map(([x, z]) => ({ kind: 'lamp' as const, x, z })),
];

export function goldacre(): NearPlace {
  const p = port({ name: 'Goldacre', code: CODES.wheat, across: A, ox: OX, oz: OZ, seed: 0x601d, around }, (b, roll, own) => {
    const free = (x: number, z: number): boolean => {
      const y = b.ground(x, z), c = b.cell(x, y, z);
      return y > 0 && !own(x, z) && !b.world.blocks.has(c) && !b.world.floors.has(c);
    };
    const house = (x: number, z: number, floors: number, color: number): void => {
      if (!free(x, z)) return;
      const y = b.ground(x, z);
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, TIMBER, color));
    };
    /** A barn: one long roof on level ground (what is not level is left out). */
    const barn = (x: number, z: number, w: number, d: number, color: number): void => {
      const y = b.ground(x, z);
      each(x, z, x + w - 1, z + d - 1, (i, k) => void (b.ground(i, k) === y && house(i, k, 1, color)));
    };
    const mill = (x: number, z: number): void => void (free(x, z) && attempt(() => b.stack('windmill', x, z, { floors: 2 })));

    // The barnyard in the middle of the western fields, its mill above it; a farm on the eastern shore; a mill on that side.
    barn(18, 47, 3, 2, WARM[0]);
    barn(26, 50, 2, 2, WARM[1]);
    barn(20, 52, 2, 1, WARM[0]);
    house(28, 47, 2, WARM[0]);
    house(29, 47, 1, WARM[1]);
    mill(20, 36);
    mill(13, 41);
    mill(28, 37);
    barn(83, 52, 3, 2, WARM[1]);
    house(79, 55, 2, WARM[0]);
    mill(84, 47);
    // Lonely farms among the wheat.
    for (const [x, z] of [[31, 40], [32, 57], [12, 50], [16, 57]] as const) {
      house(x, z, 1, WARM[roll() < 0.5 ? 0 : 1]);
      if (roll() < 0.6) house(x + 1, z, 1, WARM[0]);
    }
    // The lanes, and at the foot of the western one its own landing.
    const path = (x: number, z: number): void => void (free(x, z) && attempt(() => b.path(x, z)));
    for (let z = 34; z < 64; z++) {
      path(laneW(z), z);
      if (laneW(z) !== laneW(z + 1)) path(laneW(z + 1), z);
      if (z > 45) path(laneE(z), z);
    }
    for (let x = 12; x < 90; x++) path(x, along(x));

    // The wood along the ridge and down behind it; hedgerow trees where a field ends.
    for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) {
      if (!free(x, z)) continue;
      const s = z - crest(x), edge = Math.min(x - WEST, EAST - x);
      const want = s < 1.5 ? 0.62 : s < 4 ? 0.28 : edge < 3 ? 0.3 : (x + 2 * z) % 17 === 0 && z % 9 < 4 ? 0.45 : 0.006;
      if (roll() < want) attempt(() => b.put('tree', x, z));
    }
    // And wheat on all the rest.
    for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) if (free(x, z) && z - crest(x) > 1) wheat(b, x, z);
    return [] as (readonly [CellKey, number])[];
  });
  const clear = new Uint8Array(A * A);
  for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) if (harbour(x, z) && !p.height[x + z * A]) clear[x + z * A] = 1;
  return {
    ...p,
    clear,
    middle: { x: 61, z: 46 },
    berth: { x: 62, z: 68 },
    trader: { x: 72.5, z: 65.5, heading: 350 },
    deed: { x: 55, z: 70 },
    banner: { x: 61, y: 1, z: 60 },
    lamp: { x: 61.5, y: 10, z: 32.5 },
    lit: [{ x: 54, z: 48, r: 46 }],
    things: THINGS,
    glow: { x: 61, y: 6, z: 48, reach: 20 },
    gleams: LAMPS.map(([x, z]) => ({ x, z: z + 1.2, long: 3, wide: 0.34, south: true as const })),
  };
}

function wheat(b: TownBuilder, x: number, z: number): void {
  attempt(() => b.garden(x, z));
}
