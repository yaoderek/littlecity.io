// `?empire=new&ready=jellies` (Sea 36): Lantern jellies.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../../../fighting/foes/grey-navy/grey-patrol.scene';
import deck from '../deck/deck.rules';
import { ahead } from '../kit/acts';

export default defineScene({
  id: 'jellies',
  name: 'Lantern jellies',
  sees: 'At the helm of her first boat, its long gun fitted: a field of great glowing jellyfish drifts ahead. Sail in and they slow her and sting; go round, or shoot: one ball each, and one popped pops its neighbours.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'jellies', [], { x: 508, z: 566 }, { x: 536, z: 660 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    contentOf(kit.st.e, deck)?.prepare('jellies', ahead(r.her, 13));
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
