// What an eye asks for of the wonders far off (Platform 38).
import { expect, it } from 'vitest';
import { WONDER_BOXES, WONDER_SIGHT, wondersNear, wondersWanted } from './mist';

it('a wonder’s own shape is asked for before it can be seen, and it is told how much of it is out of the haze', () => {
  const i = 0, [x0, z0, x1, z1] = WONDER_BOXES[i]!, z = (z0 + z1) / 2;
  const at = (off: number): { listed: number; share: number[]; asked: boolean } => {
    const boxes: number[][] = [], share: number[] = [];
    wondersNear(x1 + off, z, Array.from({ length: 20 }, (_, n) => ({ set: (...b: number[]) => void (boxes[n] = b) })), { of: () => 0.5, out: share });
    const n = boxes.findIndex((b) => b[0] === x0 && b[1] === z0);
    return { listed: n, share: n < 0 ? [] : [share[n]!], asked: (wondersWanted(x1 + off, z) & (1 << i)) !== 0 };
  };
  expect(at(WONDER_SIGHT.reach - 10)).toMatchObject({ share: [0.5], asked: true });
  expect(at(WONDER_SIGHT.reach + 20)).toMatchObject({ listed: -1, asked: true });
  expect(at(WONDER_SIGHT.reach + 100)).toMatchObject({ listed: -1, asked: false });
});
