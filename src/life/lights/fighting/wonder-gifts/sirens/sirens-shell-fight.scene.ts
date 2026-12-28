// `?empire=new&ready=sirens-shell-fight` (Sea 55): at the helm of her frigate with the Sirens’ Shell, a Grey Court patrol ahead.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../../foes/grey-navy/grey-patrol.scene';
import { allGiven } from '../gift-scene';
import gifts from '../wonder-gifts.rules';

export default defineScene({
  id: 'sirens-shell-fight',
  name: 'An enemy follows the Sirens’ Shell',
  sees: 'At the helm of her frigate with the Sirens’ Shell, a galleon astern, two Grey Court frigates coming on ahead. Point at one and press G: notes of light go out of the shell to it, it leaves the other and comes dreaming to her, and what it fires goes wide, for eleven seconds. Then the shell rests.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon']);
    if (!r) return kit.look;
    allGiven(kit);
    const ship = kit.st.e.ships().find((s) => s.kind === 'frigate');
    if (ship) contentOf(kit.st.e, gifts)?.fit('sirens-shell', ship.id, true);
    layPatrol(kit, r.her, [{ kind: 'frigate', across: -3, along: 6 }, { kind: 'frigate', across: 5, along: 0 }], 18);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
