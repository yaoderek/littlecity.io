// The racing sloop: the fastest thing on the water, and the thinnest. Two hits and she is gone; no gun of her own.
import type { BoatDef } from './define';

export const sloop: BoatDef = {
  unlock: 450,
  build: 150,
  blocks: 20,
  minutes: 0.4,
  top: 3.9,
  turn: 48,
  lamp: 50,
  rides: false,
  hits: 2,
  guns: 0,
  slots: 1,
  berth: 6,
  hull: { length: 4.4, beam: 1.1 },
  weight: 1,
};
