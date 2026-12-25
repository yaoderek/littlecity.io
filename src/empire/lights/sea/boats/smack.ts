// The fishing smack: her great nets are always aboard and are never let go of: she fishes both sides at once, at any pace, and
// brings up more than twice what a net bought in the Shop does. Slow, and no fighter.
import type { BoatDef } from './define';

export const smack: BoatDef = {
  unlock: 300,
  build: 100,
  blocks: 12,
  minutes: 0.4,
  top: 2.4,
  turn: 45,
  lamp: 60,
  rides: false,
  hits: 4,
  guns: 0,
  slots: 1,
  berth: 5,
  hull: { length: 3.8, beam: 1.5 },
  weight: 1,
  nets: 2.5,
};
