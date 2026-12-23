// (Lighthouses 07b) The said pills stood apart: two said in one spot never draw over each other.
import { describe, expect, test } from 'vitest';
import { APART, costOf, outline, spotFor, spotsFor, STALK, STALK_FAR, standApart, type InTheWay, type Said } from './tag-spots';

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

// (Platform 33) A spot given up as soon as it is worse than the best so far: the same spot is found, tag by tag.
describe('a pier’s tags among hulls and houses', () => {
  test('stand where costing every spot to the end puts them', () => {
    let seed = 5;
    const r = (): number => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
    /** The least of every spot, each costed whole (as `spotFor` before). */
    const whole = (sx: number, sy: number, wide: number, tall: number, way: InTheWay): number => {
      const at = (long: number, least = 0): number => Math.min(...spotsFor(wide, long).filter((s) => Math.hypot(s.lean, s.lift) > least).map((s) => costOf(sx, sy, wide, tall, s, way)));
      const near = at(STALK);
      return near >= 100 ? Math.min(near, at(STALK_FAR, STALK + 0.5)) : near;
    };
    let crowded = 0;
    for (let k = 0; k < 60; k++) {
      const hulls = Array.from({ length: Math.floor(r() * 7) }, () => {
        const x = 300 + r() * 200, y = 300 + r() * 200, w = 20 + r() * 90, h = 15 + r() * 60, lean = r() * 30;
        return outline([[x, y], [x + w, y + lean], [x + w - 8, y + h], [x + 5, y + h + lean], [x + w / 2, y - 25]]);
      });
      const boxes = Array.from({ length: Math.floor(r() * 9) }, () => {
        const x = 300 + r() * 200, y = 300 + r() * 200;
        return { x0: x, y0: y, x1: x + 10 + r() * 70, y1: y + 10 + r() * 50 };
      });
      const sx = 380 + r() * 40, sy = 390 + r() * 40, wide = 60 + r() * 90, tall = 26;
      const spot = spotFor(sx, sy, wide, tall, { hulls, boxes }, null);
      const least = whole(sx, sy, wide, tall, { hulls, boxes });
      expect(costOf(sx, sy, wide, tall, spot, { hulls, boxes })).toBe(least);
      if (least >= 100) crowded++;
    }
    expect(crowded).toBeGreaterThan(5);
  });
});
