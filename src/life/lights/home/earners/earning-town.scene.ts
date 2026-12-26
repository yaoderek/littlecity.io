// The buildings that earn, in the middle of the game (Home 38): `?empire=new&ready=earning-town`. The chapter 5 town with a cog and
// a frigate, three towns met and two lighthouses lit (WRITTEN); its Fish market, Counting house and Glassworks stand.
import { defineScene } from '@/app/ready/scene';
import { pierOf } from '@/app/lights-ready';
import { launchAll, metTowns, reachOut, tellSea, tillDay } from '@/app/ready/harbour-town';
import { setDown } from '@/app/ready/works-lots';

export default defineScene({
  id: 'earning-town',
  name: 'The buildings that earn',
  sees: 'A town in the middle of the game: the Fish market by the pier, the Counting house and the Glassworks ashore. Rest the pointer on one: what it brings a minute. Buildings has them all: pick the Counting house and what one more would bring is said over it; the first is the best, a second brings less.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'frigate']);
    tillDay(st);
    reachOut(st, 1, 2);
    metTowns(st, 2);
    tellSea(st);
    const at = pierOf(st);
    for (const kind of ['fishmarket', 'countinghouse', 'glassworks'] as const) setDown(st, kind, kind === 'fishmarket' ? at : st.fire);
    st.grant({ setGold: 900, setBlocks: 60 });
    tellSea(st);
    return { ...at, zoom: 2.6 };
  },
});
