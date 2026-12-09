import { describe, expect, test } from 'vitest';
import { CHANNEL, HOME, REGION } from '../api';
import { cornerOf, makeChart, regionLand } from '../chart';
import { barrelCoins, bottleRegion, crateStock, thingsOf } from './floating';

const chart = makeChart(9);

describe('things on the water', () => {
  test('seeded per region: the same things in the same places, every time', () => {
    for (const id of [HOME, HOME + 1, HOME + 100, 0]) expect(thingsOf(chart, id, regionLand(chart, id))).toEqual(thingsOf(chart, id, regionLand(chart, id)));
  });

  test('in open water, clear of the land and the channels, with keys by region', () => {
    let count = 0;
    for (const r of chart.regions.slice(250, 400)) {
      const land = regionLand(chart, r.id);
      const c = cornerOf(r.id);
      for (const t of thingsOf(chart, r.id, land)) {
        count++;
        expect(t.key.startsWith(`${r.id}:`)).toBe(true);
        const x = Math.floor(t.at.sx - c.sx), z = Math.floor(t.at.sz - c.sz);
        expect(x).toBeGreaterThanOrEqual(CHANNEL);
        expect(z).toBeGreaterThanOrEqual(CHANNEL);
        expect(x).toBeLessThan(REGION - CHANNEL);
        expect(land.height[x + z * REGION]).toBe(0);
      }
    }
    expect(count).toBeGreaterThan(150);
  });

  test('the Rich shoals teem: gulls over shoals round them', () => {
    const shoals = chart.regions.find((r) => r.bounty === 'shoals' && r.ring === 1)!.id;
    expect(thingsOf(chart, shoals, regionLand(chart, shoals)).filter((t) => t.kind === 'gulls').length).toBeGreaterThanOrEqual(2);
  });

  test('barrels pay coins, crates pieces, bottles point at an island not yet inked', () => {
    const all = chart.regions.flatMap((r) => thingsOf(chart, r.id, regionLand(chart, r.id)));
    const barrel = all.find((t) => t.kind === 'barrel')!;
    expect(barrelCoins(chart, barrel)).toBeGreaterThanOrEqual(8);
    const crate = all.find((t) => t.kind === 'crate')!;
    expect(crateStock(chart, crate).blocks).toBeGreaterThanOrEqual(3);
    const bottle = all.find((t) => t.kind === 'bottle')!;
    const to = bottleRegion(chart, bottle, new Set([HOME]));
    expect(to).not.toBeNull();
    expect(chart.regions[to!]!.bounty).not.toBe('skerry');
  });
});
