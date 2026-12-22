// What stands beside a light (./slot.ts): a drawing speaks for its number alone, and is told each change once.
import { afterEach, describe, expect, test } from 'vitest';
import type { LifeStage } from '@/life/api';
import { drawingOf, drawLighthouse, tell, type LighthouseSeen } from './slot';

const stage = {} as LifeStage;
const seen = (n: number, over: Partial<LighthouseSeen> = {}): LighthouseSeen => ({ n, id: n === 1 ? 'beacon' : `beacon-${n}`, state: 'contested', foot: { x: n * 10 + 0.5, y: 1, z: 7.5 }, front: 0.5, ...over });

let offs: (() => void)[] = [];
afterEach(() => {
  for (const off of offs) off();
  offs = [];
});

describe("a lighthouse's own drawing", () => {
  test('is told its own light, once for each change of its state or side, and when it goes out of sight', () => {
    const mine: (LighthouseSeen | null)[] = [];
    offs.push(drawLighthouse({ n: 2, dark: true, show: (s) => void mine.push(s) }));
    expect(drawingOf(2)?.dark).toBe(true);
    expect(drawingOf(1)).toBeNull();
    const told = new Map<number, string>();
    tell(told, 1, seen(1), stage);
    tell(told, 2, seen(2), stage);
    tell(told, 2, seen(2), stage);
    tell(told, 2, seen(2, { front: 0.9 }), stage);
    tell(told, 2, seen(2, { state: 'lit', front: 0.9 }), stage);
    tell(told, 2, null, stage);
    tell(told, 2, null, stage);
    expect(mine.map((s) => (s ? [s.n, s.state, s.front] : null))).toEqual([[2, 'contested', 0.5], [2, 'contested', 0.9], [2, 'lit', 0.9], null]);
  });

  test('two drawings for one number throw; given back, the number is free again', () => {
    const off = drawLighthouse({ n: 2, show: () => {} });
    offs.push(off);
    expect(() => drawLighthouse({ n: 2, show: () => {} })).toThrow(/number 2 is already drawn/);
    off();
    expect(drawingOf(2)).toBeNull();
    offs.push(drawLighthouse({ n: 2, show: () => {} }));
  });
});
