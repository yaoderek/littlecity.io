// The gold thieves: drawn from her third raid on, about one raid in four; two men in a skiff that one hit sinks,
// straight for her gold, ashore 40 s at most, a tenth of it and 50 at most; against no defence they take gold
// every time (300 seeds), and a troop within 10 columns of the beach takes it back every time.

import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import { defend } from '@/empire/lights/fighting/defence';
import { planRaid, type RaidBuilding, type RaidPlanInput } from '@/empire/lights/fighting/raid-plan';
import { stolenBy } from '@/empire/lights/fighting/raids';
import torchmen from '../torchmen/torchmen.rules';
import { raiding, untilRaid } from '../testing';
import lines from './gold-thieves.lines';
import thieves from './gold-thieves.rules';

const BEACH = { x: 100, z: 100 };

/** Her town on the land side (+x) of the beach: a few buildings and her gold 3 to 13 columns up. */
function inputFor(seed: number): RaidPlanInput {
  const buildings: RaidBuilding[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (rand(seed, 'a', i) - 0.5) * Math.PI * 0.9, d = 2 + rand(seed, 'd', i) * 18;
    buildings.push({ id: `b${i}`, kind: 'house', x: BEACH.x + Math.cos(a) * d, z: BEACH.z + Math.sin(a) * d, squares: 4 });
  }
  const g = rand(seed, 'g');
  return { seed, id: 3, first: false, raiders: 2, ships: 1, beach: BEACH, buildings, treasury: { x: BEACH.x + 3 + g * 10, z: BEACH.z + (g - 0.5) * 8 }, kind: thieves.kind.shape };
}

function landAt(seed: number, lo: number, hi: number) {
  const a = (rand(seed, 'troop', 'a') - 0.5) * Math.PI * 0.9, d = lo + rand(seed, 'troop', 'd') * (hi - lo);
  return { x: BEACH.x + Math.cos(a) * d, z: BEACH.z + Math.sin(a) * d };
}

describe('the gold thieves', () => {
  test('never the first two raids; from the third on about one in four', () => {
    let early = 0, later = 0, theirs = 0;
    for (let seed = 1; seed <= 40; seed++) {
      // Each raid's kind asked as it sets out (the rules remember only the last few).
      const r = raiding([torchmen, thieves], 1000, seed);
      let t = r.t;
      for (let i = 0; i < 10; i++) {
        t = untilRaid(r.e, t);
        const id = r.e.raiding;
        if (id === null) break;
        const of = contentOf(r.e, thieves)!.of(id);
        if (i < 2) early += of ? 1 : 0;
        else {
          later++;
          theirs += of ? 1 : 0;
        }
        r.e.raidOver(id, { repelled: true, burnt: 0, stolen: false });
      }
    }
    expect(later).toBe(320);
    expect(early).toBe(0);
    expect(theirs / later).toBeGreaterThan(0.18);
    expect(theirs / later).toBeLessThan(0.32);
  });

  test('a skiff of two that one hit sinks, no torches, straight for the gold, ashore 40 s at most', () => {
    const plan = planRaid(inputFor(4));
    expect(plan.ships.length).toBe(1);
    expect(plan.raiders.length).toBe(2);
    expect(plan.hull).toBe(1);
    for (const r of plan.raiders) {
      expect(r.catches).toBeNull();
      if (r.lands !== null && r.aboard !== null) expect(r.aboard - r.lands).toBeLessThanOrEqual(40 + 1e-9);
    }
    for (const p of plan.parties) expect(p.aim && 'gold' in p.aim).toBe(true);
  });

  test('a tenth of her gold, 50 at most', () => {
    expect(stolenBy(thieves.kind, 300, false)).toBe(30);
    expect(stolenBy(thieves.kind, 1000, false)).toBe(50);
  });

  test('against no defence they take gold every time; against a troop within 10 columns of the beach, never (300 seeds)', () => {
    let took = 0, kept = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const plan = planRaid(inputFor(seed));
      if (defend(plan, { cannons: [] }, seed).outcome.stolen) took++;
      if (!defend(plan, { cannons: [], troops: [landAt(seed, 0, 10)] }, seed).outcome.stolen) kept++;
    }
    expect(took).toBe(300);
    expect(kept).toBe(300);
  });

  test('through the rules: asked for, two men in one skiff; seen off with the gold, a tenth of hers, 50 at most', () => {
    const { e, t, raids } = raiding([torchmen, thieves]);
    contentOf(e, thieves)!.next();
    untilRaid(e, t);
    expect(raids[0]).toMatchObject({ ships: 1, raiders: 2 });
    expect(contentOf(e, thieves)!.of(e.raiding!)).toBe(true);
    const before = e.gold;
    e.raidOver(e.raiding!, { repelled: false, burnt: 0, stolen: true });
    expect(before - e.gold).toBe(Math.min(50, Math.floor(before * 0.1)));
  });

  test('the line names the shore', () => {
    expect(lines.byLang.en['gold-thieves.coming']).toBe('Thieves! A skiff off the shore by the {piece}.');
  });
});
