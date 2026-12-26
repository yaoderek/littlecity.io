import { expect, test } from 'vitest';
import { planRoad } from './road-plan';

test('the fewest squares from the stall to a house, round what stands between, over the road that lies there already', () => {
  // S . # . H    a wall at x 2, open at z 2; a road already on (1,1)
  const wall = new Set(['2,-2', '2,-1', '2,0', '2,1']);
  const g = { level: () => 1, road: (x: number, z: number) => x === 1 && z === 1, may: (x: number, z: number) => !wall.has(`${x},${z}`) && !(x === 0 && z === 0) && !(x === 4 && z === 0) };
  const at = (x: number, z: number) => ({ cols: [{ x, z }], y: 1 });
  const plan = planRoad(g, [at(0, 0)], [at(4, 0), at(40, 0)])!;
  expect(plan.cols.some((c) => c.x === 1 && c.z === 1)).toBe(false);
  expect(plan.cols).toHaveLength(6);
  expect(planRoad(g, [at(0, 0)], [at(40, 0)])).toBeNull();
});
