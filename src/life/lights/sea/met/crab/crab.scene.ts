// `?empire=new&ready=crab` (Sea 36): The giant crab.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../../../fighting/foes/grey-navy/grey-patrol.scene';
import deck from '../deck/deck.rules';

export default defineScene({
  id: 'crab',
  name: 'The giant crab',
  sees: 'At the helm of her first boat, its long gun fitted, off a shore: a giant crab rises in the shallows. Shut, a ball rings off it; as it lifts its claws the landing of its rock is drawn on the water: turn out of that, and shoot while they are up.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'crab', [], { x: 542, z: 541 }, { x: 556, z: 539 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    contentOf(kit.st.e, deck)?.prepare('crab', { x: 556, z: 539 });
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
