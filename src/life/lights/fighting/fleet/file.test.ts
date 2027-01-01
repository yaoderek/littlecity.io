// Her fleet in narrow water (Fighting 57): in the walled city's canals it lay at the wall, a hundred columns behind her.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize, SIZE_X } from '@/core/grid';
import { tellHer } from '@/empire/lights/fighting/foes';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { onChart } from '../last-battle/city';
import { lastSea } from '../last-battle/last-battle.sea';
import { asideOf, FILE, Trail } from './file';

const was = SIZE_X;
beforeAll(() => setMapSize(1024));
afterAll(() => setMapSize(was));

test('through a hole in the wall and along the canal they come after her, and one in her way as she turns back lets her by', () => {
  const s = lastSea(['ironclad', 'galleon', 'frigate', 'ironclad'], [34, 20], [34, 33]);
  s.hole(34, 33);
  const way = [[34, 33], [44, 38], [42, 48], [60, 52]].map(([x, z]) => onChart({ x: x!, z: z! }));
  let i = 0, back = false;
  // (She is sailed along it as on a rail: what her ships do is what is asked here.)
  s.by((dt) => {
    const to = way[i]!, d = Math.hypot(to.x - s.boat.x, to.z - s.boat.z);
    if (d < 1) return void (i = back ? Math.max(0, i - 1) : Math.min(way.length - 1, i + 1));
    s.boat.heading = headingOf(to.x - s.boat.x, to.z - s.boat.z);
    const [dx, dz] = directionOf(s.boat.heading);
    [s.boat.x, s.boat.z] = [s.boat.x + dx * 2 * dt, s.boat.z + dz * 2 * dt];
  });
  tellHer(s.c, { x: s.boat.x, z: s.boat.z, heading: s.boat.heading, craft: s.craft });
  s.run(45);
  const mates = () => s.fl.ships().filter((q) => q.following), far = () => mates().map((q) => Math.round(Math.hypot(q.x - s.boat.x, q.z - s.boat.z)));
  expect(mates()).toHaveLength(3);
  expect(Math.max(...far()), far().join()).toBeLessThan(55);
  for (const q of mates()) expect(s.fl.yields(`ship:${q.ship}`)).toBe(true);
  back = true;
  i = Math.max(0, i - 1);
  s.run(50);
  expect(Math.hypot(s.boat.x - way[0]!.x, s.boat.z - way[0]!.z)).toBeLessThan(3);
  expect(Math.max(...far()), far().join()).toBeLessThan(55);
}, 30_000);

test('the trail is the last time she came by, and a ship ahead of her goes aside on its own side', () => {
  const t = new Trail();
  for (let z = 0; z <= 20; z++) t.add({ x: 0, z });
  for (let z = 20; z >= 10; z--) t.add({ x: 3, z });
  expect(t.at(t.by({ x: 1.5, z: 15 })).x).toBe(3);
  expect(t.by({ x: 0, z: 3 })).toBe(3);
  expect(t.by({ x: 40, z: 3 })).toBe(-1);
  const her = { x: 0, z: 0, heading: 0, long: 11, beam: 3 }, box = { x: 1, z: -8, heading: 0, long: 6, beam: 2 };
  expect(asideOf(her, 2, box)![0]![0]).toBeGreaterThan(0.9);
  expect(asideOf(her, 2, { ...box, x: -1 })![0]![0]).toBeLessThan(-0.9);
  expect(asideOf(her, 2, { ...box, z: -8 - 2 * FILE.before - 4 })).toBeNull();
});
