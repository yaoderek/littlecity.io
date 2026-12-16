// A lookout tower where its guns open on her (World 10b): `?empire=new&ready=tower-reach`. Her galleon at the helm by
// day, two cogs astern, 18 columns off the Needle's tower, the distance it starts firing: the tower must read from
// here at the helm's usual zoom, its brazier flaring and its banner flying (./off-tower.scene.ts).

import { defineScene } from '@/app/ready/scene';
import { offTower, REACH_OFF, SCENE_TOWER } from './off-tower.scene';

export default defineScene({
  id: 'tower-reach',
  name: 'A lookout tower in reach',
  sees: 'Her galleon at the helm by day 18 columns off a Red Sails lookout on a stack, where its guns open on her: the tall tower, its brazier flaring and its striped banner flying read at a glance.',
  from: 'voyage',
  make: (kit) => offTower(kit, SCENE_TOWER, undefined, REACH_OFF) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
