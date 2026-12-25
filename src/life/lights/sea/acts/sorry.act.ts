// Say sorry to a town she has fired on (Neighbours 10): at its berth, "Say sorry: 200 gold". E pays, and all of it is
// forgotten: the town answers in its own voice (src/life/lights/towns/mood/mood.show.ts), and its ships do not come. Short of
// gold the word stays and E says what it costs. The rules: src/empire/lights/neighbours/memory.ts.

import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { num } from '@/i18n';
import { ringOf, TOWN_REACH, townsAtSea } from '@/life/lights/towns/hail';
import lines from '@/life/lights/towns/mood/mood.lines';
import { defineAct } from './act';

export default defineAct({
  name: 'sorry',
  targets: (w) => (townsAtSea()?.towns ?? []).filter((tw) => neighboursOf(w.empire).sorryPrice(tw.id) !== null).map((tw) => ({ id: tw.id, ...ringOf(tw), reach: TOWN_REACH })),
  word: (w, target) => lines.line('mood.sorry', { gold: num(neighboursOf(w.empire).sorryPrice(target.id) ?? 0) }),
  can: () => true,
  do(w, target) {
    const n = neighboursOf(w.empire), price = n.sorryPrice(target.id);
    if (price === null) return false;
    if (n.saySorry(target.id)) return true;
    w.tell(lines.line('mood.short', { gold: num(price), have: num(Math.floor(w.empire.gold)) }));
    return false;
  },
});
