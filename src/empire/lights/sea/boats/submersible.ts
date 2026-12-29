// The submersible: she goes under. Unseen, beneath every hull, a charge left on each keel, for as long as her air lasts. On top of
// the water she is slow and soft.
import type { BoatDef } from './define';

export const submersible: BoatDef = {
  unlock: 90000,
  build: 30000,
  blocks: 1600,
  minutes: 1,
  top: 2.2,
  turn: 55,
  lamp: 60,
  rides: true,
  hits: 5,
  guns: 0,
  slots: 1,
  berth: 5,
  hull: { length: 4, beam: 1.2 },
  weight: 2,
};
