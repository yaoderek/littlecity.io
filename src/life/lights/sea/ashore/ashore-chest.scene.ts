// `?empire=new&ready=ashore-chest` (Sea 51).
import { defineScene } from '@/app/ready/scene';
import { offStop } from './ashore.kit';

export default defineScene({
  id: 'ashore-chest',
  name: 'A chest on an island',
  sees: 'At the helm of her first boat, a small island close by, a chest on its shore with a glint over it. Hold W and pass it: E opens it, the lid flies back, and gold comes over the water to her.',
  from: 'voyage',
  make: (kit) => offStop(kit, 'chest'),
  up: (lc) => void lc.sea?.takeHelm(),
});
