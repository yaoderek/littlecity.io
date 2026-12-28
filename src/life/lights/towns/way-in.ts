// A trader's way to the player's shore and how she lies there (Neighbours 04; Sea 43, 53). Owner: Towns. Pure: the
// world's plan, its heights, what stands on the water, the hulls lying there. In this order:
//
//   a berth    along any side or end of any Dock of the player's (./any-berth.ts), a shipyard's the last
//   the beach  water by the player's lit sand, with nothing built and no ship within her reach
//   none       null: she waits at home, and it is tried again (./start.ts)

import { CELL_H } from '@/core/grid';
import { hullGap, hullOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { Keeper, laneOf } from '@/empire/voyage/keepoff';
import type { WorldPlan } from '@/world/big/empire-world';
import { landDistance } from '@/world/big/finds';
import { traderWay } from '@/world/big/towns';
import { anyBerth, backToLand, type AnyBerth, type Slip } from './any-berth';
import { clearOfBuilt, landingFor, openBy, openSea } from './landing';
import { SeaRoute, type RoutePoint } from './trader';

type At = { x: number; y: number; z: number };

export interface WayIn {
  route: SeaRoute;
  /** Where her plank comes down. */
  shore: At;
  /** Her berth alongside (null: the beach). */
  berth: AnyBerth | null;
  /** Where the crates go, along the Docks toward the land; where her town's pennant stands; where paths on land end. */
  pile?: { x: number; z: number; y: number; along: { x: number; z: number } };
  pennant?: At;
  landAt?: At;
}

export interface Shore {
  plan: Pick<WorldPlan, 'size' | 'seaway' | 'landing'>;
  height: Uint8Array;
  /** Her town's berth, a column of water. */
  from: { x: number; z: number };
  /** The columns anything stands on at the sea's level, the sound Docks a visitor may lie at, and the yards' own among them. */
  atSea: ReadonlySet<number>;
  docks: ReadonlySet<number>;
  yards: ReadonlySet<number>;
  slips: readonly Slip[];
  lit: (x: number, z: number) => boolean;
  solid: Solid;
  others: readonly HullBox[];
}

/** (Sea 43) Whether her hull at her way's end is clear of everything built and of the hulls lying there. */
export function liesClear(route: SeaRoute, atSea: ReadonlySet<number>, size: number, others: readonly HullBox[] = []): boolean {
  const p = route.at(route.length), [long, beam] = hullOf('cog');
  const box: HullBox = { x: p.x, z: p.z, heading: ((((p.yaw * 180) / Math.PI) % 360) + 360) % 360, long, beam };
  return clearOfBuilt(box, atSea, size) && others.every((o) => hullGap(box, o) > 0);
}

/** Ways in from the open sea looked for, at most (each is a search over the water). */
const WAYS = 6;

/** Whether she comes in to her berth along this way as the game sails her (its last columns; ./towns.system.ts steps her so). */
function comesIn(way: SeaRoute, solid: Solid, others: readonly HullBox[], b: AnyBerth): boolean {
  const [long, beam] = hullOf('cog'), route = SeaRoute.round(way, solid, long, beam);
  if (route.walled) return false;
  const L = route.length, lane = laneOf(route), k = new Keeper(long, beam, lane, Math.max(0, L - 35));
  for (let i = 0; i < 140 && k.s < L - 1e-6; i++) k.step(lane, L, Math.min(L, k.s + 0.36), 0.2, others, solid, 1.6);
  return Math.hypot(k.x - b.x, k.z - b.z) < 0.6;
}

export function wayIn(s: Shore): WayIn | null {
  const { plan, height, atSea, others } = s, size = plan.size, [long] = hullOf('cog'), start = openBy(size, height, atSea, s.from);
  if (!start) return null;
  const from = s.from.x + s.from.z * size;
  const wayTo = (to: number): number[] | null => traderWay(height, size, atSea, from, to, landDistance(height, size));
  const { reach } = openSea(height, size, start.x + start.z * size, atSea);
  let looked = 0;
  for (const b of anyBerth({ size, fire: plan.landing.fire, docks: s.docks, yards: s.yards, lit: s.lit, solid: s.solid, open: (c) => reach[c] === 1, others, slips: s.slips })) {
    const turn = b.run[0]!, way = wayTo(Math.floor(turn.x) + Math.floor(turn.z) * size);
    if (way) {
      // (The way's own last points by the turn are dropped: no hairpin back to it.)
      const pts: RoutePoint[] = [...SeaRoute.fromColumns(way, size).points];
      while (pts.length > 1 && Math.hypot(pts[pts.length - 1]!.x - turn.x, pts[pts.length - 1]!.z - turn.z) < 3) pts.pop();
      const route = new SeaRoute([...pts, ...b.run], false);
      if (comesIn(route, s.solid, others, b)) return { route, berth: b, ...ashore(s, b) };
    }
    if (++looked >= WAYS) break;
  }
  /** Room for her on the beach whichever way she turns. */
  const room = (x: number, z: number): boolean => {
    const round = { x: x + 0.5, z: z + 0.5, heading: 0, long: long + 1, beam: long + 1 };
    return clearOfBuilt(round, atSea, size) && others.every((o) => hullGap(round, o) > 0);
  };
  const beach = landingFor(plan, height, atSea, s.lit, undefined, room, start), way = beach && wayTo(beach.open);
  if (!way) return null;
  const route = SeaRoute.fromColumns([...way, beach.water], size);
  return liesClear(route, atSea, size, others) ? { route, shore: beach.shore, berth: null } : null;
}

/** On the Docks beside her: her plank's foot, the crates a few steps toward the land, her town's pennant, the land they lead to. */
function ashore(s: Shore, b: AnyBerth): Omit<WayIn, 'route' | 'berth'> {
  const size = s.plan.size, { deck, out } = b;
  const isLand = (c: number): boolean => s.height[c]! > 0 && !s.atSea.has(c);
  const back = backToLand(deck, s.docks, size, isLand) ?? [Math.floor(deck.x) + Math.floor(deck.z) * size];
  const at = (c: number): RoutePoint => ({ x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 });
  const lands = isLand(back[back.length - 1]!), docks = lands ? back.slice(0, -1) : back;
  const foot = at(docks[0]!), next = at(docks[Math.min(1, docks.length - 1)]!), pile = at(docks[Math.min(2, docks.length - 1)]!);
  const along = next.x !== foot.x || next.z !== foot.z ? { x: foot.x - next.x, z: foot.z - next.z } : { x: out.z, z: out.x };
  // The pennant on the Docks' edge by her, clear of her plank: the furthest of the Docks along her side, away from the land.
  let flag = { x: deck.x + out.x * 0.3 + out.z * 0.4, z: deck.z + out.z * 0.3 + out.x * 0.4 }, far = -1;
  for (const k of [-2, -1, 1, 2]) {
    const x = deck.x + out.z * k, z = deck.z + out.x * k;
    if (!s.docks.has(Math.floor(x) + Math.floor(z) * size)) continue;
    const d = Math.hypot(x - s.plan.landing.fire.x, z - s.plan.landing.fire.z);
    if (d > far) [far, flag] = [d, { x: x + out.x * 0.3, z: z + out.z * 0.3 }];
  }
  const end = back[back.length - 1]!, land = at(end);
  return {
    shore: { ...deck, y: CELL_H },
    pile: { ...pile, y: CELL_H, along },
    pennant: { ...flag, y: CELL_H },
    landAt: { ...land, y: lands ? s.height[end]! * CELL_H : CELL_H },
  };
}
