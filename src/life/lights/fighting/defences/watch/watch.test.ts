// The watch: a Tower within 12 columns of the beach rings the bell 20 s sooner (80 s before the keel), and the
// first ball of every Cannon in reach of that beach hits; a Tower further off does nothing.

import { describe, expect, test } from 'vitest';
import { defend } from '@/empire/lights/fighting/defence';
import { planRaid } from '@/empire/lights/fighting/raid-plan';
import { RAID } from '@/empire/lights/tuning';
import { defencesOf } from '../index';
import { FROM, installs, raidOn } from '../testing';
import lines from './watch.lines';
import watch from './watch.rules';

const TOWN = [{ id: 'h', kind: 'house', x: 6, z: -5, squares: 4 }, { id: 'm', kind: 'mill', x: 9, z: 4, squares: 6 }];

describe('the watch', () => {
  test('found by file name and installed through createEmpire', () => installs(watch));

  test('a Tower 12 columns from the beach: the first keel touches 80 s after the bell, not 60', () => {
    const plan = planRaid(raidOn(4, TOWN));
    expect(plan.lands).toBe(RAID.unwarnedLead);
    const d = defend(plan, defencesOf([{ kind: 'tower', x: 12, z: 0 }], { from: FROM }), 4);
    expect(d.plan.lands).toBe(RAID.unwarnedLead + 20);
    expect(Math.min(...d.plan.ships.map((s) => s.touches))).toBe(80);
  });

  test('a Tower 13 columns off does nothing', () => {
    const plan = planRaid(raidOn(4, TOWN));
    expect(defend(plan, defencesOf([{ kind: 'tower', x: 13, z: 0 }], { from: FROM }), 4)).toEqual(defend(plan, { cannons: [], from: FROM }, 4));
  });

  test('the first ball of every Cannon in reach of that beach is a hit (50 seeds)', () => {
    let fired = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const plan = planRaid(raidOn(seed, TOWN, 8, 2));
      const d = defend(plan, defencesOf([{ kind: 'tower', x: 4, z: 3 }, { kind: 'cannon', x: 3, z: -2 }, { kind: 'cannon', x: 5, z: 6 }], { from: FROM }), seed);
      for (const k of [0, 1]) {
        const first = d.shots.find((s) => s.cannon === k && s.by === 'self');
        if (first) expect(first.hit).toBe(true);
        if (first) fired++;
      }
    }
    expect(fired).toBeGreaterThan(80);
  });

  test('its lines', () => expect(Object.keys(lines.byLang)).toHaveLength(9));
});
