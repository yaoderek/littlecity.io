// The fire ship: one voyage. Lit, she runs in among a fleet and goes up with half of it. Nothing of her comes home.
import type { BoatDef } from './define';

export const fireship: BoatDef = {
  unlock: 900,
  build: 300,
  blocks: 35,
  minutes: 0.4,
  top: 3.0,
  turn: 45,
  lamp: 50,
  rides: false,
  hits: 2,
  guns: 0,
  slots: 0,
  berth: 6,
  hull: { length: 4.4, beam: 1.3 },
  weight: 1,
};
