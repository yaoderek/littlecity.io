// `?empire=new&ready=ashore-village` (Sea 51).
import { defineScene } from '@/app/ready/scene';
import { offStop } from './ashore.kit';

export default defineScene({
  id: 'ashore-village',
  name: 'Two huts on an island',
  sees: 'At the helm of her first boat, an island with two huts, nets drying, their people waving. Hold W and pass it: E says hello, and they give her rockets or spears.',
  from: 'voyage',
  make: (kit) => offStop(kit, 'village'),
  up: (lc) => void lc.sea?.takeHelm(),
});
