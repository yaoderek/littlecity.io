// `?empire=new&ready=boats` (Sea 43): every boat of the Boatyard side by side on open water, sails drawing, between her skiff
// and her cog for their size (the ship lineup's row: ../../../look/lineup).
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'boats',
  name: 'Every boat of the Boatyard side by side',
  sees: 'On open water in three rows, sails full: her skiff, the ten boats of the Boatyard, and her cog. Each tells itself apart at a glance.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'boats', 'full', 11);
    return at ? { x: at.x, z: at.z, zoom: 2.3 } : kit.look;
  },
});
