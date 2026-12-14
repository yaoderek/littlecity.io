// Apples, a town's want (Neighbours 02; today's first want, the town-maker's FIRST_WANTS): a town with no orchard
// of her own asks for a load of apples. One load carried from Home's pier to hers meets it: +8 standing, and a
// barrel of apples stands on her pier from then on.
//
// Its bag (`state.content.apples`) holds nothing: the neighbours' rules keep what is met (their `@neighbours` bag).

import { defineWant } from '@/empire/lights/neighbours/slots';

export default defineWant({
  name: 'apples',
  good: 'apples',
  loads: 1,
  standing: 8,
  lines: { asks: 'apples.asks', thanks: 'apples.thanks' },
  sets: 'apple-barrel',
});
