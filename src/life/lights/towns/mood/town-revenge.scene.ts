// `?empire=new&ready=town-revenge` (Neighbours 10): the ships of a town she fired on come to her harbour for it.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded } from '../../fighting/town-attack/scenes';
import { stands } from './scenes';

let who: string | null = null;

export default defineScene({
  id: 'town-revenge',
  name: 'A town back for revenge',
  sees: 'By day over your harbour, two Cannons by the pier: the ships of the first town come in under their own cloth, and the line at the top says who it is and that it is revenge. Sink them and it is over; let them go and they come once more.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const shore = guarded(st, pierOf(st), { houses: 5, cannons: 2 });
    st.grant({ setGold: 2500, setBlocks: 12 });
    who = stands(st, 0, { wrongs: 2, last: Math.max(0, st.play - 900), sore: true });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: ({ lights }) => who && comes(lights, 'shelling', 3, { by: who }),
});
