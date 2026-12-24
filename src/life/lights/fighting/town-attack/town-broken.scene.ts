// `?empire=new&ready=town-broken` (Fighting 30): the morning after an attack, five places of her town broken, to mend. WRITTEN: the
// damage, as the attack does it (stage 2: a ruin that keeps its shape), and her purse.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { breakSome, guarded } from './scenes';

export default defineScene({
  id: 'town-broken',
  name: 'After an attack: mending',
  sees: 'By day: five broken places smoking, each with a hammer and its price: a click mends one. At the top: how many are broken, the gold a second it costs, "Mend all" with the whole price, and Automend for 5,000 gold. The Missions row says the same.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const shore = guarded(st, pierOf(st), { cannons: 1, houses: 4 });
    st.grant({ setGold: 900, setBlocks: 14 });
    tellSea(st);
    breakSome(st, 5);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.7 };
  },
});
