// Hail a town (Neighbours 03): her pier wears "Hail <name>" once she is in sight. E rings the ship's bell, her
// name stands over the town and she says over her pier what she makes and what she wants (the neighbours'
// rules' `hail` and `hailWords`; shown by src/life/lights/towns/hail.ts). Hailing is how a town is met.
// Hailed, her berth says what a second E does: "Ask <name> what she needs" (and E has her say her want again).

import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { hailTargets, hailTown, townsAtSea } from '@/life/lights/towns/hail';
import { defineAct } from './act';
import lines from './towns.lines';

export default defineAct({
  name: 'hail',
  targets: hailTargets,
  word: (w, target) => lines.line(neighboursOf(w.empire).hailed(target.id) ? 'towns.ask' : 'towns.hail', { town: townsAtSea()?.towns.find((q) => q.id === target.id)?.name ?? '' }),
  can: () => true,
  do: (w, target) => hailTown(w, target.id),
});
