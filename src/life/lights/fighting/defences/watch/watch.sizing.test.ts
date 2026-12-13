// The watch sized by test (300 seeds a raid size): a Cannon for each longship with a Tower 2 to 12 columns from
// the beach loses 25% to 40% of what no defence loses over all sizes together, and less than the same Cannons
// without it at every size. (Ended on 26.3% over all; the Cannons alone 49.4%.)

import { describe, expect, test } from 'vitest';
import { defencesOf } from '../index';
import { burntOver, cannonsFor, landAt, SIZES } from '../sizing';

describe('the watch, sized', () => {
  const rows = SIZES.map((size) =>
    burntOver(size, [(s) => ({ cannons: cannonsFor(s, size.ships) }), (s) => defencesOf([{ kind: 'tower', ...landAt(s, 'tower', 2, 12) }], { cannons: cannonsFor(s, size.ships) })]),
  );

  test('a Cannon for each longship with the watch loses 25% to 40% over all sizes', () => {
    const all = rows.reduce((s, r) => s + r.kept[1]!, 0) / rows.reduce((s, r) => s + r.bare, 0);
    expect(all).toBeGreaterThanOrEqual(0.25);
    expect(all).toBeLessThanOrEqual(0.4);
  });

  test('and less than the same Cannons without it at every size', () => {
    for (const r of rows) expect(r.kept[1]!).toBeLessThan(r.kept[0]!);
  });
});
