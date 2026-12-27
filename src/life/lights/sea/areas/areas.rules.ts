// New area discovered (Sea 49; Derek, 2026-12-26: "new area discovered, haverstock, and like plus XYZ gold … having more
// islands in your empire should actually increase the productivity of your gold generating buildings"). Owner: Sea. Pure.
//
// The chart lies in named areas (src/world/big/areas.ts). She sails into one: it is discovered there and then, pays once by
// how far it lies from home (src/empire/lights/sea/pay.ts AREA), and from that moment every building of hers that sells pays
// more (../../../../empire/lights/home/tuning.ts REACH_PAYS counts `found` below, with her towns and lights).
//
// Home's own area is hers from the start: it pays nothing and is no part of what makes her town earn more.
//
// Its bag (`state.content.areas`): `found`, the ids discovered; `home`, whether the mist is off home's own water yet (as she
// first takes a helm); `swept`, how many areas the chart had when what she had seen before was last looked through: an older
// save, or a chart that has more of them since, finds every one she had really sailed in (./sailed.ts), paid in one sum.

import type { CellKey } from '@/core/grid';
import { AREA, at, stageOf } from '@/empire/lights/sea/pay';
import { defineRules } from '@/empire/lights/shared/content';
import type { AreaMap } from '@/world/big/areas';

export interface Discovered {
  gold: number;
  /** What her town earns a minute, before and now. */
  was: number;
  now: number;
}

export interface Areas {
  /** The chart's areas. What she had been in before is found now, in one sum: how many and the gold (null: nothing new). */
  begin(map: AreaMap, been: (i: number) => boolean, cell: CellKey): { n: number; gold: number } | null;
  readonly map: AreaMap | null;
  has(i: number): boolean;
  /** Areas found, home's among them. */
  readonly found: number;
  /** She sails into this one: found, and paid at `cell`. Null: it was found already. */
  discover(i: number, cell: CellKey): Discovered | null;
  /** (Sea 50) An old chart shows her one she has not found: the nearest to (x, z), marked on her maps till she sails into it. Null: none left to show. */
  chart(x: number, z: number): number | null;
  /** Those shown so and not found yet. */
  readonly charted: readonly number[];
  /** The mist is off home's own area. */
  readonly homeOpen: boolean;
  openHome(): void;
}

/** (Sea 50) Each empire's areas, by its context: a wreck's chart shows the next. */
const byCtx = new WeakMap<object, Areas>();
export const areasIn = (ctx: object): Areas | null => byCtx.get(ctx) ?? null;

export default defineRules<{ found: string[]; home: boolean; swept: number; charted: string[] }, Areas>({
  name: 'areas',
  read(saved) {
    const s = (saved && typeof saved === 'object' ? saved : {}) as { found?: unknown; home?: unknown; swept?: unknown; charted?: unknown };
    return {
      found: Array.isArray(s.found) ? [...new Set(s.found.filter((v): v is string => typeof v === 'string'))] : [],
      home: s.home === true,
      swept: Math.max(0, Math.floor(Number(s.swept) || 0)),
      charted: Array.isArray(s.charted) ? s.charted.filter((v): v is string => typeof v === 'string') : [],
    };
  },
  install({ ctx, bag }) {
    let map: AreaMap | null = null;
    const isHome = (i: number): boolean => map?.list[i]?.id === 'home';
    const has = (i: number): boolean => isHome(i) || (!!map?.list[i] && bag.found.includes(map.list[i]!.id));
    /** Found, unpaid: what it pays. */
    const take = (i: number): number => {
      const a = map!.list[i]!;
      bag.found.push(a.id);
      return at(AREA, stageOf(ctx.s, a.x, a.z));
    };
    const settled = (): void => {
      ctx.restaff();
      ctx.emit('changed', null);
    };
    const api: Areas = {
      get map() {
        return map;
      },
      get found() {
        return map ? map.list.filter((_a, i) => has(i)).length : 0;
      },
      get homeOpen() {
        return bag.home;
      },
      has,
      get charted() {
        return map ? map.list.flatMap((a, i) => (bag.charted.includes(a.id) && !has(i) ? [i] : [])) : [];
      },
      chart(x, z) {
        let best = -1, far = Infinity;
        for (const [i, a] of (map?.list ?? []).entries()) {
          const d = Math.hypot(a.x - x, a.z - z);
          if (d >= far || has(i) || bag.charted.includes(a.id)) continue;
          best = i;
          far = d;
        }
        if (best < 0) return null;
        bag.charted.push(map!.list[best]!.id);
        ctx.emit('changed', null);
        return best;
      },
      openHome() {
        bag.home = true;
      },
      begin(m, been, cell) {
        map = m;
        if (bag.swept === m.list.length) return null;
        bag.swept = m.list.length;
        let n = 0, gold = 0;
        m.list.forEach((_a, i) => {
          if (!ctx.s.sea.sailed || has(i) || !been(i)) return;
          n++;
          gold += take(i);
        });
        if (n === 0) return null;
        ctx.payGold(gold, cell, 'discovery');
        settled();
        return { n, gold };
      },
      discover(i, cell) {
        if (!map?.list[i] || has(i)) return null;
        const was = ctx.rate * 60, gold = take(i);
        ctx.payGold(gold, cell, 'discovery');
        settled();
        return { gold, was, now: ctx.rate * 60 };
      },
    };
    byCtx.set(ctx, api);
    return { api };
  },
});
