// `?empire=new&ready=house-near` (Home 47): the start's last step. Her stall has just sold its first apples; the guide says a house
// near it earns her more, and marks a good square.
import { overTown, stallTown } from '@/life/lights/home/scenes/first-sale.scene';
import { defineScene } from '../scene';
import { PAST_ORCHARD } from './quiet-start.scene';

export default defineScene({
  id: 'house-near',
  name: 'A house near the stall',
  sees: 'The stall’s first apples have sold. The guide says a house near the stall earns more, and marks a good square. Take a House: the pointer says the gold a minute it brings. Set it down and the guide falls silent.',
  from: 'night',
  make({ st, state, look }) {
    const { built, stall } = stallTown(st);
    for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
    st.tick(2);
    st.look();
    state.guide = { v: 1, taught: PAST_ORCHARD.filter((id) => id !== 'house-near'), off: false };
    return overTown(st, built, stall, look);
  },
});
