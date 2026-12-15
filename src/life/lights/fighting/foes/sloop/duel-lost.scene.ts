// The duel nearly lost: `?empire=new&ready=duel-lost`. As `duel` (./duel.scene.ts), with three hits on her
// already: one more and she is sunk (order 12: she goes down, and is carried home to her pier). In the day.

import { defineScene } from '@/app/ready/scene';
import { inTheDay } from '../../day';
import { duelMake } from './duel.scene';

const three = duelMake(3);

export default defineScene({
  id: 'duel-lost',
  name: 'One ship against one ship, three hits taken',
  sees: "The first boat out on open water with her gun fitted and three hits on her already, the wreckers' sloop 14 columns off her bow. Take the helm: one more hit and she is sunk, \"Your ship is sunk\", and she is carried home to her pier.",
  from: 'voyage',
  make(kit) {
    inTheDay(kit.state);
    return three(kit);
  },
});
