// Raids for real gold (gold.ts; Little Empire, design 6.6), on the grown harbour town with the app's own
// wiring (tests/helpers/turmoil.ts) and a fake empire: the raid comes only when the empire says one is
// due, with its terms; looters take sacks from purses and the treasury; every coin taken is accounted
// for (lost aboard, recovered, or lying in a sack); the longship takes its hull's worth of hits.

import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setStyle } from '@/core/style';
import { attachEmpire } from '@/empire/stage';
import { buildScenario } from '@/scenario';
import { findScenario } from '@/scenario/discover';
import { RAID } from '@/style/raid';
import { createTurmoil, type Turmoil } from '../../../tests/helpers/turmoil';
import { fakeEmpire, type FakeEmpire } from '../empire/testing/fake';
import { earnersOf } from '../empire/testing/scenario';
import { sacksOf } from './gold';
import { raidsOf } from './raids';

function town(e: (t: Turmoil) => FakeEmpire): { t: Turmoil; e: FakeEmpire } {
  const built = buildScenario(findScenario('grown-harbour')!);
  const t = createTurmoil({ world: built.world, terrain: built.terrain });
  t.run(3);
  const r = raidsOf(t.stage);
  const emp = e(t);
  attachEmpire(t.stage, emp);
  void r;
  return { t, e: emp };
}

function until(t: Turmoil, done: () => boolean, most: number): void {
  for (let s = 0; s < most && !done(); s++) t.run(1);
}

describe('raids for real gold', () => {
  const ashore = RAID.ashore;
  beforeAll(() => {
    setStyle('raid', 'ashore', 45);
    setStyle('raid', 'sally', 0);
  });
  afterAll(() => {
    setStyle('raid', 'ashore', ashore);
    setStyle('raid', 'sally', 1);
  });

  test('a due raid comes by itself with the empire’s terms; sacks taken are all accounted for at the end', () => {
    const { t, e } = town((t) => {
      const r = raidsOf(t.stage);
      const earners = earnersOf({ shape: r.shape!, dressing: r.dressing! });
      return fakeEmpire({ earners, purses: Object.fromEntries(earners.map((x) => [x.key, 50])), coins: 1000, raidDue: true, terms: { hull: 4, warning: 15, limit: 300 } });
    });
    const raids = raidsOf(t.stage);
    until(t, () => raids.current !== null, 10);
    const raid = raids.current!;
    expect(raid).not.toBeNull();
    expect(raid.gold).not.toBeNull();
    expect(e.calls.filter((c) => c[0] === 'begun').length).toBe(1);
    until(t, () => raids.current === null, 400);
    expect(raids.current).toBeNull();
    const taken = e.calls.filter((c) => c[0] === 'take').reduce((n, c) => n + (c[2] as number), 0);
    expect(taken).toBeGreaterThan(0);
    const ended = e.calls.filter((c) => c[0] === 'ended');
    expect(ended.length).toBe(1);
    const lost = e.calls.filter((c) => c[0] === 'lost').reduce((n, c) => n + (c[1] as number), 0);
    const lying = sacksOf(t.stage).list.reduce((n, s) => n + s.coins, 0);
    const recovered = e.calls.filter((c) => c[0] === 'recovered').reduce((n, c) => n + (c[1] as number), 0);
    expect(lost + lying + recovered).toBe(taken);
    expect(ended[0]![1]).toBe(lost > 0 ? 'looted' : 'repelled');
    // A second raid only when the empire says so.
    t.run(30);
    expect(raids.current).toBeNull();
  }, 600_000);

  test('the longship takes its hull’s worth of hits: three bolts burn it, the fourth sinks it', () => {
    const { t } = town(() => fakeEmpire({ coins: 500, raidDue: true, terms: { hull: 4, warning: 15, limit: 150 } }));
    const raids = raidsOf(t.stage);
    until(t, () => raids.current !== null, 10);
    const raid = raids.current!;
    const ship = raid.ship!;
    // In from the edge, where it can be reached.
    until(t, () => ship.edgeCut === false && raid.beat !== 'sighted', 60);
    for (let i = 0; i < 3; i++) expect(raid.strike(ship.x, ship.z)).toBe(true);
    expect(ship.hurt).toBe(2);
    t.run(15);
    expect(raid.shipState).not.toBe('sunk');
    expect(raid.strike(ship.x, ship.z)).toBe(true);
    expect(ship.hurt).toBe(3);
    t.run(3);
    expect(raid.shipState).toBe('sunk');
  }, 600_000);

  test('Free build: no raid comes by the empire’s schedule, and raid.gold stays null', () => {
    const built = buildScenario(findScenario('grown-harbour')!);
    const t = createTurmoil({ world: built.world, terrain: built.terrain });
    t.run(3);
    const raids = raidsOf(t.stage);
    expect(raids.summon({ at: null, kind: 'landing' })).toBeNull();
    expect(raids.current!.gold).toBeNull();
  }, 600_000);
});
