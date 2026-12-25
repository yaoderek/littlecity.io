// `?empire=new&ready=building-names` (Home 31): her town with a gun and a watch tower in it, nothing in hand. The pointer at
// rest on a building says its name and what it makes: a shop's gold, a home's people, a tower that defends.

import { defineScene } from '@/app/ready/scene';
import { raise, spotAt } from '@/life/lights/fighting/raiders/scenes';

export default defineScene({
  id: 'building-names',
  name: 'Point at a building: its name and what it makes',
  sees: 'The town, nothing in hand. Rest the pointer on a home, the stall, the bakery, the orchard, the Cannon or the Tower: a small label says its name and what it makes, gone as the pointer leaves it. On a phone, tap one.',
  from: 'town',
  make({ st }) {
    st.grant({ gold: 900, blocks: 200 });
    raise(st, 'cannon', spotAt(st, st.fire, 4));
    raise(st, 'tower', spotAt(st, st.fire, 6), 4);
    st.tick(2);
    return { x: st.fire.x, z: st.fire.z, zoom: 2.4 };
  },
});
