// `?empire=new&ready=town-night-raid` (Fighting 30): black sloops out of the fog at night, throwing fire. Her harbour town, a Tower
// and a Cannon on the shore.
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded, tillNight } from './scenes';

export default defineScene({
  id: 'town-night-raid',
  name: 'A night raid out of the fog',
  sees: 'At night: a bank of fog off the harbour with red lanterns in it. Black sloops come out of it after a few seconds and throw fire at the town. A Tower and a Cannon answer; what burns is a blackened ruin to mend.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog']);
    tillNight(st);
    const shore = guarded(st, pierOf(st), { cannons: 1, towers: 1, houses: 4 });
    st.grant({ setGold: 400, setBlocks: 12 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: ({ lights }) => comes(lights, 'night', 5),
});
