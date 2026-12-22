// `?empire=new&ready=ghost-ship` (Sea 36): The ghost ship.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../../../fighting/foes/grey-navy/grey-patrol.scene';
import deck from '../deck/deck.rules';
import { ahead } from '../kit/acts';

export default defineScene({
  id: 'ghost-ship',
  name: 'The ghost ship',
  sees: 'At the helm of her cog in a closing fog: a pale torn ship sails round her. Hold the aim on it and it thins to nothing. Its lantern flares before it fires, its landing drawn on the water: then it is solid, and can be hit.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'ghost-ship', ['cog'], { x: 508, z: 566 }, { x: 536, z: 660 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    contentOf(kit.st.e, deck)?.prepare('ghost-ship', ahead(r.her, 18));
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
