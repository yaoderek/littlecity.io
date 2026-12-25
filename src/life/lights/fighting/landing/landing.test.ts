// Where a shot will land (Fighting 35): a ball's circle is up for the last LANDING.shown seconds of its flight, at the
// very point the rules bring it down, clear at her own ship and fainter at another of hers; and there is time to sail
// out from under it.
import { beforeAll, describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import sloop from '../foes/sloop/sloop.rules';
import gun from '@/life/lights/sea/acts/gun.rules';
import { CRAFT } from '@/empire/lights/sea/tuning';
import duel, { DUEL, type DuelBall } from '../duel/duel.rules';
import { circleOf, goneOf, LANDING } from './landing';

beforeAll(async () => {
  await loadContentRules();
}, 60_000);

describe('the circle where a shot will land', () => {
  test('up for the last LANDING.shown seconds, filling to the moment it lands, and then gone', () => {
    expect(goneOf(LANDING.shown + 0.01)).toBeNull();
    expect(goneOf(LANDING.shown)).toBe(0);
    expect(goneOf(LANDING.shown / 2)).toBeCloseTo(0.5, 9);
    expect(goneOf(0.001)!).toBeGreaterThan(0.99);
    expect(goneOf(0)).toBeNull();
  });

  test('a cog under way sails out from under one: further than the circle and the hit in the time it is up', () => {
    expect(CRAFT.cog.pace * LANDING.shown).toBeGreaterThan(LANDING.one + DUEL.hit);
  });

  test('it lies where the ball comes down, for every ball a foe fires', () => {
    const content = [duel, gun, sloop];
    const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, gold: 400, content: { gun: { fitted: true } } }, 0, content);
    e.setFire(20, 20);
    e.setWater((x, z) => x >= 0 && z >= 0 && x < 400 && z < 400);
    const d = contentOf(e, duel)!, g = contentOf(e, gun)!;
    contentOf(e, sloop)!.lay('w', 208.5, 200.5, 0, { x: 204.5, z: 200.5, r: 60 });
    const seen = new Set<DuelBall>();
    for (let i = 0; i <= 400; i++) {
      g.her({ x: 200.5, z: 200.5, heading: 0, craft: { kind: 'first', ship: null } });
      e.tick(i * 100, i / 10);
      for (const b of d.balls) seen.add(b);
    }
    const down = [...seen].filter((b) => b.lands <= 39);
    expect(down.length).toBeGreaterThan(1);
    for (const b of down) {
      const c = circleOf(b, 0.3, 'first')!;
      expect([c.x, c.z]).toEqual([b.x, b.z]);
      expect(b.lands - b.fired).toBeGreaterThanOrEqual(LANDING.shown);
    }
    for (const f of d.falls) expect([...seen].some((b) => b.x === f.x && b.z === f.z)).toBe(true);
  });
});
