// `?empire=new&ready=ashore-hermit` (Sea 51).
import { defineScene } from '@/app/ready/scene';
import { offStop } from './ashore.kit';

export default defineScene({
  id: 'ashore-hermit',
  name: 'A hermit’s cabin',
  sees: 'At the helm of her first boat, an island with a cabin, its chimney smoking, the hermit waving by the door. Hold W and pass it: E asks the way, and a chart of a new area comes to her.',
  from: 'voyage',
  make: (kit) => offStop(kit, 'hermit'),
  up: (lc) => void lc.sea?.takeHelm(),
});
