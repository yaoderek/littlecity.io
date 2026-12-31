// Two places on one spot share an id: the chart lays one name and goes on (a player's frame stopped there, 2026-12-31).
import { expect, test } from 'vitest';
import { layChartNames } from './chart';

test('two names with one id, one of them hard against the rim, stop nothing', () => {
  const box = (x: number, y: number) => ({ x, y, w: 10, h: 10 });
  const names = [
    { id: 'place@1,2', name: 'A', box: box(175, 95), rank: 2 },
    { id: 'place@1,2', name: 'A long name', box: box(95, 95), rank: 1 },
  ];
  const wall = [box(107, 95), box(20, 95)];
  for (const marks of [[], wall])
    for (const given of [names, [...names].reverse()]) {
      const laid = layChartNames(given, marks, 200, (n) => n.length * 7);
      expect(laid.map((l) => l.name)).toEqual(['A long name']);
      expect(laid[0]!.at.w).toBe(77);
    }
});
