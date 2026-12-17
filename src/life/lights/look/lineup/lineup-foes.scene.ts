// `?empire=new&ready=lineup-foes` (Look 02): every other ship of the sea side by side, sails set and drawing: a town's
// trader, the Red Sails' brig, the Grey Court's frigate and ship of the line, the man-o'-war, the wreckers' sloop, the
// raiders' longship and the hulk.
import { defineScene } from '@/app/ready/scene';
import { layLineup } from './lineup.scene';

export default defineScene({
  id: 'lineup-foes',
  name: 'Every other ship side by side',
  sees: 'The sea\'s other ships abreast, sails full: a trader, the Red Sails\' brig, the Grey Court\'s frigate and ship of the line, the man-o\'-war, the sloop, the longship and the hulk.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'others', 'full');
    return at ? { x: at.x, z: at.z, zoom: 2 } : kit.look;
  },
});
