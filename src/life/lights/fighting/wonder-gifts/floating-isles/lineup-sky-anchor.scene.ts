// `?empire=new&ready=lineup-sky-anchor` (Fighting 33): her cog, frigate, galleon and ironclad, plain and with the Sky Anchor.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'lineup-sky-anchor',
  name: 'Her ships plain, and with the Sky Anchor',
  sees: 'Two rows on open water, sails full: her cog, frigate, galleon and ironclad plain, and the same four in white and sky blue with cloud along their sides and wings at their bows, an isle with a turning windmill riding over each on its chain.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'sky-anchor', 'full', 9);
    return at ? { x: at.x, z: at.z, zoom: 2.4 } : kit.look;
  },
});
