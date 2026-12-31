// (Home 46) The container ship: a trader and no warship, built only in a dry dock (../../home/realm.ts `layDown`), never on a
// shipyard's slip. She earns from a container port alone (../../home/tuning.ts GREAT). Slow, no guns, nothing to fit on her.
// Priced so that two of them and their port are paid back in 17 to 20 minutes (docs/studio/economy/model.py, Home 46).
import type { BoatDef } from './define';

export const freighter: BoatDef = {
  unlock: 0,
  build: 7500,
  blocks: 300,
  minutes: 2,
  top: 1.7,
  turn: 16,
  hits: 14,
  guns: 0,
  slots: 0,
  berth: 12,
  hull: { length: 9.8, beam: 2 },
  weight: 6,
  engine: true,
  steady: 0.4,
  docked: true,
};
