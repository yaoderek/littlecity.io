// (Home 06b3) A tapped wish, answered by the rules. Owner: Guide. Pure.
//
// A home's wish over its door is a question: "what would bring this?". The rules answer it
// (`Empire.wishAnswer`, src/empire/lights/home/answer.ts, Home 06d); this turns that answer into what the
// interface does with the tap:
//   build    nothing in town makes the good: the almanac opens with the maker's entry ringed
//   nearer   it is made, but sold or made too far from this door: a piece of the bar (the Stall) is ringed
//            and, in hand, a square where the rules say it would answer is marked (`Empire.wouldAnswer`);
//            a maker that is not a piece of the bar (an orchard) is ringed in the almanac instead
//   hands    the maker is shut for want of a worker: the note says the plain thing to do (one more home),
//            the House ringed on the bar and, in hand, a square marked
// Nothing is estimated here: who works where and how far a walk is are the rules' to say.

import type { WishAnswer } from '../api';
import type { Asked } from './steps';

export interface Tapped {
  /** The note the guide says (and points from); null: the almanac answers. */
  note: Asked | null;
  /** The almanac's entry to ring when there is no note ('' : the sheet opens plainly). */
  entry: string;
}

/** A boat brings two at a time (Home 06e): up to this many people short, one more home brings the worker. */
const ONE_HOME = 2;

/**
 * What a tap on a wish does, from the rules' answer. `town`: the people and the places in its homes (an empty
 * home means a boat is already on its way); `onBar`: the piece is on the build bar now.
 */
export function tapped(a: WishAnswer | null, town: { people: number; homes: number; ahead?: number }, onBar: (piece: string) => boolean): Tapped {
  if (!a) return { note: null, entry: '' };
  if (a.kind === 'build') return { note: null, entry: a.entry ?? a.piece };
  if (a.kind === 'nearer') return onBar(a.piece) ? { note: { kind: 'nearer', piece: a.piece }, entry: '' } : { note: null, entry: a.piece };
  // (`ahead`: other shut pieces the rules staff before this one, in the order built, hives last. The next worker
  // is theirs, so "one more home" would be a promise the next boat breaks: seen on seed 7 at five people, where
  // the worker went to the wheat field. An empty home comes before either: one home a boat, or the note's square
  // had seed 12's player lay ten homes in its minute and run out of Blocks.)
  const by: Asked['by'] = a.people <= 0 ? 'near' : town.homes > town.people ? 'boat' : a.people <= ONE_HOME && !town.ahead ? 'home' : 'homes';
  return { note: { kind: 'hands', piece: a.piece.kind, by }, entry: '' };
}
