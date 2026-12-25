// `?empire=new&ready=lineup-bronze-fist` (Fighting 33): her cog, frigate, galleon and ironclad, plain and with the Bronze Fist.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'lineup-bronze-fist',
  name: 'Her ships plain, and with the Bronze Fist',
  sees: 'Two rows on open water, sails full: her cog, frigate, galleon and ironclad plain, and the same four cast in bronze by the Colossus’s fist: plates, shields along the rail, an eye at the bow, a fan over the stern, a brazier at each masthead, the fist before them. (A cog cannot carry the fist; she is here for her looks.)',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'bronze-fist', 'full', 9);
    return at ? { x: at.x, z: at.z, zoom: 2.4 } : kit.look;
  },
});
