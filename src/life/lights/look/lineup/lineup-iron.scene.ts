// `?empire=new&ready=lineup-iron` (World 13b): the Iron Fleet's ships beside her frigate and the Grey Court's, in a line
// ahead on open water, sails full: the Grey Court's frigate, the turret ship, the ironclad, her frigate.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from './lineup.scene';

export default defineScene({
  id: 'lineup-iron',
  name: 'The Iron Fleet beside her frigate and the Grey Court’s',
  sees: 'Four ships in a line ahead on open water, sails full: the Grey Court’s slate frigate, the Iron Fleet’s turret ship and ironclad (iron plate, rust and brass, funnels), and her blue frigate.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'iron', 'full');
    return at ? { x: at.x, z: at.z, zoom: 3 } : kit.look;
  },
});
