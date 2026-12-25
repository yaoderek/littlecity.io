// `?empire=new&ready=raid-steals` (Fighting 34): raiders ashore for her gold. Her harbour town by day with nothing to guard it
// and 5,000 gold: two brigs lie off, one puts a boat ashore, its men run up for her gold and carry it down, and that ship runs.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded } from './scenes';

export default defineScene({
  id: 'raid-steals',
  name: 'Raiders steal your gold',
  sees: 'By day, 5,000 gold and nothing to guard it: brigs come in and fire, then a boat rows ashore. Its men run for what earns, fill their sacks and row back. A quarter of your gold is gone, the sum stands over the ship that has it, and it runs for the open sea: take your ship and sink it to get it all back.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const shore = guarded(st, pierOf(st), { houses: 6 });
    st.grant({ setGold: 5000, setBlocks: 12 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: ({ lights }) => comes(lights, 'shelling', 2, { rob: 4 }),
});
