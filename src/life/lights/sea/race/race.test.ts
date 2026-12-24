// The races round the buoys (Sea 43): the course, a race sailed to its end, what it pays, and the scene.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Boat } from '@/empire/voyage/sailing';
import { COURSE, layCourse, openBy, roundOf, type P2 } from './course';
import scene from './race.scene';
import rules from './race.rules';
import { RACE, sailTo, startRace } from './run';

beforeAll(async () => void (await loadContentRules()));
const NOW = 1_760_000_000_000;
const calm = { dirX: 1, dirZ: 0, strength: 0.6 };
const sea = (): boolean => false;
const boat = (p: P2): Boat => ({ x: p.x, z: p.z, heading: 90, speed: 0, throttle: 0 });
const empire = (raw?: Record<string, unknown>) => createEmpire(7, raw ?? null, NOW, foundRules());

/** A race sailed by two helmsmen at these paces. */
function sail(hers: number, theirs: number) {
  const course = layCourse({ x: 0, z: 0 }, openBy(sea))!, her = boat(course[0]!), rival = boat(course[0]!), run = startRace(course, rival);
  while (!run.over && run.t < 300) {
    if (run.t > 0 && hers > 0 && run.next) sailTo(her, 'sloop', hers, run.next, calm, sea, [], 0.05);
    run.step(0.05, her, (b, to, dt) => sailTo(b, 'sloop', theirs, to, calm, sea, [], dt));
  }
  return run;
}

describe('the course', () => {
  test('lies in open water by the yard, clear of the land all the way round; none where there is no room', () => {
    const land = (x: number, z: number): boolean => x < 4 || (x > 30 && x < 36 && z > -6 && z < 6);
    const c = layCourse({ x: 5, z: 0 }, openBy(land))!;
    expect(c).toHaveLength(7);
    expect(roundOf(c)).toBeGreaterThan(80);
    c.forEach((p, i) => {
      const q = c[(i + 1) % c.length]!;
      for (let k = 0; k <= 20; k++) expect(land(p.x + ((q.x - p.x) * k) / 20, p.z + ((q.z - p.z) * k) / 20)).toBe(false);
    });
    expect(Math.hypot(c[0]!.x - 5, c[0]!.z)).toBeLessThan(COURSE.far);
    expect(layCourse({ x: 5, z: 0 }, openBy((x) => x < 4 || x > 14))).toBeNull();
  });
});

describe('a race', () => {
  test('the first home wins it; the count is waited out; the Heron never cuts a buoy', () => {
    const won = sail(1, RACE.pace[0]);
    expect(won.over).toBe('won');
    expect(won.done).toBe(won.of);
    expect(won.t).toBeGreaterThan(20);
    const lost = sail(0.6, RACE.pace[2]);
    expect(lost.over).toBe('lost');
    expect(lost.rivalDone).toBe(true);
  });
  test('sailed off the course, or never sailed: called off', () => {
    const c = layCourse({ x: 0, z: 0 }, openBy(sea))!, run = startRace(c, boat(c[0]!));
    for (let i = 0; i < 80; i++) run.step(0.05, { x: c[1]!.x + RACE.lost + 5, z: c[1]!.z }, () => undefined);
    expect(run.over).toBe('off');
    expect(sail(0, 0.01).over).toBe('off');
  });
});

describe('what it pays', () => {
  test('150, 300, 600, then 40 a race; the Heron sails harder each time; kept in the save, a broken one read as none', () => {
    const e = empire(), r = contentOf(e, rules)!, at = { x: 10, z: 10 }, c = layCourse({ x: 60, z: 60 }, openBy(sea))!;
    r.lay('y', c);
    const paid: number[] = [], paces: number[] = [];
    for (const t of [90, 80, 85, 70]) {
      const had = e.gold;
      paces.push(r.pace);
      r.win(t, at);
      paid.push(Math.round(e.gold - had));
    }
    expect(paid).toEqual([...RACE.prize, RACE.again]);
    expect(paces).toEqual([...RACE.pace, RACE.pace[2]]);
    const saved = JSON.parse(JSON.stringify(e.snapshot())) as { content: Record<string, unknown> };
    expect(contentOf(empire(saved as never), rules)).toMatchObject({ yard: 'y', won: 4, best: 70, course: c });
    saved.content.race = { yard: 3, course: [{ x: 'no' }], won: -2, best: 'x' };
    expect(contentOf(empire(saved as never), rules)).toMatchObject({ yard: null, course: null, won: 0, best: null });
  });
});

test('ready=race: her sloop by the start buoy of the course off her Boatyard', { timeout: 120_000 }, () => {
  const r = readyScene(scene.from, 7, NOW, [], scene), e = empire(JSON.parse(JSON.stringify(r.boot.state.empire)));
  const c = contentOf(e, rules)!.course!, v = r.boot.state.voyage as { craft: number; ships: Record<string, P2> };
  expect(c).toHaveLength(7);
  expect(e.ships().find((s) => s.id === v.craft)?.kind).toBe('sloop');
  expect(Math.hypot(v.ships[v.craft]!.x - c[0]!.x, v.ships[v.craft]!.z - c[0]!.z)).toBeLessThan(6);
});
