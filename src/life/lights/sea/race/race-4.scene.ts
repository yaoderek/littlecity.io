// `?empire=new&ready=race-4` (Sea 44): at the start line of the races' 4, The Maw, the count running.
import { defineScene } from '@/app/ready/scene';
import { atRaces, setOff } from '@/app/ready/races-kit';

export default defineScene({
  id: 'race-4',
  name: 'The Maw',
  sees: 'Four captains and her sloop at the line: three laps round the pool. Arms rise in it by turns and come down across the course where the water goes red; on the second lap its head bursts up in the middle, on the last the gap closes behind her.',
  from: 'voyage',
  make: (kit) => atRaces(kit, { x: 612, z: 866, heading: 190 }),
  up: (lc) => setOff(lc, 'maw'),
});
