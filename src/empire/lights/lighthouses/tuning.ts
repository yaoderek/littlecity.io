// The chain of lighthouses' numbers (docs/studio/areas/lighthouses.md, "The chain"). Owner: Lighthouses.

/**
 * What relighting each costs, by number (1 to 10): dearer down the chain, so each is a goal of its own. Number 6
 * is the Red Sails' fort, lit by beating them, never bought (0). The Great one: the last and dearest.
 * `six`: number 6 on a map where it is a plain headland (no Red Sails fort): between 5 and 7.
 * Number 1 is the Sea's first beacon (sea/tuning.ts, BEACON reads it): 400, five minutes of the flagged town's
 * gold (1.28 g/s) on Home 03's gold (Platform 05; it was 900). Numbers 2 to 10 and the Great one follow it in
 * the old proportions (about 0.43 of what they were): 2 and 3 are eight to twelve minutes of a chapter 4 town's
 * gold besides what is carried; 7 to 10 are 13 to 17 minutes of an 80-people town with one to three
 * routes (3.1 to 5 g/s, Platform 05b), the Great one 27.
 */
export const CHAIN = {
  gold: [400, 600, 900, 1200, 1500, 0, 2500, 3000, 4000, 5000],
  six: 2000,
  great: 8000,
  /** How far (columns) the far lighthouse may lie from the fire or a lit one: the placing rule's reach for 4 to 10. */
  far: 105,
  /** How many of the ten are lit before the far lighthouse is shown. */
  farAfter: 3,
  /** The empire map's side (EMPIRE_SIZE; a test holds them equal): the Great one's reach is set by it. */
  map: 256,
  /** What a number nobody claims wants carried out to it besides its gold (order 03): oil to 2, blocks to 3. */
  carried: { 2: [{ what: 'oil', count: 4 }], 3: [{ what: 'blocks', count: 40 }] } as Partial<Record<number, readonly { what: 'oil' | 'blocks'; count: number }[]>>,
  /** A plain lighthouse's gift (a number nobody claims): blocks. */
  plainGift: 12,
  /** Wreckers' Rock's gift (number 4): their hoard, gold home once when it is relit. */
  hoard: 1500,
} as const;

/**
 * What can be carried out to a lighthouse, a boatload at a time (`load`, then `carryUp`). Oil is bought at the
 * quay as it goes aboard (`gold` a cask); blocks come out of her own. `trip`: one boatload, by her kind.
 */
export const CARGO = {
  oil: { gold: 50, trip: { first: 2, skiff: 2, cog: 6, galleon: 12 } },
  blocks: { trip: { first: 10, skiff: 10, cog: 30, galleon: 60 } },
} as const;

/** The Great one's number and id, as the world places it (src/world/big/lighthouses.ts). */
export const GREAT = { n: 11, id: 'great' } as const;
