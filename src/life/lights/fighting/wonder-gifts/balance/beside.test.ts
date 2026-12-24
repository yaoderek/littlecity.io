// (Fighting 31) Each wonder's ship in a line with galleons, beside one more galleon there.
import { expect, test } from 'vitest';
import { row } from './sim';

test('one galleon with her, three men-o’-war', () => {
  const r = row('with a galleon, three men-o’-war', { with: ['galleon'], warships: 3 });
  // (A galleon more is the surest there: none of them is simply the best ship.)
  for (const k of ['bellship', 'isleship', 'greenship'] as const) expect(r[k].won).toBeLessThanOrEqual(r.galleon.won);
}, 60_000);
test('two galleons with her, five men-o’-war', () => {
  row('with two galleons, five men-o’-war', { with: ['galleon', 'galleon'], warships: 5 });
}, 60_000);
