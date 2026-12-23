import { afterEach, expect, test } from 'vitest';
import { COLUMNS, columnIndex, setMapSize, withScanBox } from '@/core/grid';
import { buildScenario } from '@/scenario';
import { findScenario } from '@/scenario/discover';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { longshipHull, planRaid, raidField, voyageTo, type RaidSite } from '@/life/raid/site';
import { pathAt, pathClear, seaField } from '@/rules/life/ship-routes';
import { landingSeconds, MIN_WAY, outOfTheMist } from './voyage';
import { walksOf } from '@/resolve/walks';

test('out of the mist: the way in ends at the turning point, and its sailing and the warning add up to the landing time', () => {
  const built = buildScenario(findScenario('grown-harbour')!);
  const shape = resolveShape(built.world, built.terrain);
  const nav = walksOf(resolveDressing(shape));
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

afterEach(() => setMapSize(48));

// (Fighting 26) A sea search keeps only the box it was made in (Platform 14c); the raid read it as if it were the whole
// map, so on the Empire's wide map no longship ever found a way in and every raid was "seen off" the frame it began.
test('on a wide map, planned in a box away from its corner: a longship finds a way in, and comes from the mist where the raiders are', () => {
  setMapSize(256);
  // An island; her beach on its west side; the box round it as the raid plans it.
  const land = new Uint8Array(COLUMNS);
  for (let z = 130; z < 170; z++) for (let x = 150; x < 190; x++) land[columnIndex(x, z)] = 1;
  withScanBox(106, 106, 194, 194, () => {
    const field = seaField(land);
    const hull = longshipHull(1);
    const beached = { x: 150 - hull.bow + 0.45, z: 150.5, yaw: Math.PI / 2 };
    const turn = { ...beached, x: beached.x - 4.5 };
    const voyage = voyageTo(field, hull, turn, 0);
    expect(voyage).not.toBeNull();
    const site = { kind: 'landing', heart: turn, size: 1, hull, voyage: voyage!, beached, landings: [], boatPaths: [], boatWays: [] } as RaidSite;
    // From beyond the box, to the south-west: the way starts at the box's side nearest there.
    const { site: way, hold } = outOfTheMist(site, field, { x: 90, z: 200 }, 60);
    const start = pathAt(way.voyage.arrive, 0), end = pathAt(way.voyage.arrive, way.voyage.arrive.length);
    expect(way.voyage.arrive.length).toBeGreaterThan(20);
    expect(start.x).toBeLessThan(turn.x - 10);
    expect(start.z).toBeGreaterThan(turn.z + 10);
    expect(Math.hypot(end.x - turn.x, end.z - turn.z)).toBeLessThan(1e-6);
    expect(pathClear(field, hull, way.voyage.arrive, 0)).toBe(true);
    expect(hold).toBeGreaterThan(0);
  });
});
