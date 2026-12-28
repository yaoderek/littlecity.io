// Places she has conquered (Fighting 13, Derek's note: "when you win it should say defeated, like you conquer this
// territory"). Pure.
//
// A guarded wonder (the chart's guarded slots, the Great Lighthouse apart) is conquered the moment the last of its
// guns of blocks falls (../wonder-guns: its guns found, none standing); a fort is conquered when its nation is
// beaten (`state.nations[id].beaten`, as the Red Fort's rules set it when its longships are sunk). Each is kept
// for good in the bag (`state.content.conquest`: `won`, ids 'colossus', 'fort:red-sails'), so it is still hers after
// a reload, and the world map washes its region in her colour (./conquest.show.ts).
//
// A conquest made in play now is `fresh` (said at the top with a bell, by the show); one found already made is
// quiet: an old save, or a wonder whose guns were all down before this session first saw one stand (its light
// lit, or every gun found already fallen), or a nation beaten when the save was loaded. Nothing else is saved;
// an old save's missing or broken bag reads as nothing won.
//
// (World 08) A guarded place taken (an outpost: its guns down and its sloop gone, the places rules' `taken`) is
// conquered too, as 'place:<id>', quiet if it was taken when the save was loaded; and a region of the chart that
// is hers (@/empire/lights/places/territory.ts: its wonder lit, its outposts taken) as 'region:<id>', quiet if it
// was hers already when the save was loaded.

import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';
import type { NationId } from '@/empire/lights-api';
import { SLOTS, type WonderSlot } from '@/world/big/chart';
import { takenOf } from '@/empire/lights/places/taken';
import { regionHers } from '@/empire/lights/places/territory';
import { placesOn, type WorldPlace } from '@/world/big/places';
import { REGIONS } from '@/world/big/regions';
import { fightOf } from '../wonder-fights/fights';
import { gunsFound, gunsStanding } from '../wonder-guns/wonder-guns.rules';

export const CONQUEST = {
  /** Seconds of play a fresh conquest is kept for the show to say (it is said once, the moment it is seen). */
  fresh: 30,
} as const;

export interface ConquestBag {
  /** Places conquered, in the order won: a wonder's slot id, or 'fort:<nation>'. */
  won: string[];
}

/** A conquest made in play: the place's id and when (seconds of play). */
export interface Fresh {
  id: string;
  at: number;
}

export interface Conquest {
  /** Every place conquered, in the order won. */
  won(): readonly string[];
  isWon(id: string): boolean;
  /** Conquests made in play, the last CONQUEST.fresh seconds' (never one found already made). */
  readonly fresh: readonly Fresh[];
}

/** The guarded wonders a conquest is made of: every guarded slot but the Great Lighthouse's (the last, its own fight). */
export const GUARDED: readonly WonderSlot[] = SLOTS.filter((s) => s.guarded && s.id !== 'great-lighthouse');
/** (Fighting 25) A wonder with no guns of blocks but a fight of its own is conquered as that is won. */
const FOUGHT: readonly WonderSlot[] = SLOTS.filter((s) => s.id !== 'great-lighthouse');
export const fortId = (nation: NationId | string): string => `fort:${nation}`;
export const isFort = (id: string): boolean => id.startsWith('fort:');
export const placeConquest = (place: string): string => `place:${place}`;
export const isPlace = (id: string): boolean => id.startsWith('place:');
export const regionConquest = (region: string): string => `region:${region}`;
export const isRegion = (id: string): boolean => id.startsWith('region:');

const read = (saved: unknown): ConquestBag => {
  const won = saved && typeof saved === 'object' ? (saved as { won?: unknown }).won : null;
  const ids = Array.isArray(won) ? won.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 64) : [];
  return { won: [...new Set(ids)] };
};

const beatenNations = (ctx: Ctx): string[] =>
  Object.entries(ctx.s.nations)
    .filter(([, n]) => n?.beaten === true)
    .map(([id]) => id);

export default defineRules<ConquestBag, Conquest>({
  name: 'conquest',
  read,
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let places: WorldPlace[] | null = null;
    /** The regions hers when the save was loaded (each a quiet conquest). */
    let hersAtLoad: Set<string> | null = null;
    /** Wonders seen this session with a gun standing: their last gun falling is a conquest made in play. */
    const fought = new Set<string>();
    /** The nations beaten when the save was loaded (each a quiet conquest). */
    let atLoad: Set<string> | null = null;
    /** The places taken when the save was loaded (each a quiet conquest). */
    let takenAtLoad: Set<string> | null = null;
    let fresh: Fresh[] = [];
    const isWon = (id: string): boolean => bag.won.includes(id);
    const win = (id: string, said: boolean): void => {
      bag.won.push(id);
      if (said) fresh.push({ id, at: s.played });
    };

    return {
      tick() {
        let changed = false;
        for (const slot of FOUGHT) {
          if (isWon(slot.id)) continue;
          // (Fighting 25) A wonder with a fight of its own is conquered as that is won.
          const fight = fightOf(ctx, slot.id);
          if (fight) {
            if (!fight.won()) fought.add(slot.id);
            else {
              win(slot.id, fought.has(slot.id));
              changed = true;
            }
            continue;
          }
          // (Wonders 02) One nothing holds is hers as she lights it.
          if (!slot.guarded) {
            if (!ctx.lighthouseLit(`wonder-${slot.id}`)) fought.add(slot.id);
            else {
              win(slot.id, fought.has(slot.id));
              changed = true;
            }
            continue;
          }
          const found = gunsFound(ctx, slot.id);
          const standing = found ? gunsStanding(ctx, slot.id) : 0;
          if (standing > 0) fought.add(slot.id);
          else if (found > 0 || ctx.lighthouseLit(`wonder-${slot.id}`)) {
            win(slot.id, fought.has(slot.id));
            changed = true;
          }
        }
        const beaten = beatenNations(ctx);
        atLoad ??= new Set(beaten);
        for (const n of beaten) {
          const id = fortId(n);
          if (isWon(id)) continue;
          win(id, !atLoad.has(n));
          changed = true;
        }
        const taken = takenOf(ctx);
        takenAtLoad ??= new Set(taken.map((p) => p.id));
        for (const p of taken) {
          const id = placeConquest(p.id);
          if (isWon(id)) continue;
          win(id, !takenAtLoad.has(p.id));
          changed = true;
        }
        if (REGIONS.some((r) => !isWon(regionConquest(r.id)))) {
          const ids = new Set(taken.map((p) => p.id));
          places ??= placesOn(REGIONS, seed);
          const hers = REGIONS.filter((r) => regionHers(r, places!, (l) => ctx.lighthouseLit(l), (id) => ids.has(id))).map((r) => r.id);
          hersAtLoad ??= new Set(hers);
          for (const r of hers) {
            const id = regionConquest(r);
            if (isWon(id)) continue;
            win(id, !hersAtLoad.has(r));
            changed = true;
          }
        }
        if (fresh.length && fresh[0]!.at < s.played - CONQUEST.fresh) fresh = fresh.filter((f) => f.at >= s.played - CONQUEST.fresh);
        return changed;
      },
      api: {
        won: () => bag.won,
        isWon,
        get fresh() {
          return fresh;
        },
      },
    };
  },
});
