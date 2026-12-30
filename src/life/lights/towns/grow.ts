// The survivor towns are grown by the base game's town maker (CONTRACTS Stage 3). Owner: Towns.
//
// The world (src/world/big) may not import the town maker (a later layer), so this hands it over: import this
// module once before `generateEmpireWorld` (the shell, src/app/lights.ts, does; so do the tests that make worlds).

import { planTown } from '@/townmaker';
// (World 01.) The chart's wonders are handed over with the towns: whoever makes a world, makes it whole.
import '@/life/lights/wonders/make';
import '@/life/lights/lighthouses/places/make';
import '@/life/lights/places/make';
import { setNearMaker } from '@/world/big/near-places';
import { setTownGrower } from '@/world/big/towns';
import { fisher, hall, reef, shepherd, wood } from './haverstock/isles';
import { haverstock } from './haverstock/town';
import { marsh, millIslet, orchard } from './penmarsh/isles';
import { penmarsh } from './penmarsh/town';
import { drumhill } from './ports/drumhill/town';
import { goldacre } from './ports/goldacre/town';
import { kalliste } from './ports/kalliste/town';
import { longwatch } from './ports/longwatch/town';
import { saintMaren } from './ports/saint-maren/town';
import { marmora } from './ports/marmora/town';

setTownGrower((terrain, seed) => {
  // Grown exactly as before Neighbours 03: a world once made must be made the same, or a saved Empire moves.
  // (03 grew survivor towns without their container ports, which moved every landing and, on seed 5, the beacon.
  // The crane is left out of the look instead, never out of the world: port.system and harbour.system, 03c.)
  const plan = planTown(terrain, seed);
  return { edits: plan.edits, character: plan.character };
});

// (World 21) The first town and the islands round it, composed (from landing 11). (World 26) The ports of the far sea.
for (const [kind, make] of Object.entries({ haverstock, fisher, shepherd, wood, hall, reef, penmarsh, marsh, orchard, 'old-mill': millIslet, kalliste, goldacre, marmora, longwatch, 'saint-maren': saintMaren, drumhill })) setNearMaker(kind, make);
