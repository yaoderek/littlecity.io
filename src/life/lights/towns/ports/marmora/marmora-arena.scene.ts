// `?empire=new&ready=marmora-arena` (World 26): off Marmora's moles in a frigate, the arena's challenge to be taken up.

import { defineScene } from '@/app/ready/scene';
import { aboard, before, known } from '../scenes';

export default defineScene({
  id: 'marmora-arena',
  name: 'The arena’s challenge',
  sees: 'At the helm off Marmora’s harbour, the town talked to: E calls out the first of three ships, each greater than the last; the crowd cheers as one goes under. The trader inside the moles has the Champion’s pennant on the gold cloth; 6,000 gold.',
  from: 'voyage',
  make(kit) {
    known(kit, 'marmora');
    return aboard(kit, 'frigate', before(kit, 'marmora', [48, 91.5], [48, 40]));
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
