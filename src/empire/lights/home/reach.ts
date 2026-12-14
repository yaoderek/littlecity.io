// Every home is lived in the moment it stands (Home 12c, after Home 03b). Owner: Home.
//
// The town's people fill its homes in the order the homes were built, however the homes lie: on the far side
// of water, up a cliff or on an island with no bridge, a home is lived in at once. Nobody waits at the pier and
// nobody is carried by boat; `embark` and `land` stay on the API and do nothing.
//
// The save's `reach` bag (`s.content['@home'].reach`, from Home 03b) is still read, so that it never throws: an
// old save with people `carried` has them back in the town (they were always counted in `s.people`), and the bag
// is set to carry nobody, so it is never written again with anyone carried. A save with no bag is left untouched.

import type { CellKey } from '@/core/grid';
import type { Unreached } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { HOME_BAG } from './ideas';
import type { Home } from './staff';

export interface Reach {
  /** Whether the home is reached: every home is. */
  reached(home: Home): boolean;
  /** The homes lived in now: every home, filled in the order built, by the town's people. */
  lived(): Home[];
  /** How many of each lived-in home's beds are taken, by home id. */
  filled(): Map<number, number>;
  /** Always empty: no home is out of reach. */
  unreached(): Unreached[];
  /** People of the town with no home while there are beds to spare: always 0. */
  homeless(): number;
  /** Always 0: nobody is carried. */
  carrying(): number;
  /** Does nothing and returns 0. */
  embark(n: number): number;
  /** Does nothing and returns 0. */
  land(n: number, at: CellKey): number;
}

export function reachOf(ctx: Ctx): Reach {
  const s = ctx.s;

  /** An old save's bag with people carried is set to carry nobody (they are back in the town); never throws. */
  (function mend(): void {
    const b = s.content[HOME_BAG] as Record<string, unknown> | undefined;
    if (!b || typeof b !== 'object' || Array.isArray(b)) return;
    const r = b.reach as Record<string, unknown> | undefined;
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    if (r.carried !== 0) r.carried = 0;
    if ('keep' in r) delete r.keep;
  })();

  /** filled()'s last answer, and what it was found from. */
  let fill: { homes: readonly Home[]; people: number; beds: number; out: Map<number, number> } | null = null;

  function filled(): Map<number, number> {
    if (fill && fill.homes === ctx.homeList && fill.people === s.people && fill.beds === ctx.homes) return fill.out;
    const out = new Map<number, number>();
    let left = Math.max(0, Math.min(s.people, ctx.homes));
    for (const h of ctx.homeList) {
      if (left <= 0) break;
      const k = Math.min(left, h.cap);
      if (k <= 0) continue;
      out.set(h.id, k);
      left -= k;
    }
    fill = { homes: ctx.homeList, people: s.people, beds: ctx.homes, out };
    return out;
  }

  function lived(): Home[] {
    const f = filled();
    return ctx.homeList.filter((h) => f.has(h.id));
  }

  function homeless(): number {
    let housed = 0;
    for (const k of filled().values()) housed += k;
    return Math.max(0, Math.min(s.people, ctx.homes) - housed);
  }

  return {
    reached: () => true,
    lived,
    filled,
    unreached: () => [],
    homeless,
    carrying: () => 0,
    embark: () => 0,
    land: () => 0,
  };
}
