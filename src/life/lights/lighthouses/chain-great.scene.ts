// The chain's third scene: `?empire=new&ready=chain-great`. The chain's save (./chain.scene.ts: three lit, 1,500
// gold) with the fitted first boat at the helm in open water within far sight of the Great Lighthouse, her bow
// to it: it stands dark above the mist, twice a lesser one's height. (WRITTEN: where she lies; she did not sail there.)

import { defineScene } from '@/app/ready/scene';
import { GREAT } from './chain';
import { chainAt } from './chain.scene';

/** Columns from the Great one she lies (far sight is 90). */
export const GREAT_OFF = 46;

export default defineScene({
  id: 'chain-great',
  name: 'The chain: the Great Lighthouse far off',
  sees: 'At the helm within far sight of the Great Lighthouse, dead ahead: a dark tower twice the height of a lesser one above the mist. On the map it is a larger mark.',
  from: 'voyage',
  make: (kit) => chainAt(kit, kit.st.e.lighthouses().find((l) => l.n === GREAT.n) ?? null, GREAT_OFF),
  up: (lc) => void lc.sea?.takeHelm(),
});
