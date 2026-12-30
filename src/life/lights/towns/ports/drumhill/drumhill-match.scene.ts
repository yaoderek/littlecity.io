// `?empire=new&ready=drumhill-match` (World 26): off Drumhill's piers, where E watches the match; its trader beside her.

import { defineScene } from '@/app/ready/scene';
import { before, known } from '../scenes';

export default defineScene({
  id: 'drumhill-match',
  name: 'Match day at Drumhill',
  sees: 'At the helm off Drumhill’s piers, the town talked to: E watches the match, the village fills the stands, a goal, and coins are thrown for her. The war drum lies on the trader’s gold cloth; 6,000 gold.',
  from: 'voyage',
  make(kit) {
    known(kit, 'drumhill');
    return before(kit, 'drumhill', [41, 74], [48, 40]);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
