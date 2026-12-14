// Give a town her load (Neighbours 03): with what her want asks for in the hold, her pier wears "Give
// Haverstock her apples" (it comes before her hail on the same pier). E lands it (the neighbours' rules'
// `give`); her people carry the crates up her pier, and once her want is met what she sets there stays
// (src/life/lights/towns/hail.show.ts).

import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { giveTargets, giveTown, goodName, townsAtSea } from '@/life/lights/towns/hail';
import { defineAct } from './act';
import lines from './towns.lines';

export default defineAct({
  name: 'give',
  targets: giveTargets,
  word: (w, target) => {
    const hold = neighboursOf(w.empire).hold;
    return lines.line('towns.give', { town: townsAtSea()?.towns.find((q) => q.id === target.id)?.name ?? '', good: hold ? goodName(hold) : '' });
  },
  can: () => true,
  do: (w, target) => giveTown(w, target.id),
});
