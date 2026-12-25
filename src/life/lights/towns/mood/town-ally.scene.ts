// `?empire=new&ready=town-ally` (Neighbours 10): a town she was good to sends a ship when her home is raided.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded } from '../../fighting/town-attack/scenes';
import { stands } from './scenes';

export default defineScene({
  id: 'town-ally',
  name: 'A friend sends a ship',
  sees: 'By day over your harbour, two Cannons by the pier: the Red Sails come in, and with them a ship of the first town, in its own cloth, that fires on them. The line at the top says who sent it.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const shore = guarded(st, pierOf(st), { houses: 5, cannons: 2 });
    st.grant({ setGold: 2500, setBlocks: 12 });
    stands(st, 60, { deals: 5, thanks: 'said', aid: 'owed' });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: ({ lights }) => comes(lights, 'shelling', 3),
});
