import { describe, expect, it } from 'vitest';
import { Drawn, STEP } from './drawn';

const wiped = (d: Drawn): number[][] => {
  const got: number[][] = [];
  d.wipe({ clearRect: (...r: number[]) => void got.push(r) } as unknown as CanvasRenderingContext2D);
  return got;
};

describe('(Platform 33) a drawing over the picture, drawn again only when it would come out another', () => {
  it('is the same while nothing moved by a step, and another as soon as one thing did', () => {
    const d = new Drawn();
    const at = (...v: number[]): boolean => {
      d.begin();
      for (const x of v) d.of(x, STEP);
      return d.same();
    };
    expect(at(100, 40, -3)).toBe(false);
    expect(at(100, 40, -3)).toBe(true);
    expect(at(100.04, 40, -3.04)).toBe(true);
    expect(at(100.3, 40, -3)).toBe(false);
    expect(at(40, 100.3, -3)).toBe(false);
    expect(at(40, 100.3)).toBe(false);
    expect(at()).toBe(false);
    expect(at()).toBe(true);
    d.forget();
    expect(at()).toBe(false);
  });

  it('no two of many near drawings are taken for one another', () => {
    const d = new Drawn(), seen = new Set<unknown>();
    for (let x = 0; x < 60; x++) for (let y = 0; y < 60; y++) for (const a of [0, 1, 7]) {
      d.begin().of(x).of(y).of(a);
      seen.add((d as unknown as { now: number }).now);
    }
    expect(seen.size).toBe(60 * 60 * 3);
  });

  it('wipes what was drawn on, once', () => {
    const d = new Drawn();
    expect(wiped(d)).toEqual([]);
    d.covers(10.5, 20, 30, 40.2);
    d.covers(5, 25, 12, 30);
    expect(wiped(d)).toEqual([[4, 19, 27, 23]]);
    expect(wiped(d)).toEqual([]);
  });
});
