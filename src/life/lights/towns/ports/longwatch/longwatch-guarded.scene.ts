// `?empire=new&ready=longwatch-guarded` (World 30).

import { defineScene } from '@/app/ready/scene';
import { aboard, before, known } from '../scenes';

export default defineScene({
  id: 'longwatch-guarded',
  name: 'Longwatch and its guard',
  sees: 'At the helm of a frigate off the fortress: a brig and three cogs lie at anchor before its gate, five cannons stand along both shores of the bay. All at peace till you fire. The hardest of the towns to take.',
  from: 'voyage',
  make(kit) {
    known(kit, 'longwatch');
    return aboard(kit, 'frigate', before(kit, 'longwatch', [60, 114], [60, 78]), 2);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
