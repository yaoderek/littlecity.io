// `?empire=new&ready=town-sorry` (Neighbours 10): at the pier of a town she has fired on twice, with the gold to make it up.
import { defineScene } from '@/app/ready/scene';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { fitted } from '@/life/lights/sea/scenes';
import { offTown, stands } from './scenes';

export default defineScene({
  id: 'town-sorry',
  name: 'Saying sorry to a town',
  sees: 'By day at the helm by the first town’s pier, its flag red and nobody on the pier: you fired on it twice, and its ships are coming for you. The pier wears “Say sorry” and what it costs. E: it answers in its own voice, its people come out and wave, the flag changes, and the ships never come.',
  from: 'trader',
  make({ st, state, look }) {
    fitted(st);
    tillDay(st);
    st.grant({ setGold: 3000 });
    stands(st, 0, { wrongs: 2, last: Math.max(0, st.play - 200), sore: true, due: st.play + 700 });
    tellSea(st);
    const at = offTown(st, 5);
    if (!at) return look;
    state.voyage = at;
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
