// The Red Sails (Fighting 07a): the nation's assault, made a kind of raider. They come as their assault does,
// never as a common raid: only once their waters have seen her light (`notice`), 25 minutes of play after,
// then at most one in 20 (ASSAULT). Red longships, 3 to 5 (more the stronger her own defence: war.ts
// `assaultSize`), four men a ship; their own war horn, not the town's bell. Beaten off, their fort is weakened
// for thirty minutes, as today. Their numbers stay in the shared ASSAULT, which the old expedition (sim.ts),
// battle.ts and the neighbours' rules read until Lighthouse 6 takes it over.

import { defineRaider } from '@/empire/lights/fighting/raids';
import { assaultSize } from '@/empire/lights/fighting/war';
import { ASSAULT, DEFENCE, RAID } from '@/empire/lights/tuning';

export default defineRaider({
  name: 'red-sails',
  comes: { assault: 'red-sails' },
  odds: () => 0,
  // Asked for as a raid (a prepared scene): their smallest assault, three longships of four.
  size: () => assaultSize('red-sails', 0, 0),
  shape: {
    raidersMin: ASSAULT.shipsMin * ASSAULT.raidersPerShip,
    raidersMax: ASSAULT.shipsMax * ASSAULT.raidersPerShip,
    shipsMax: ASSAULT.shipsMax,
    hull: DEFENCE.sinks,
    aims: 'buildings',
    ashoreMost: RAID.ashoreMost,
    takenBack: false,
  },
  call: 'horn',
  steal: { share: RAID.stealShare, most: RAID.stealMax, firstMost: RAID.stealMax },
  lines: { coming: 'red-sails.coming', comingEmpty: 'red-sails.comingEmpty' },
  nation: 'red-sails',
});
