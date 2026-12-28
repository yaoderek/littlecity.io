// `?empire=new&ready=carrier-building` (Fighting 48): her aircraft carrier on the slip, as ./ironclad-building.scene.ts.
import { defineScene } from '@/app/ready/scene';
import { ironYard } from './her-ironclad.scene';
import { BUILDING_LEFT } from './ironclad-building.scene';
import { siteLook } from './tiers';

export default defineScene({
  id: 'carrier-building',
  name: 'Her aircraft carrier on the slip',
  sees: 'By day at her shipyard: the aircraft carrier on the slip, going up a piece at a time. In a little over a minute she goes down the ways.',
  from: 'voyage',
  make(kit) {
    const at = siteLook(ironYard(kit, 6, ['galleon'], { kind: 'carrier', left: BUILDING_LEFT }), 4);
    return { x: at.x, z: at.z, zoom: 2 };
  },
});
