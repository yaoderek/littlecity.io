// `?empire=new&ready=lineup-luff` (Look 02): every ship of the Empire in one row, the wind played on them four seconds
// from astern (every sail fills and draws), four seconds from ahead (every sail empties and flaps), in turn.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from './lineup.scene';

export default defineScene({
  id: 'lineup-luff',
  name: 'Every sail fills and luffs',
  sees: 'Every ship of the Empire in one row; every four seconds the wind goes from astern (every sail swells and draws) to ahead (every sail empties and flaps) and back.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'all', 'cycle');
    return at ? { x: at.x, z: at.z, zoom: 1.2 } : kit.look;
  },
});
