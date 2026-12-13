// `?empire=new&ready=landfall`: a new Empire past its storm (Platform 06; Home 04 made it). The landing a
// new Empire gets, nothing built, on seed 7 unless told, opened on the hand-over (./film.ts skips the storm
// for this address).

import { defineScene } from '@/app/ready/scene';

export default defineScene({
  id: 'landfall',
  name: 'Landfall',
  sees: 'The wreck on the strand with its crates, the fire by it: the hand-over, the storm skipped.',
  from: 'fresh',
  make: ({ look }) => look,
});
