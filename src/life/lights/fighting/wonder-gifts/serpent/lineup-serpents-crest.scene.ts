// `?empire=new&ready=lineup-serpents-crest` (Fighting 33): her cog, frigate, galleon and ironclad, plain and with the Serpent’s Crest.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../../look/lineup/lineup.scene';

export default defineScene({
  id: 'lineup-serpents-crest',
  name: 'Her ships plain, and with the Serpent’s Crest',
  sees: 'Two rows on open water, sails full: her cog, frigate, galleon and ironclad plain, and the same four in sea-green scales with a coral crest along their rails, fins at their sides, a tail, and a serpent’s head rearing at their bows.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'serpents-crest', 'full', 9);
    return at ? { x: at.x, z: at.z, zoom: 2.4 } : kit.look;
  },
});
