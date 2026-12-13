// The wave (Fighting, order 08a): 400 gold. A line drawn on the water, at most 16 columns: every vessel within 2
// columns of it, hers too, takes one hit and is carried 8 columns along it (never onto land); a longship not yet
// beached lands 20 s later. Where the line ends on her shore, her Docks and Stalls within 2 columns are ruins.
import { definePower } from '../define';

export default definePower({
  name: 'wave',
  price: 400,
  mark: { kind: 'line', most: 16, width: 2, on: 'water' },
  lasts: 0,
  foe: { hits: 1, carry: 8, wide: false, late: 20 },
  own: { hits: 1, carry: 8, wide: false, late: 0, ruins: 2 },
  breaks: 0,
});
