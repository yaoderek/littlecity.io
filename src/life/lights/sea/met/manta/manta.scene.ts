// `?empire=new&ready=manta` (Sea 36): The manta ray.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../../../fighting/foes/grey-navy/grey-patrol.scene';
import deck from '../deck/deck.rules';

export default defineScene({
  id: 'manta',
  name: 'The manta ray',
  sees: 'At the helm of her cog on the open sea: a manta ray as broad as the ship comes up from astern, glides along beneath her and leaps. It does nothing unless she shoots it; then it goes under and comes down where its shadow is marked, and lies winded there.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'manta', ['cog'], { x: 508, z: 566 }, { x: 536, z: 660 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    contentOf(kit.st.e, deck)?.prepare('manta');
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
