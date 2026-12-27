// Fishing (Life 01): the shoals of jumping fish and circling birds out on the shelves and reefs (./spots.ts finds them
// from the chart's waters; the town draws them, ./fishing.show.ts). With a net aboard she sails slowly through one and
// the catch comes up: gold, by the water's fish. The shoal is then thin for FISHING.again seconds of play, and comes
// back.
//
// Its bag (`state.content.fishing`): when each fished shoal comes back (seconds of play, by its id), whether she has
// seen a shoal yet, and how many catches she has had.

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { key } from '@/core/grid';
import { defineRules } from '@/empire/lights/shared/content';
import { fishAboard } from '@/empire/lights/neighbours/owed';
import { atHelmOf } from '@/empire/lights/fighting/foes';
import { GEAR_FX, hasRare, holdShare } from '@/empire/lights/sea/gear';
import { craftUpKey } from '@/empire/lights/sea/upgrades';

export const FISHING = {
  /** Seconds of play a fished shoal stays thin. */
  again: 240,
} as const;

export type Catch = keyof typeof PAY.fish;
export const CATCHES = Object.keys(PAY.fish) as Catch[];

export interface FishingBag {
  thin: Record<string, number>;
  seen: boolean;
  caught: number;
}

export interface Fishing {
  /** Is this shoal thin now (fished, not yet back)? */
  thin(id: string): boolean;
  /** She has seen a shoal (the first time: true). */
  see(): boolean;
  readonly seen: boolean;
  readonly caught: number;
  /** The net comes up full in the shoal `id` at (x, z) (columns): its gold paid, the shoal thin. `share`: a smack's great nets bring up more. Returns the gold (0: thin). */
  haul(id: string, x: number, z: number, fish: Catch, share?: number): number;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);

export default defineRules<FishingBag, Fishing>({
  name: 'fishing',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const thin: Record<string, number> = {};
    if (o.thin && typeof o.thin === 'object') for (const [id, at] of Object.entries(o.thin as Record<string, unknown>)) if (typeof at === 'number' && Number.isFinite(at)) thin[id] = at;
    return { thin, seen: o.seen === true, caught: Math.max(0, Math.floor(num(o.caught, 0))) };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const thin = (id: string): boolean => (bag.thin[id] ?? 0) > s.played;
    return {
      tick() {
        // Shoals back again are forgotten.
        let changed = false;
        for (const [id, at] of Object.entries(bag.thin)) {
          if (at > s.played) continue;
          delete bag.thin[id];
          changed = true;
        }
        return changed;
      },
      api: {
        thin,
        see() {
          if (bag.seen) return false;
          return (bag.seen = true);
        },
        get seen() {
          return bag.seen;
        },
        get caught() {
          return bag.caught;
        },
        haul(id, x, z, fish, share = 1) {
          if (thin(id)) return 0;
          // (Fighting 23 §5) A big hold brings in more of it.
          const gold = Math.round((PAY.fish[fish] ? at(PAY.fish[fish], stageOf(s, x, z)) : 0) * share * (hasRare(s.content.shop, 'goldnet') ? GEAR_FX.goldnet : 1) * holdShare(s.content.shop, craftUpKey(atHelmOf(ctx)?.craft ?? { kind: 'first', ship: null })));
          if (gold <= 0) return 0;
          bag.thin[id] = s.played + FISHING.again;
          bag.caught++;
          ctx.payGold(gold, key(Math.floor(x), 0, Math.floor(z)), 'salvage');
          // (Home 31) A load of fish promised to the trader here: this catch is it.
          fishAboard(ctx, key(Math.floor(x), 0, Math.floor(z)));
          return gold;
        },
      },
    };
  },
});
