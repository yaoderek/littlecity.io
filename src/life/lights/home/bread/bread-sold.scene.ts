// `?empire=new&ready=bread-sold` (Slice 04e): the whole chain stands by her stall: the wheat field, the Windmill, the
// bakery (a House right beside it). The miller carries the flour to the bakery, the baker the loaves to the stall, and
// the stall sells bread: the note says "Your stall sells bread now. A loaf pays more than an apple."

import { defineScene } from '@/app/ready/scene';
import { breadTown, PAST_MORE } from './bread-field.scene';

export default defineScene({
  id: 'bread-sold',
  name: 'Bread sells',
  sees: 'A wheat field, a windmill and the bakery beside it by her stall; loaves go to the stall and the note says bread sells now, worth more than an apple.',
  from: 'night',
  make({ st, state, look }) {
    const { look: at } = breadTown(st, null, look);
    // On till the loaves reach the stall (the carrying's first loads), a little past.
    for (let i = 0; i < 240 && !st.e.links().some((l) => l.good === 'loaves' && l.to.startsWith('stall@') && l.share > 0); i++) st.tick(1);
    st.tick(5);
    st.look();
    state.guide = { v: 1, taught: [...PAST_MORE, 'bread-field', 'bread-mill', 'bread-bakery'], off: false };
    return at;
  },
});
