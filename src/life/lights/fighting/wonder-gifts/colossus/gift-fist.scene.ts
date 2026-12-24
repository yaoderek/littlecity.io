// `?empire=new&ready=gift-fist` (Fighting 31): the Colossus's fist on her bow and a Grey Court frigate lying across it.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../../foes/grey-navy/grey-patrol.scene';
import { allGiven } from '../gift-scene';
import gifts from '../wonder-gifts.rules';

export default defineScene({
  id: 'gift-fist',
  name: 'The bronze fist on her bow',
  sees: 'At the helm of her galleon, the Colossus’s bronze fist on her bow, a Grey Court frigate broadside on ahead. Hold W and sail straight into it: the fist flies out and strikes like eight shots, then glows red hot and strikes nothing for twenty seconds.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['galleon']);
    if (!r) return kit.look;
    allGiven(kit);
    const ship = kit.st.e.ships().find((s) => s.kind === 'galleon');
    if (ship) contentOf(kit.st.e, gifts)?.putFist(ship.id);
    layPatrol(kit, r.her, [{ kind: 'frigate', across: 5.5, along: 0, heading: (r.her.heading + 90) % 360 }], 12);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
