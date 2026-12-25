// `?empire=new&ready=film-raid-far` (Slice 08): the first attack comes while she is at the helm at the other end of the sea.
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded } from '../../fighting/town-attack/scenes';

/** Open water a long way east of home. */
const OUT = { x: 655, z: 262, heading: 200 } as const;

export default defineScene({
  id: 'film-raid-far',
  name: 'Film: the first attack, from a helm far away',
  sees: 'At the helm far out at sea: Red Sails are seen off her town, and in one move the view rises high over the sea and comes down to them, holds them as they come on, and goes back the same way to her helm exactly as she left it.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog']);
    tillDay(st);
    guarded(st, pierOf(st), { cannons: 1, houses: 4 });
    st.grant({ setGold: 400, setBlocks: 12 });
    tellSea(st);
    st.field.look(OUT.x, OUT.z, 40);
    state.voyage = { ...OUT };
    return { x: OUT.x, z: OUT.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => {
    // (The town is still being laid out: asked again till she has it.)
    let left = 100;
    const ask = (): void => {
      if (lc.sea?.takeHelm() || --left <= 0) setTimeout(() => comes(lc.lights, 'shelling', 40), 2500);
      else setTimeout(ask, 100);
    };
    ask();
  },
});
