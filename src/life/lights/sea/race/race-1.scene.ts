// `?empire=new&ready=race-1` (Sea 44): at the start line of the long race through the Stacks, the count running.
import { defineScene } from '@/app/ready/scene';
import { atRaces, setOff } from '@/app/ready/races-kit';

export default defineScene({
  id: 'race-1',
  name: 'Through the Stacks',
  sees: 'Four captains and her sloop at the line off the racers’ dock: 3, 2, 1, a gun, then one long run of about a hundred seconds through the whole of the Stacks to a finish on the eastern sea. W sails, A and D steer. R again, Esc gives up.',
  from: 'voyage',
  make: (kit) => atRaces(kit, { x: 612, z: 866, heading: 270 }),
  up: (lc) => setOff(lc, 'stacks'),
});
