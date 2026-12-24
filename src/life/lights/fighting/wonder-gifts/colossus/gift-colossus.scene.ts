// `?empire=new&ready=gift-colossus` (Fighting 31): the Colossus, freed in an older save, gives its bronze fist.
import { defineScene } from '@/app/ready/scene';
import { PLACE } from '../../wonder-fights/colossus/place';
import { offWonder } from '../gift-scene';

export default defineScene({
  id: 'gift-colossus',
  name: 'The Colossus gives its fist',
  sees: 'At the helm of her galleon off the Colossus, free. In a few seconds a great bronze fist is tossed high over the water and comes down on her bow with a clang: sail straight into a foe with it.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'colossus', PLACE.middle, { x: 2, z: -36 }, { x: 0, z: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
