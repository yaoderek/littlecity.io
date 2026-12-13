// The Dry Lamp's prepared scene: `?empire=new&ready=dry-lamp`. The voyage's scene (chapter 3) with number 1
// lit, 1,700 gold, 2 casks already carried up to the Dry Lamp and 2 more aboard the fitted first boat, lying
// off it with the helm not taken: "Carry up 2 casks", then the relight. WRITTEN into the save the scene
// starts from (firstlight.scene.ts, `lieOff`), never paid for: number 1 lit without its gift, the casks.

import { defineScene } from '@/app/ready/scene';
import { lieOff } from '../firstlight/firstlight.scene';
import { N } from './dry-lamp.rules';

/** Casks already carried up, and aboard. */
export const UP = 2;
export const ABOARD = 2;

export default defineScene({
  id: 'dry-lamp',
  name: 'The Dry Lamp',
  sees: 'The fitted first boat lying off the Dry Lamp (number 2) with 1,700 gold, Firstlight lit behind: 2 casks carried up, 2 aboard. Carry them up, then relight it: a Lighthouse piece in the tray.',
  from: 'voyage',
  make: (kit) => lieOff(kit, { n: N, gold: 1700, lit: [1], given: { oil: UP }, aboard: { oil: ABOARD } }),
});
