// The great works (Home 18, part 2; Home 30): `?empire=new&ready=great-work`. Her harbour in chapter 5 with its yard, three
// cogs, a market post, a dry dock and a sea fort standing. WRITTEN: gold for a container port and more.

import { defineScene } from '@/app/ready/scene';
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';
import { setDown } from '@/app/ready/works-lots';

export default defineScene({
  id: 'great-work',
  name: 'The great works',
  sees: 'A dry dock and a sea fort standing on the harbour’s water, a market post ashore. Buildings has the container port: set it down on the shore and watch it go up. Click any of them for what it does.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'cog', 'cog']);
    tillDay(st);
    tellSea(st);
    const at = pierOf(st);
    for (const kind of ['marketpost', 'drydock', 'seafort'] as const) setDown(st, kind, at);
    st.grant({ setGold: 24000, setBlocks: 330 });
    tellSea(st);
    return { ...at, zoom: 1.9 };
  },
});
