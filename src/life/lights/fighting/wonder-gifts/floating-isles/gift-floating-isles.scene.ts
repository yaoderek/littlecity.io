// `?empire=new&ready=gift-floating-isles` (Fighting 31): the Floating Isles, won in an older save, let down their isle ship.
import { defineScene } from '@/app/ready/scene';
import { MIDDLE } from '../../wonder-fights/floating-isles/place';
import { offWonder } from '../gift-scene';

export default defineScene({
  id: 'gift-floating-isles',
  name: 'The Floating Isles let down a ship',
  sees: 'At the helm of her galleon off the Floating Isles, won before. In a few seconds a white and blue ship comes down out of the sky on a chain, hung from a little isle of her own, and is set on the water beside her.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'floating-isles', MIDDLE, { x: -15, z: -40 }, { x: -12, z: -14 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
