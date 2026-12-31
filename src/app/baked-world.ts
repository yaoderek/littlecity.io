// (Platform 44) The start every new Empire has, as the beta's build wrote it down (tools/bake-world.main.ts): the world it opens in
// (src/world/big/baked.ts), the walled city's stretches, and its own island worked out and dressed (src/resolve/ready-made.ts).
// The page sends for the file before the game's own code (tools/empire-beta/start.js) and hands it over here. No such file (the
// dev site, a dev server), or it did not come: null, and all of it is made as before.

import type { CellKey } from '@/core/grid';
import { fromPlain } from '@/core/plain';
import type { World } from '@/core/world';
import type { Light } from '@/empire/light';
import { giveLevels } from '@/life/lights/fighting/last-battle/city';
import { giveColumns, giveStretches, type rowColumns, type wallColumns } from '@/life/lights/wonders/walled-city/whole';
import type { ShapePlan } from '@/resolve/plan';
import { setReadyMade, type ReadyDistrict } from '@/resolve/ready-made';
import { unpackRuns, unpackWorld } from '@/world/big/baked';
import type { EmpireWorld } from '@/world/big/empire-world';

export interface BakedPlans {
  districts: ReadyDistrict[];
  walls: ReturnType<typeof wallColumns>;
  rows: ReturnType<typeof rowColumns>;
  /** The great buildings' blocks by their levels, by name. */
  levels: [string, number[][]][];
  /** The lights of the buildings in the districts that wait for the worker (all within SHAPE_NEAR), by a block of each. */
  lights: [CellKey, Light][];
}
interface Parts {
  worldSoon?: Promise<ArrayBuffer | null> | null;
}
const parts = (): Parts | undefined => (globalThis as { lcParts?: Parts }).lcParts;

/** The file is on its way: nobody need begin making the world. */
export const bakedComes = (): boolean => !!parts()?.worldSoon;

/** The world of `seed` landed as `landing`, if that is the one in the file (once: the file is let go). */
export async function bakedWorld(seed: number, landing: number): Promise<EmpireWorld | null> {
  const p = parts(), soon = p?.worldSoon;
  if (!p || !soon) return null;
  p.worldSoon = null;
  try {
    const file = await soon, [world, stretches, plans] = (file && unpackRuns(file)) ?? [];
    const g = world && stretches && plans ? unpackWorld(world, seed, landing) : null;
    if (!g) return null;
    giveStretches(new Uint8Array(stretches!));
    const { districts, walls, rows, levels, lights } = fromPlain(new TextDecoder().decode(plans)) as BakedPlans;
    giveColumns({ walls, rows });
    giveLevels(levels);
    setReadyMade(districts);
    owed = lights;
    return g;
  } catch (error) {
    console.warn('the world is made here', error);
    return null;
  }
}
let owed: BakedPlans['lights'] | null = null;
/** The first shape may be the near districts only: the others' lights are known. */
export const lightsKnown = (): boolean => owed !== null;
/** The lights of what stands but is not worked out yet: the rules see every place lit from the first look on, as if it were. */
export function lightsOwed(world: World, shape: ShapePlan): Light[] {
  if (!owed?.length) return [];
  owed = owed.filter(([c]) => shape.structureAt.get(c) === undefined && world.blocks.has(c));
  return owed.map(([, l]) => l);
}
/** The game has its first shape: what of the plans was not taken is let go. */
export const bakedTaken = (): void => setReadyMade(null);
