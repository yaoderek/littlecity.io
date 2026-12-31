// The sea fort's guns (Home 46): `?empire=new&ready=sea-fort`. Her harbour with a sea fort and no other gun, raiders coming in.
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { setDown } from '@/app/ready/works-lots';
import { comes } from '../../fighting/town-attack/scenes';

export default defineScene({
  id: 'sea-fort',
  name: 'The sea fort fires',
  sees: 'Raiders come for the town, and the sea fort is all that guards it: three heavy balls at a time from far out, by itself.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog']);
    tillDay(st);
    tellSea(st);
    setDown(st, 'seafort', pierOf(st));
    st.grant({ setGold: 2000, setBlocks: 40 });
    tellSea(st);
    const f = st.e.realm.standing('seafort')[0];
    return { ...(f ? { x: f.x, z: f.z } : pierOf(st)), zoom: 1.4 };
  },
  up: ({ lights }) => comes(lights, 'shelling', 2),
});
