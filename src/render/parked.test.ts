import { describe, expect, it } from 'vitest';
import type { MeshData } from '@/gen/mesh';
import { CardPool } from './card-pool';
import { sidesOf } from './cull';
import { LEAST, Parked } from './parked';

const N = LEAST;
const mesh = (): MeshData => ({ position: new Float32Array(N * 3), normal: new Float32Array(N * 3), color: new Uint8Array(N * 3), pattern: new Uint8Array(N), inkId: new Uint16Array(N), edge: new Float32Array(N), sway: new Float32Array(N) }) as MeshData;
/** A view of the hundred columns either side of the middle, and a slot table whose slot 1 stands at x (null: hidden). */
const sides = sidesOf([0.01, 0, 0, 0, 0, 0.01, 0, 0, 0, 0, 0.01, 0, 0, 0, 0, 1]);
const table = (x: number | null): Float32Array => {
  const t = new Float32Array(32);
  if (x !== null) t.set([1, 0, 0, x, 0, 1, 0, 0, 0, 0, 1, 0], 16);
  return t;
};

describe('a phone keeps what nobody sees off the card', () => {
  it('brings it back in the frame it can be seen, and lets it go once it has long been out of sight', () => {
    const pool = new CardPool(true), off = new Parked(pool), at = (x: number | null, frames = 1): boolean => {
      for (let i = 0; i < frames; i++) off.frame(sides, table(x));
      return pool.entries.has('a');
    };
    off.put('a', 0, pool.pack(mesh()), 1);
    expect(at(null)).toBe(false);
    expect(at(900)).toBe(false);
    expect(at(0)).toBe(true);
    // (Out of sight for a moment only: it stays.)
    expect(at(900, 60)).toBe(true);
    expect(at(900, 600)).toBe(false);
    expect(at(0)).toBe(true);
    // (Taken away while off the card, it never comes back.)
    expect(at(null, 600)).toBe(false);
    off.remove('a');
    expect(at(0)).toBe(false);
  });
  it('gives back the room a crowded moment took, once nothing has wanted it for a while', () => {
    const pool = new CardPool(true), off = new Parked(pool);
    for (let i = 0; i < 400; i++) pool.putPacked(`c${i}`, 0, pool.pack(mesh()), 0);
    for (let i = 1; i < 400; i++) pool.remove(`c${i}`);
    const room = pool.capacity;
    off.frame(sides, table(null));
    expect(pool.capacity).toBe(room);
    for (let i = 0; i < 600; i++) off.frame(sides, table(null));
    expect(pool.capacity).toBeLessThan(room / 2);
  });
});
