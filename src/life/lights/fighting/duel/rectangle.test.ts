// (Sea 18) One rectangle and one test of it for every craft: the duel's is sailing.ts's, and every foe and prize
// says its own drawn length and beam.
import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { hullGap as sailingGap, overlapOf } from '@/empire/voyage/sailing';
import { LONGSHIP_SPEC } from '@/parts/raid/longship';
import { boxOfFoe, hullGap } from './duel.rules';
import { HULK_BEAM, HULK_LONG } from '../foes/hulk/hulk.rules';
import { LONGSHIP_BEAM, LONGSHIP_LONG } from '../foes/longship/longship.rules';
import { SLOOP_BEAM, SLOOP_LONG } from '../foes/sloop/sloop.rules';

/** The sea draws the raiders' longship (and the hulk, a burnt one) at this size (the battle's `LONG_SIZE`). */
const LONG_SIZE = 0.72;

describe('every craft keeps off every other: the one rectangle', () => {
  test("the duel's water between two hulls is sailing.ts's, and below 0 it is overlapOf's depth", () => {
    expect(hullGap).toBe(sailingGap);
    for (let i = 0; i < 400; i++) {
      const box = (k: string) => ({
        x: rand(7, 'x', k, i) * 8,
        z: rand(7, 'z', k, i) * 8,
        heading: rand(7, 'h', k, i) * 360,
        long: 0.5 + rand(7, 'l', k, i) * 6,
        beam: 0.3 + rand(7, 'b', k, i) * 1.5,
      });
      const a = box('a'), b = box('b');
      const g = hullGap(a, b), o = overlapOf(a, b);
      if (o > 0) expect(g).toBeCloseTo(-o, 12);
      else expect(g).toBeGreaterThanOrEqual(0);
    }
  });

  test('longships and hulks say the length and beam they are drawn at; a prize keeps its hull', () => {
    expect(LONGSHIP_LONG).toBeCloseTo(LONGSHIP_SPEC.length * LONG_SIZE, 9);
    expect(LONGSHIP_BEAM).toBeCloseTo(LONGSHIP_SPEC.beam * LONG_SIZE, 9);
    expect([HULK_LONG, HULK_BEAM]).toEqual([LONGSHIP_LONG, LONGSHIP_BEAM]);
    const b = boxOfFoe({ x: 1, z: 2, heading: 30, r: 0.9, long: SLOOP_LONG, beam: SLOOP_BEAM });
    expect([b.long, b.beam]).toEqual([SLOOP_LONG, SLOOP_BEAM]);
  });
});
