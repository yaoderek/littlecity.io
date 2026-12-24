// `?empire=new&ready=town-bombarded` (Fighting 30): Red Sails brigs off her harbour by day. Her harbour town with its yard, a cog,
// one Cannon on the shore: they come in ten seconds after it opens, lie off and fire on what earns.
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded } from './scenes';

export default defineScene({
  id: 'town-bombarded',
  name: 'Her harbour under fire',
  sees: 'By day: the bell, drums, Red Sails brigs in sight off the harbour. They come in after ten seconds, lie off and fire on what earns. The Cannon on the shore fires back by itself; click it to fire it yourself, or take the helm and sink them.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog']);
    tillDay(st);
    const shore = guarded(st, pierOf(st), { cannons: 1, houses: 4 });
    st.grant({ setGold: 400, setBlocks: 12 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: ({ lights }) => comes(lights, 'shelling', 10),
});
