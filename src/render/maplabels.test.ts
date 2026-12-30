// Names on the map stay on their side of their marks as she zooms (Derek, 2026-12-30).
import { expect, test } from 'vitest';
import { besideMark, placeSteady, RETURNS, type Box, type LabelAsk, type Sides } from './maplabels';

const screen = { w: 1400, h: 800 };
const SPOTS = Array.from({ length: 40 }, (_v, i) => ({ id: `n${i}`, x: ((i * 397) % 1000) / 1000 - 0.5, y: ((i * 251) % 1000) / 1000 - 0.5, rank: i % 3 }));
const at = (zoom: number): { asks: LabelAsk[]; marks: Box[] } => {
  const marks = SPOTS.map((s) => ({ x: 700 + s.x * 1300 * zoom - 5, y: 400 + s.y * 740 * zoom - 5, w: 10, h: 10 }));
  return { marks, asks: SPOTS.map((s, i) => ({ id: s.id, rank: s.rank, at: besideMark(marks[i]!, 70, 16) })) };
};

test('zooming out and in, no name jumps to another side of its mark while it can be seen', () => {
  const sides: Sides = new Map(), last = new Map<string, { k: number; now: number }>();
  let now = 0, laid = 0, most = 0;
  for (let i = 0; i <= 400; i++, now += 16) {
    const zoom = 0.65 + 0.35 * Math.cos((i / 200) * Math.PI), { asks, marks } = at(zoom);
    const got = placeSteady(asks, marks, screen, sides, now);
    for (const [id, k] of got) {
      const was = last.get(id);
      if (was && now - was.now < RETURNS) expect(k, id).toBe(was.k);
      last.set(id, { k, now });
    }
    laid = got.size;
    most = Math.max(most, laid);
  }
  // And with room again they are nearly all back.
  expect(laid).toBeGreaterThanOrEqual(most - 3);
});
