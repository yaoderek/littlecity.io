// The explorer: a stout little ship with a crow's nest. She sees twice as wide through the mist, marks what lies out there
// from far off, and mends herself at sea, so she need not come home. Slow, and no fighter.
import type { BoatDef } from './define';

export const explorer: BoatDef = {
  unlock: 2000,
  build: 650,
  blocks: 60,
  minutes: 0.75,
  top: 2.5,
  turn: 42,
  lamp: 180,
  rides: true,
  hits: 6,
  guns: 1,
  slots: 2,
  berth: 7,
  hull: { length: 5, beam: 1.6 },
  weight: 2,
  sees: 2,
  mends: 15,
};
