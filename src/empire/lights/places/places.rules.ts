// The chart's ordinary places (World 07): what E at each does, once (WORLD-PLAN §5; ./tuning.ts). A fishing
// village's gift, a trading post's chart of its region (bought), a hermit who names the next thing to find, a
// wreck's salvage, a small island's chest, a ruin's relic, a ring of stones' gift, a fallen watchtower's stones,
// Greenhaven's welcome. The places are where @/world/big/places lays them for the empire's seed.
//
// Its bag (`state.content.places`): the places done, the regions whose chart she bought, the places a hermit named,
// and (World 08) the guarded places she has taken. A save from before it has none of them.
//
// (World 08) A guarded place is taken by the fight round it (src/life/lights/places/guarded.rules.ts says when, by
// `take`): from then on its id is in `taken`, its land is lit, its buildings are hers and it pays a steady rate
// (./taken.ts, read by the town's own rules). Red Harbour's harbourmaster has a word, never done, and her ships may
// berth there once the Red Gate is taken.

import { key } from '@/core/grid';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';
import { placesOn, type WorldPlace } from '@/world/big/places';
import { REGIONS } from '@/world/big/regions';
import { towersOn } from '@/world/big/towers';
import { setTaken, takenLight } from './taken';
import { type PAY, placePay, stageOf } from '../sea/pay';
import { CHART_PRICE, TAKEN } from './tuning';

/** What E at a place does. */
export type PlaceDeal = keyof typeof PAY.places | 'chart' | 'hermit' | 'harbour';

/** (World 08) The outpost whose taking makes Red Harbour friendly. */
export const HARBOUR_GATE = 'red-gate';

/** A place's deal by its kind (and its chest, its variant): null, nothing to do there. */
export function dealOf(p: Pick<WorldPlace, 'kind' | 'chest'> & { variant?: number }): PlaceDeal | null {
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
      // (World 08) The armed one (variant 1) is a fight, not a find: its wreckage floats when its gun falls.
      return p.variant === 1 ? null : 'tower';
    case 'greenhaven':
      return 'welcome';
    case 'red-harbour':
      return 'harbour';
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
  /** (World 08) Guarded places taken, in the order taken. */
  taken: string[];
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
  /** (World 08) A guarded place is hers. */
  taken(id: string): boolean;
  /** (World 08) Every place taken, in the order taken. */
  takenIds(): readonly string[];
  /** (World 08) The fight round it is won: it is hers from now on (its light, its buildings, its rate). False: no such place, or already. */
  take(id: string): boolean;
  /** (World 08) Its once is done without E (a raider camp emptied, an armed watchtower blasted). */
  finish(id: string): void;
  /** Changes each time something is done (to redraw the map). */
  readonly stamp: number;
}

/** (World 08) Each empire's places, by its context: the guarded places' rules (src/life/lights/places) take them through it. */
const byCtx = new WeakMap<Ctx, Places>();
export const placesOf = (ctx: Ctx): Places | null => byCtx.get(ctx) ?? null;

const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);

export default defineRules<PlacesBag, Places>({
  name: 'places',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    return { done: strings(o.done), charts: strings(o.charts), named: strings(o.named), taken: [...new Set(strings(o.taken))] };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let list: WorldPlace[] | null = null;
    // (World 11) The lookout towers are places of the chart too (kind `lookout`, no deal: src/life/lights/fighting/towers).
    const all = (): WorldPlace[] => (list ??= [...placesOn(REGIONS, seed), ...towersOn()]);
    const byId = (id: string): WorldPlace | undefined => all().find((p) => p.id === id);
    const done = (id: string): boolean => bag.done.includes(id);
    let stamp = 0;
    const deal = (id: string): PlaceDeal | null => {
      const p = byId(id);
      if (!p) return null;
      const d = dealOf(p);
      if (!d || (d !== 'hermit' && d !== 'harbour' && done(id))) return null;
      return d;
    };
    const isTaken = (id: string): boolean => bag.taken.includes(id);
    // (The places taken that are still on the chart: an id a later table no longer holds is kept, quiet.)
    setTaken(ctx, () => bag.taken.map(byId).filter((p): p is WorldPlace => !!p).map((p) => ({ id: p.id, x: p.x, z: p.z })));
    /** The nearest place with something to take that she has not taken and has not been told of. */
    const nextToName = (from: WorldPlace): WorldPlace | null => {
      let best: WorldPlace | null = null, bestD = Infinity;
      for (const p of all()) {
        const d = dealOf(p);
        if (p.id === from.id || !d || d === 'hermit' || d === 'chart' || d === 'harbour' || done(p.id) || bag.named.includes(p.id)) continue;
        const r = Math.hypot(p.x - from.x, p.z - from.z);
        if (r < bestD) {
          best = p;
          bestD = r;
        }
      }
      return best;
    };
    const api: Places = {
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
        if (d === 'harbour') {
          if (!done(id)) bag.done.push(id);
          ctx.emit('changed', null);
          return { deal: d, gold: 0, blocks: 0 };
        }
        if (d === 'chart') {
          if (s.gold < CHART_PRICE) return null;
          s.gold -= CHART_PRICE;
          bag.charts.push(p.region);
          bag.done.push(id);
          ctx.emit('changed', null);
          return { deal: d, gold: -CHART_PRICE, blocks: 0 };
        }
        const pay = placePay(d, stageOf(s, p.x, p.z));
        bag.done.push(id);
        if (pay.blocks) ctx.addBlocks(pay.blocks, cell, 'salvage');
        if (pay.gold) ctx.payGold(pay.gold, cell, 'discovery');
        ctx.emit('changed', null);
        return { deal: d, gold: pay.gold, blocks: pay.blocks };
      },
      taken: isTaken,
      takenIds: () => bag.taken,
      take(id) {
        const p = byId(id);
        if (!p || isTaken(id)) return false;
        bag.taken.push(id);
        if (!done(id)) bag.done.push(id);
        stamp++;
        // Its water lit (saved with the sea's lights), its land's great light into the field, its buildings hers and its rate paid (./taken.ts).
        s.sea.seaLights = s.sea.seaLights.filter((l) => l.id !== `place:${id}`);
        s.sea.seaLights.push({ id: `place:${id}`, x: p.x, z: p.z, reach: TAKEN.water });
        ctx.emit('relit', { id: `place:${id}`, light: takenLight({ id, x: p.x, z: p.z }) });
        ctx.restaff();
        ctx.emit('changed', null);
        return true;
      },
      finish(id) {
        if (!byId(id) || done(id)) return;
        bag.done.push(id);
        stamp++;
        ctx.emit('changed', null);
      },
      marked(id) {
        const p = byId(id);
        return !!p && (bag.charts.includes(p.region) || bag.named.includes(id) || done(id));
      },
      get stamp() {
        return stamp + bag.done.length + bag.charts.length + bag.named.length + bag.taken.length;
      },
    };
    byCtx.set(ctx, api);
    return { api };
  },
});
