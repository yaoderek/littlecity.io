// `?empire=new&ready=colossus-grab` (Fighting 60): the Colossus's hand. As the fight's scene (./colossus-fight.scene.ts), one ankle
// free already, and the first thing it does is reach down for her.

import { defineScene } from '@/app/ready/scene';
import { atColossus } from './colossus-fight.scene';

export default defineScene({
  id: 'colossus-grab',
  name: 'The Colossus reaches for her',
  sees: 'At the helm of her cog off the Colossus, one of its three chains broken. It wakes, bends down out of the sky, and its open hand comes over the water at her, its shadow first: sail out from under it. Stay, and it takes her: it lifts her dripping to its face, looks at her, and throws her far out, badly hurt. Fire at its face while it holds her and it lets go early.',
  from: 'voyage',
  make: (kit) => atColossus(kit, { x: 0, z: -20 }, undefined, { west: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
