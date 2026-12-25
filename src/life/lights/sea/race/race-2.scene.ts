// `?empire=new&ready=race-2` (Sea 44): at the start line of the races' 2, Rockfall, the count running.
import { defineScene } from '@/app/ready/scene';
import { atRaces, setOff } from '@/app/ready/races-kit';

export default defineScene({
  id: 'race-2',
  name: 'Rockfall',
  sees: 'Four captains and her sloop at the line: three laps, and rocks come down on each (dust and a growing shadow say where). On the second lap the gap between the islands is shut, and the gates lead round the outside.',
  from: 'voyage',
  make: (kit) => atRaces(kit, { x: 612, z: 866, heading: 190 }),
  up: (lc) => setOff(lc, 'rockfall'),
});
