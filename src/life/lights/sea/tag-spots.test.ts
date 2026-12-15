// (Lighthouses 07b) The said pills stood apart: two said in one spot never draw over each other.
import { describe, expect, test } from 'vitest';
import { APART, standApart, type Said } from './tag-spots';

const box = (p: Said, s: { dx: number; dy: number }) => ({ x0: p.x + s.dx - p.w / 2, x1: p.x + s.dx + p.w / 2, y0: p.y + s.dy - p.h, y1: p.y + s.dy });
const overlaps = (a: ReturnType<typeof box>, b: ReturnType<typeof box>): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

describe('said pills stood apart', () => {
  test('clear ones keep their places', () => {
    const pills: Said[] = [{ x: 200, y: 300, w: 160, h: 25, kept: null }, { x: 600, y: 300, w: 180, h: 25, kept: null }];
    expect(standApart(pills)).toEqual([{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }]);
  });

  test("a ship's name and a hulk's said in one spot (the fight at Wreckers' Rock): the first keeps its place, the second steps clear", () => {
    const pills: Said[] = [{ x: 890, y: 344, w: 160, h: 25, kept: null }, { x: 806, y: 342, w: 182, h: 25, kept: null }];
    const s = standApart(pills);
    expect(s[0]).toEqual({ dx: 0, dy: 0 });
    expect(overlaps(box(pills[0]!, s[0]!), box(pills[1]!, s[1]!))).toBe(false);
    expect(-s[1]!.dy).toBeLessThanOrEqual(APART.up);
    expect(Math.abs(s[1]!.dx)).toBeLessThanOrEqual(APART.side);
  });

  test('three in one spot stand in a stack, none over another; a kept step stays while it is clear', () => {
    const pills: Said[] = [0, 1, 2].map(() => ({ x: 500, y: 400, w: 150, h: 25, kept: null }));
    const s = standApart(pills);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(overlaps(box(pills[i]!, s[i]!), box(pills[j]!, s[j]!))).toBe(false);
    // Moved a little with the view: the same steps.
    const moved = pills.map((p, i) => ({ ...p, x: p.x + 3, y: p.y - 2, kept: s[i]! }));
    expect(standApart(moved)).toEqual(s);
  });
});
