// The chain of lighthouses' numbers (docs/studio/areas/lighthouses.md, "The chain"). Owner: Lighthouses.

/**
 * What relighting each costs, by number (1 to 10): dearer down the chain, so each is a goal of its own. Number 6
 * is the Red Sails' fort, lit by beating them, never bought (0). The Great one: the last and dearest.
 * `six`: number 6 on a map where it is a plain headland (no Red Sails fort): between 5 and 7.
 */
export const CHAIN = {
  gold: [900, 1400, 2000, 2600, 3400, 0, 5600, 7000, 9000, 12000],
  six: 4500,
  great: 20000,
  /** How far (columns) the far lighthouse may lie from the fire or a lit one: the placing rule's reach for 4 to 10. */
  far: 105,
  /** How many of the ten are lit before the far lighthouse is shown. */
  farAfter: 3,
  /** The empire map's side (EMPIRE_SIZE; a test holds them equal): the Great one's reach is set by it. */
  map: 256,
} as const;

/** The Great one's number and id, as the world places it (src/world/big/lighthouses.ts). */
export const GREAT = { n: 11, id: 'great' } as const;
