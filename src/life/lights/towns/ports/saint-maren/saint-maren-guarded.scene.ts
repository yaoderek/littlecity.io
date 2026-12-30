// `?empire=new&ready=saint-maren-guarded` (World 30).

import { defineScene } from '@/app/ready/scene';
import { aboard, before, known } from '../scenes';

export default defineScene({
  id: 'saint-maren-guarded',
  name: 'Saint Maren and its guard',
  sees: 'At the helm of a galleon off the abbey: a brig and three cogs lie at anchor before it, cannons stand at both ends of its front and on the islet. All at peace till you fire. Three cannons and four ships to take it.',
  from: 'voyage',
  make(kit) {
    known(kit, 'saint-maren');
    return aboard(kit, 'galleon', before(kit, 'saint-maren', [48, 95], [48, 60]), 2);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
