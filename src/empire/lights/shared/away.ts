// Away (design 7.2): producers go on earning while the player is away, for up to 2 hours, lengthened by a
// town hall and warehouses to 8 at most; nothing else moves. Owner: Rules. Pure.
// The till (Home 03): away, each building sells only until its till holds TILL.loads loads (a load every
// CARRY.sellEvery seconds, so TILL_SECONDS of its rate); each till pays once on return. A ship of the player's on
// a route is the same (Platform 05b): her quay holds TILL_SECONDS of her route's gold, no more, and pays in with
// the tills. A friendly town's own trader (Home's route) sails on.

import type { CellKey } from '@/core/grid';
import type { Producer } from '../../lights-api';
import { AWAY_BASE_HOURS, AWAY_MAX_HOURS, AWAY_PER_TOWN_HALL, AWAY_PER_WAREHOUSE, CARRY, TILL } from '../tuning';

/** A player's ship on a route: her producer's key (home/rules.ts). */
const SHIP_KEY = 'ship@';

/** Seconds of a building's (or a ship's route's) rate its till holds: 40 loads, a load every 30 s, so 20 minutes. */
export const TILL_SECONDS = TILL.loads * CARRY.sellEvery;

/** How many hours away still earn, by the town hall and warehouses standing. */
export function awayHours(townHalls: number, warehouses: number): number {
  return Math.min(AWAY_MAX_HOURS, AWAY_BASE_HOURS + Math.min(1, townHalls) * AWAY_PER_TOWN_HALL + warehouses * AWAY_PER_WAREHOUSE);
}

/** What `seconds` away (capped at `hours`) earn: per building, biggest first, in whole gold. */
export function awayEarnings(producers: readonly Producer[], seconds: number, hours: number): { hours: number; gold: number; by: { at: CellKey; gold: number }[] } {
  const t = Math.max(0, Math.min(seconds, hours * 3600));
  const byAt = new Map<CellKey, number>();
  for (const p of producers) if (p.staffed && p.rate > 0) byAt.set(p.at, (byAt.get(p.at) ?? 0) + p.rate * (p.kind === 'route' && !p.key.startsWith(SHIP_KEY) ? t : Math.min(t, TILL_SECONDS)));
  const by = [...byAt]
    .map(([at, g]) => ({ at, gold: Math.floor(g) }))
    .filter((x) => x.gold > 0)
    .sort((a, b) => b.gold - a.gold || a.at - b.at);
  return { hours: t / 3600, gold: by.reduce((a, x) => a + x.gold, 0), by };
}
