// Her harbour's water as a building is set down on it (Home 18, 30): the ways of every pier and slip, what is built, the hulls
// lying there, her light. Read off the show for @/empire/lights/home/great-sites.ts. Owner: Home.

import { columnIndex, inColumnBounds, key } from '@/core/grid';
import type { Harbourside, Way } from '@/empire/lights/home/great-sites';
import type { LifeStage } from '@/life/api';
import { raidsOf } from '@/life/raid/raids';
import { floatsOf } from '@/life/ships/news';
import type { ShipyardChain, YardGeo } from '@/life/town/chains/shipyard';
import type { ShapePlan } from '@/resolve/plan';
import { islandOf } from '@/terrain/land';
import { builtColumns } from '@/world/standing';
import { fleetOf } from '../../ships/fleet.system';
import { pierOfHead, pierOfYard } from '../../ships/harbour';
import { shipsOf } from '../../ships/show';
import { seaOf } from '../../sea/show';

/** Every slip of hers: a yard of pieces, or the Free game's own (a wide dock and its warehouse). */
export function yardGeos(stage: LifeStage): YardGeo[] {
  const chain = raidsOf(stage).board?.chains.find((c) => c.id === 'shipyard') as ShipyardChain | undefined;
  return [...(shipsOf(stage)?.pieceYards().map((y) => y.geo) ?? []), ...(chain?.yards.filter((y) => !y.dead).map((y) => y.geo) ?? [])];
}

/** The ways in and out of her piers and slips, which nothing is built across. */
export function waysOf(stage: LifeStage, shape: ShapePlan): Way[] {
  const show = shipsOf(stage);
  if (!show) return [];
  const out: Way[] = yardGeos(stage).map(pierOfYard);
  const q = show.quay();
  if (q) {
    const height = islandOf(shape.world, shape.facts.terrain).height, size = show.size;
    const pier = q.pier ? pierOfHead(q.shore, (x, z) => shape.kinds.get(key(x, 0, z)) === 'dock', (x, z) => (height[x + z * size] ?? 0) > 0) : null;
    out.push(pier ?? { x: q.shore.x, z: q.shore.z, dx: Math.sign((q.open % size) - (q.water % size)), dz: Math.sign(Math.floor(q.open / size) - Math.floor(q.water / size)), n: 2, w: 1 });
  }
  return out;
}

/** The harbour as it is now; null: the ships' show is not up yet. */
export function harboursideOf(stage: LifeStage, shape: ShapePlan): Harbourside | null {
  const show = shipsOf(stage);
  if (!show) return null;
  const { floors } = shape.world, columns = builtColumns(shape.world), size = show.size;
  const height = islandOf(shape.world, shape.facts.terrain).height;
  const at = (x: number, z: number): number => (x < 2 || z < 2 || x >= size - 2 || z >= size - 2 || !inColumnBounds(x, z) ? -1 : (height[columnIndex(x, z)] ?? -1));
  // Nor on any hull lying at her pier or off it, with water round her.
  const hulls = [...fleetOf(stage), ...(seaOf(stage)?.voyage ? [seaOf(stage)!.voyage.boat] : [])];
  const moored = floatsOf(stage).filter(([, f]) => f.speed < 0.05);
  const lies = (x: number, z: number): boolean => moored.some(([, f]) => Math.hypot(f.x - x - 0.5, f.z - z - 0.5) < 1.6) || hulls.some((h) => Math.hypot(h.x - x - 0.5, h.z - z - 0.5) < 3.2);
  return {
    water: (x, z) => at(x, z) === 0,
    land: (x, z) => at(x, z) > 0,
    free: (x, z) => !columns.has(columnIndex(x, z)) && !floors.has(key(x, 0, z)) && show.lit(x, z) && !lies(x, z),
    why: (x, z) => (columns.has(columnIndex(x, z)) || floors.has(key(x, 0, z)) ? null : !show.lit(x, z) ? 'dark' : lies(x, z) ? 'ship' : null),
    ways: waysOf(stage, shape),
  };
}
