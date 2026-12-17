// `?empire=new&ready=lineup-helm-foes` (Look 02): the sea's other ships as she sees them from her helm: their line laid
// (`lineup-foes`'s, sails drawing) and her first boat lying off its middle, her bow toward it, the helm taken.
import { defineScene } from '@/app/ready/scene';
import { helmOn } from './lineup-helm.scene';

export default defineScene({
  id: 'lineup-helm-foes',
  name: 'The other ships seen from the helm',
  sees: 'At the helm of her first boat, the line of the sea\'s other ships across her bow: a trader, the brig, the Grey Court\'s two, the man-o\'-war, the sloop, the longship, the hulk.',
  from: 'voyage',
  make: (kit) => helmOn(kit, 'others'),
  up: (lc) => void lc.sea?.takeHelm(),
});
