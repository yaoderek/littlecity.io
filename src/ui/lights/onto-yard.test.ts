// (Home 30) A Dock or a House in hand, clicked on the shipyard, is built onto it.
import { expect, test } from 'vitest';
import { key, NO_CELL, type CellKey } from '@/core/grid';
import type { Yard } from '@/empire/lights-api';
import { onGround, ontoYard } from './onto-yard';

// The sea where z < 20. A slip of four Docks at 30–31, a small house behind it, its long run asked for next.
const level = (z: number): number => (z < 20 ? 0 : 1);
const two = (x: number, z: number) => [{ x, z }, { x: x + 1, z }, { x, z: z + 1 }, { x: x + 1, z: z + 1 }];
const yard: Pick<Yard, 'pieces' | 'grow'> = {
  pieces: [
    { kind: 'slip', cols: two(30, 18), y: 0, dx: 0, dz: -1, n: 2, x: 30, z: 19 },
    { kind: 'shed', cols: two(30, 20), y: 1, dx: 0, dz: 0, n: 2, x: 30, z: 20 },
  ],
  grow: { part: 'long', cols: [14, 15, 16, 17].flatMap((z) => [{ x: 30, z }, { x: 31, z }]), y: 0, more: 8, onto: [] },
};
const full = new Set<CellKey>([...two(30, 18).map((c) => key(c.x, 0, c.z)), ...two(30, 20).map((c) => key(c.x, 1, c.z))]);
const lay = (piece: 'dock' | 'house', more: readonly CellKey[] = []) => (x: number, z: number) => {
  const c = onGround(piece, x, z, level(z));
  return c === null || full.has(c) || more.includes(c) ? null : c;
};
const down = (x: number, z: number) => [[x, 50, z], [0, -1, 0]] as const;

test('a Dock on the slip’s deck goes to the nearest water beside it; the pale square a little before another', () => {
  const [o, d] = down(31.9, 19.5);
  expect(ontoYard([yard], 'dock', o, d, key(31, 1, 19), lay('dock'))).toBe(key(32, 0, 19));
  const [p, e] = down(31.5, 18.3);
  expect(ontoYard([yard], 'dock', p, e, key(31, 1, 18), lay('dock'))).toBe(key(31, 0, 17));
});

test('a Dock on the small house goes to the water; a House on the Docks goes to the land', () => {
  const [o, d] = down(31.9, 20.2);
  expect(ontoYard([yard], 'dock', o, d, key(31, 2, 20), lay('dock'))).toBe(key(32, 0, 19));
  const [p, e] = down(30.1, 19.5);
  expect(ontoYard([yard], 'house', p, e, key(30, 1, 19), lay('house'))).toBe(key(29, 1, 20));
});

test('what is pointed at does already: a House on a roof or against a wall, a Dock at a Dock’s side; off the yard nothing is moved', () => {
  const [o, d] = down(30.5, 20.5);
  expect(ontoYard([yard], 'house', o, d, key(30, 2, 20), lay('house'))).toBeNull();
  expect(ontoYard([yard], 'house', o, d, key(29, 1, 20), lay('house'))).toBeNull();
  expect(ontoYard([yard], 'dock', ...down(30.5, 18.5), key(29, 0, 18), lay('dock'))).toBeNull();
  expect(ontoYard([yard], 'dock', ...down(40.5, 10.5), key(40, 0, 10), lay('dock'))).toBeNull();
});

test('never straight out past the long run, her ships’ way to the sea; nowhere left: nothing', () => {
  const long = { pieces: [{ ...yard.pieces![0]!, cols: [14, 15, 16, 17, 18, 19].flatMap((z) => [{ x: 30, z }, { x: 31, z }]), n: 6 }], grow: null };
  const c = ontoYard([long], 'dock', ...down(30.9, 14.1), NO_CELL, (x, z) => (x >= 30 && x <= 31 && z >= 14 ? null : onGround('dock', x, z, level(z))));
  expect(c).not.toBeNull();
  expect([key(30, 0, 13), key(31, 0, 13)]).not.toContain(c);
  expect(ontoYard([long], 'dock', ...down(30.9, 14.1), NO_CELL, () => null)).toBeNull();
});
