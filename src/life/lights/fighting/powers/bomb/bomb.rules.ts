// The bomb (Fighting, design 11.5, moved here by order 08a unchanged): 500 gold. A blast three columns about where it
// falls, anywhere; its blast is the raid's as before (src/life/lights/raid/).
import { POWER } from '@/empire/lights/tuning';
import { definePower } from '../define';

export default definePower({
  name: 'bomb',
  price: POWER.bomb,
});
