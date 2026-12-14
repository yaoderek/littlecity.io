// (Sea 16b) The squares marked for her pier are the nearest run by water from the wreck: never one a short line
// away across a spit she would be brought all the way round.
import { describe, expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import { closesWater, closesWaterJob, columnTops, hiddenFrom, HOME_VIEW, HULL_CLEAR, lieAt, offHull, offLie, pierRuns, runInSight, sliceOf, SLICE_MS, wayOver, whole, WRECK_CLEAR, type Job, type PierGround, type PierSea } from './pier-run';
import type { DrawnWay } from '@/empire/voyage/keepoff';
import { hullOf } from '@/empire/voyage/sailing';

/**
 * A sea map: '#' land, '.' water. The wreck lies on the sand at `W` (a land square). The open sea is all round
 * past the map's edge rows; a spit of land splits an inlet (where she lies) from the sea to its west.
 */
function ground(rows: string[], blocks: CellKey[] = []): { g: PierGround; wreck: { x: number; z: number } } {
  let wreck = { x: 0, z: 0 };
  rows.forEach((r, z) => [...r].forEach((c, x) => c === 'W' && (wreck = { x: x + 0.5, z: z + 0.5 })));
  const at = (x: number, z: number): string => rows[z]?.[x] ?? '.';
  const has = new Set(blocks);
  return {
    wreck,
    g: {
      water: (x, z) => at(x, z) === '.',
      land: (x, z) => at(x, z) === '#' || at(x, z) === 'W',
      block: (c) => has.has(c),
    },
  };
}

// The inlet (x 9..15) opens north to the sea; the spit (x 6..8) runs south from z 4; the sea west of it.
const MAP = [
  '........................',
  '........................',
  '........................',
  '........................',
  '......###...............',
  '......###...............',
  '......###...............',
  '......###.......########',
  '......###.......########',
  '......###.......########',
  '......###.......########',
  '......###.......########',
  '......###.......########',
  '......###W......########',
  '......##################',
  '......##################',
  '......##################',
];

describe('the pier squares near her (Sea 16b)', () => {
  test('the way over water goes round the spit, not across it', () => {
    const { g, wreck } = ground(MAP);
    const way = wayOver(g, wreck, 20);
    // Just across the spit, three columns west of her: by water all the way up the inlet and back down.
    expect(way(5, 13)).toBeGreaterThan(18);
    // Up the inlet beside her: a few steps.
    expect(way(10, 10)).toBeLessThan(5);
    // Land is never on the way.
    expect(way(7, 10)).toBeNull();
  });

  test('the nearest run is in her own inlet, never across the spit', () => {
    const { g, wreck } = ground(MAP);
    const runs = pierRuns(g, wreck);
    expect(runs.length).toBeGreaterThan(0);
    const head = runs[0]![2]!;
    expect(head.x).toBeGreaterThanOrEqual(9);
    // Not the spit's west side, a straight line's three columns from her.
    expect(runs[0]!.every((q) => q.x >= 9)).toBe(true);
    // Its squares keep off her hull on the sand.
    for (const q of runs[0]!) expect(Math.hypot(q.x + 0.5 - wreck.x, q.z + 0.5 - wreck.z)).toBeGreaterThanOrEqual(WRECK_CLEAR);
  });

  test('a run no water way reaches from her is never offered', () => {
    // A closed lake behind her, the sea in front.
    const rows = ['..........', '..........', '..........', '..........', '####W#####', '##########', '##.....###', '##.....###', '##.....###', '##########', '##########'];
    const { g, wreck } = ground(rows);
    const runs = pierRuns(g, wreck);
    const inLake = (q: { x: number; z: number }): boolean => q.x >= 2 && q.x <= 6 && q.z >= 6 && q.z <= 8;
    expect(runs.length).toBeGreaterThan(0);
    expect(runs.filter((r) => r.some(inLake))).toEqual([]);
    expect(wayOver(g, wreck, 12)(4, 7)).toBeNull();
  });

  test('pieces across the inlet close the way through it', () => {
    const across = Array.from({ length: 7 }, (_, i) => key(9 + i, 0, 6));
    expect(wayOver(ground(MAP).g, ground(MAP).wreck, 20)(12, 2)).toBeGreaterThan(0);
    const walled = ground(MAP, across);
    expect(wayOver(walled.g, walled.wreck, 20)(12, 2)).toBeNull();
  });
});

/**
 * Two seas joined by a channel `wide` columns across (x 10 on), rows 6 to 13; land elsewhere. A way runs north to
 * south down the channel's middle; the wreck lies on the land west of it.
 */
function strait(wide: number): { g: PierGround; sea: PierSea; wreck: { x: number; z: number } } {
  const water = (x: number, z: number): boolean => x >= 0 && x < 30 && z >= 0 && z < 20 && (z <= 5 || z >= 14 || (x >= 10 && x < 10 + wide));
  const mid = 10 + wide / 2;
  const lane: DrawnWay = { length: 15, at: (s) => ({ x: mid, z: 2.5 + s, yaw: 0 }) };
  return {
    wreck: { x: 7.5, z: 10.5 },
    g: { water, land: (x, z) => !water(x, z), block: () => false },
    sea: { solid: (x, z) => !water(Math.floor(x), Math.floor(z)), lanes: [lane] },
  };
}
const across = [10, 11, 12].map((x) => ({ x, z: 10 }));

describe('a first pier never closes water (Sea 16b)', () => {
  test('a run that leaves the channel too narrow for a cog to come round walls off the way', () => {
    // Two columns left past its head: more than a cog's beam, but no room to take her round by open water.
    expect(hullOf('cog')[1]).toBeLessThan(2);
    expect(closesWater(strait(5).sea, across)).toBe(true);
    // Three columns left: the way is laid round its head.
    expect(closesWater(strait(6).sea, across)).toBe(false);
  });

  test('less than a cog\'s beam past its head is refused, with no way near at all', () => {
    const s = strait(4);
    expect(closesWater({ solid: s.sea.solid, lanes: [] }, across)).toBe(true);
    expect(closesWater({ solid: strait(9).sea.solid, lanes: [] }, across)).toBe(false);
  });

  test('the runs offered across the narrow channel close nothing', () => {
    const s = strait(5);
    const runs = pierRuns(s.g, s.wreck, { sea: s.sea, reach: 12 });
    expect(pierRuns(s.g, s.wreck, { reach: 12 }).some((r) => r.every((q) => q.z >= 6 && q.z <= 13))).toBe(true);
    for (const r of runs) expect(closesWater(s.sea, r)).toBe(false);
    expect(runs.filter((r) => r.every((q) => q.z >= 6 && q.z <= 13))).toEqual([]);
  });

  test('no square touches her hull where her heading is known, bow or stern', () => {
    const { g, wreck } = ground(MAP);
    // Lying along the inlet's shore, her bow to the north.
    const her = { ...wreck, yaw: Math.PI };
    const runs = pierRuns(g, her);
    expect(runs.length).toBeGreaterThan(0);
    for (const r of runs) for (const q of r) expect(offHull(her, q.x, q.z)).toBeGreaterThanOrEqual(HULL_CLEAR);
  });
});

describe('the pier squares in sight (Sea 16c)', () => {
  // A shore along the south (rows 10 to 12 land), the open sea north; the wreck on the sand.
  const SHORE = [...Array.from({ length: 10 }, () => '.'.repeat(30)), '############W#################', '#'.repeat(30), '#'.repeat(30)];

  test('a point is hidden by what stands between it and the eye, never by what stands behind it', () => {
    // (Yaw 45: the eye lies toward +x, +z.)
    const wall = (x: number, z: number): number => (x === 6 && z === 6 ? 5 : 0);
    expect(hiddenFrom(HOME_VIEW, wall, { x: 5.5, y: 0.42, z: 5.5 })).toBe(true);
    expect(hiddenFrom(HOME_VIEW, wall, { x: 7.5, y: 0.42, z: 7.5 })).toBe(false);
    expect(hiddenFrom(HOME_VIEW, () => 0, { x: 5.5, y: 0.42, z: 5.5 })).toBe(false);
  });

  test('a house is as high as its cell and a roof; a Dock in the water lies low', () => {
    const height = new Uint8Array(4 * 4);
    height[1] = 1;
    const top = columnTops(4, height, [key(1, 1, 0), key(2, 0, 0)]);
    expect(top(1, 0)).toBeCloseTo(2 * 0.8 + 0.8);
    expect(top(2, 0)).toBeLessThan(0.8);
    expect(top(3, 3)).toBe(0);
  });

  test('a run in sight wins over a nearer one hidden behind a building; then the nearest', () => {
    const { g, wreck } = ground(SHORE);
    const near = pierRuns(g, wreck, { max: 1 })[0]!;
    // (Nothing in the way: the view changes nothing.)
    expect(pierRuns(g, wreck, { max: 1, view: { ...HOME_VIEW, top: () => 0 } })[0]).toEqual(near);
    // A tall house just toward the eye from the nearest run.
    const top = (x: number, z: number): number => (x >= near[0]!.x + 1 && x <= near[0]!.x + 2 && z >= 7 && z <= 10 ? 6 : 0);
    expect(runInSight(HOME_VIEW, top, near, lieAt(near, g.water, g.block))).toBe(false);
    const runs = pierRuns(g, wreck, { max: 3, view: { ...HOME_VIEW, top } });
    expect(runs[0]).not.toEqual(near);
    expect(runInSight(HOME_VIEW, top, runs[0]!, lieAt(runs[0]!, g.water, g.block))).toBe(true);
    // (The hidden one is still offered, after those in sight.)
    expect(pierRuns(g, wreck, { view: { ...HOME_VIEW, top } }).at(-1)).toBeDefined();
    // Of those in sight, the nearest by water first.
    const all = pierRuns(g, wreck, {});
    const seen = all.filter((r) => runInSight(HOME_VIEW, top, r, lieAt(r, g.water, g.block)));
    expect(runs[0]).toEqual(seen[0]);
  });

  test('her lying alongside counts: squares seen but she hidden, and the run comes after', () => {
    const { g, wreck } = ground(SHORE);
    const near = pierRuns(g, wreck, { max: 1 })[0]!;
    const lie = lieAt(near, g.water, g.block)!;
    expect(lie).not.toBeNull();
    // (She lies east of the run.) A low wall just toward the eye from her side (yaw 45: +x, +z), under the squares' sight lines.
    expect(lie.x).toBeGreaterThan(near[0]!.x + 1);
    const wx = Math.floor(lie.x) + 1, z0 = Math.floor(near[2]!.z), z1 = Math.floor(near[0]!.z);
    const top = (x: number, z: number): number => (x === wx && z >= z0 && z <= z1 ? 1.4 : 0);
    expect(runInSight(HOME_VIEW, top, near, null)).toBe(true);
    expect(runInSight(HOME_VIEW, top, near, lie)).toBe(false);
    expect(pierRuns(g, wreck, { max: 1, view: { ...HOME_VIEW, top } })[0]).not.toEqual(near);
  });

  test('(Sea 19g) how far a lane\'s end lies off her hull lying alongside: none on it, the gap past its side or its ends', () => {
    // (She lies along +z at 10,10: her hull 3.1 long, 1.25 across.)
    const lie = { x: 10, z: 10, dx: 0, dz: 1, side: 1 as const };
    expect(offLie(lie, { x: 10.3, z: 11.2 })).toBe(0);
    expect(offLie(lie, { x: 11.625, z: 10 })).toBeCloseTo(1);
    expect(offLie(lie, { x: 10, z: 10 - 1.55 - 2 })).toBeCloseTo(2);
    expect(offLie(lie, { x: 10.625 + 3, z: 11.55 + 4 })).toBeCloseTo(5);
  });
});

describe('the search in slices (Sea 19i)', () => {
  /** A job of steps that cost `ms` each on the fake clock `t`, answering 'done'. */
  const fake = (ms: number[]): { t: { now: number }; job: Job<string> } => {
    const t = { now: 0 };
    const job = (function* (): Job<string> {
      for (const m of ms) {
        t.now += m;
        yield;
      }
      return 'done';
    })();
    return { t, job };
  };
  const run = (ms: number[]): { slices: number[]; value: string } => {
    const { t, job } = fake(ms);
    const slices: number[] = [];
    for (;;) {
      const t0 = t.now;
      const r = sliceOf(job, () => t.now);
      slices.push(t.now - t0);
      if (r.done) return { slices, value: r.value };
    }
  };

  test('each slice stops before the next step would take it past SLICE_MS, a step at least', () => {
    const small = run(Array(40).fill(1));
    expect(small.value).toBe('done');
    expect(small.slices.reduce((a, b) => a + b, 0)).toBe(40);
    for (const s of small.slices) expect(s).toBeLessThanOrEqual(SLICE_MS);
    expect(small.slices.length).toBeLessThanOrEqual(14);
    // (Steps of 4 ms: one a slice. A step far longer than the one before it is not foreseen: it ends its slice.)
    expect(run([4, 4, 4]).slices).toEqual([4, 4, 4, 0]);
    expect(run([1, 1, 9, 1, 1]).slices).toEqual([11, 2]);
    expect(Math.max(...run([2, 3, 2, 3, 0.5, 0.5, 4, 1]).slices)).toBeLessThanOrEqual(SLICE_MS + 2);
  });

  test('a job run whole answers as run in slices', () => {
    expect(whole(fake([1, 2, 3]).job)).toBe('done');
    expect(run([1, 2, 3]).value).toBe('done');
  });

  test('closesWater in steps answers as closesWater', () => {
    // (Strait 5: the run lies where the way is laid round, so it is laid again with the run; strait 6 too, unwalled.)
    for (const wide of [5, 6, 9]) expect(whole(closesWaterJob(strait(wide).sea, across))).toBe(closesWater(strait(wide).sea, across));
  });
});
