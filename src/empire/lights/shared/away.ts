// Away (design 7.2): nothing moves but the tills. (Home 33) Away the town rests (IDLE): every building, every route and
// every works makes a quarter of what it makes, for 20 minutes of it at the most, paid once on return. Owner: Rules. Pure.

import type { CellKey } from '@/core/grid';
import type { Producer } from '../../lights-api';
import { AWAY_BASE_HOURS, AWAY_MAX_HOURS, AWAY_PER_TOWN_HALL, AWAY_PER_WAREHOUSE, IDLE } from '../tuning';

/** Seconds away that count at the most: 20 minutes. */
export const TILL_SECONDS = IDLE.most;

/** How many hours away are counted, by the town hall and warehouses standing. */
export function awayHours(townHalls: number, warehouses: number): number {
  return Math.min(AWAY_MAX_HOURS, AWAY_BASE_HOURS + Math.min(1, townHalls) * AWAY_PER_TOWN_HALL + warehouses * AWAY_PER_WAREHOUSE);
}

/** What `seconds` away (capped at `hours`) earn: per building, biggest first, in whole gold. */
export function awayEarnings(producers: readonly Producer[], seconds: number, hours: number): { hours: number; gold: number; by: { at: CellKey; gold: number }[] } {
  const t = Math.max(0, Math.min(seconds, hours * 3600));
  const byAt = new Map<CellKey, number>();
  for (const p of producers) if (p.staffed && p.rate > 0) byAt.set(p.at, (byAt.get(p.at) ?? 0) + p.rate * Math.min(t, TILL_SECONDS) * IDLE.share);
  const by = [...byAt]
    .map(([at, g]) => ({ at, gold: Math.floor(g) }))
    .filter((x) => x.gold > 0)
    .sort((a, b) => b.gold - a.gold || a.at - b.at);
  return { hours: t / 3600, gold: by.reduce((a, x) => a + x.gold, 0), by };
}
