// The bucket chain sized by test (300 seeds a raid size): a Fountain 2 to 12 columns from the beach and no other
// defence loses 60% to 80% of what no defence loses, over all sizes together. (Ended on 64.3%.)

import { describe, expect, test } from 'vitest';
import { defencesOf } from '../index';
import { burntOver, landAt, SIZES } from '../sizing';

describe('the bucket chain, sized', () => {
  test('a Fountain alone loses 60% to 80% over all sizes', () => {
    const rows = SIZES.map((size) => burntOver(size, [(s) => defencesOf([{ kind: 'fountain', ...landAt(s, 'fountain', 2, 12) }])]));
    const all = rows.reduce((s, r) => s + r.kept[0]!, 0) / rows.reduce((s, r) => s + r.bare, 0);
    expect(all).toBeGreaterThanOrEqual(0.6);
    expect(all).toBeLessThanOrEqual(0.8);
  });
});
