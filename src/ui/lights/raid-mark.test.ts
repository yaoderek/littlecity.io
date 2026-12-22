import { expect, test } from 'vitest';
import { clearOf } from './raid-mark';

test('the raid marker stands clear of the cards at the edge, on the way to the middle', () => {
  expect(clearOf({ x: 1406, y: 450 }, 1440, 900, [])).toEqual({ x: 1406, y: 450 });
  const missions = { left: 1167, top: 155, right: 1430, bottom: 305 };
  const p = clearOf({ x: 1406, y: 230 }, 1440, 900, [missions]);
  const covers = p.x + 22 > missions.left && p.x - 22 < missions.right && p.y + 22 > missions.top && p.y - 22 < missions.bottom;
  expect(covers).toBe(false);
});
