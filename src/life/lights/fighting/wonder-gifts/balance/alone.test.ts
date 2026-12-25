// (Fighting 31, 33) A galleon alone with each item on her, and the isle ship alone, beside the galleon plain.
import { expect, test } from 'vitest';
import { row } from './sim';

test('against a man-o’-war', () => {
  const r = row('alone, a man-o’-war', { warships: 1 });
  expect(r.isleship.seconds).toBeGreaterThan(r.galleon.seconds);
}, 60_000);
test('against eight longships', () => {
  row('alone, eight longships', { longships: 8 });
}, 60_000);
