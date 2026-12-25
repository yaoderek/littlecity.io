// `?empire=new&ready=treasure-galleon` (Sea 45): a chest hauled up by a big ship's crew.
import { defineScene } from '@/app/ready/scene';
import { helmScene } from '../../fighting/foes/grey-navy/grey-patrol.scene';
import { huntUpTo } from './scenes';

export default defineScene({
  id: 'treasure-galleon',
  name: 'At an X with a galleon',
  sees: 'Her galleon lying off the shore of a later X, the star kite under it. E: three of her crew heave on their ropes at her rail, the chest comes up, and “Fit it” puts the kite on the galleon.',
  from: 'launch',
  make(kit) {
    const u = huntUpTo(kit, 'kite', true);
    if (!u) return kit.look;
    u.t.pass(u.spot.by.length);
    const l = u.spot.lie, r = helmScene(kit, 'treasure', ['galleon'], l, u.spot, { hull: 2, guns: 2, sails: 1 });
    return r?.look ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
