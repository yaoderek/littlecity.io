// The Big One (Fighting, design 11.5, moved here by order 08a): 4000 gold. Its fall and wave are the raid's as before
// (src/life/lights/raid/).
import { POWER } from '@/empire/lights/tuning';
import { definePower } from '../define';

export default definePower({
  name: 'big-one',
  price: POWER['big-one'],
});
