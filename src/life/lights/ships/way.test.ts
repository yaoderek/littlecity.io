// (Sea 19c) Every lane gets there: a way with no room round what is built near it is searched over the whole sea;
// only a way built across from shore to shore is `walled`, and then her ship and the trader stay at their berths.
import { describe, expect, test } from 'vitest';
import { layRound } from '@/empire/voyage/keepoff';
import { hullOf, type Solid } from '@/empire/voyage/sailing';
import { depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import { SeaRoute, TraderBoat } from '../towns/trader';
import { clearMooring } from './fleet.system';
import { Ply } from './ply';
import way from './way.lines';

const SIZE = 64;
const [LONG, BEAM] = hullOf('cog');

/** Open sea SIZE a side with a wall across it at x 30 to 31, open only where `gap` says. */
const walledSea = (gap: (z: number) => boolean): Solid => (x, z) => x < 1 || z < 1 || x >= SIZE - 1 || z >= SIZE - 1 || (x >= 30 && x < 32 && !gap(Math.floor(z)));

/** The worst a cog's hull lies in the solid sailing the way (sampled every fifth of a column). */
function worst(route: SeaRoute, solid: Solid): number {
  let d = 0;
  for (let s = 0; s <= route.length; s += 0.2) {
    const a = route.at(s);
    d = Math.max(d, depthIn(solid, { x: a.x, z: a.z, heading: (((a.yaw * 180) / Math.PI + 180) % 360 + 360) % 360, long: LONG, beam: BEAM }));
  }
  return d;
}

describe('Sea 19c: every lane gets there', () => {
  test('a wall with its only gap 40 columns off the lane: the whole sea is searched and she goes round by it', () => {
    const solid = walledSea((z) => z >= 52 && z < 58);
    const lane = new SeaRoute([{ x: 10, z: 10 }, { x: 50, z: 10 }], false);
    const t0 = performance.now();
    const laid = layRound(lane, solid, LONG, BEAM, SIZE);
    const ms = performance.now() - t0;
    expect(laid).not.toBeNull();
    expect(laid!.walled).toBe(false);
    const r = new SeaRoute(laid!.points, false);
    expect(worst(r, solid)).toBeLessThanOrEqual(SOLID_TOL);
    // Through the gap, and to the far end.
    expect(Math.max(...laid!.points.map((p) => p.z))).toBeGreaterThan(50);
    expect(Math.hypot(r.at(r.length).x - 50, r.at(r.length).z - 10)).toBeLessThan(0.5);
    expect(ms).toBeLessThan(250);
  });

  test('a wall from shore to shore: the way is walled, and laid again the same while nothing changes', () => {
    const solid = walledSea(() => false);
    const lane = new SeaRoute([{ x: 10, z: 20 }, { x: 50, z: 20 }], false);
    expect(layRound(lane, solid, LONG, BEAM, SIZE)?.walled).toBe(true);
    const r = SeaRoute.round(lane, solid, LONG, BEAM);
    expect(r.walled).toBe(true);
    expect(SeaRoute.round(lane, solid, LONG, BEAM)).toBe(r);
    // Open water: never walled.
    expect(SeaRoute.round(lane, walledSea(() => true), LONG, BEAM).walled).toBe(false);
  });

  test('her ship on a walled route lies at the quay; outward bound she comes about and comes home', () => {
    const ply = new Ply(40);
    ply.state = 'idle' as Ply['state'];
    for (let i = 0; i < 300; i++) ply.step(0.1, true, false, true);
    expect([ply.state, ply.p]).toEqual(['idle', 0]);
    ply.step(0.1, true, false, false);
    expect(ply.state).toBe('out');
    for (let i = 0; i < 40; i++) ply.step(0.1, true);
    expect(ply.p).toBeGreaterThan(0);
    for (let i = 0; i < 600 && ply.state !== 'home'; i++) ply.step(0.1, true, false, true);
    expect([ply.state, ply.p]).toEqual(['home', 0]);
    for (let i = 0; i < 300; i++) ply.step(0.1, true, false, true);
    expect(ply.state).toBe('home');
  });

  test('the trader on a walled way does not cast off for a call, and comes about if she was out', () => {
    const boat = new TraderBoat(60);
    boat.step(0, { due: null, here: false, route: false });
    for (let i = 0; i < 300; i++) boat.step(0.1, { due: 5, here: false, route: true, walled: true });
    expect([boat.state, boat.p]).toEqual(['home', 0]);
    for (let i = 0; i < 30; i++) boat.step(0.1, { due: 30, here: false, route: true });
    expect(boat.state).toBe('out');
    for (let i = 0; i < 600 && boat.state !== 'home'; i++) boat.step(0.1, { due: 30, here: false, route: true, walled: true });
    expect([boat.state, boat.p]).toEqual(['home', 0]);
  });

  test("her card's line is in all nine languages", () => {
    for (const lang of ['en', 'zh', 'es', 'fr', 'pt', 'ja', 'ko', 'de', 'tr'] as const) expect((way.byLang[lang] as Record<string, string>)['way.walled']?.length ?? 0).toBeGreaterThan(10);
  });
});

describe('Sea 19c: an idle ship saved lying in a quay or a pier', () => {
  test('her mooring is moved out to open water where her whole hull lies clear; on open water it stays as it was', () => {
    // A pier from the shore (x < 2) out to x 20, rows 30 and 31; her mooring saved across it.
    const solid: Solid = (x, z) => x < 2 || z < 1 || x >= SIZE - 1 || z >= SIZE - 1 || (x < 20 && z >= 30 && z < 32);
    const saved = { x: 12, z: 30.5, yaw: Math.PI / 2 };
    const at = clearMooring(saved, 'cog', solid);
    expect(at).not.toBe(saved);
    const heading = (((at.yaw * 180) / Math.PI + 180) % 360 + 360) % 360;
    expect(depthIn(solid, { x: at.x, z: at.z, heading, long: LONG, beam: BEAM })).toBeLessThanOrEqual(SOLID_TOL);
    expect(Math.hypot(at.x - saved.x, at.z - saved.z)).toBeLessThan(6);
    const open = { x: 40, z: 40, yaw: 1 };
    expect(clearMooring(open, 'cog', solid)).toBe(open);
    // No voyage yet: where it was.
    expect(clearMooring(saved, 'cog', null)).toBe(saved);
  });
});

// (Fighting 26) Seed 7, the lane home from the town at 374,427: every look along it, half a column apart, lay clear, and
// between two of them her hull touched the shore's corner by 0.05. The Keeper sails every pose, so her cog and the
// trader's stopped there for good.
test('a lane that touches the shore only between two looks is laid round it too: her hull lies clear all along it', () => {
  const rows = [
    '........#############....', '........#################', '........#################', '.........################', '#..........##############', '##..........#############',
    '####.......#..###########', '####...........##########', '####...........########..', '####..............#####..', '######...................', '###......................',
  ];
  const solid = (x: number, z: number): boolean => rows[Math.floor(z) - 398]?.[Math.floor(x) - 338] === '#';
  const bend: [number, number][] = [
    [344.1, 402.1], [346.22, 404.22], [346.6, 404.56], [346.98, 404.88], [347.38, 405.17], [347.8, 405.45], [348.24, 405.68], [348.69, 405.9], [349.17, 406.06], [349.62, 406.25],
    [350.07, 406.47], [350.49, 406.74], [350.9, 407.02], [351.29, 407.34], [351.67, 407.67], [352.02, 408.02], [355.91, 411.91],
  ];
  const [long, beam] = hullOf('cog');
  let touched = 0;
  // (The lane begun a tenth of a column further back each time, so the looks fall everywhere along the bend.)
  for (let k = 0; k < 10; k++) {
    const lead = 6 + k / 10;
    const way = new SeaRoute([[344.1 - lead, 402.1 - lead] as const, ...bend].map(([x, z]) => ({ x, z })), false);
    const worst = (r: SeaRoute): number => {
      let d = 0;
      for (let s = 0; s <= r.length; s += 0.05) {
        const p = r.at(s);
        d = Math.max(d, depthIn(solid, { x: p.x, z: p.z, heading: (p.yaw * 180) / Math.PI, long, beam }));
      }
      return d;
    };
    if (worst(way) > SOLID_TOL) touched++;
    const laid = SeaRoute.round(way, solid, long, beam);
    expect(laid.walled).toBe(false);
    expect(worst(laid), `begun ${lead} columns back`).toBeLessThanOrEqual(SOLID_TOL);
  }
  expect(touched).toBeGreaterThan(0);
});

// (Fighting 26) Seed 7, the lane to the first town with her piers built by her berth and across it: the way round met the
// kept lane again hard by a point of the shore, and swung her hull 0.7 into it (nothing from further back fitted, so it
// was kept). Her cog and the trader's stopped there for good, both ways.
test('a way round that meets the lane again hard by a point of the shore is brought onto it further on: clear all along', () => {
  const rows = [
    '.##############............###', '.##############......##....#..', '.####.....##.........##.......', '.##..................##.......',
    '.............#.......##.......', '............##.......##.......', '.............###.....##.......', '..............##.....##...##..',
    '...............###.........###', '................##..........##', '.......#.........#...........#', '......###.....................',
    '......####....................', '.......####...................', '........####..................', '.........####.................',
    '..........##.##...............', '............###...............', '........########..............', '......##########..............',
    '......###########.............', '......###########.............', '.......###########............', '.......############...........',
    '........#############.........', '........################......', '.........#####################', '.........#####################',
    '..........####################', '...........###################', '...........###################', '............##################',
    '.............#################', '..............################', '...............###############', '................##############',
    '.................#############', '..................############', '...................###########', '.....................#########',
    '......................########', '........................######',
  ];
  const solid = (x: number, z: number): boolean => rows[Math.floor(z) - 338]?.[Math.floor(x) - 305] === '#';
  const lane: [number, number][] = [
    [337.5, 342.5], [336.375, 342.5], [335.6875, 342.5], [335.0625, 342.5], [334.375, 342.5], [333.625, 342.5], [332.875, 342.5], [332.125, 342.5],
    [331.375, 342.5], [330.625, 342.5], [329.875, 342.5], [329.125, 342.5], [328.375, 342.5], [327.625, 342.5], [326.875, 342.5], [326.125, 342.5],
    [325.375, 342.5], [324.625, 342.5], [323.875, 342.6875], [323.125, 343.0625], [322.375, 343.625], [321.625, 344.375], [320.875, 345.125], [320.125, 345.875],
    [319.375, 346.625], [318.625, 347.375], [317.875, 348.125], [317.125, 348.875], [316.375, 349.625], [315.625, 350.375], [314.875, 351.125], [314.125, 351.875],
    [313.375, 352.625], [312.625, 353.375], [311.9375, 354.125], [311.3125, 354.875], [310.75, 355.625], [310.25, 356.375], [309.875, 357.125], [309.625, 357.875],
    [309.5, 358.625], [309.5, 359.375], [309.5, 360.125], [309.5, 360.875], [309.5, 361.625], [309.5, 362.375], [309.5, 363.125], [309.5, 363.875],
    [309.5, 364.625], [309.5, 365.375], [309.5625, 366.125], [309.6875, 366.875], [309.875, 367.625], [310.125, 368.375], [310.5, 369.125], [311, 369.875],
    [311.625, 370.625], [312.375, 371.375], [313.125, 372.125], [313.875, 372.875], [314.625, 373.625], [315.375, 374.375], [316.125, 375.125], [316.875, 375.875],
    [317.625, 376.625], [318.375, 377.375], [319.125, 378.125], [319.875, 378.875], [320.625, 379.625], [321.375, 380.375], [322.125, 381.125], [322.875, 381.875],
    [323.625, 382.625], [324.375, 383.375], [325.125, 384.125], [325.875, 384.875], [326.625, 385.625], [327.375, 386.375], [328.125, 387.125], [328.875, 387.875],
    [329.625, 388.625], [330.375, 389.375], [331.125, 390.125], [331.875, 390.875], [332.625, 391.625], [333.375, 392.375], [334.0625, 393.0625], [334.6875, 393.6875],
    [335.375, 394.375], [336.5, 395.5],
  ];
  const [long, beam] = hullOf('cog');
  const laid = SeaRoute.round(new SeaRoute(lane.map(([x, z]) => ({ x, z })), false), solid, long, beam);
  expect(laid.walled).toBe(false);
  let worst = 0;
  for (let s = 0; s <= laid.length; s += 0.05) {
    const p = laid.at(s);
    worst = Math.max(worst, depthIn(solid, { x: p.x, z: p.z, heading: (p.yaw * 180) / Math.PI, long, beam }));
  }
  expect(worst).toBeLessThanOrEqual(SOLID_TOL);
});
