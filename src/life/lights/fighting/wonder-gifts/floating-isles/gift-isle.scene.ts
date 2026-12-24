// `?empire=new&ready=gift-isle` (Fighting 31): at the helm of the isle ship herself, a Grey Court frigate ahead.
import { defineScene } from '@/app/ready/scene';
import { layPatrol, patrolScene } from '../../foes/grey-navy/grey-patrol.scene';
import { allGiven } from '../gift-scene';

export default defineScene({
  id: 'gift-isle',
  name: 'At the helm of the isle ship',
  sees: 'At the helm of the isle ship, a galleon astern, a Grey Court frigate coming on ahead. The big circle lies where the mouse points: click, and her little isle flies out there on its chain, drops its bomb and is wound back in.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['isleship', 'galleon']);
    if (!r) return kit.look;
    allGiven(kit);
    layPatrol(kit, r.her, [{ kind: 'frigate', across: 0, along: 0 }], 24);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
