// (Fighting 48) The aircraft carrier: the biggest ship she can build, and the last. Her planes fly from her deck wherever the fleet is.
// She has two guns only and turns like a town, so she wants the fleet about her; it takes a great deal to sink her.
import type { BoatDef } from './define';

export const carrier: BoatDef = {
  unlock: 90000,
  build: 30000,
  blocks: 1600,
  minutes: 2.5,
  top: 2.1,
  turn: 20,
  lamp: 150,
  rides: true,
  hits: 36,
  guns: 2,
  slots: 2,
  berth: 20,
  hull: { length: 18.4, beam: 4.4 },
  weight: 8,
  engine: true,
  steady: 0.15,
  deck: true,
  down: 6.5,
};
