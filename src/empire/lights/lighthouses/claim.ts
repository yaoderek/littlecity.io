// A lighthouse's own folder tells the chain who it is (order Lighthouses 03): its claim. Owner: Lighthouses.
//
// A `<name>.rules.ts` calls `ctx.claimLighthouse(claim)` inside its `install` and keeps the handle:
//
//   install({ ctx }) {
//     const me = ctx.claimLighthouse({ n: 4, name: 'wreckers-rock', gold: 2600, ready: () => beaten, gift: () => ctx.pay(1500, at, 'salvage') });
//     return { tick: () => { if (!beaten && near(me.place)) me.begin(); … } };
//   }
//
// The chain does the rest: the place (number, column, where to lie off), the state (dead, contested, lit), the
// tally of what has been carried out, and the relight with the four gifts, the claim's own `gift` once.
// A number nobody claims is plain: CHAIN's gold and carried things, and CHAIN.plainGift blocks.

import type { Carried, LighthousePlace, RelightBlock } from '../../lights-api';

export type { RelightBlock };

export interface LighthouseClaim {
  /** Its number in the chain, 1 to 10 (11: the Great one). One claim a number. */
  n: number;
  /** Its folder's name (the `lighthouseGift` event's `name`). */
  name: string;
  /** Its price in gold, taken last and whole. */
  gold: number;
  /** What must be carried out to it besides, a boatload at a time. */
  carried?: readonly { what: Carried; count: number }[];
  /** Columns of land its light clears (default BEACON_REACH, 16). */
  ground?: number;
  /** Its guard and its trick in one question: may the price be paid now? (Default: yes.) */
  ready?: () => boolean;
  /** Its one named gift: called once, when it is relit. */
  gift: () => void;
}

export interface LighthouseHandle {
  /** Where it stands (null until the world's chain is handed over, or if no place has its number). */
  readonly place: LighthousePlace | null;
  state(): 'lit' | 'contested' | 'dead';
  /** How many of a carried thing have been set down at it. */
  given(what: Carried): number;
  /** Its taking has begun (a guard engaged): contested from now on, kept in the save. */
  begin(): void;
}
