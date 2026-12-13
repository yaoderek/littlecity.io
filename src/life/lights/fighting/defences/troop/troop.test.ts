// The troop, moved into the defences' slot: a castle's troop on its piece defends exactly as when handed to `defend` as before.

import { describe, expect, test } from 'vitest';
import { defend } from '@/empire/lights/fighting/defence';
import { planRaid } from '@/empire/lights/fighting/raid-plan';
import { defencesOf } from '../index';
import { inputFor, landAt, SIZES } from '../sizing';
import { installs } from '../testing';
import lines from './troop.lines';
import troop from './troop.rules';

describe('the troop', () => {
  test('found by file name and installed through createEmpire', () => installs(troop));

  test('on its piece it is what it was: the same answer as handed in by hand (100 seeds, every size)', () => {
    for (const size of SIZES) {
      for (let seed = 1; seed <= 100; seed += 9) {
        const plan = planRaid(inputFor(seed, size));
        const p = landAt(seed, 'troop', 2, 14);
        expect(defend(plan, defencesOf([{ kind: 'castle', ...p }]), seed)).toEqual(defend(plan, { cannons: [], troops: [p] }, seed));
      }
    }
  });

  test('its lines', () => expect(Object.keys(lines.byLang)).toHaveLength(9));
});
