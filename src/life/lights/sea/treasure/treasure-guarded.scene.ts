// `?empire=new&ready=treasure-guarded` (Sea 45): a later X, with somebody waiting by it.
import { defineScene } from '@/app/ready/scene';
import { huntUpTo, onRoute } from './scenes';

export default defineScene({
  id: 'treasure-guarded',
  name: 'A later X, guarded',
  sees: 'Her boat on the last of the trail to the golden cannon, the X just ahead on the shore. A wreckers’ sloop lies by it and comes for her. Sunk or slipped past, E at the X hauls the chest up; nothing fires on her while it does.',
  from: 'voyage',
  make(kit) {
    const u = huntUpTo(kit, 'goldgun', true);
    if (!u) return kit.look;
    return onRoute(kit, u, u.route.pts.length - 34) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
