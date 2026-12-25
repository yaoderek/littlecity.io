// `?empire=new&ready=lineup-living-heart` (Fighting 33): her cog, frigate, galleon and ironclad, plain and with the Living Heart.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'lineup-living-heart',
  name: 'Her ships plain, and with the Living Heart',
  sees: 'Two rows on open water, sails full: her cog, frigate, galleon and ironclad plain, and the same four grown green by the Living Heart, crowns and garlands over leaf sails, a garden on deck.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'living-heart', 'full', 9);
    return at ? { x: at.x, z: at.z, zoom: 2.6 } : kit.look;
  },
});
