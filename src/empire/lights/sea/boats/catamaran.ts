// The catamaran: two thin hulls that draw nothing. She turns on a coin and is quickest in the shallows, where the sloop
// is not; out on the deep the sloop leaves her.
import type { BoatDef } from './define';

export const catamaran: BoatDef = {
  unlock: 1000,
  build: 350,
  blocks: 40,
  minutes: 0.5,
  top: 3,
  turn: 95,
  lamp: 60,
  rides: false,
  hits: 3,
  guns: 0,
  slots: 2,
  berth: 6,
  hull: { length: 4.2, beam: 2.3 },
  weight: 1,
  shallows: 1.35,
};
