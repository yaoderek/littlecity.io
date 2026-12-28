// `?empire=new&ready=lineup-sirens-shell` (Sea 55): her cog, frigate, galleon and ironclad, plain and with the Sirens’ Shell.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'lineup-sirens-shell',
  name: 'Her ships plain, and with the Sirens’ Shell',
  sees: 'Two rows on open water, sails full: her cog, frigate, galleon and ironclad plain, and the same four pearl and rose with a great conch on their bows, a wing folded along each side, coral and pearls at the rail.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'sirens-shell', 'full', 9);
    return at ? { x: at.x, z: at.z, zoom: 2.4 } : kit.look;
  },
});
