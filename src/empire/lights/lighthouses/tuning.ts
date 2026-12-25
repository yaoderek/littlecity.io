// The lights' numbers (docs/studio/areas/lighthouses.md, "Lights worth winning"). Owner: Lighthouses.

import { PAY } from '../sea/pay';

/** The Great one's number and id, as the world places it (src/world/big/lighthouses.ts). */
export const GREAT = { n: 11, id: 'great' } as const;
/** The near sea's three small lights that teach, by number: Firstlight, the Fallen Tower, Wreckers' Rock. */
export const NEAR: readonly number[] = [1, 3, 4];
/** The Mole Light: no goal; its town lights it when it joins. The Red Fort (6): no goal; a fight worth its loot. */
export const MOLE = 5;

export const LIGHTS = {
  /** The Great Lighthouse wakes at this many wonders lit, any of them (all of them on a chart with fewer). */
  wake: 6,
  /** The empire map's side (EMPIRE_SIZE, the wide chart's: World 06; a test holds them equal): the Great one's reach is set by it. */
  map: 1024,
  /** Wreckers' Rock's gift: their hoard, gold home once when it is lit. */
  hoard: PAY.wreckers,
  /** The goal stays the light it was until another lies this share nearer her (so it never flickers between two). */
  keep: 0.8,
  /** A near light's reach (columns): the mist rolls back over the sea round it, as far as the lit water lies. */
  near: 30,
  /** A wonder's light's reach, in the wonder's own width: from its foot it clears to the far side. */
  wonder: 1.25,
} as const;
