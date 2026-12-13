// The Big One (Fighting, design 11.5, moved here by order 08a): 1000 gold. Its fall and wave are the raid's as before
// (src/life/lights/raid/); new: claimed stone (`ctx.claimStone`, a sealed lighthouse's cap) within 6 columns of where
// it falls is broken, and nothing else breaks it.
import { POWER } from '@/empire/lights/tuning';
import { definePower, UNTOUCHED } from '../define';

export default definePower({
  name: 'big-one',
  price: POWER['big-one'],
  mark: { kind: 'circle', r: 6, on: 'any' },
  lasts: 0,
  foe: UNTOUCHED,
  own: { ...UNTOUCHED, ruins: 0 },
  breaks: 6,
  raid: true,
});
