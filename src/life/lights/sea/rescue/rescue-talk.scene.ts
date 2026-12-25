// `?empire=new&ready=rescue-talk` (Sea 46): her first boat beside the shipwrecked, "Talk" in reach.
import { defineScene } from '@/app/ready/scene';
import { offRocks } from './rescue.scene';

export default defineScene({
  id: 'rescue-talk',
  name: 'The shipwrecked: talk to them',
  sees: 'Off the rocks at the harbour’s tip: E (or the click) talks to them; take them aboard, and their cannon comes over on a rope.',
  from: 'town',
  make: (kit) => offRocks(kit, 7),
  up: (lc) => void lc.sea?.takeHelm(),
});
