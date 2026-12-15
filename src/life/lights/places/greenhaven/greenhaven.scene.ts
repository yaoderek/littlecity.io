// Greenhaven's prepared scene (World 07): `?empire=new&ready=greenhaven`. Her first boat off the Greenwood's
// signature town, 25 columns from its edge on its pier's side, facing it, its water lit, the helm taken
// (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'greenhaven',
  name: 'Greenhaven',
  sees: 'Her boat off Greenhaven at the helm, by day: the Greenwood\'s river town, red-roofed houses either side of a river with a plank bridge, two windmills, a fountain square and a pier, deep in trees.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'greenhaven') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
