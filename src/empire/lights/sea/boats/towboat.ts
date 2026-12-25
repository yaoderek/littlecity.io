// The tug: takes a hurt ship of hers on a rope, out of every enemy's sight, and mends it as they go. Stout and slow, no guns.
import type { BoatDef } from './define';

export const towboat: BoatDef = {
  unlock: 1200,
  build: 400,
  blocks: 45,
  minutes: 0.6,
  top: 2.3,
  turn: 60,
  lamp: 70,
  rides: true,
  hits: 8,
  guns: 0,
  slots: 1,
  berth: 5,
  hull: { length: 3.6, beam: 1.8 },
  weight: 3,
  engine: true,
};
