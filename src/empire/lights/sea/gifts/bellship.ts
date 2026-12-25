// The Drowned Cathedral's bell ship: her toll spoils the aim of every foe near. Few guns, a thinner hull than a galleon's.
import type { GiftDef } from './define';

export const bellship: GiftDef = {
  wonder: 'cathedral',
  slip: 4,
  price: 12000,
  blocks: 240,
  minutes: 1.25,
  top: 2.1,
  turn: 32,
  lamp: 120,
  hits: 8,
  guns: 6,
  slots: 3,
  berth: 9,
  hull: { length: 7, beam: 2.1 },
  weight: 3,
};
