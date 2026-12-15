// The storyteller (Home 08c), a visitor in the deck (src/empire/lights/home/visits.ts): once the town has found
// five buildings and one more is offered and not found, a figure with a lantern on a staff comes along the shore
// at dusk and sits the night at the fire. One tap and he tells of one building not yet found (the almanac's own
// next-offered one): its drawing is ribboned on the almanac's left page and its plot is pencilled on the ground.
// He walks off up the shore at dawn. Untold, he leaves at dawn and comes back the next dusk until he has told.
// He comes again at each five more found (ten, fifteen, ...), never twice for the same count. No price, no gold.
// Pure.
//
// Saved in its bag: the ribbons (the entries he told of, in order) and whether he sits at the fire now, so a
// town saved and opened at night still has him there (08c2). Old saves read no ribbons and him not in town. The
// count he last told at is the ribbons' number: one telling for each five found.

import { suggest } from '@/empire/lights/home/discover';
import { deckOf, joinVisits, type Visits } from '@/empire/lights/home/visits';
import { defineRules } from '@/empire/lights/shared/content';
import { SPECIAL } from '@/empire/lights/tuning';
import type { SpecialPiece } from '@/empire/lights-api';

export const STORYTELLER = {
  /** He is called at each this many buildings found. */
  every: 5,
} as const;

export interface StorytellerBag {
  /** The entries he told of, in order (one for each five found). */
  ribbons: string[];
  /** (08c2) He is in the town now (came at dusk, not yet walked off). */
  in: boolean;
}

export interface Storyteller {
  /** The ribboned entries, in the order told. */
  ribbons(): readonly string[];
  /** Tellings owed now: the fives found (with one unfound to tell of) minus those told. */
  owed(): number;
  /** Is he in the town now? */
  here(): boolean;
  /** The one act, a tap: he tells of `entry` (the almanac's next offered unfound one without a ribbon; else his own pick). False: not here, told already, or none left to tell of. */
  tell(entry?: string): boolean;
  /** The entry he told of this visit (null: none yet). */
  told(): string | null;
  readonly visits: Visits;
}

export default defineRules<StorytellerBag, Storyteller>({
  name: 'storyteller',
  read(raw) {
    const b = (raw ?? {}) as Partial<Record<keyof StorytellerBag, unknown>>;
    const ribbons = Array.isArray(b.ribbons) ? b.ribbons.filter((x): x is string => typeof x === 'string' && x.length > 0).filter((x, i, a) => a.indexOf(x) === i) : [];
    return { ribbons, in: b.in === true };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const ok = (p: SpecialPiece): boolean => SPECIAL[p].chapter <= s.chapter || ctx.held(p) > 0;
    /** Entries not found and without a ribbon, in the almanac's offered order (without the turn and the height the town's own list reads). */
    const unfound = (): string[] => suggest(new Set(s.discovered), ctx.blocksLeft(), ok, Infinity, undefined, false).filter((x) => !bag.ribbons.includes(x));
    const fives = (): number => Math.floor(s.discovered.length / STORYTELLER.every);
    const owed = (): number => (fives() > bag.ribbons.length && unfound().length > 0 ? 1 : 0);
    let pending: string | undefined;
    let toldNow: string | null = null;
    const visits = joinVisits(ctx, {
      name: 'storyteller',
      comes: 'dusk',
      leaves: 'dawn',
      after: 'dawn',
      owed,
      here: () => bag.in,
      arrive() {
        bag.in = true;
        toldNow = null;
      },
      act() {
        const p = pending;
        pending = undefined;
        if (fives() <= bag.ribbons.length) return false;
        const fit = (x: string | undefined): x is string => typeof x === 'string' && !s.discovered.includes(x) && !bag.ribbons.includes(x);
        const entry = fit(p) ? p : unfound()[0];
        if (!entry) return false;
        bag.ribbons.push(entry);
        toldNow = entry;
        return true;
      },
      gone() {
        bag.in = false;
      },
    });
    return {
      tick() {
        // The deck notices each five found: he comes at the next dusk.
        const was = bag.in;
        const deck = deckOf(ctx);
        deck.step();
        // Saved as in town but another visitor holds the deck on this load: he is not here (he comes again).
        if (bag.in && deck.now !== 'storyteller') bag.in = false;
        return bag.in !== was;
      },
      api: {
        ribbons: () => bag.ribbons,
        owed,
        here: () => visits.now === 'storyteller',
        tell(entry) {
          pending = entry;
          return visits.act('storyteller');
        },
        told: () => toldNow,
        visits,
      },
    };
  },
});
