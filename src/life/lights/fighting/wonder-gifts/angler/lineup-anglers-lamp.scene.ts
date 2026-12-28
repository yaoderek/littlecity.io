// `?empire=new&ready=lineup-anglers-lamp` (Fighting 50): her cog, frigate, galleon and ironclad, plain and with the Angler’s Lamp.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'lineup-anglers-lamp',
  name: 'Her ships plain, and with the Angler’s Lamp',
  sees: 'Two rows on open water, sails full: her cog, frigate, galleon and ironclad plain, and the same four olive and cream with a rod bent over their bows, a small lighthouse lit at its end, an underbite of teeth at the stem and little yellow lamps along their sides.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'anglers-lamp', 'full', 9);
    return at ? { x: at.x, z: at.z, zoom: 2.4 } : kit.look;
  },
});
