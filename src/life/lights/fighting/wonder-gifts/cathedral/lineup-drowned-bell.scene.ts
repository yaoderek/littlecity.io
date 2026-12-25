// `?empire=new&ready=lineup-drowned-bell` (Fighting 33): her cog, frigate, galleon and ironclad, plain and with the Drowned Bell.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'lineup-drowned-bell',
  name: 'Her ships plain, and with the Drowned Bell',
  sees: 'Two rows on open water, sails full: her cog, frigate, galleon and ironclad plain, and the same four raised pale from the sea floor by the Drowned Bell, barnacles and weed on them, the great bell in its arch, lamps burning green.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'drowned-bell', 'full', 9);
    return at ? { x: at.x, z: at.z, zoom: 2.6 } : kit.look;
  },
});
