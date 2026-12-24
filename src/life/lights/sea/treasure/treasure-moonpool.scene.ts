// `?empire=new&ready=treasure-moonpool` (Sea 42): at the X of the map to the Moon Pool.
import { defineScene } from '@/app/ready/scene';
import { atX, huntUpTo } from './scenes';

export default defineScene({
  id: 'treasure-moonpool',
  name: 'The Moon Pool',
  sees: 'Her boat at a red X in open water. E: a moon comes up out of the chest and stays, and lilies of light open round it.',
  from: 'voyage',
  make(kit) {
    const u = huntUpTo(kit, 'moonpool', true);
    if (!u) return kit.look;
    return atX(kit, u) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
