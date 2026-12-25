// `?empire=new&ready=serpents-crest-fight` (Fighting 33): at the helm of her frigate with the Serpent’s Crest, a Grey Court patrol ahead.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../../foes/grey-navy/grey-patrol.scene';
import { allGiven } from '../gift-scene';
import gifts from '../wonder-gifts.rules';

export default defineScene({
  id: 'serpents-crest-fight',
  name: 'The dash and its wave',
  sees: 'At the helm of her frigate with the Serpent’s Crest, a galleon astern, two Grey Court frigates coming on ahead. Press G: she leaps forward, the sea stands up off both her bows, and an enemy the wave meets is hurled aside, struck and dazed. She turns wide while it lasts.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon']);
    if (!r) return kit.look;
    allGiven(kit);
    const ship = kit.st.e.ships().find((s) => s.kind === 'frigate');
    if (ship) contentOf(kit.st.e, gifts)?.fit('serpents-crest', ship.id, true);
    layPatrol(kit, r.her, [{ kind: 'frigate', across: -3, along: 0 }, { kind: 'frigate', across: 4, along: 3 }], 18);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
