// `?empire=new&ready=races` (Sea 44): at the helm of a sloop of hers off the racers' dock in the Stacks, the captains' boats moored about it.
import { defineScene } from '@/app/ready/scene';
import { atRaces } from '@/app/ready/races-kit';

export default defineScene({
  id: 'races',
  name: 'The racers’ dock',
  sees: 'By day, a sloop among the Stacks, the racers’ dock ahead: a jetty on a rock under bunting, people on it, five captains’ boats moored about it. Sail up to it and press E: the board of the races. 1 or 2 starts one.',
  from: 'voyage',
  make: (kit) => atRaces(kit, { x: 612, z: 866, heading: 190 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
