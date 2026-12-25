// `?empire=new&ready=town-thanks` (Neighbours 10): she comes by a town she was good to, and it says so.
import { defineScene } from '@/app/ready/scene';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { fitted } from '@/life/lights/sea/scenes';
import { offTown, stands } from './scenes';

export default defineScene({
  id: 'town-thanks',
  name: 'A town says thank you',
  sees: 'By day at the helm off the first town’s pier, after you sank raiders near it: its people come out and wave, and it thanks you in its own voice.',
  from: 'trader',
  make({ st, state, look }) {
    fitted(st);
    tillDay(st);
    stands(st, 60, { last: Math.max(0, st.play - 200), thanks: 'owed', aid: 'owed' });
    tellSea(st);
    const at = offTown(st, 8);
    if (!at) return look;
    state.voyage = at;
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
