// `?empire=new&ready=race-1` (Sea 44): at the start line of the races' 1, The Needle’s Eye, the count running.
import { defineScene } from '@/app/ready/scene';
import { atRaces, setOff } from '@/app/ready/races-kit';

export default defineScene({
  id: 'race-1',
  name: 'The Needle’s Eye',
  sees: 'Four captains and her sloop at the line off the racers’ dock: 3, 2, 1, a gun, then twice round through three arches of rock. The gilded buoys are the next gate; close behind a boat its lee carries her. R again, Esc gives up.',
  from: 'voyage',
  make: (kit) => atRaces(kit, { x: 612, z: 866, heading: 190 }),
  up: (lc) => setOff(lc, 'needle'),
});
