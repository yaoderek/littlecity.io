// `?empire=new&ready=raid-chase` (Fighting 34): the chase. A brig is off her harbour with 1,250 of her gold on its deck, running;
// her own ship lies at the pier.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { guarded, runs } from './scenes';

export default defineScene({
  id: 'raid-chase',
  name: 'Chase the ship that has your gold',
  sees: 'A Red Sails brig is running for the open sea with 1,250 of your gold: the chest is on its deck and the sum stands over it. Take the helm (it is slower than you) and sink it within a minute and a half: every coin is yours again. Leave it be and it gets away.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const shore = guarded(st, pierOf(st), { houses: 4 });
    st.grant({ setGold: 3750, setBlocks: 12 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.2 };
  },
  up: ({ lights }) => runs(lights, 1250),
});
