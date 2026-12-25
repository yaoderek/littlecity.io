// `?empire=new&ready=treasure-found` (Sea 42): the first treasure map, just found off the first town she met.
import { defineScene } from '@/app/ready/scene';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { huntUpTo } from './scenes';

export default defineScene({
  id: 'treasure-found',
  name: 'A treasure map found',
  sees: 'Her boat off the first town by day. The bottle beside her comes aboard and the map in it unrolls large; then it slides to a small piece in the corner that turns with her, her bow always up. N folds it away and back, a click makes it large. A dashed ink line runs out over the sea before her.',
  from: 'voyage',
  make(kit) {
    const u = huntUpTo(kit, 'colours', false);
    if (!u) return kit.look;
    return helmIn(kit, 'treasure', u.lead.x, u.lead.z, u.spot.lie.x, u.spot.lie.z) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
