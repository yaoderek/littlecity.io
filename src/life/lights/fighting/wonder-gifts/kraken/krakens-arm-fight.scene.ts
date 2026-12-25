// `?empire=new&ready=krakens-arm-fight` (Fighting 33): at the helm of her frigate with the Kraken’s Arm, a Grey Court patrol close ahead.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../../foes/grey-navy/grey-patrol.scene';
import { allGiven } from '../gift-scene';
import gifts from '../wonder-gifts.rules';

export default defineScene({
  id: 'krakens-arm-fight',
  name: 'The kraken’s arms seize an enemy',
  sees: 'At the helm of her frigate with the Kraken’s Arm, a galleon astern, two Grey Court frigates coming on ahead. When one is near, point the mouse at it and press G: the arms slip off her sides, burst up either side of it, wind over its deck and crush it for some seconds; it cannot sail or fire. Then they come back to her sides, and rest.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon']);
    if (!r) return kit.look;
    allGiven(kit);
    const ship = kit.st.e.ships().find((s) => s.kind === 'frigate');
    if (ship) contentOf(kit.st.e, gifts)?.fit('krakens-arm', ship.id, true);
    layPatrol(kit, r.her, [{ kind: 'frigate', across: -3, along: 6 }, { kind: 'frigate', across: 5, along: 0 }], 14);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
