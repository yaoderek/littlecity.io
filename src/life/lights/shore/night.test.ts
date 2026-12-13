// Home 05's first night: the Empire's own night in the grade, the pool of firelight's reach and strength, and
// the lantern after the third spar.
import { afterEach, describe, expect, test } from 'vitest';
import type { TimeSignal } from '@/life/api';
import { empireNightOn, gradeAt, useEmpireNight } from '@/render/grade';
import { POOL_R, POOL_STEP, poolReach, poolStrength, sparsBurnt } from './firepool.system';
import { LANTERN_OUT, lanternPlace, lanternWanted } from './lantern.system';

afterEach(() => useEmpireNight(false));

const NIGHT: TimeSignal = { phase: 0.8, part: 'night', isDay: false, isDusk: false, isNight: true, isDawn: false, light: 0, seconds: 0 };
const night = (spars: number, glow = 1) => ({ chapter: 1, night: 0.4, spars, glow }) as unknown as Parameters<typeof poolReach>[0];

describe('the Empire’s night', () => {
  test('Free build’s night is as it was until an Empire turns its own on, and again after', () => {
    expect(empireNightOn()).toBe(false);
    const free = JSON.stringify(gradeAt(NIGHT));
    useEmpireNight(true);
    const empire = JSON.stringify(gradeAt(NIGHT));
    expect(empire).not.toBe(free);
    useEmpireNight(false);
    expect(JSON.stringify(gradeAt(NIGHT))).toBe(free);
  });
});

describe('the pool of firelight', () => {
  test('eight columns wide for a fire just lit, wider by each spar, drawn in over embers', () => {
    expect(sparsBurnt(night(5))).toBe(0);
    expect(poolReach(night(5)) * 2).toBe(POOL_R * 2);
    expect(POOL_R * 2).toBe(8);
    expect(poolReach(night(4))).toBeCloseTo(POOL_R + POOL_STEP);
    expect(poolReach(night(2))).toBeGreaterThan(poolReach(night(3)));
    expect(poolReach(night(4, 0.2))).toBeLessThan(poolReach(night(4, 1)));
  });
  test('nothing by day, full in the dark', () => {
    expect(poolStrength(night(5), 0)).toBe(0);
    expect(poolStrength(night(5), 1)).toBeCloseTo(1);
    expect(poolStrength(night(5, 0.2), 1)).toBeLessThan(1);
  });
});

describe('the lantern', () => {
  test('shows once three spars are burnt in the first night, never before or after it', () => {
    expect(lanternWanted(night(3))).toBe(false);
    expect(lanternWanted(night(2))).toBe(true);
    expect(lanternWanted(night(0))).toBe(true);
    expect(lanternWanted({ chapter: 2, night: 0.4, spars: 0 } as unknown as Parameters<typeof lanternWanted>[0])).toBe(false);
  });
  test('rides on open water out through the cove; no open water, no lantern', () => {
    const fire = { x: 50, z: 50 }, cove = { x: 50, z: 56 };
    // Land up to z = 58, sea beyond.
    const at = lanternPlace(fire, cove, (_x, z) => z < 58)!;
    expect(at.z).toBeGreaterThan(60);
    expect(Math.hypot(at.x - fire.x, at.z - fire.z)).toBeCloseTo(LANTERN_OUT);
    expect(lanternPlace(fire, cove, () => true)).toBeNull();
  });
});
