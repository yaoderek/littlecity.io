// The bucket chain: a building within 8 columns of a Fountain takes 12 s to catch, not 6, and the first of them
// to catch is put out before it is a ruin; a building further off burns as before.

import { describe, expect, test } from 'vitest';
import { defend } from '@/empire/lights/fighting/defence';
import { outcomeOf, planRaid } from '@/empire/lights/fighting/raid-plan';
import { RAID } from '@/empire/lights/tuning';
import { defencesOf } from '../index';
import { FROM, installs, raidOn } from '../testing';
import lines from './buckets.lines';
import buckets from './buckets.rules';

const MILL = { id: 'm', kind: 'mill', x: 3, z: -4, squares: 6 };
const HOUSE = { id: 'h', kind: 'house', x: 2, z: 5, squares: 4 };

describe('the bucket chain', () => {
  test('found by file name and installed through createEmpire', () => installs(buckets));

  test('a building within 8 columns takes 12 s to catch, and the first to catch is put out', () => {
    const plan = planRaid(raidOn(5, [MILL]));
    expect(outcomeOf(plan).burnt.map((b) => b.id)).toEqual(['m']);
    const d = defend(plan, defencesOf([{ kind: 'fountain', x: 3, z: 1 }], { from: FROM }), 5);
    const party = d.plan.parties.find((p) => p.catches !== null)!;
    expect(party.catches! - party.reach!).toBe(12);
    expect(party.out).toBe(party.catches);
    expect(d.outcome.burnt).toEqual([]);
  });

  test('only the first: the second building in its reach to catch burns', () => {
    let both = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const plan = planRaid(raidOn(seed, [MILL, HOUSE], 4, 1));
      const d = defend(plan, defencesOf([{ kind: 'fountain', x: 2, z: 0 }], { from: FROM }), seed);
      const caught = d.plan.parties.filter((p) => p.catches !== null);
      expect(d.outcome.burnt.length).toBe(Math.max(0, caught.length - 1));
      if (caught.length === 2) both++;
    }
    expect(both).toBeGreaterThan(0);
  });

  test('a building 9 columns off catches in 6 s and burns as before', () => {
    const plan = planRaid(raidOn(5, [MILL]));
    const d = defend(plan, defencesOf([{ kind: 'fountain', x: 3 + 9, z: -4 }], { from: FROM }), 5);
    expect(d).toEqual(defend(plan, { cannons: [], from: FROM }, 5));
    const party = d.plan.parties.find((p) => p.catches !== null)!;
    expect(party.catches! - party.reach!).toBe(RAID.torch);
  });

  test('its lines', () => expect(Object.keys(lines.byLang)).toHaveLength(9));
});
