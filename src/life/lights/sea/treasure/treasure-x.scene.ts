// `?empire=new&ready=treasure-x` (Sea 42): at the X of a map, a quarter of the great one under it.
import { defineScene } from '@/app/ready/scene';
import { atX, huntUpTo } from './scenes';

export default defineScene({
  id: 'treasure-x',
  name: 'At the X',
  sees: 'Her boat at a red X on the shore of the Stilt Shallows. E: the chest comes up and what is in it goes up on her masts; then a piece of the great map.',
  from: 'voyage',
  make(kit) {
    const u = huntUpTo(kit, 'stripes', true);
    if (!u) return kit.look;
    return atX(kit, u) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
