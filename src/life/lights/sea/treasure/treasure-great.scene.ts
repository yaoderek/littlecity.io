// `?empire=new&ready=treasure-great` (Sea 42): at the last X, every piece of the great map in hand.
import { defineScene } from '@/app/ready/scene';
import { atX, huntUpTo } from './scenes';

export default defineScene({
  id: 'treasure-great',
  name: 'The great map’s X',
  sees: 'Her ship with everything the maps gave her on it, at the last X. E rings her bell: the old whale with a garden and a lighthouse on its back comes up beside her, and swims with her from then on.',
  from: 'voyage',
  make(kit) {
    const u = huntUpTo(kit, 'great', true);
    if (!u) return kit.look;
    return atX(kit, u) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
