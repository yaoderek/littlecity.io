// Fog (Fighting, order 08a): 150 gold. A circle of 8 columns on the water for 30 s: no gun laid at a ship inside
// draws tighter than wide, hers or a foe's; a longship inside when the bell rings beaches 20 s later. It wrecks
// nothing. (1.9 minutes of the town's gold at the Flag.)
import { definePower } from '../define';

export default definePower({
  name: 'fog',
  price: 150,
  mark: { kind: 'circle', r: 8, on: 'water' },
  lasts: 30,
  foe: { hits: 0, carry: 0, wide: true, late: 20 },
  own: { hits: 0, carry: 0, wide: true, late: 0, ruins: 0 },
  breaks: 0,
});
