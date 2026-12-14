// Take a load on at Home's pier (Neighbours 03): while a hailed town wants a good Home has in stock and the
// hold is empty, Home's pier wears "Take on 10 apples" (the good the nearest town's open want asks). E puts
// one load in the hold (the neighbours' rules' `takeOn`, spending one of `stock`); two of your people carry
// the crates down the pier into her, and they ride on her deck (src/life/lights/towns/hail.show.ts).

import { LOAD, goodName, takeOn, takeOnTargets, wantedNow } from '@/life/lights/towns/hail';
import { defineAct } from './act';
import lines from './towns.lines';

export default defineAct({
  name: 'take-on',
  targets: takeOnTargets,
  word: (w) => {
    const want = wantedNow(w);
    return lines.line('towns.take-on', { n: LOAD, good: want ? goodName(want.good) : '' });
  },
  can: () => true,
  do: (w) => takeOn(w),
});
