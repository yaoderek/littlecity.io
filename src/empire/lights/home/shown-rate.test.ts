// (Home 10c) The shown rate: the steady rate plus what the town gathered by itself ('auto') over the last two
// minutes of play. Not saved: after a load it starts at the steady rate and fills in.

import { describe, expect, test } from 'vitest';
import { ENTRIES } from '@/guide/entries';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire } from '../../lights-api';
import { knowingGold, play, played, town } from '../testing';

/** The barn's own recipe, with an orchard beside it, and a home to staff them. */
const barnTown = (t: TownBuilder) => {
  ENTRIES.find((x) => x.id === 'barn')!.build(t);
  for (let x = 10; x <= 14; x += 2) for (let z = 20; z <= 22; z += 2) t.put('tree', x, z);
  t.house(30, 30, { w: 4, d: 2 });
};

/** Plays `seconds` a second at a time, noting the shown rate, the steady rate and the 'auto' gold of each second. */
function run(e: Empire, seconds: number, at = { play: 0, now: 0 }) {
  const shown: number[] = [];
  const rate: number[] = [];
  const auto: number[] = [];
  let got = 0;
  const off = e.on('earned', (p) => {
    if (p.why === 'auto') got += p.gold;
  });
  for (let i = 0; i < seconds; i++) {
    got = 0;
    at = play(e, 1, at);
    shown.push(e.shownRate);
    rate.push(e.rate);
    auto.push(got);
  }
  off();
  return { shown, rate, auto, at };
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('the shown rate', () => {
  test('with no barn it is the steady rate', () => {
    const e = knowingGold();
    played((t) => {
      t.house(30, 30, { w: 4, d: 2 });
      for (let x = 10; x <= 14; x += 2) for (let z = 20; z <= 22; z += 2) t.put('tree', x, z);
    }, e);
    const r = run(e, 600);
    expect(r.auto.every((g) => g === 0)).toBe(true);
    for (let i = 0; i < r.shown.length; i++) expect(r.shown[i]).toBe(r.rate[i]);
  });

  test('a barn: it settles within a tenth of the true mean, jumps by less than a fifth at a load, and is back to the steady rate within 2:10 of the barn pulled down', () => {
    const e = knowingGold();
    played(barnTown, e);
    const warm = run(e, 600);
    expect(warm.auto.some((g) => g > 0)).toBe(true);
    const r = run(e, 1200, warm.at);
    // The true mean over the long run: the steady rate and the 'auto' gold a second.
    const truth = mean(r.rate) + mean(r.auto);
    expect(mean(r.auto)).toBeGreaterThan(0);
    expect(Math.abs(mean(r.shown) - truth)).toBeLessThan(truth / 10);
    for (let i = 1; i < r.shown.length; i++) if (r.auto[i]! > 0) expect(Math.abs(r.shown[i]! - r.shown[i - 1]!)).toBeLessThan(truth / 5);

    // The barn pulled down (the town without it): within two minutes and ten seconds it is the steady rate.
    const bare = town((b) => {
      for (let x = 10; x <= 14; x += 2) for (let z = 20; z <= 22; z += 2) b.put('tree', x, z);
      b.house(30, 30, { w: 4, d: 2 });
    });
    e.see(bare.world, bare.shape, bare.dressing, null);
    expect(e.producers().some((p) => p.kind === 'barn')).toBe(false);
    const gone = run(e, 130, r.at);
    expect(gone.shown.at(-1)).toBe(gone.rate.at(-1));
    expect(gone.auto.every((g) => g === 0)).toBe(true);
  });

  test('not saved: after a load it starts at the steady rate and fills in, never over less than thirty seconds', () => {
    const e = knowingGold();
    played(barnTown, e);
    const before = run(e, 600);
    const snap = e.snapshot();
    expect(JSON.stringify(snap)).not.toMatch(/shown/i);
    const again = createEmpire(1, snap, before.at.now);
    const t = town(barnTown);
    again.see(t.world, t.shape, t.dressing, null);
    expect(again.shownRate).toBe(again.rate);
    const r = run(again, 130, before.at);
    let paid = 0;
    for (let i = 0; i < r.shown.length; i++) {
      paid += r.auto[i]!;
      // What was gathered since the load, over at least thirty seconds of play: never more.
      expect(r.shown[i]! - r.rate[i]!).toBeLessThanOrEqual(paid / Math.max(30, Math.min(120, i + 1)) + 1e-9);
    }
    expect(paid).toBeGreaterThan(0);
    expect(r.shown.at(-1)!).toBeGreaterThan(r.rate.at(-1)!);
  });
});
