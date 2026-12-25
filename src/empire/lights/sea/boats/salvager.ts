// The salvage barge: her crane lifts a ship that went down, and wreckage is worth three times as much to her. The slowest afloat.
import type { BoatDef } from './define';

export const salvager: BoatDef = {
  unlock: 6500,
  build: 2200,
  blocks: 150,
  minutes: 0.8,
  top: 1.9,
  turn: 34,
  lamp: 70,
  rides: false,
  hits: 6,
  guns: 0,
  slots: 2,
  berth: 6,
  hull: { length: 5.2, beam: 2.1 },
  weight: 3,
  wreckage: 3,
};
