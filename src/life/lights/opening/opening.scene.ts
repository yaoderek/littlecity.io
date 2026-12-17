// `?empire=new&ready=opening`: a new Empire's opening, played (Platform 06; Home 04 made it). The landing a
// new Empire gets, nothing built, on seed 7 unless told: the storm, the wreck and the landing, as a new
// player sees them (./film.ts plays it because the boot is fresh).

import { defineScene } from '@/app/ready/scene';

export default defineScene({
  id: 'opening',
  name: 'The opening',
  sees: 'The storm seen from right behind her boat: the sea itself rolling in long swells, her boat tossed on them, the shore ahead past her sail, forked lightning; a great wave lifts her, carries her in and breaks on the strand in white water; she grounds and heels, the next wash pushes her up the sand, and the hand-over at the fire, as a new Empire opens.',
  from: 'fresh',
  make: ({ look }) => look,
});
