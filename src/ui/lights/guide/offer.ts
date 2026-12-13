// (Home 06b, 06b3) The Flag is offered when it can be planted, and not before. Owner: Guide. Pure.
//
// The rules hold one Flag from the morning chapter 2 opens, and the bar shows a held piece: "×1" sat on the
// bar from the first sale. The offer is the rules' own (`Empire.flagOffer()`, src/empire/lights/home/offer.ts,
// Home 06d): twelve people and two finished goods at one home, kept in the save once made. The bar, the guide
// and the goal card all ask it here, so they never run ahead of the rules.
// Beside it the interface keeps what it always promised: a town past chapter 2, or one that knows the Flag
// (planted one, or holds a second town), has it always, so no old save loses the Flag from its bar.

import type { Empire, FlagOffer } from '../api';

/** The pure question: is the Flag on the bar of a town like this? `offered`: the rules' own offer. */
export function flagOfferedTo(f: { chapter: number; knowsFlag: boolean; offered: boolean }): boolean {
  return f.chapter > 2 || f.knowsFlag || f.offered;
}

/** The rules' offer as it stands, or null (a fake without it, an Empire's rules from before 06d). */
export function flagOfferOf(e: Empire): FlagOffer | null {
  const ask = (e as Partial<Empire>).flagOffer;
  if (typeof ask !== 'function') return null;
  try {
    return ask.call(e);
  } catch {
    return null;
  }
}

/** The Flag is on offer in this Empire (a fake without the rules' ideas: always). */
export function flagOffered(e: Empire): boolean {
  if (!(e as Partial<Empire>).knows) return true;
  return flagOfferedTo({ chapter: e.chapter, knowsFlag: e.knows('flag'), offered: flagOfferOf(e)?.offered ?? false });
}

/** What the Flag still waits for, for the goal card: people first, then goods at one home. Null: offered, or not known. */
export function flagShort(e: Empire): { people: number; goods: number } | null {
  const o = flagOfferOf(e);
  if (!o || o.offered) return null;
  return { people: Math.max(0, o.peopleShort), goods: Math.max(0, o.goodsShort) };
}
