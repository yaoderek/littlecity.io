// `?empire=new&ready=colossus-won` (Fighting 25): the Colossus's last chain, one hit from breaking. As the fight's scene
// (./colossus-fight.scene.ts), both ankles free already and its wrist's chain all but through: sail out of its next blow, fire
// at the ball, and it is free: its arm goes up, it bows its head, its hoard floats by her, and its light may be lit.

import { defineScene } from '@/app/ready/scene';
import { atColossus } from './colossus-fight.scene';

export default defineScene({
  id: 'colossus-won',
  name: 'The Colossus, one hit from free',
  sees: 'At the helm of her cog off the Colossus, two of its three chains broken and the last all but through. Sail out of its blow, then one hit on the ball: the chain flies apart, "The Colossus is free!", it lifts its arm to the sky and bows its head to her, gold floats by, and at its foot E lights its light.',
  from: 'voyage',
  make: (kit) => atColossus(kit, { x: 4, z: -26 }, undefined, { west: 1, east: 1, wrist: 0.97 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
