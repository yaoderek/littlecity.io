// `?empire=new&ready=lineup-helm-iron` (World 13b): the Iron Fleet's ships as she sees them from her helm, beside her
// frigate and the Grey Court's: their line laid (`lineup-iron`'s) and her first boat lying off its middle, the helm taken.
import { defineScene } from '@/app/ready/scene';
import { helmOn } from './lineup-helm.scene';

export default defineScene({
  id: 'lineup-helm-iron',
  name: 'The Iron Fleet seen from the helm',
  sees: 'At the helm of her first boat, a line across her bow: the Grey Court’s frigate, the Iron Fleet’s turret ship and ironclad, and her own frigate.',
  from: 'voyage',
  make: (kit) => helmOn(kit, 'iron'),
  up: (lc) => void lc.sea?.takeHelm(),
});
