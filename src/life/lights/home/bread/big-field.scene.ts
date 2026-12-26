// `?empire=new&ready=big-field` (Home 39): a small wheat field and a big one side by side, each by a windmill, and Blocks to grow
// either: a field pays by its squares.
import { contentOf } from '@/empire/lights/shared/content';
import blockKinds from '@/life/lights/home/block-kinds/block-kinds.rules';
import { openGround } from '@/app/ready/ground';
import { defineScene } from '@/app/ready/scene';
import { PAST_ORCHARD } from '@/app/ready/start/quiet-start.scene';

/** The two fields and their mills on `w` by `d` of open ground: the big one eight by six, the small one two by two. */
const W = 14, D = 9;

export default defineScene({
  id: 'big-field',
  name: 'A big field and a small one',
  sees: 'Two wheat fields: one of 4 squares, one of 48, and the big one pays twelve times as much. The Garden is on the build bar under Nature: hold it beside the big field and it says what more it would pay and cost; hold Shift and drag to draw more, or [ ] for a bigger patch.',
  from: 'shipyard-town',
  make({ st, state }) {
    const { x, y, z } = openGround(st, W, D);
    st.grant({ setGold: 5000, setBlocks: 200 });
    // Small, on the left; big, with room to grow it.
    for (const [mx, mz] of [[x + 1, z + 2], [x + 5, z + 1]] as const) {
      st.e.buySpecial('windmill');
      st.b.block('windmill', mx, y, mz);
      st.look();
    }
    st.b.garden(x + 1, z + 3, x + 2, z + 4);
    st.b.garden(x + 5, z + 2, x + 12, z + 7);
    st.look();
    st.tick(1);
    st.grant({ setGold: 600, setBlocks: 40 });
    contentOf(st.e, blockKinds)?.unlock(['garden']);
    st.look();
    state.guide = { v: 1, taught: [...PAST_ORCHARD], off: false };
    return { x: x + 7, z: z + 4.5, zoom: 2.4 };
  },
});
