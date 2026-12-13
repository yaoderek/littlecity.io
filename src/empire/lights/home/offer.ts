// Offered in turn (Home 03): each thing is offered once the idea before it is known. Owner: Home. Pure.
//
//   Orchard                                  once `people`
//   Stall                                    once `orchard` (an old save that knows gold has had its stall)
//   Sawpit, Wheat field, Windmill, Bakery    once `buying`
//   Fisher's pier, Inn                       once `chain`
//   Flag                                     at 12 people, with two finished goods reaching one home (06e)
//   then three at a time (LATER): the next three once two of the last three are built.
//
// Anything already built (or bought, or held) stays offered: an old save never loses what it had.

import type { FlagOffer, Good, Idea } from '../../lights-api';
import { FLAG_OFFER } from './tuning';

/** What offering reads of the town. */
export interface OfferFacts {
  knows(idea: Idea): boolean;
  people: number;
  /** The most different goods reaching any one home. */
  bestGoods: number;
  /** (Home 06d) Those goods, of the home they reach (empty when no home has any; absent in older callers). */
  bestHas?: readonly Good[];
  /** Kinds built, almanac entries made, specials bought or held. */
  built: ReadonlySet<string>;
  /** Flags planted. */
  flags: number;
}

/** The first things, each with the idea it waits for. */
const FIRST: Readonly<Record<string, Idea>> = {
  orchard: 'people',
  stall: 'orchard',
  sawpit: 'buying',
  'wheat-field': 'buying',
  windmill: 'buying',
  bakery: 'buying',
  pier: 'chain',
  inn: 'chain',
};

/** After the Flag, the other producers three at a time. */
export const LATER: readonly (readonly string[])[] = [
  ['paddock', 'herb-garden', 'hives'],
  ['barn', 'smithy', 'watermill'],
  ['greenhouse', 'bandstand', 'theatre'],
];

/** Whether `thing` (a producer kind, almanac entry or special piece) is offered: undefined when it is not one offered in turn. */
export function offered(thing: string, f: OfferFacts): boolean | undefined {
  const first = FIRST[thing];
  const group = LATER.findIndex((g) => g.includes(thing));
  if (first === undefined && group < 0 && thing !== 'flag') return undefined;
  if (f.built.has(thing)) return true;
  if (first !== undefined) return f.knows(first) || (thing === 'stall' && f.knows('gold'));
  const flagged = f.flags > 0 || f.knows('flag');
  if (thing === 'flag') return flagged || (f.people >= FLAG_OFFER.people && f.bestGoods >= FLAG_OFFER.goods);
  if (!flagged) return false;
  for (let i = 1; i <= group; i++) if (LATER[i - 1]!.filter((k) => f.built.has(k)).length < 2) return false;
  return true;
}

/**
 * (Home 06d) The Flag's offer as the interface says it: whether it is offered now (by `offered('flag')` above,
 * or `latched`: once offered it stays offered), and if not, what is missing: people short of FLAG_OFFER.people,
 * goods short of FLAG_OFFER.goods reaching one home, and which goods that home has.
 */
export function flagOffer(f: OfferFacts, latched: boolean): FlagOffer {
  const goods = [...(f.bestHas ?? [])];
  return {
    offered: latched || offered('flag', f) === true,
    people: f.people,
    peopleShort: Math.max(0, FLAG_OFFER.people - f.people),
    goods,
    goodsShort: Math.max(0, FLAG_OFFER.goods - f.bestGoods),
    need: { people: FLAG_OFFER.people, goods: FLAG_OFFER.goods },
  };
}
