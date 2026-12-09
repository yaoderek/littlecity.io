import { describe, expect, test } from 'vitest';
import { HOME } from '../api';
import { cornerOf, makeChart, regionLand } from '../chart';
import { barrelCoins, bottleRegion, crateStock, thingsOf, type SeaThing } from './floating';

const chart = makeChart(9);

describe('things on the water', () => {
  test('the sea is kept clear: no region makes anything to float on it', () => {
    for (const r of chart.regions) expect(thingsOf(chart, r.id, regionLand(chart, r.id))).toEqual([]);
  });

  test('the rules are kept for later: barrels pay coins, crates pieces, bottles point at an island not yet inked', () => {
    const c = cornerOf(HOME);
    const at = { sx: c.sx + 10.5, sz: c.sz + 10.5 };
    const thing = (kind: SeaThing['kind'], n: number): SeaThing => ({ key: `${HOME}:${n}`, kind, at });
    expect(barrelCoins(chart, thing('barrel', 0))).toBeGreaterThanOrEqual(8);
    expect(crateStock(chart, thing('crate', 1)).blocks).toBeGreaterThanOrEqual(3);
    const to = bottleRegion(chart, thing('bottle', 2), new Set([HOME]));
    expect(to).not.toBeNull();
    expect(chart.regions[to!]!.bounty).not.toBe('skerry');
  });
});
