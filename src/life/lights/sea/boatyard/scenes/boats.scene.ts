// `?empire=new&ready=boats` (Sea 43): every boat of the Boatyard side by side on open water, sails drawing, between her skiff
// and her cog for their size (the ship lineup's row: ../../../look/lineup).
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'boats',
  name: 'Every boat of the Boatyard side by side',
  sees: 'On open water, sails full: her skiff, the racing sloop, the catamaran, the explorer, and her cog. Each tells itself apart at a glance.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'boats', 'full');
    return at ? { x: at.x, z: at.z, zoom: 3.4 } : kit.look;
  },
});
