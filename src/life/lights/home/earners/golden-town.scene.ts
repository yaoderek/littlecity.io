// The buildings that earn, late in the game (Home 38): `?empire=new&ready=golden-town`. The chapter 5 town with a galleon and an
// ironclad, two towns joined and three lighthouses lit (WRITTEN); four of the five stand, and the Mint is hers to set down.
import { defineScene } from '@/app/ready/scene';
import { pierOf } from '@/app/lights-ready';
import { launchAll, reachOut, tellSea, tillDay } from '@/app/ready/harbour-town';
import { setDown } from '@/app/ready/works-lots';

export default defineScene({
  id: 'golden-town',
  name: 'A rich harbour',
  sees: 'A town late in the game: Fish market, Counting house, Glassworks and Great exchange stand. The Missions say to build the Mint: click it, set it down on level ground and watch the gold a second at the top go up by what the pointer said.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'frigate', 'galleon', 'ironclad']);
    tillDay(st);
    reachOut(st, 2, 3);
    tellSea(st);
    const at = pierOf(st);
    for (const kind of ['fishmarket', 'exchange', 'countinghouse', 'glassworks'] as const) setDown(st, kind, kind === 'fishmarket' ? at : st.fire);
    st.grant({ setGold: 4000, setBlocks: 200 });
    tellSea(st);
    return { ...at, zoom: 2.6 };
  },
});
