// `?empire=new&ready=goldacre-harvest` (World 26): off Goldacre's pier, its harvest to be taken aboard; its trader beside her.

import { defineScene } from '@/app/ready/scene';
import { before, known } from '../scenes';

export default defineScene({
  id: 'goldacre-harvest',
  name: 'The harvest run',
  sees: 'At the helm off Goldacre’s sandbar, the town talked to: E takes its harvest aboard for Kalliste, and the pin goes over to that port. Its trader lies by the pier with the golden seed on the gold cloth; 6,000 gold.',
  from: 'voyage',
  make(kit) {
    known(kit, 'goldacre');
    return before(kit, 'goldacre', [56, 72.5], [61, 50]);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
