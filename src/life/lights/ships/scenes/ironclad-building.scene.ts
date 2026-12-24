// `?empire=new&ready=ironclad-building` (Sea 40): her ironclad on the slip. Home with the Iron City hers and her shipyard
// with its iron works (./her-ironclad.scene.ts `ironYard`), the ironclad BUILDING_LEFT seconds from her launch: her iron
// frames going up, then her plates in red oxide, her paint, her masts and funnels, and down the ways dressed in flags.
import { defineScene } from '@/app/ready/scene';
import { ironYard } from './her-ironclad.scene';
import { siteLook } from './tiers';

export const BUILDING_LEFT = 80;

export default defineScene({
  id: 'ironclad-building',
  name: 'Her ironclad on the slip',
  sees: 'By day at her shipyard, its iron works smoking: the ironclad on the slip, iron frames going up. In a little over a minute she is plated in red oxide, painted, given masts and funnels, and goes down the ways dressed in flags: water thrown up down both her sides, steam, and a salute from her guns.',
  from: 'voyage',
  make(kit) {
    const at = siteLook(ironYard(kit, 6, ['galleon'], { kind: 'ironclad', left: BUILDING_LEFT }), 4);
    return { x: at.x, z: at.z, zoom: 2 };
  },
});
