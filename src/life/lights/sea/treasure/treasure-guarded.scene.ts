// `?empire=new&ready=treasure-guarded` (Sea 45, World 25): a later X, with somebody waiting by it.
import { defineScene } from '@/app/ready/scene';
import { helmScene } from '../../fighting/foes/grey-navy/grey-patrol.scene';
import { huntUpTo } from './scenes';

export default defineScene({
  id: 'treasure-guarded',
  name: 'A later X, guarded',
  sees: 'Her frigate near the X of the golden cannon, its shaft of light over the shore ahead. A wreckers’ sloop lies by it in plain sight and comes for her when she is near. Sunk or slipped past, E at the X hauls the chest up; nothing fires on her while it does.',
  from: 'launch',
  make(kit) {
    const u = huntUpTo(kit, 'goldgun', true);
    if (!u) return kit.look;
    const r = helmScene(kit, 'treasure', ['frigate'], u.way[Math.max(0, u.way.length - 42)]!, u.spot, { hull: 1, guns: 1, sails: 1 });
    // (Guards come only for one who has the ship to beat them.)
    u.t.guard('goldgun');
    return r?.look ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
