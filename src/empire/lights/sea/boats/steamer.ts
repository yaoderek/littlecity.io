// The paddle steamer: two great wheels and no sails. Full way at once, ahead or astern, and she spins where she lies; rough water
// and a whirlpool's pull hardly touch her. Dear, and a broad mark to hit.
import type { BoatDef } from './define';

export const steamer: BoatDef = {
  unlock: 4500,
  build: 1500,
  blocks: 110,
  minutes: 0.75,
  top: 2.9,
  turn: 40,
  lamp: 90,
  rides: true,
  hits: 7,
  guns: 2,
  slots: 2,
  berth: 7,
  hull: { length: 5.5, beam: 2.3 },
  weight: 3,
  engine: true,
  steady: 0.15,
};
