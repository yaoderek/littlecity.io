// The Firecracker (Fighting 44): red and gold, a fan of rocket tubes on her deck. A click launches one and she flies it by hand; not
// steered, she sends them up by herself at what the fleet fights. No cannon, and a frigate's hull and no more.
import type { BoatDef } from './define';

export const firecracker: BoatDef = {
  unlock: 6000,
  build: 2000,
  blocks: 140,
  minutes: 1,
  top: 2.3,
  turn: 38,
  lamp: 100,
  rides: true,
  hits: 10,
  // (What her rockets count for where a fleet is weighed; she has no cannon: `hasTubes`.)
  guns: 3,
  slots: 2,
  berth: 7,
  hull: { length: 5.4, beam: 1.9 },
  weight: 3,
  tubes: { rack: 5, every: 8 },
};
