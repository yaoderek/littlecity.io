// `?empire=new&ready=automend` (Fighting 30): five places broken and the gold for Automend in her purse: bought at the top (or in the
// gold's card), her builders mend one after another. WRITTEN: the damage, and her purse.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { breakSome, guarded } from './scenes';

export default defineScene({
  id: 'automend',
  name: 'Automend',
  sees: 'Five broken places and 6,500 gold. Buy Automend at the top: the builders put up scaffolding on what earns most and mend one place after another, each for its price. Its switch is in the gold’s card (click the gold).',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const shore = guarded(st, pierOf(st), { cannons: 1, houses: 4 });
    st.grant({ setGold: 6500, setBlocks: 14 });
    tellSea(st);
    breakSome(st, 5);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.7 };
  },
});
