// The whaler's longboat: ten oars and a harpoon of her own at the bow, loaded in half the time. What it holds she hangs on to.
// Open and light: rough water slows her, three hits sink her.
import type { BoatDef } from './define';

export const whaler: BoatDef = {
  unlock: 700,
  build: 250,
  blocks: 30,
  minutes: 0.5,
  top: 2.9,
  turn: 70,
  lamp: 50,
  rides: false,
  hits: 3,
  guns: 0,
  slots: 1,
  berth: 6,
  hull: { length: 5, beam: 1.1 },
  weight: 1,
  harpoon: 0.5,
};
