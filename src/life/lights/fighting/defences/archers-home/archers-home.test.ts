// Archers at home (09a): from the bell, one raider within 8 columns of the barracks thrown in the sea every 8 s.

import { describe, expect, test } from 'vitest';
import { defend } from '@/empire/lights/fighting/defence';
import { planRaid } from '@/empire/lights/fighting/raid-plan';
import { squadNamed } from '../../squads/squads';
import { defencesOf } from '../index';
import { BEACH, inputFor, SIZES } from '../sizing';
import { installs } from '../testing';
import lines from './archers-home.lines';
import archers from './archers-home.rules';

describe('archers at home', () => {
  test('found by file name and installed through createEmpire; the archers squad is its piece', () => {
    installs(archers);
    expect(squadNamed('archers')!.home).toBe('archers');
  });

  test('every 8 s from the bell, the nearest raider ashore within 8 columns of the barracks into the sea', () => {
    let thrown = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const plan = planRaid(inputFor(seed, SIZES[3]!));
      const by = { x: BEACH.x + 3, z: BEACH.z };
      const d = defend(plan, defencesOf([{ kind: 'archers', ...by }]), seed);
      for (const x of d.thrown!) {
        expect(x.at % 8).toBeCloseTo(0, 6);
        expect(x.at).toBeGreaterThan(0);
        expect(d.plan.stops).toContainEqual({ who: { raider: x.raider }, at: x.at, how: 'sea' });
      }
      expect(new Set(d.thrown!.map((x) => x.at)).size).toBe(d.thrown!.length);
      thrown += d.thrown!.length;
      // Far from the beach it throws nobody, and the raid is what it was.
      const far = defend(plan, defencesOf([{ kind: 'archers', x: BEACH.x + 60, z: BEACH.z }]), seed);
      expect(far.thrown).toEqual([]);
      expect(far.outcome).toEqual(defend(plan, defencesOf([]), seed).outcome);
    }
    expect(thrown).toBeGreaterThan(0);
  });

  test('its lines', () => expect(Object.keys(lines.byLang)).toHaveLength(9));
});
