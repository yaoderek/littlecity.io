// `?empire=new&ready=lineup-krakens-arm` (Fighting 33): her cog, frigate, galleon and ironclad, plain and with the Kraken’s Arm.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'lineup-krakens-arm',
  name: 'Her ships plain, and with the Kraken’s Arm',
  sees: 'Two rows on open water, sails full: her cog, frigate, galleon and ironclad plain, and the same four dark violet with gold eyes at their bows, feelers wound up their masts and two great coral arms along their sides.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'krakens-arm', 'full', 9);
    return at ? { x: at.x, z: at.z, zoom: 2.4 } : kit.look;
  },
});
