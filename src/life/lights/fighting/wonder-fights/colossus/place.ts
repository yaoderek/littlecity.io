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
  /** An ankle's band (world height) and its leg's radius there. */
  ankle: { y: 8.4 * CELL_H, r: 1.75 },
  /** Where a chain goes over the front edge of the castle its foot stands on: how far before the foot's middle, how high. */
  edge: { z: 4.85, y: 6.0 },
  /** Its harbour's middle and its water's radius. */
  basin: { ...at(32.5, 41.5), r: 12 },
  /** Where the ankles' chains go down into the open sea before it (Fighting 60: they were in its harbour): an iron post in the water each. */
  posts: { west: at(23.5, 11.5), east: at(41.5, 11.5) },
  /** What its ball is swung round (its lanes, how far it reaches): a point over the water west of its feet. Its real shoulder is ./bones.ts's. */
  shoulder: at(18.4, 23.5),
  /** The great ball: its radius; its chain's length (its arm is a man's for its height: the chain reaches the rest). */
  ball: { r: 1.55, chain: 33 },
  /** Where the ball lies while it sleeps. */
  rest: { ...at(15, 17.6), y: 0.2 },
} as const;

/** What of the chart its stone stands on (columns): a ball come down there never breaks it. */
export const onBody = (x: number, z: number): boolean => x >= X0 + 14 && x <= X0 + 51 && z >= Z0 + 17 && z <= Z0 + 30.5;
