// `?empire=new&ready=lineup-gifts` (Fighting 31): the wonders' ships side by side with her galleon, sails full (../../look/lineup).
import { defineScene } from '@/app/ready/scene';
import { layLineup } from '../../look/lineup/lineup.scene';

export default defineScene({
  id: 'lineup-gifts',
  name: 'The wonders’ ships side by side',
  sees: 'In a line on open water, sails full: her galleon, the Drowned Cathedral’s bell ship, the Floating Isles’ isle ship and the World Tree’s living ship.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'gifts', 'full');
    return at ? { x: at.x, z: at.z, zoom: 3 } : kit.look;
  },
});
