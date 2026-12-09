// The cannons in a raid (design 6.6, 7), with the app's own wiring and no renderer: in Free build
// they do nothing; in Empire the guns in reach of the longship are crewed, swing round, fire every
// CANNON.reload seconds, and their hits hurt the ship. Waits on the raid's state, not the clock.

import { describe, expect, test } from 'vitest';
import { columnIndex, key, SIZE_X, SIZE_Z } from '@/core/grid';
import { fakeEmpire } from './testing/fake';
import { attachEmpire } from '@/empire/stage';
import { buildScenario } from '@/scenario';
import { findScenario } from '@/scenario/discover';
import { flatTerrain, TownBuilder } from '@/scenario';
import { resolveShape } from '@/resolve/index';
import { CANNON } from '@/style/cannon';
import { applyEdit, canApply } from '@/world/world';
import { createTurmoil } from '../../../tests/helpers/turmoil';
import { raidsOf } from '../raid/raids';
import { cannonsOf } from './cannon-guns';
import { aimedLanding, clearShot, crewShot, gunsOf, headingTo, offHull } from './cannon-fire';

describe('the sums', () => {
  const t = flatTerrain(4);
  const b = new TownBuilder({ version: 1, seed: 4, nextSeq: 1, blocks: new Map(), floors: new Map(), edges: new Map() }, t);
  b.put('cannon', 20, 20).house(23, 20, { floors: 1 });
  const shape = resolveShape(b.world, t);
  const gun = gunsOf(shape)[0]!;

  test('a house in the way blocks the shot; open ground does not', () => {
    expect(clearShot(shape, gun, 30.5, 20.5)).toBe(false);
    expect(clearShot(shape, gun, 20.5, 30.5)).toBe(true);
    expect(clearShot(shape, gun, 10.5, 20.5)).toBe(true);
  });

  test('about 35% of a crewed gun’s shots hit, the same for the same seed', () => {
    let hits = 0;
    for (let n = 0; n < 2000; n++) if (crewShot(9, gun, n).hit) hits++;
    expect(hits / 2000).toBeGreaterThan(CANNON.hit - 0.04);
    expect(hits / 2000).toBeLessThan(CANNON.hit + 0.04);
    expect(crewShot(9, gun, 5)).toEqual(crewShot(9, gun, 5));
  });

  test('the player’s ball goes further the higher the gun is laid (up to 45°), and comes down where it was aimed', () => {
    const h = headingTo(gun, gun.x, gun.z + 10); // south
    const near = aimedLanding(gun, h, 0.1), far = aimedLanding(gun, h, 0.5);
    expect(far.z - gun.z).toBeGreaterThan(near.z - gun.z);
    expect(Math.abs(near.x - gun.x)).toBeLessThan(1e-6);
    const ship = { x: near.x, z: near.z, yaw: Math.PI / 2, hull: { bow: 1.5, stern: -1.5, halfBeam: 0.4 } };
    expect(offHull(ship, near.x, near.z)).toBeLessThan(0);
    expect(offHull(ship, far.x, far.z)).toBeGreaterThan(0);
  });
});

/** The harbour town with a gun every few squares along its shore. */
function armedHarbour() {
  const built = buildScenario(findScenario('grown-harbour')!);
  let world = built.world;
  const h = built.terrain.height;
  let guns = 0;
  for (let z = 1; z < SIZE_Z - 1; z += 3) {
    for (let x = 1; x < SIZE_X - 1; x += 3) {
      if (h[columnIndex(x, z)] === 0) continue;
      const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => h[columnIndex(x + dx!, z + dz!)] === 0);
      if (!shore) continue;
      const e = { type: 'placeBlock' as const, cell: key(x, h[columnIndex(x, z)]!, z), kind: 'cannon' as const, color: 0, from: null };
      if (!canApply(world, built.terrain, e).ok) continue;
      world = applyEdit(world, built.terrain, e);
      guns++;
    }
  }
  return { world, terrain: built.terrain, guns };
}

test(
  'Free build: no battery, nothing fired. Empire: the guns in reach are crewed and fire every 6 s, and hits hurt the longship',
  () => {
    const start = armedHarbour();
    expect(start.guns).toBeGreaterThan(6);
    const t = createTurmoil({ world: start.world, terrain: start.terrain });
    t.run(3);
    const raids = raidsOf(t.stage);
    expect(raids.summon({ at: null, kind: 'landing' })).toBeNull();
    t.run(10);
    expect(cannonsOf(t.stage)).toBeNull();

    // Empire: the battery picks the town up at once.
    // (The town's stand-in empire: every empire system finds what it asks for; no raid of its own is due.)
    attachEmpire(t.stage, fakeEmpire());
    t.run(0.2);
    const battery = cannonsOf(t.stage)!;
    expect(battery).not.toBeNull();
    let hits = 0, landed = 0;
    battery.onLand = (hit) => {
      landed++;
      if (hit) hits++;
    };
    const raid = raids.current!;
    const fired = (): number => [...battery.guns.values()].reduce((n, g) => n + g.shots, 0);
    for (let s = 0; s < 150 && (fired() < 6 || hits < 1) && !raid.ended; s++) t.run(1);
    expect(fired()).toBeGreaterThanOrEqual(6);
    expect(landed).toBeGreaterThan(0);
    // Every gun that fired waited its reload between shots: no gun fired more than once in 6 s.
    for (const g of battery.guns.values()) expect(g.shots).toBeLessThanOrEqual(Math.ceil(t.t / CANNON.reload) + 1);
    // Somebody went to a gun.
    const crewed = [...battery.guns.values()].filter((g) => g.crew !== null).length;
    expect(crewed + [...battery.guns.values()].filter((g) => g.manned).length).toBeGreaterThan(0);
    expect(hits).toBeGreaterThan(0);
    expect(raid.ship!.hurt).toBeGreaterThan(0);

    // Taken off: everything put away.
    attachEmpire(t.stage, null);
    t.run(0.5);
    expect(cannonsOf(t.stage)).toBeNull();
  },
  300_000,
);
