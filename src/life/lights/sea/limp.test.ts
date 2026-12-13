// A crippled ship limps (Sea, order 10): sailing reads her craft's share of its pace, the duel's `craftPace`
// as the shell hands it to the boat at the helm; "No gun" is a third of her pace under any helm.

import { beforeAll, describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { CRAFT } from '@/empire/lights/sea/tuning';
import { HELM, stepBoat, type Boat } from '@/empire/voyage/sailing';
import duel, { DUEL } from '@/life/lights/fighting/duel/duel.rules';

const open = (): boolean => false;
const calm = { dirX: 0, dirZ: -1, strength: 0 };

/** W held for `seconds` on open water in a calm: her speed at the end, and how far she ran. */
function run(pace: number | undefined, seconds: number, top?: number): { speed: number; far: number } {
  const b: Boat = { x: 0, z: 0, heading: 0, speed: 0, throttle: 1 };
  if (pace !== undefined) b.pace = pace;
  for (let i = 0; i < seconds * 60; i++) stepBoat(b, 0, calm, open, 1 / 60, top === undefined ? {} : { top });
  return { speed: b.speed, far: Math.hypot(b.x, b.z) };
}

describe('a crippled ship limps', () => {
  beforeAll(async () => void (await loadContentRules()));

  it('with no pace said she sails as she always did; with a third, a third of her pace', () => {
    const whole = run(undefined, 30), one = run(1, 30), third = run(1 / 3, 30);
    expect(one).toEqual(whole);
    expect(whole.speed).toBeGreaterThan(HELM.top * 0.9);
    expect(third.speed / whole.speed).toBeCloseTo(1 / 3, 2);
    expect(third.far).toBeLessThan(whole.far * 0.4);
    expect(third.far).toBeGreaterThan(whole.far * 0.25);
  });

  it('under any helm: a shipyard ship’s own top speed is cut to a third too', () => {
    for (const kind of ['cog', 'dinghy'] as const) {
      const top = CRAFT[kind].top;
      const whole = run(undefined, 30, top), third = run(1 / 3, 30, top);
      expect(third.speed / whole.speed, kind).toBeCloseTo(1 / 3, 2);
    }
  });

  it('the pace is the duel’s: four hits on her hull, "No gun", and her craft’s share is a third', () => {
    const e = createEmpire(7, undefined, 1_700_000_000_000);
    const d = contentOf(e, duel)!;
    const first = { kind: 'first', ship: null } as const;
    expect(d.craftPace(first)).toBe(1);
    d.wounded(first, 4);
    expect(d.hull(first).crippled).toBe(true);
    expect(d.craftPace(first)).toBe(DUEL.pace);
    expect(DUEL.pace).toBeCloseTo(1 / 3, 9);
    const whole = run(1, 30), limping = run(d.craftPace(first), 30);
    expect(limping.speed / whole.speed).toBeCloseTo(1 / 3, 2);
  });
});
