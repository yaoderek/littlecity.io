// `?empire=new&ready=iron-works` (Sea 40): the step before the ironclad. Home with the Iron City just hers, her shipyard
// whole but for its iron works (./her-ironclad.scene.ts `ironYard`), the gold and Blocks for them and for the ship: the
// Missions ask for the iron works, its squares pale behind the dock along the shore, then for the ironclad.
import { defineScene } from '@/app/ready/scene';
import { ironYard } from './her-ironclad.scene';
import { siteLook } from './tiers';

export default defineScene({
  id: 'iron-works',
  name: 'The Iron City is hers: build the iron works',
  sees: 'By day at her shipyard of five levels, the Iron City hers. The Missions say “Build an iron works at your shipyard”: a House on the pale squares behind the dock. Built, its stacks smoke and they say “Build your ironclad at the shipyard”; her card offers the ironclad for gold and Blocks.',
  from: 'voyage',
  make(kit) {
    const at = siteLook(ironYard(kit, 5, ['galleon']), 2);
    return { x: at.x, z: at.z, zoom: 1.7 };
  },
});
