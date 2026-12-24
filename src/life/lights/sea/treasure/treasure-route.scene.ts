// `?empire=new&ready=treasure-route` (Sea 42): under way by a treasure map, the World Tree on the way.
import { defineScene } from '@/app/ready/scene';
import { huntUpTo, onRoute } from './scenes';

export default defineScene({
  id: 'treasure-route',
  name: 'Following a treasure map',
  sees: 'Her boat at the helm north of home with the fourth map in hand: the ink line runs ahead of her over the water, round the land, past the World Tree. The same line on the small chart and on the big map, to the red X. M: the map itself.',
  from: 'voyage',
  make(kit) {
    const u = huntUpTo(kit, 'parrot', true);
    if (!u) return kit.look;
    return onRoute(kit, u, Math.round((u.route.by[0] ?? 80) * 0.62)) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
