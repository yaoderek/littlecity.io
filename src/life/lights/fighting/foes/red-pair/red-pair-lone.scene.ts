// `?empire=new&ready=red-pair-lone` (Fighting 16): her first boat alone meets a Red Sails pair. The same water and pair
// as ./red-pair.scene.ts, she at the helm of her first boat, its long gun fitted, nothing with her: two brigs, faster
// than she is, make for her stern. She must turn to bring her one gun to bear, and cannot outrun them.

import { defineScene } from '@/app/ready/scene';
import { pairScene } from './red-pair.scene';

export default defineScene({
  id: 'red-pair-lone',
  name: 'A Red Sails pair against her first boat',
  sees: 'At the helm of her first boat alone in the West Shallows’ channel by day, its long gun fitted; a pair of Red Sails brigs coming up the channel at her. "Red Sails raiders!", their pins with a "!", a Missions line at the helm; they are faster than she is and make for her stern.',
  from: 'voyage',
  make: (kit) => pairScene(kit, [], { hull: 0, guns: 0, sails: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
