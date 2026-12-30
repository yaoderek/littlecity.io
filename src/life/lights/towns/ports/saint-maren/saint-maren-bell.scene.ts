// `?empire=new&ready=saint-maren-bell` (World 26): in the channel under the abbey's walls, her frigate hurt; E rings its bell.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { aboard, before, known } from '../scenes';

export default defineScene({
  id: 'saint-maren-bell',
  name: 'The bell of Saint Maren',
  sees: 'Her frigate, shot half to pieces, in the channel under the abbey’s walls: E rings its bell, the gulls go up from the spire, and she is whole. The pilgrim’s lantern lies on the trader’s gold cloth by the quay; 15,000 gold.',
  from: 'voyage',
  make(kit) {
    known(kit, 'saint-maren', 15000);
    const look = aboard(kit, 'frigate', before(kit, 'saint-maren', [70, 30], [66, 21]));
    contentOf(kit.st.e, duel)?.wounded({ kind: 'frigate', ship: (kit.state.voyage as { craft: number }).craft }, 6);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
