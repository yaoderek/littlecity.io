// `?empire=new&ready=first-road` (Home 39): the first stage. A stall with a short road and nobody on it, and a House in her hand:
// the first house joined is the moment the rule is met.
import { openGround, pickUp } from '@/app/ready/ground';
import { defineScene } from '@/app/ready/scene';
import { PAST_ORCHARD } from '@/app/ready/start/quiet-start.scene';

const W = 9, D = 5;

export default defineScene({
  id: 'first-road',
  name: 'The first house on the road',
  sees: 'A market stall with a Path from it, and a House in your hand. Set the House down beside the Path: a light comes on over it, “+5%” lifts off the stall and your gold a minute counts up. Each house on the road adds another.',
  from: 'town',
  make({ st, state }) {
    const { x, y, z } = openGround(st, W, D);
    st.grant({ setGold: 400, setBlocks: 30 });
    if (!st.e.buySpecial('stall')) throw new Error('no stall bought');
    st.b.block('stall', x + 1, y, z + 1);
    st.b.path([x + 1, z + 2], [x + 7, z + 2]);
    st.look();
    st.tick(1);
    st.grant({ setGold: 40, setBlocks: 12 });
    st.look();
    state.guide = { v: 1, taught: [...PAST_ORCHARD], off: false };
    return { x: x + W / 2, z: z + 2.5, zoom: 3.4 };
  },
  up: () => pickUp('house'),
});
