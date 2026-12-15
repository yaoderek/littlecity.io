// The survivor towns are grown by the base game's town maker (CONTRACTS Stage 3). Owner: Towns.
//
// The world (src/world/big) may not import the town maker (a later layer), so this hands it over: import this
// module once before `generateEmpireWorld` (the shell, src/app/lights.ts, does; so do the tests that make worlds).

import { planTown } from '@/townmaker';
// (World 01.) The chart's wonders are handed over with the towns: whoever makes a world, makes it whole.
import '@/life/lights/wonders/make';
import '@/life/lights/places/make';
import { setTownGrower } from '@/world/big/towns';

setTownGrower((terrain, seed) => {
  // Grown exactly as before Neighbours 03: a world once made must be made the same, or a saved Empire moves.
  // (03 grew survivor towns without their container ports, which moved every landing and, on seed 5, the beacon.
  // The crane is left out of the look instead, never out of the world: port.system and harbour.system, 03c.)
  const plan = planTown(terrain, seed);
  return { edits: plan.edits, character: plan.character };
});
