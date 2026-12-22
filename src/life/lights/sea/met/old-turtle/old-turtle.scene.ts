// `?empire=new&ready=old-turtle` (Sea 36): The old turtle.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../../../fighting/foes/grey-navy/grey-patrol.scene';
import deck from '../deck/deck.rules';
import { ahead } from '../kit/acts';

export default defineScene({
  id: 'old-turtle',
  name: 'The old turtle',
  sees: 'At the helm of her first boat: a turtle the size of an islet, trees on its back, floats ahead. Come alongside slowly and lie by it a moment: it lets her take its chest. Come at it fast and it goes under.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'old-turtle', [], { x: 508, z: 566 }, { x: 536, z: 660 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    contentOf(kit.st.e, deck)?.prepare('old-turtle', ahead(r.her, 14));
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
