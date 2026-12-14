// The survivor towns are grown by the base game's town maker (CONTRACTS Stage 3). Owner: Towns.
//
// The world (src/world/big) may not import the town maker (a later layer), so this hands it over: import this
// module once before `generateEmpireWorld` (the shell, src/app/lights.ts, does; so do the tests that make worlds).

import { planTown } from '@/townmaker';
import { setTownGrower } from '@/world/big/towns';

setTownGrower((terrain, seed) => {
  // (Neighbours 03) No container port in a survivor town: her gantry crane is gone, her old waterfront stays.
  const plan = planTown(terrain, seed, { noPorts: true });
  return { edits: plan.edits, character: plan.character };
});
