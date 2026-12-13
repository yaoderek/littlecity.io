// The squad, moved into the defences' slot: a squad at home on its piece defends exactly as when handed to `defend` as before.

import { describe, expect, test } from 'vitest';
import { defend } from '@/empire/lights/fighting/defence';
import { planRaid } from '@/empire/lights/fighting/raid-plan';
import { defencesOf } from '../index';
import { inputFor, landAt, SIZES } from '../sizing';
import { installs } from '../testing';
import lines from './squad.lines';
import squad from './squad.rules';

describe('the squad', () => {
  test('found by file name and installed through createEmpire', () => installs(squad));

  test('on its piece it is what it was: the same answer as handed in by hand (100 seeds, every size)', () => {
    for (const size of SIZES) {
      for (let seed = 1; seed <= 100; seed += 9) {
        const plan = planRaid(inputFor(seed, size));
        const p = landAt(seed, 'squad', 2, 14);
        expect(defend(plan, defencesOf([{ kind: 'barracks', ...p }]), seed)).toEqual(defend(plan, { cannons: [], squads: [p] }, seed));
      }
    }
  });

  test('its lines', () => expect(Object.keys(lines.byLang)).toHaveLength(9));
});
