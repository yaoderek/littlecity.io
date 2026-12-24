// (Fighting 31) Each wonder's ship alone beside a galleon alone.
import { expect, test } from 'vitest';
import { row } from './sim';

test('against a man-o’-war', () => {
  const r = row('alone, a man-o’-war', { warships: 1 });
  // (The galleon is the quickest at it.)
  for (const k of ['bellship', 'isleship', 'greenship'] as const) expect(r[k].seconds).toBeGreaterThan(r.galleon.seconds);
}, 60_000);
test('against eight longships', () => {
  row('alone, eight longships', { longships: 8 });
}, 60_000);
