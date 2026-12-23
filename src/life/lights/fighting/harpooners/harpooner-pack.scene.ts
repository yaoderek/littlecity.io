// `?empire=new&ready=harpooner-pack` (Fighting 27): a big fleet against three: a flagship that lances two ships at once, and two hunters.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './harpooner.scene';

export default defineScene({
  id: 'harpooner-pack',
  name: 'Three Harpooners against her fleet',
  sees: 'At the helm of her galleon, three frigates and a cog of hers astern (Hull, Guns and Sails upgraded): a towering black flagship and two hunters come at them out of a bank of black cloud. The flagship lays two lines at once; a ship left hooked is towed off as their prize, marked red on the chart.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'pack', ['galleon', 'frigate', 'frigate', 'frigate', 'cog'], { hull: 2, guns: 2, sails: 2 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
