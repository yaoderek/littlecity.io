// Ships never pass through docks or land (Derek: "boats will often glitch through docks as they come in").
// A gift ship's whole way to its berth, and its berth, and the run it backs out along, leave its hull
// (3.9 by 1.5, taken in a little at bow and stern) clear of every dock and all land, in grown harbour towns.
import { describe, expect, test } from 'vitest';
import { applyEdits, emptyWorld } from '@/world/world';
import { generateTerrain } from '@/terrain/terrain';
import { planTown } from '@/townmaker/index';
import { resolveShape } from '@/resolve/index';
import { makeChart, regionStart } from '@/empire/chart';
import { HOME } from '@/empire/api';
import type { ShapePlan } from '@/resolve/plan';
import { findBerth, hullFits, Line } from './harbour';

const fitsAll = (shape: ShapePlan, pts: { x: number; z: number; yaw: number }[]): string[] =>
  pts.filter((q) => q.x > 0 && q.z > 0 && q.x < 48 && q.z < 48 && !hullFits(shape, q.x, q.z, q.yaw, 1.95 * 0.85, 0.75 * 0.8)).map((q) => `${q.x.toFixed(1)},${q.z.toFixed(1)}`);

function check(shape: ShapePlan, where: string): void {
  const berth = findBerth(shape);
  expect(berth, where).not.toBeNull();
  const line = new Line(berth!.way);
  const poses: { x: number; z: number; yaw: number }[] = [];
  for (let s = 0; s <= line.length - 0.6; s += 0.25) poses.push(line.at(s));
  poses.push(berth!.ship);
  expect(fitsAll(shape, poses), `${where}: hull over a dock or land`).toEqual([]);
  // Its last run is straight, at the heading it lies at.
  const head = line.at(berth!.run + 0.8), end = line.at(line.length - 0.7);
  expect(Math.abs(Math.sin(head.yaw - berth!.ship.yaw)), where).toBeLessThan(0.05);
  expect(Math.abs(Math.sin(end.yaw - berth!.ship.yaw)), where).toBeLessThan(0.05);
}

describe('gift and settlers ships keep clear of docks and land', () => {
  for (const seed of [3, 5, 7, 11]) {
    test(`a grown harbour town, seed ${seed}`, () => {
      const terrain = generateTerrain(seed, 2);
      const plan = planTown(terrain, seed, { character: 'harbour' });
      const world = applyEdits(emptyWorld(seed, 2), terrain, plan.edits).world;
      check(resolveShape(world, terrain), `seed ${seed}`);
    }, 60_000);
    test(`home at its founding (the natural pier), chart ${seed}`, () => {
      const r = regionStart(makeChart(seed), HOME);
      check(resolveShape(r.world, r.terrain), `chart ${seed}`);
    }, 60_000);
  }
});
