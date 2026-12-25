// `?empire=new&ready=town-first-shot` (Neighbours 10): her gun laid on a town that has done nothing to her.
import { defineScene } from '@/app/ready/scene';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { fitted } from '@/life/lights/sea/scenes';
import { offTown, stands } from './scenes';

export default defineScene({
  id: 'town-first-shot',
  name: 'A shot at a town',
  sees: 'By day at the helm off the first town’s pier, your bow to it, your gun ready, its people out on the pier. Fire at the town: they run, a bell rings, its flag goes red and the cannon on its stone battery by the pier turns on you, a red mark over it, its name and bar at the top, a red circle where each shot will land. Destroy the cannon: the town is yours.',
  from: 'trader',
  make({ st, state, look }) {
    fitted(st);
    tillDay(st);
    stands(st, 40);
    st.grant({ setGold: 1200 });
    tellSea(st);
    const at = offTown(st, 11);
    if (!at) return look;
    state.voyage = at;
    return { x: at.x, z: at.z, zoom: 2.2, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
