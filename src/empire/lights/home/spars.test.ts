// The wreck's spars (Home 02): the rules lay them within 12 steps by the walk of the fire, on real worlds.
import '@/life/lights/towns/grow';
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { createEmpire } from '../../lights-api';
import { nodeNear, walkOut } from './hands';
import { HANDS } from './tuning';

afterAll(() => setMapSize(48));

test.each([7, 11, 23, 916267277])('seed %i: five spars lie within 12 steps of the fire by the walk, apart', (seed) => {
  const g = generateEmpireWorld(seed);
  const shape = resolveShape(g.world, g.terrain);
  const dressing = resolveDressing(shape);
  const fire = g.plan.landing.fire;
  const e = createEmpire(seed, null, 0);
  e.setFire(fire.x, fire.z);
  e.see(g.world, shape, dressing, null);
  const spars = e.sparsAt();
  expect(spars.length).toBe(HANDS.spars);
  const nav = dressing.nav;
  const near = walkOut(nav, [nodeNear(nav, fire.x, fire.z)!], HANDS.sparReach);
  for (const s of spars) {
    const n = nav.nodeAt.get(s.at);
    expect(n).toBeDefined();
    expect(near.get(n!)!.steps).toBeLessThanOrEqual(12);
  }
  expect(new Set(spars.map((s) => s.at)).size).toBe(spars.length);
  // The same world lays them in the same places.
  const again = createEmpire(seed, null, 0);
  again.setFire(fire.x, fire.z);
  again.see(g.world, shape, dressing, null);
  expect(again.sparsAt()).toEqual(spars);
}, 120_000);
