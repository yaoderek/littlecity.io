// The great works (Home 18, part 2): `?empire=new&ready=great-work`. Her harbour in chapter 5 with its yard and three cogs,
// the market post up: the ground of all three works is staked out on the water. WRITTEN: gold and Blocks for every stage of
// all three, so each can be seen going up.

import { defineScene } from '@/app/ready/scene';
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';

export default defineScene({
  id: 'great-work',
  name: 'The great works',
  sees: 'Three places staked out on the harbour’s water: a great market, a dry dock and a sea fort. Click a tag, lay the first stone, and watch it go up in four stages; the others wait till it stands.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'cog', 'cog']);
    tillDay(st);
    st.grant({ setGold: 3000, setBlocks: 60 });
    tellSea(st);
    st.e.buildMarket();
    st.grant({ setGold: 18000, setBlocks: 330 });
    tellSea(st);
    return { ...pierOf(st), zoom: 1.9 };
  },
});
