// The bomb (Fighting, design 11.5, moved here by order 08a unchanged): 200 gold. A blast three columns about where it
// falls, anywhere; its blast is the raid's as before (src/life/lights/raid/). It breaks no claimed stone.
import { POWER } from '@/empire/lights/tuning';
import { definePower, UNTOUCHED } from '../define';

export default definePower({
  name: 'bomb',
  price: POWER.bomb,
  mark: { kind: 'circle', r: 3, on: 'any' },
  lasts: 0,
  foe: UNTOUCHED,
  own: { ...UNTOUCHED, ruins: 0 },
  breaks: 0,
  raid: true,
});
