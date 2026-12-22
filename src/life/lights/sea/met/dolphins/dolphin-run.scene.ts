// `?empire=new&ready=dolphin-run` (Sea 36): her cog under way on the open warm sea, by day, with a long clear run ahead: a pod
// comes in from her side at once. Hold W: they race ahead of her bow and she goes quicker with them.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../../../fighting/foes/grey-navy/grey-patrol.scene';
import deck from '../deck/deck.rules';

export default defineScene({
  id: 'dolphin-run',
  name: 'Dolphins speed her along',
  sees: 'At the helm of her cog on the warm open sea: a pod of dolphins comes in from her side. Hold W: they shoot ahead of her bow and leap, and she sails 30% quicker, her wake white and spray flying. Keep a steady course and they stay longer; then they race off ahead and are gone.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'dolphin-run', ['cog'], { x: 508, z: 566 }, { x: 536, z: 660 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    contentOf(kit.st.e, deck)?.prepare('dolphins');
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
