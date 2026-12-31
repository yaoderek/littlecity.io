// Lightning (Fighting, design 11.5, moved here by order 08a unchanged): 100 gold. A bolt on one square, put down
// anywhere: it sets a raider's boat or a building alight; its fire is the raid's as before (src/life/lights/raid/).
import { POWER } from '@/empire/lights/tuning';
import { definePower } from '../define';

export default definePower({
  name: 'lightning',
  price: POWER.lightning,
});
