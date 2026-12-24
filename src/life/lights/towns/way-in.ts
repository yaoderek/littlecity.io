// A trader's way to the player's shore and how she lies there (Neighbours 04; Sea 43, out of ./start.ts). Owner: Towns. Pure:
// the world's plan, its heights, what stands on the water, the hulls lying there. In this order:
//
//   her berth    alongside a pier of the player's (Sea's one berth rule), clear of all that is solid and of every hull there
//   the quay     the water by that pier's head, if her whole hull lies clear there
//   the beach    water by the player's lit sand, with nothing built and no ship within her reach
//   none         null: she waits at home
// A Boatyard's slip and the Docks joined to it are no pier of hers, and are kept clear of like any other.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { onPier, type Lie, type Pier } from '@/empire/lights/sea/berths';
import { hullGap, hullOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import type { WorldPlan } from '@/world/big/empire-world';
import { landDistance } from '@/world/big/finds';
import { traderWay } from '@/world/big/towns';
import { pierOfHead } from '../ships/harbour';
import { clearOfBuilt, landingFor } from './landing';
import { berthApproach, berthRoute, SeaRoute, traderLie } from './trader';

type At = { x: number; y: number; z: number };

export interface WayIn {
  route: SeaRoute;
  /** Where her plank comes down. */
  shore: At;
  pier: boolean;
  /** Her berth alongside, and its pier (null: the quay's water, or the beach). */
  berth: Lie<'trader'> | null;
  pierOf: Pier | null;
  pennant?: At;
  landAt?: At;
}

export interface Shore {
  plan: Pick<WorldPlan, 'size' | 'seaway' | 'landing'>;
  height: Uint8Array;
  /** Her town's berth, a column of water. */
  from: { x: number; z: number };
  /** The columns anything stands on at the sea's level, and those that are the player's docks a visitor may lie at. */
  atSea: ReadonlySet<number>;
  docks: ReadonlySet<number>;
  lit: (x: number, z: number) => boolean;
  solid: () => Solid;
  /** Every hull lying there but hers. */
  others: readonly HullBox[];
}

/** (Sea 43) The columns of her Boatyards' slips and the Docks joined to them. */
export function boatyardColumns(yards: readonly { pieces?: readonly { cols: readonly { x: number; z: number }[] }[]; onto: readonly CellKey[] }[], size: number): Set<number> {
  const out = new Set<number>();
  for (const y of yards) {
    for (const p of y.pieces ?? []) for (const c of p.cols) out.add(c.x + c.z * size);
    for (const c of y.onto) out.add(keyX(c) + keyZ(c) * size);
  }
  return out;
}

/** Her hull as she lies at her way's end. */
export function hullAtEnd(route: SeaRoute): HullBox {
  const p = route.at(route.length), [long, beam] = hullOf('cog');
  return { x: p.x, z: p.z, heading: ((((p.yaw * 180) / Math.PI) % 360) + 360) % 360, long, beam };
}
/** Whether her hull at her way's end is clear of everything built and of the hulls lying there. */
export function liesClear(route: SeaRoute, atSea: ReadonlySet<number>, size: number, others: readonly HullBox[] = []): boolean {
  const box = hullAtEnd(route);
  return clearOfBuilt(box, atSea, size) && others.every((o) => hullGap(box, o) > 0);
}

export function wayIn(s: Shore): WayIn | null {
  const { plan, height, atSea, others } = s, size = plan.size, [long] = hullOf('cog');
  const from = s.from.x + s.from.z * size;
  const wayTo = (to: number): number[] | null => traderWay(height, size, atSea, from, to, landDistance(height, size));
  /** Room for her on the beach whichever way she turns. */
  const room = (x: number, z: number): boolean => {
    const round = { x: x + 0.5, z: z + 0.5, heading: 0, long: long + 1, beam: long + 1 };
    return clearOfBuilt(round, atSea, size) && others.every((o) => hullGap(round, o) > 0);
  };
  const end = landingFor(plan, height, atSea, s.lit, s.docks, room);
  if (!end) return null;
  const pier = end.pier ? pierOfHead(end.shore, (x, z) => s.docks.has(x + z * size), (x, z) => x >= 0 && z >= 0 && x < size && z < size && height[x + z * size]! > 0) : null;
  const lie = pier && traderLie(pier, s.solid(), others);
  if (pier && lie) {
    // Her way to where she turns onto her berth's line off the pier's end (else to the quay's open water), then in.
    const [turn] = berthApproach(pier, lie);
    const way = wayTo(Math.floor(turn!.x) + Math.floor(turn!.z) * size) ?? wayTo(end.open);
    if (way) {
      // Her plank comes down on the pier's deck beside her middle; her town's pennant on the pier's end, on her side.
      const deck = onPier(pier, Math.max(0.5, Math.min(pier.n - 0.5, lie.u)), 0);
      const flag = onPier(pier, Math.max(0.3, pier.n - 0.3), lie.side * Math.max(0, pier.w / 2 - 0.2));
      return { route: berthRoute(SeaRoute.fromColumns(way, size), pier, lie), shore: { x: deck.x, y: end.shore.y, z: deck.z }, pier: true, berth: lie, pierOf: pier, pennant: { x: flag.x, y: end.shore.y, z: flag.z }, landAt: end.shore };
    }
  }
  for (const e of end.pier ? [end, landingFor(plan, height, atSea, s.lit, undefined, room)] : [end]) {
    const way = e && wayTo(e.open);
    if (!way) continue;
    const route = SeaRoute.fromColumns([...way, e.water], size);
    if (liesClear(route, atSea, size, others)) return { route, shore: e.shore, pier: e.pier, berth: null, pierOf: null };
  }
  return null;
}
