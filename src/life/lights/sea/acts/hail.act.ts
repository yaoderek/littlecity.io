// Hail a town (Neighbours 03): her pier wears "Hail <name>" once she is in sight. E rings the ship's bell, her
// name stands over the town and she says over her pier what she makes and what she wants (the neighbours'
// rules' `hail` and `hailWords`; shown by src/life/lights/towns/hail.ts). Hailing is how a town is met.
// Hailed again, she says her want again.

import { hailTargets, hailTown, townsAtSea } from '@/life/lights/towns/hail';
import { defineAct } from './act';
import lines from './towns.lines';

export default defineAct({
  name: 'hail',
  targets: hailTargets,
  word: (_w, target) => lines.line('towns.hail', { town: townsAtSea()?.towns.find((q) => q.id === target.id)?.name ?? '' }),
  can: () => true,
  do: (w, target) => hailTown(w, target.id),
});
