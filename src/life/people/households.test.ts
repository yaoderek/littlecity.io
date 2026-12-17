// (Platform 27) The crowd with `households` (Empire): it walks only the people the rules say live in each home, a
// newcomer is first seen at their own door, and one no longer wanted goes home and in, never off into the sea.

import { describe, expect, test } from 'vitest';
import peopleTown from '../../../scenarios/people/people-town.scenario';
import { createCrowd } from './crowd';
import { clock, scenarioTown } from './testing';

describe('the crowd walks the households it is given', () => {
  const town = scenarioTown(peopleTown);
  const residents = town.dressing.actors.filter((a) => a.type === 'resident' && a.variant !== 'indoors');
  const homes = [...new Set(residents.map((a) => a.home!))];

  test('nobody but those living in each home', () => {
    const c = clock(town.world.seed, 'day');
    const lived = new Map<number, number>([[homes[0]!, 1], [homes[1]!, 2]]);
    const crowd = createCrowd({ households: () => lived });
    crowd.sync(town.shape, town.dressing, c.time);
    const byHome = new Map<number, number>();
    for (const p of crowd.people) if (!p.shutIn) byHome.set(p.home, (byHome.get(p.home) ?? 0) + 1);
    expect(byHome.get(homes[0]!)).toBe(1);
    expect(byHome.get(homes[1]!)).toBe(Math.min(2, residents.filter((a) => a.home === homes[1]).length));
    expect([...byHome.keys()].every((h) => lived.has(h))).toBe(true);
    // Free (no households): every resident the plan gives, as before.
    const free = createCrowd();
    free.sync(town.shape, town.dressing, c.time);
    expect(free.people.filter((p) => !p.shutIn).length).toBe(residents.length);
  });

  test('a newcomer is first seen at their door; one no longer wanted walks home and in, and is gone', () => {
    const c = clock(town.world.seed, 'day');
    let lived = new Map<number, number>(homes.slice(0, 6).map((h) => [h, 1]));
    const crowd = createCrowd({ households: () => lived });
    crowd.sync(town.shape, town.dressing, c.time);
    for (let i = 0; i < 30 * 20; i++) crowd.step(c.tick(1 / 30), c.time);
    // Settlers moved into the next home.
    const next = homes[6]!;
    lived = new Map([...lived, [next, 1]]);
    crowd.recount(c.time);
    const fresh = crowd.people.find((p) => p.home === next)!;
    expect(fresh).toBeDefined();
    expect(fresh.mode).toBe('home');
    expect(fresh.visible).toBe(false);
    // The first home's people no longer live there (the view moved on): out of doors, they head for their own door.
    const out = crowd.people.filter((p) => p.mode !== 'home' && p.mode !== 'gone' && p.home !== next);
    expect(out.length).toBeGreaterThan(0);
    const gone = new Set(out.map((p) => p.home));
    lived = new Map([...lived].filter(([h]) => !gone.has(h)));
    crowd.recount(c.time);
    let leftAtSea = 0;
    for (let i = 0; i < 30 * 180; i++) {
      crowd.step(c.tick(1 / 30), c.time);
      for (const p of crowd.people) if (gone.has(p.home) && p.goal?.kind === 'leave' && !p.goal.door) leftAtSea++;
    }
    expect(leftAtSea).toBe(0);
    expect(crowd.people.filter((p) => gone.has(p.home) && p.mode !== 'gone').map((p) => p.mode)).toEqual([]);
    // And the newcomer has come out of their door by now, or is still in: never seen arriving from the shore.
    expect(crowd.people.find((p) => p.home === next)).toBeDefined();
  });
});
