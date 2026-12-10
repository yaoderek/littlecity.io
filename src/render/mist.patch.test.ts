// The mist's field made again only round what changed (Towns, Stage 3: a house placed on a 256 world) is the
// field made whole, to the last step of a byte.
import { describe, expect, test } from 'vitest';
import { mistField, mistFieldPatch } from './mist';

const size = 128;
function disc(bytes: Uint8Array, x: number, z: number, r: number, v: number): void {
  for (let zz = 0; zz < size; zz++) for (let xx = 0; xx < size; xx++) if (Math.hypot(xx - x, zz - z) <= r) bytes[zz * size + xx] = Math.max(bytes[zz * size + xx]!, v);
}

describe('the mist field patched', () => {
  test.each([
    ['a house lighting more land', 40, 40, 5],
    ['a light at the map’s edge', 2, 60, 6],
    ['far from the rest', 100, 100, 4],
  ] as const)('%s', (_what, x, z, r) => {
    const before = new Uint8Array(size * size);
    disc(before, 40, 40, 14, 1);
    disc(before, 40, 40, 10, 2);
    const after = before.slice();
    disc(after, x, z, r + 6, 1);
    disc(after, x, z, r, 2);
    const whole = mistField(size, after);
    const patched = mistFieldPatch(size, after, before, mistField(size, before));
    let worst = 0;
    for (let i = 0; i < whole.length; i++) worst = Math.max(worst, Math.abs(whole[i]! - patched[i]!));
    expect(worst).toBeLessThanOrEqual(1);
  });

  test('nothing changed: the same field, a copy', () => {
    const b = new Uint8Array(size * size);
    disc(b, 30, 30, 8, 2);
    const f = mistField(size, b);
    const p = mistFieldPatch(size, b, b.slice(), f);
    expect(p).not.toBe(f);
    expect(Buffer.from(p).equals(Buffer.from(f))).toBe(true);
  });
});
