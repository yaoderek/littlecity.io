// The chart's ordinary places (World 07): what E at each does, once (WORLD-PLAN §5; ./tuning.ts). A fishing
// village's gift, a trading post's chart of its region (bought), a hermit who names the next thing to find, a
// wreck's salvage, a small island's chest, a ruin's relic, a ring of stones' gift, a fallen watchtower's stones,
// Greenhaven's welcome. The places are where @/world/big/places lays them for the empire's seed.
//
// Its bag (`state.content.places`): the places done, the regions whose chart she bought, the places a hermit named.
// A save from before it has none of them.

import { key } from '@/core/grid';
import { defineRules } from '@/empire/lights/shared/content';
import { placesOn, type WorldPlace } from '@/world/big/places';
import { REGIONS } from '@/world/big/regions';
import { CHART_PRICE, PLACE_PAY } from './tuning';

/** What E at a place does. */
export type PlaceDeal = keyof typeof PLACE_PAY | 'chart' | 'hermit';

/** A place's deal by its kind (and its chest): null, nothing to do there. */
export function dealOf(p: Pick<WorldPlace, 'kind' | 'chest'>): PlaceDeal | null {
  switch (p.kind) {
    case 'fishing-village':
      return 'village';
    case 'trading-post':
      return 'chart';
    case 'lone-house':
      return 'hermit';
    case 'wreck':
      return 'wreck';
    case 'small-island':
      return p.chest ? 'chest' : null;
    case 'ruin':
      return 'relic';
    case 'shrine':
      return 'stones';
    case 'watchtower':
      return 'tower';
    case 'greenhaven':
      return 'welcome';
    default:
      return null;
  }
}

/** The mark she comes to for a place's deal: a chest's for a chest, a find's for a find, else its pier's. */
export function spotOf(p: WorldPlace): { x: number; y: number; z: number } {
  const want = p.chest && p.kind === 'small-island' ? 'chest' : p.marks.some((m) => m.kind === 'find') ? 'find' : 'pier';
  const m = p.marks.find((q) => q.kind === want) ?? p.marks[0];
  return m ? { x: m.x, y: m.y, z: m.z } : { x: p.x, y: 0, z: p.z };
}

export interface PlacesBag {
  done: string[];
  charts: string[];
  named: string[];
}

export interface Visit {
  deal: PlaceDeal;
  gold: number;
  blocks: number;
  /** (A hermit) the place named and marked; null: none left to name. */
  named?: string | null;
}

export interface Places {
  /** Every place on the chart. */
  all(): readonly WorldPlace[];
  /** A place's deal now: null, none (or its once is done). A hermit's is never done. */
  deal(id: string): PlaceDeal | null;
  /** Its once is done. */
  done(id: string): boolean;
  /** Why E would do nothing now (the gold lacking for a chart), or null. */
  lack(id: string): { gold: number } | null;
  /** E at it: what it paid and did; null, nothing. */
  visit(id: string): Visit | null;
  /** On her map: a chart of its region bought, a hermit named it, or she has been there. */
  marked(id: string): boolean;
  /** Changes each time something is done (to redraw the map). */
  readonly stamp: number;
}

const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);

export default defineRules<PlacesBag, Places>({
  name: 'places',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    return { done: strings(o.done), charts: strings(o.charts), named: strings(o.named) };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let list: WorldPlace[] | null = null;
    const all = (): WorldPlace[] => (list ??= placesOn(REGIONS, seed));
    const byId = (id: string): WorldPlace | undefined => all().find((p) => p.id === id);
    const done = (id: string): boolean => bag.done.includes(id);
    let stamp = 0;
    const deal = (id: string): PlaceDeal | null => {
      const p = byId(id);
      if (!p) return null;
      const d = dealOf(p);
      if (!d || (d !== 'hermit' && done(id))) return null;
      return d;
    };
    /** The nearest place with something to take that she has not taken and has not been told of. */
    const nextToName = (from: WorldPlace): WorldPlace | null => {
      let best: WorldPlace | null = null, bestD = Infinity;
      for (const p of all()) {
        const d = dealOf(p);
        if (p.id === from.id || !d || d === 'hermit' || d === 'chart' || done(p.id) || bag.named.includes(p.id)) continue;
        const r = Math.hypot(p.x - from.x, p.z - from.z);
        if (r < bestD) {
          best = p;
          bestD = r;
        }
      }
      return best;
    };
    return {
      api: {
        all,
        deal,
        done,
        lack(id) {
          return deal(id) === 'chart' && s.gold < CHART_PRICE ? { gold: CHART_PRICE - s.gold } : null;
        },
        visit(id) {
          const p = byId(id), d = deal(id);
          if (!p || !d) return null;
          const at = spotOf(p);
          const cell = key(at.x, at.y, at.z);
          stamp++;
          if (d === 'hermit') {
            const n = nextToName(p);
            if (n) bag.named.push(n.id);
            if (!done(id)) bag.done.push(id);
            ctx.emit('changed', null);
            return { deal: d, gold: 0, blocks: 0, named: n?.id ?? null };
          }
          if (d === 'chart') {
            if (s.gold < CHART_PRICE) return null;
            s.gold -= CHART_PRICE;
            bag.charts.push(p.region);
            bag.done.push(id);
            ctx.emit('changed', null);
            return { deal: d, gold: -CHART_PRICE, blocks: 0 };
          }
          const pay = PLACE_PAY[d];
          bag.done.push(id);
          if (pay.blocks) ctx.addBlocks(pay.blocks, cell, 'salvage');
          if (pay.gold) ctx.payGold(pay.gold, cell, 'discovery');
          ctx.emit('changed', null);
          return { deal: d, gold: pay.gold, blocks: pay.blocks };
        },
        marked(id) {
          const p = byId(id);
          return !!p && (bag.charts.includes(p.region) || bag.named.includes(id) || done(id));
        },
        get stamp() {
          return stamp + bag.done.length + bag.charts.length + bag.named.length;
        },
      },
    };
  },
});
