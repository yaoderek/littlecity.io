// Where the trader lies at the player's shore (the coordinator's Stage 3 pass): beside the head of a pier of the
// player's she can reach along its side, else on the landing beach by the fire.
import { describe, expect, test } from 'vitest';
import { CELL_H } from '@/core/grid';
import { hash } from '@/core/rand';
import { TRADER_CLEAR } from '@/world/big/towns';
import { landingFor, openSea } from './landing';

const size = 64;
/** Land west of x = 20 (the player's landing, the fire at 10, 32), open sea east of it. */
function shore(): Uint8Array {
  const h = new Uint8Array(size * size);
  for (let z = 4; z < 60; z++) for (let x = 0; x < 20; x++) h[x + z * size] = 1;
  return h;
}
const plan = { size, seaway: [{ x: 50, z: 32 }], landing: { land: 0, x: 10, z: 32, fire: { x: 10, z: 32 }, cove: { x: 20, z: 32 }, stream: [], finds: [] } };
const lit = (x: number, z: number): boolean => Math.hypot(x - 10, z - 32) <= 18;

describe('where she lies at the player’s shore', () => {
  test('no pier: on the beach by the fire, her plank on the lit sand', () => {
    const l = landingFor(plan, shore(), new Set(), lit)!;
    expect(l.pier).toBe(false);
    expect(l.shore.x).toBeCloseTo(19.5);
    expect(l.shore.y).toBe(CELL_H);
    expect(l.water % size).toBe(20);
  });

  test('a pier of the player’s: beside its head, her plank on its deck', () => {
    const docks = new Set<number>();
    for (let x = 20; x <= 24; x++) docks.add(x + 32 * size);
    const l = landingFor(plan, shore(), docks, lit, docks)!;
    expect(l.pier).toBe(true);
    expect(l.shore).toEqual({ x: 24.5, y: CELL_H, z: 32.5 });
    expect([24 + 31 * size, 24 + 33 * size]).toContain(l.water);
  });

  test('a pier in the dark (not lit) is not hers to use', () => {
    const docks = new Set<number>([40 + 10 * size, 41 + 10 * size]);
    expect(landingFor(plan, shore(), docks, lit, docks)!.pier).toBe(false);
  });
});

describe('the open sea she may reach', () => {
  test('is every column beside another of it, a row at a time or one by one', () => {
    for (let k = 0; k < 60; k++) {
      const h = new Uint8Array(size * size), atSea = new Set<number>(), from = 33 + 31 * size;
      // Islands, and piers and breakwaters all over the water, right to the chart's edges.
      for (let i = 0; i < 5; i++) h[hash(k, 'x', i) % (size * size)] = 1;
      for (let i = 0; i < 40; i++) {
        const x = hash(k, 'wx', i) % size, z = hash(k, 'wz', i) % size, n = hash(k, 'wn', i) % 24, along = i % 2 === 0;
        for (let d = 0; d < n; d++) if (along ? x + d < size : z + d < size) atSea.add(along ? x + d + z * size : x + (z + d) * size);
      }
      const { dl, reach } = openSea(h, size, from, atSea);
      const want = new Uint8Array(size * size), q = [from];
      want[from] = 1;
      for (let i = 0; i < q.length; i++) {
        const x = q[i]! % size, z = Math.floor(q[i]! / size);
        for (const [mx, mz] of [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]] as const) {
          const m = mx + mz * size;
          if (mx < 0 || mz < 0 || mx >= size || mz >= size || want[m] || h[m] !== 0 || dl[m]! < TRADER_CLEAR || atSea.has(m)) continue;
          want[m] = 1;
          q.push(m);
        }
      }
      expect(reach).toEqual(want);
    }
  });
});
