// `?empire=new&ready=glider-lift` (Fighting 41): the glider over islands, where warm air rises. WRITTEN: her frigate off Red
// Harbour (no guns there), the glider hers as in ./glider.scene.ts.
import { defineScene } from '@/app/ready/scene';
import { offTown } from './glider.scene';

export default defineScene({
  id: 'glider-lift',
  name: 'The glider over islands: warm air',
  sees: 'At the helm of her frigate by day off Red Harbour, the glider hers (L), and nobody to shoot at it. Pale threads climb over the land and most over the town: circle in them and it is carried up. It stays up as long as they are found.',
  from: 'launch',
  make: (kit) => offTown(kit, 'glider-lift', 'red-harbour', 'red-sails-waters', 34),
  up: (lc) => void lc.sea?.takeHelm(),
});
