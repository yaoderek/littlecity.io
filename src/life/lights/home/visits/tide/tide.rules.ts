// The tide gives back (Home 08), an event in the visits' deck (src/empire/lights/home/visits.ts): eight firsts
// in the town's life each call one piece of the wreck's lost cargo to the wet sand at the next dawn, glinting.
// It lies there until it is taken (one tap: two people wade out and carry it up); the next called piece comes
// at the dawn after. The pieces come in order, each what it is: a barrel (30 gold; held back until gold is
// known, the later ones may pass it), a crate of nails (3 Blocks), the ship's bell (hung by the fire), a sea
// chest (60 gold and 2 Blocks), the captain's chart (the nearest dead lighthouse pencilled in), a cask (the
// next Stall free), the figurehead (stands in the town) and the stern lantern (hung at the pier). Pure.
//
// Saved in its bag: the pieces given (in order) and the one lying on the sand now. What a piece leaves (the
// chart's lighthouse, the cask's free Stall, the kept bell, figurehead and lantern) is in `given`.

import { ideasOf } from '@/empire/lights/home/ideas';
import { deckOf, joinVisits, type Visits } from '@/empire/lights/home/visits';
import { key } from '@/core/grid';
import { defineRules } from '@/empire/lights/shared/content';

export type Piece = 'barrel' | 'nails' | 'bell' | 'chest' | 'chart' | 'cask' | 'figurehead' | 'lantern';
export const PIECES: readonly Piece[] = ['barrel', 'nails', 'bell', 'chest', 'chart', 'cask', 'figurehead', 'lantern'];

export const TIDE = {
  /** What each piece gives when taken. */
  gold: { barrel: 30, chest: 60 } as Partial<Record<Piece, number>>,
  blocks: { nails: 3, chest: 2 } as Partial<Record<Piece, number>>,
} as const;

/** The firsts that each call a piece: the first night passed, the first settlers, sale, loaf, wish answered, the Flag, 20 and 30 people. */
export const FIRSTS = ['night', 'settlers', 'sale', 'loaf', 'wish', 'flag', 'twenty', 'thirty'] as const;

export interface TideBag {
  /** Pieces taken, in the order they were. */
  given: Piece[];
  /** The piece lying on the wet sand now, or null. */
  lying: Piece | null;
  /** The chart's lighthouse (its id), pencilled in when the chart was taken. */
  chart: string | null;
  /** (08b) Stalls bought when the cask was taken: the next is free (its price 0) while that is still the count. Old saves: null. */
  stallAt: number | null;
}

const isPiece = (p: unknown): p is Piece => typeof p === 'string' && (PIECES as readonly string[]).includes(p);

export interface Tide {
  /** The piece on the sand now, or null. */
  lying(): Piece | null;
  given(): readonly Piece[];
  /** Firsts reached now (of FIRSTS). */
  reached(): number;
  /** The chart's lighthouse id (once taken). */
  chart(): string | null;
  /** The one act: the piece taken (two wade out for it). False when none lies there. */
  take(): boolean;
  /** The cask taken and the Stall it pays for not yet bought: the next Stall's price is 0. */
  freeStall(): boolean;
  readonly visits: Visits;
}

export default defineRules<TideBag, Tide>({
  name: 'tide',
  read(raw) {
    const b = (raw ?? {}) as Partial<Record<keyof TideBag, unknown>>;
    const given = Array.isArray(b.given) ? b.given.filter(isPiece).filter((p, i, a) => a.indexOf(p) === i) : [];
    const lying = isPiece(b.lying) && !given.includes(b.lying) ? b.lying : null;
    const stallAt = typeof b.stallAt === 'number' && Number.isInteger(b.stallAt) && b.stallAt >= 0 ? b.stallAt : null;
    return { given, lying, chart: typeof b.chart === 'string' ? b.chart : null, stallAt };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const ideas = ideasOf(ctx);
    const facts: Record<(typeof FIRSTS)[number], () => boolean> = {
      night: () => s.night.first === 'done',
      settlers: () => ideas.knows('people'),
      sale: () => ideas.sold(),
      loaf: () => ideas.knows('chain'),
      wish: () => ideas.knows('wish'),
      flag: () => ideas.knows('flag'),
      twenty: () => s.people >= 20,
      thirty: () => s.people >= 30,
    };
    const reached = (): number => FIRSTS.filter((f) => facts[f]()).length;
    // The cask: the next Stall bought after it is free. Its price reads 0 (the tray, the guide) and costs nothing.
    const stalls = (): number => s.bought.specials.stall ?? 0;
    const freeStall = (): boolean => bag.stallAt !== null && stalls() === bag.stallAt;
    const price = ctx.specialPrice;
    ctx.specialPrice = (p) => (p === 'stall' && freeStall() ? 0 : price(p));
    /** A piece is held back until the town can use it: the barrel's gold until gold is known. */
    const held = (p: Piece): boolean => p === 'barrel' && !ideas.knows('gold');
    /** The next piece the tide brings: the first not yet given whose hold is clear. */
    const next = (): Piece | null => PIECES.find((p) => !bag.given.includes(p) && p !== bag.lying && !held(p)) ?? null;
    /** Where its coin rises: the first home, else the fire. */
    const at = () => ctx.firstHome ?? (s.fire.x !== null && s.fire.z !== null ? key(s.fire.x, 1, s.fire.z) : null);
    const visits = joinVisits(ctx, {
      name: 'tide',
      comes: 'dawn',
      leaves: null,
      after: null,
      // One call for each first reached and not yet answered by a piece (never more than there are pieces to bring).
      owed: () => (next() === null ? 0 : Math.max(0, reached() - bag.given.length - (bag.lying ? 1 : 0))),
      here: () => bag.lying !== null,
      arrive() {
        bag.lying = next();
      },
      act() {
        const p = bag.lying;
        if (!p) return false;
        const home = at();
        const gold = TIDE.gold[p] ?? 0;
        const blocks = TIDE.blocks[p] ?? 0;
        if (gold > 0 && home) ctx.pay(gold, home, 'salvage');
        if (blocks > 0) ctx.addBlocks(blocks, home, 'salvage');
        if (p === 'chart') bag.chart = ctx.lighthouseNext()?.id ?? null;
        if (p === 'cask') bag.stallAt = stalls();
        bag.given.push(p);
        bag.lying = null;
        return true;
      },
      gone() {},
    });
    return {
      tick() {
        // The deck notices the firsts as they are reached (the order things are called in): the tide comes at the next dawn.
        const was = bag.lying;
        deckOf(ctx).step();
        return bag.lying !== was;
      },
      api: {
        lying: () => bag.lying,
        given: () => bag.given,
        reached,
        chart: () => bag.chart,
        take: () => visits.act('tide'),
        freeStall,
        visits,
      },
    };
  },
});
