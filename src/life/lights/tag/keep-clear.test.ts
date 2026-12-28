import { describe, expect, test } from 'vitest';
import { clearOf, type Box } from './keep-clear';

const box = (x: number, y: number, w = 90, h = 26): Box => ({ l: x - w / 2, r: x + w / 2, t: y - h, b: y });
const on = (a: Box, b: Box): boolean => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
const at = (b: Box, [x, y]: readonly [number, number]): Box => ({ l: b.l + x, r: b.r + x, t: b.t + y, b: b.b + y });

describe('tags at the helm', () => {
  test('wherever the ring lies round her, no tag lies on another, on a card, or off the screen', () => {
    for (const [w, h] of [[1440, 900], [1024, 640], [844, 390], [390, 844]] as const) {
      const card = { l: w - 200, r: w - 10, t: 10, b: 110 }, her = [w / 2, h / 2] as const;
      for (let dx = -300; dx <= 300; dx += 12) for (let dy = -200; dy <= 200; dy += 12) {
        const tags = [box(her[0] + dx, her[1] + dy, 110), box(her[0], her[1]), box(her[0] + 4, her[1] - 10, 200)];
        const laid = clearOf(tags, [card], w, h).map((m, i) => at(tags[i]!, m));
        laid.forEach((a, i) => {
          expect(a.l >= 0 && a.r <= w && a.t >= 0 && a.b <= h).toBe(true);
          expect(on(a, card)).toBe(false);
          for (const b of laid.slice(0, i)) expect(on(a, b)).toBe(false);
        });
      }
    }
  });
  test('apart already, they stay', () => {
    expect(clearOf([box(400, 300), box(400, 500)], [], 1440, 900)).toEqual([[0, 0], [0, 0]]);
  });
});
