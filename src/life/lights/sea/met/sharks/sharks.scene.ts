// `?empire=new&ready=sharks` (Sea 36): Sharks round a wreck.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../../../fighting/foes/grey-navy/grey-patrol.scene';
import deck from '../deck/deck.rules';
import { ahead } from '../kit/acts';

export default defineScene({
  id: 'sharks',
  name: 'Sharks round a wreck',
  sees: 'At the helm of her first boat, its long gun fitted: a broken hull adrift, fins going round it. Keep way on and they only circle. Stop, and one lines up on her, its lane drawn, and rushes: two balls each. With the last gone the stores of the wreck float free.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'sharks', [], { x: 508, z: 566 }, { x: 536, z: 660 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    contentOf(kit.st.e, deck)?.prepare('sharks', ahead(r.her, 12));
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
