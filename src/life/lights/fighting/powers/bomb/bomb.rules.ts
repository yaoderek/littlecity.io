// The bomb (Fighting, design 11.5, moved here by order 08a unchanged): 350 gold. A blast three columns about where it
// falls, anywhere; its blast is the raid's as before (src/life/lights/raid/).
import { POWER } from '@/empire/lights/tuning';
import { definePower, UNTOUCHED } from '../define';

export default definePower({
  name: 'bomb',
  price: POWER.bomb,
  mark: { kind: 'circle', r: 3, on: 'any' },
  lasts: 0,
  foe: UNTOUCHED,
  own: { ...UNTOUCHED, ruins: 0 },
  raid: true,
});
