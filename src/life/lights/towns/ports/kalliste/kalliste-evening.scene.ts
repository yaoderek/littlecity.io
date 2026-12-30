// `?empire=new&ready=kalliste-evening` (World 26): under Kalliste's cliff, where E stays for the evening; its trader beside her.

import { defineScene } from '@/app/ready/scene';
import { before, known } from '../scenes';

export default defineScene({
  id: 'kalliste-evening',
  name: 'Evening at Kalliste',
  sees: 'At the helm under the white cliff, the town talked to: E stays for the evening, and the whole crater lights its lamps. Its trader lies by the quay with the blue sails on the gold cloth; 6,000 gold.',
  from: 'voyage',
  make(kit) {
    known(kit, 'kalliste');
    return before(kit, 'kalliste', [33.5, 31.5], [34.5, 24]);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
