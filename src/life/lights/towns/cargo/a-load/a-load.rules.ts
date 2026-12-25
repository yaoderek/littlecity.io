// A load, a trader's cargo (Neighbours 02; today's second deal): she takes away a load of a good the player
// makes: from a staffed producer of the good she wants first, else of any good, else a load of fish caught by
// hand. A load is worth about a minute of its producer's gold (Home 33) (a quarter more for the good she wants), at
// least 10; the hand-caught fish 15 (a little more than a catch is worth: the trade is the point). Her crate is
// darker wood with the good stencilled on it (drawn by order 04).
//
// Its bag (`state.content.a-load`) holds nothing: a deal lives in her call (the trader's state).

import { defineCargo } from '@/empire/lights/neighbours/slots';
import { buyLoad } from '@/empire/lights/neighbours/towns';
import { TRADE } from '@/empire/lights/neighbours/tuning';

/** About `seconds` of the producer's gold, `wanted` times that for her want, at least `min`; hand-caught fish `fish`. */
export const LOAD = { seconds: TRADE.loadSeconds, wanted: TRADE.wantedBonus, min: TRADE.loadMin, fish: TRADE.fishLoad } as const;

export default defineCargo({
  name: 'a-load',
  way: 'takes',
  good: 'a-load',
  deal: (k) => buyLoad(k.seed, k.call, k.wants, k.sellers, LOAD),
  crate: { wood: '#9f7248', mark: 'good' },
});
