// `?empire=new&ready=anglers-lamp-fight` (Fighting 50): at the helm of her frigate with the Angler’s Lamp, a Grey Court patrol ahead.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../../foes/grey-navy/grey-patrol.scene';
import { allGiven } from '../gift-scene';
import gifts from '../wonder-gifts.rules';

export default defineScene({
  id: 'anglers-lamp-fight',
  name: 'Enemies follow the Angler’s Lamp',
  sees: 'At the helm of her frigate with the Angler’s Lamp, a galleon astern, two Grey Court frigates coming on ahead. Press G: the lamp on her bow blazes, both turn their bows to it and come slowly on, and what they fire goes wide, for nine seconds. Then it is dark, and rests.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon']);
    if (!r) return kit.look;
    allGiven(kit);
    const ship = kit.st.e.ships().find((s) => s.kind === 'frigate');
    if (ship) contentOf(kit.st.e, gifts)?.fit('anglers-lamp', ship.id, true);
    layPatrol(kit, r.her, [{ kind: 'frigate', across: -3, along: 6 }, { kind: 'frigate', across: 5, along: 0 }], 18);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
