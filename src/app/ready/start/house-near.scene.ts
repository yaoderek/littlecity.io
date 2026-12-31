// `?empire=new&ready=house-near` (Home 47): the start's last step. Her stall, set apart from the homes, has just sold its first
// apples; the guide says a house near it earns her more, and marks a good square.
import { orchardPlace } from '@/life/lights/home/scenes/first-sale.scene';
import { emptyHomes } from '@/life/lights/home/scenes/settlers.scene';
import { openGround } from '../ground';
import { defineScene } from '../scene';
import { PAST_ORCHARD } from './quiet-start.scene';

const W = 9;

export default defineScene({
  id: 'house-near',
  name: 'A house near the stall',
  sees: 'The stall’s first apples have sold. The guide says a house near the stall earns more, and marks a good square. Take a House: the pointer says the gold a minute it brings. Set it down and the guide falls silent.',
  from: 'night',
  make({ st, state }) {
    emptyHomes(st, 3);
    for (let i = 0; i < 240 && st.e.people < st.e.homes; i++) st.tick(1);
    st.build(orchardPlace(st));
    st.look();
    for (let i = 0; i < 480 && !st.e.knows('orchard'); i++) st.tick(1);
    st.grant({ blocks: 12 });
    if (!st.e.buySpecial('stall')) throw new Error('no stall bought');
    // (Nine squares each way: no house near enough to be its customer.)
    const { x, y, z } = openGround(st, W, W);
    st.b.block('stall', x + 4, y, z + 4);
    st.look();
    for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
    st.tick(2);
    st.grant({ setBlocks: 12 });
    st.look();
    state.guide = { v: 1, taught: PAST_ORCHARD.filter((id) => id !== 'house-near'), off: false };
    return { x: x + W / 2, z: z + W / 2, zoom: 3 };
  },
});
