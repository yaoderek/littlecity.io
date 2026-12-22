// Where the Colossus's parts stand on the chart (Fighting 25), from its recipe (../../../wonders/colossus.ts: feet ten columns either
// side of its middle, the channel between them open water, the ring harbour behind it; its face is north, to the sea). Pure.

import { CELL_H } from '@/core/grid';
import { slotBox, slotOf } from '@/world/big/chart';

const [X0, Z0] = slotBox(slotOf('colossus')!);
const at = (x: number, z: number): Readonly<{ x: number; z: number }> => ({ x: X0 + x, z: Z0 + z });

/** The west chain, the east chain, the wrist's. */
export type ChainId = 'west' | 'east' | 'wrist';
export const CHAINS: readonly ChainId[] = ['west', 'east', 'wrist'];

export const PLACE = {
  slot: [X0, Z0] as const,
  /** Its middle: the channel's water between its feet, where its waves are thrown up. */
  middle: at(32.5, 23.5),
  /** Half the channel's width, and how far along Z it runs from the middle either way. */
  channel: { half: 6, north: 8, south: 7 },
  feet: { west: at(22.5, 23.5), east: at(42.5, 23.5) },
  /** An ankle's band (world height) and half a leg's width. */
  ankle: { y: 8.4 * CELL_H, half: 2.5 },
  /** Its harbour's middle and its water's radius. */
  basin: { ...at(32.5, 41.5), r: 12 },
  /** Where the ankles' chains go down into the harbour behind it: an iron post in the water each. */
  posts: { west: at(25.2, 33.2), east: at(39.8, 33.2) },
  /** Its west shoulder's joint, and its arm's two lengths (to the elbow, to the wrist's shackle). */
  shoulder: { ...at(18.4, 23.5), y: 49 * CELL_H },
  arm: { upper: 14.4, fore: 15.6 },
  /** The great ball: its radius; its chain's length. */
  ball: { r: 1.55, chain: 22 },
  /** Where the ball lies while it sleeps. */
  rest: { ...at(15, 17.6), y: 0.2 },
  /** Its head's middle, its chin's height. */
  head: { ...at(32.5, 23.5), y: 53 * CELL_H },
} as const;

/** What of the chart its stone stands on (columns): a ball come down there never breaks it. */
export const onBody = (x: number, z: number): boolean => x >= X0 + 14 && x <= X0 + 51 && z >= Z0 + 17 && z <= Z0 + 30.5;
