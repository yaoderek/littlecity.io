// `?empire=new&ready=sky-anchor-fight` (Fighting 33): at the helm of her frigate with the Sky Anchor, a Grey Court patrol ahead.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../../foes/grey-navy/grey-patrol.scene';
import { allGiven } from '../gift-scene';
import gifts from '../wonder-gifts.rules';

export default defineScene({
  id: 'sky-anchor-fight',
  name: 'The isle sent over an enemy',
  sees: 'At the helm of her frigate with the Sky Anchor, a galleon astern, two Grey Court frigates coming on ahead. Point the mouse at one and press G: the isle flies out on its chain, a ring on the water where it is bound, drops its bomb and is wound back in; its button in the corner fills as it is made ready.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon']);
    if (!r) return kit.look;
    allGiven(kit);
    const ship = kit.st.e.ships().find((s) => s.kind === 'frigate');
    if (ship) contentOf(kit.st.e, gifts)?.fit('sky-anchor', ship.id, true);
    layPatrol(kit, r.her, [{ kind: 'frigate', across: -3, along: 0 }, { kind: 'frigate', across: 5, along: 4 }], 22);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
