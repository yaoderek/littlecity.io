// (Fighting 31, 33) The same in a line with galleons.
import { expect, test } from 'vitest';
import { row } from './sim';

test('one galleon with her, three men-o’-war', () => {
  const r = row('with a galleon, three men-o’-war', { with: ['galleon'], warships: 3 });
  expect(r.isleship.won).toBeLessThanOrEqual(r.galleon.won);
}, 60_000);
test('two galleons with her, five men-o’-war', () => {
  row('with two galleons, five men-o’-war', { with: ['galleon', 'galleon'], warships: 5 });
}, 60_000);
