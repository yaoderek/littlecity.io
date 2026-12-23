// Offered in turn (Home 03): each thing is offered once the idea before it is known. Owner: Home. Pure.
//
//   Stall                                    from the start (Slice 04: the first thing asked after the roof)
//   Orchard                                  once `people`, or once a Stall stands (it is what the Stall sells)
//   Wheat field, Windmill, Bakery            (Slice 04e) also once an Orchard stands: the bread chain is the next
//                                            thing for her stall to sell (src/life/lights/home/bread/)
//   Sawpit, Quarry, Wheat field, Windmill, Bakery,
//   Fisher's pier, Inn                       once `buying`
//   Brickworks                               (Home 18) once a Sawpit or a quarry stands
//   Factory                                  (Home 19) once a Brickworks stands
//   then three at a time (LATER), from LATER_FROM people: the next three once two of the last three are built.
//
// Anything already built (or bought, or held) stays offered: an old save never loses what it had. (Slice 03b:
// the first chain and the Flag that used to gate the pier, the inn and LATER are cut.)

import type { Idea } from '../../lights-api';
import { LATER_FROM } from './tuning';

/** What offering reads of the town. */
export interface OfferFacts {
  knows(idea: Idea): boolean;
  people: number;
  /** Kinds built, almanac entries made, specials bought or held. */
  built: ReadonlySet<string>;
}

/** The first things, each with the idea it waits for. */
const FIRST: Readonly<Record<string, Idea>> = {
  orchard: 'people',
  sawpit: 'buying',
  'wheat-field': 'buying',
  windmill: 'buying',
  bakery: 'buying',
  pier: 'buying',
  inn: 'buying',
};

/** (Slice 04e) The bread chain's links, offered with the orchard standing. */
const BREAD = new Set(['wheat-field', 'windmill', 'bakery']);

/** From LATER_FROM people, the other producers three at a time. */
export const LATER: readonly (readonly string[])[] = [
  ['paddock', 'herb-garden', 'hives'],
  ['barn', 'smithy', 'watermill'],
  ['greenhouse', 'bandstand', 'theatre'],
];

/** Whether `thing` (a producer kind, almanac entry or special piece) is offered: undefined when it is not one offered in turn. */
export function offered(thing: string, f: OfferFacts): boolean | undefined {
  if (thing === 'stall') return true;
  if (thing === 'orchard' && f.built.has('stall')) return true;
  if (thing === 'quarry') return f.built.has(thing) || offered('sawpit', f);   // with the Sawpit, always: rules.ts worksOffered
  if (thing === 'brickworks') return f.built.has(thing) || f.built.has('sawpit') || f.built.has('quarry');
  if (thing === 'factory') return f.built.has(thing) || f.built.has('brickworks');
  if (BREAD.has(thing) && f.built.has('orchard')) return true;
  const first = FIRST[thing];
  const group = LATER.findIndex((g) => g.includes(thing));
  if (first === undefined && group < 0) return undefined;
  if (f.built.has(thing)) return true;
  if (first !== undefined) return f.knows(first);
  if (f.people < LATER_FROM.people) return false;
  for (let i = 1; i <= group; i++) if (LATER[i - 1]!.filter((k) => f.built.has(k)).length < 2) return false;
  return true;
}
