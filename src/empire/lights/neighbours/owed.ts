// A load of fish promised to the trader here (Home 31). Owner: Neighbours. The rod's game that brought it in is gone: a
// net's haul at sea does (src/life/lights/sea/fishing), as any catch of hers does (`jobPaid`).

import type { CellKey } from '@/core/grid';
import type { Ctx } from '../shared/context';

/** She has a catch: what was promised of it goes aboard the trader, her price besides the catch's own. False: none was owed. */
export function fishAboard(ctx: Ctx, at: CellKey): boolean {
  const tr = ctx.s.trader, owed = tr.fish, h = tr.here;
  if (!owed || !h || h.town !== owed.town) return false;
  const d = h.deals[owed.index];
  tr.fish = null;
  if (!d || d.kind !== 'buy-load' || d.done) return false;
  d.done = true;
  ctx.pay(d.gold, at, 'deal');
  ctx.dealDone(owed.town, owed.index);
  return true;
}
