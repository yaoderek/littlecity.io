// `?empire=new&ready=town-siege` (Fighting 30): the Red Sails' armada before a well built harbour. Four Cannons, two Towers, a keep, two
// cogs and a frigate in harbour: the town fights, wave after wave, till the great ship comes.
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { keepAt, spotAt } from '../raiders/scenes';
import { comes, guarded } from './scenes';

export default defineScene({
  id: 'town-siege',
  name: 'A siege',
  sees: 'By day the sky goes dark: the Red Sails’ armada off a harbour with four Cannons, two Towers, a keep and three ships. Two waves of brigs, then their great ship. Sink it and the rest run. The whole town fires.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'cog', 'frigate']);
    tillDay(st);
    const pier = pierOf(st), shore = guarded(st, pier, { cannons: 4, towers: 2, houses: 8 });
    keepAt(st, spotAt(st, shore, 7, 2));
    st.grant({ setGold: 2000, setBlocks: 40 });
    tellSea(st);
    return { x: pier.x - 4, z: pier.z + 2, zoom: 1.05 };
  },
  up: ({ lights }) => comes(lights, 'siege', 6),
});
