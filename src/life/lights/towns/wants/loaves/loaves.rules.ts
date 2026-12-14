// Loaves, a town's want (Neighbours 05): the Mole town's. She keeps the Mole Light on her harbour mole, and her
// ovens went cold with the lights; a load of bread carried from Home's pier to hers meets it (+8 standing), and a
// basket of loaves stands on her pier from then on. Met, the Mole Light may be relit, and relit she joins
// (src/life/lights/lighthouses/mole/). No kind lists it: the Mole Light holds her to it.
//
// Its bag (`state.content.loaves`) holds nothing: the neighbours' rules keep what is met (their `@neighbours` bag).

import { defineWant } from '@/empire/lights/neighbours/slots';

export default defineWant({
  name: 'loaves',
  good: 'loaves',
  loads: 1,
  standing: 8,
  lines: { asks: 'loaves.asks', thanks: 'loaves.thanks' },
  sets: 'bread-basket',
});
