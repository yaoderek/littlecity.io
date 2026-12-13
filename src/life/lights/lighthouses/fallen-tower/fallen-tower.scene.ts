// The Fallen Tower's prepared scene: `?empire=new&ready=fallen-tower`. The voyage's scene (chapter 3) with
// numbers 1 and 2 lit, 2,200 gold, 30 blocks already carried up to the Fallen Tower and 10 more aboard the
// fitted first boat, lying off it with the helm not taken: "Carry up 10 blocks", then the relight. WRITTEN
// into the save the scene starts from (firstlight.scene.ts, `lieOff`), never paid for: 1 and 2 lit without
// their gifts, the blocks.

import { defineScene } from '@/app/ready/scene';
import { lieOff } from '../firstlight/firstlight.scene';
import { N } from './fallen-tower.rules';

/** Blocks already carried up, and aboard. */
export const UP = 30;
export const ABOARD = 10;

export default defineScene({
  id: 'fallen-tower',
  name: 'The Fallen Tower',
  sees: 'The fitted first boat lying off the Fallen Tower (number 3) with 2,200 gold, Firstlight and the Dry Lamp lit: 30 blocks carried up, 10 aboard. Carry them up, then relight it: a Flag in the tray.',
  from: 'voyage',
  make: (kit) => lieOff(kit, { n: N, gold: 2200, lit: [1, 2], given: { blocks: UP }, aboard: { blocks: ABOARD } }),
});
