// `?empire=new&ready=treasure-found` (Sea 42): the first treasure map, just found off home's harbour.
import { defineScene } from '@/app/ready/scene';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { huntUpTo } from './scenes';

export default defineScene({
  id: 'treasure-found',
  name: 'A treasure map found',
  sees: 'Her boat off home by day. The bottle beside her comes aboard, the map in it unrolls: home’s own shore in ink, a red X. It rolls up, and a dashed ink line runs out over the sea before her. M brings the map out again.',
  from: 'voyage',
  make(kit) {
    const u = huntUpTo(kit, 'colours', false);
    if (!u) return kit.look;
    return helmIn(kit, 'treasure', u.lead.x, u.lead.z, u.spot.lie.x, u.spot.lie.z) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
