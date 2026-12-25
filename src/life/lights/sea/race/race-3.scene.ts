// `?empire=new&ready=race-3` (Sea 44): at the start line of the races' 3, Running Fire, the count running.
import { defineScene } from '@/app/ready/scene';
import { atRaces, setOff } from '@/app/ready/races-kit';

export default defineScene({
  id: 'race-3',
  name: 'Running Fire',
  sees: 'Four captains and her boat at the line, a gun aboard: three laps round the scattered stacks. Brask and Oda carry guns and fire at whoever they can see; a stack between spoils their aim. Four hits sink any of them. She herself is never sunk here.',
  from: 'voyage',
  make: (kit) => atRaces(kit, { x: 612, z: 866, heading: 190 }, 'steamer'),
  up: (lc) => setOff(lc, 'fire'),
});
