// A lighthouse's own folder tells the lights who it is (order Lighthouses 03): its claim. Owner: Lighthouses.
//
// A `<name>.rules.ts` calls `ctx.claimLighthouse(claim)` inside its `install` and keeps the handle:
//
//   install({ ctx }) {
//     const me = ctx.claimLighthouse({ n: 4, name: 'wreckers-rock', won: () => beaten, gift: () => ctx.pay(1500, at, 'salvage') });
//     return { tick: () => { if (!beaten && near(me.place)) me.begin(); … } };
//   }
//
// `won` is the one question every fight answers: is this place won? Won, its light may be lit (E beside it, free).
// The rest is done for it: the place (number, column, where to lie off), the state (dead, contested, lit), the
// lighting, the claim's own `gift` once. A light nobody claims is won by reaching it.

import type { LighthousePlace, RelightBlock } from '../../lights-api';

export type { RelightBlock };

export interface LighthouseClaim {
  /** Its number: 1 to 10 the old chain's, 11 the Great one, 12 on the wonders'. One claim a number. */
  n: number;
  /** Its folder's name. */
  name: string;
  /** Is this place won? (Default: yes, reaching it is enough.) */
  won?: () => boolean;
  /** Something home with it, once, when it is lit (its power comes by itself: ./powers.ts). */
  gift?: () => void;
}

export interface LighthouseHandle {
  /** Where it stands (null until the world's lights are handed over, or if no place has its number). */
  readonly place: LighthousePlace | null;
  state(): 'lit' | 'contested' | 'dead';
  /** Its taking has begun (a guard engaged): contested from now on, kept in the save. */
  begin(): void;
}
