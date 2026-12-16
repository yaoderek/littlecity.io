// A lookout tower on a peak (World 11): `?empire=new&ready=tower`. Her galleon at the helm by day, two cogs astern,
// 24 columns off the Needle's tower high on the tallest stack, inside its sight: its brazier flares, its guns turn to
// her with their "!", the Missions get "Take the lookout tower" and the hand points at it (./off-tower.scene.ts).

import { defineScene } from '@/app/ready/scene';
import { offTower } from './off-tower.scene';

export default defineScene({
  id: 'tower',
  name: 'A lookout tower on a peak',
  sees: 'Her galleon at the helm by day 24 columns off a Red Sails lookout high on a stack: its brazier flares, its two guns turn to her under red pins, and the hand points at it.',
  from: 'voyage',
  make: (kit) => offTower(kit) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
