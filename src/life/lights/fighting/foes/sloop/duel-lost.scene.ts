// The duel nearly lost: `?empire=new&ready=duel-lost`. As `duel` (./duel.scene.ts), with three hits on her
// already: one more and she is crippled (no gun, a third of her pace, home to be mended).

import { defineScene } from '@/app/ready/scene';
import { duelMake } from './duel.scene';

export default defineScene({
  id: 'duel-lost',
  name: 'One ship against one ship, three hits taken',
  sees: "The first boat out on open water with her gun fitted and three hits on her already, the wreckers' sloop 14 columns off her bow. Take the helm: one more hit and she is crippled, \"No sail, no gun: home to be mended.\"",
  from: 'voyage',
  make: duelMake(3),
});
