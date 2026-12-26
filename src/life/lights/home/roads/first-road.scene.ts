// `?empire=new&ready=first-road` (Home 39): the first stage. A few homes, a stall with a short Path from it and nobody on it, and
// a House in her hand: the first house joined is the moment the rule is met.
import { openGround, pickUp } from '@/app/ready/ground';
import { defineScene } from '@/app/ready/scene';
import { PAST_ORCHARD } from '@/app/ready/start/quiet-start.scene';
import { contentOf } from '@/empire/lights/shared/content';
import blockKinds from '@/life/lights/home/block-kinds/block-kinds.rules';
import { stallTown } from '@/life/lights/home/scenes/first-sale.scene';

const W = 7, D = 4;

export default defineScene({
  id: 'first-road',
  name: 'The first house on the road',
  sees: 'A stall, a Path from it, and a House in your hand. Set the House down beside the Path: a light comes on over it, “+5%” lifts off the stall and your gold a minute counts up. Each house on the road adds another.',
  from: 'night',
  make({ st, state }) {
    stallTown(st);
    for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
    st.tick(2);
    // A stall of its own on open ground, its road five squares long.
    const { x, y, z } = openGround(st, W, D);
    st.grant({ setGold: 200, setBlocks: 12 });
    if (!st.e.buySpecial('stall')) throw new Error('no stall bought');
    st.b.block('stall', x + 1, y, z + 1);
    st.b.path([x + 1, z + 2], [x + 5, z + 2]);
    contentOf(st.e, blockKinds)?.unlock(['path']);
    st.grant({ setGold: 20, setBlocks: 8 });
    st.look();
    state.guide = { v: 1, taught: [...PAST_ORCHARD], off: false };
    return { x: x + W / 2, z: z + 2.5, zoom: 3.6 };
  },
  up: () => pickUp('house'),
});
