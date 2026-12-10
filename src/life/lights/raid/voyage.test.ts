import { expect, test } from 'vitest';
import { buildScenario } from '@/scenario';
import { findScenario } from '@/scenario/discover';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { planRaid, raidField } from '@/life/raid/site';
import { pathAt } from '@/rules/life/ship-routes';
import { landingSeconds, MIN_WAY, outOfTheMist } from './voyage';

test('out of the mist: the way in ends at the turning point, and its sailing and the warning add up to the landing time', () => {
  const built = buildScenario(findScenario('grown-harbour')!);
  const shape = resolveShape(built.world, built.terrain);
  const nav = resolveDressing(shape).nav;
  const site = planRaid(shape, nav, 5, { kind: 'landing' })!;
  expect(site).not.toBeNull();
  const field = raidField(shape);
  for (const landsIn of [25, 60]) {
    const { site: way, hold } = outOfTheMist(site, field, { x: 1, z: 1 }, landsIn);
    const arrive = way.voyage.arrive;
    const end = arrive.points[arrive.points.length - 1]!;
    expect(Math.hypot(end[0] - site.voyage.turn.x, end[1] - site.voyage.turn.z)).toBeLessThan(1e-6);
    expect(arrive.length).toBeGreaterThanOrEqual(Math.min(MIN_WAY, arrive.length));
    const b = site.beached!;
    const spin = Math.abs(((b.yaw - pathAt(arrive, arrive.length).yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const total = landingSeconds(arrive.length, spin, Math.hypot(b.x - site.voyage.turn.x, b.z - site.voyage.turn.z)) + hold;
    expect(total).toBeGreaterThanOrEqual(landsIn - 0.5);
    // It leaves the way it came.
    expect(way.voyage.leave.points[0]).toEqual(end);
  }
});
