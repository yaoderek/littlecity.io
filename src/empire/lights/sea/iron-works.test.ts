// (Sea 40) The iron works: a yard's sixth part, asked for and read only once the Iron City is hers.
import { expect, test } from 'vitest';
import { CELL_H, key, type CellKey } from '@/core/grid';
import { stackFeet } from '@/life/lights/ships/yard.system';
import type { Block } from '@/core/world';
import { readKeptYards, seeYards, TOP_TIER, WORKS_TIER, type KeptYard } from './yard';

const block = (kind: 'dock' | 'house', seq: number): Block => ({ kind, color: 0, rot: 0, seq }) as unknown as Block;

test('a whole yard stays at five till the Iron City is hers, then grows by a tall works beside its tall house', () => {
  const blocks = new Map<CellKey, Block>();
  // The shore: water where z < 20, land one level up from there.
  const water = (_x: number, z: number): boolean => z < 20, level = (_x: number, z: number): number => (z < 20 ? 0 : 1);
  let kept: KeptYard[] = [], seq = 1;
  for (const x of [30, 31]) for (const z of [19, 18]) blocks.set(key(x, 0, z), block('dock', seq++));
  const look = (works: boolean) => {
    const r = seeYards(kept, { blocks }, { water, level, works });
    kept = readKeptYards(JSON.parse(JSON.stringify(r.kept)));
    return r.yards[0]!;
  };
  const lay = (y: ReturnType<typeof look>): void => {
    const g = y.grow!, tall = g.part === 'works' ? 3 : g.part === 'loft' ? 2 : 1, dock = g.part === 'long' || g.part === 'quay';
    for (const c of g.cols) for (let k = 0; k < tall; k++) blocks.set(key(c.x, dock ? 0 : g.y + k, c.z), block(dock ? 'dock' : 'house', seq++));
  };
  let y = look(false);
  for (let i = 0; i < 4; i++) {
    lay(y);
    y = look(false);
  }
  expect([y.tier, y.grow]).toEqual([TOP_TIER, null]);
  y = look(true);
  expect(y.tier).toBe(TOP_TIER);
  expect(y.grow).toMatchObject({ part: 'works', y: 1 });
  expect(y.grow!.cols).toHaveLength(4);
  lay(y);
  y = look(true);
  expect([y.tier, y.grow]).toEqual([WORKS_TIER, null]);
  expect(y.pieces.some((p) => p.kind === 'works')).toBe(true);
});

test('(Home 30) twelve Houses joined to it in any shape are its iron works; its tallest columns carry the stacks', () => {
  const blocks = new Map<CellKey, Block>();
  const water = (_x: number, z: number): boolean => z < 20, level = (_x: number, z: number): number => (z < 20 ? 0 : 1);
  let kept: KeptYard[] = [], seq = 1;
  const look = () => {
    const r = seeYards(kept, { blocks }, { water, level, works: true });
    kept = readKeptYards(JSON.parse(JSON.stringify(r.kept)));
    return r.yards[0]!;
  };
  for (const x of [30, 31]) for (const z of [19, 18]) blocks.set(key(x, 0, z), block('dock', seq++));
  let y = look();
  while (y.grow!.part !== 'works') {
    const g = y.grow!, tall = g.part === 'loft' ? 2 : 1, dock = g.part === 'long' || g.part === 'quay';
    for (const c of g.cols) for (let k = 0; k < tall; k++) blocks.set(key(c.x, dock ? 0 : g.y + k, c.z), block(dock ? 'dock' : 'house', seq++));
    y = look();
  }
  expect(y.grow!.more).toBe(12);
  // A row of eight behind the small house, then two of them two storeys higher.
  const own = new Set(y.pieces.flatMap((p) => p.cols.map((c) => `${c.x},${c.z}`)));
  const row = [27, 28, 29, 30, 31, 32, 33, 34].map((x) => ({ x, z: 22 })).filter((c) => !own.has(`${c.x},${c.z}`));
  expect(row).toHaveLength(8);
  for (const c of row) blocks.set(key(c.x, 1, c.z), block('house', seq++));
  y = look();
  expect([y.tier, y.grow!.more]).toEqual([TOP_TIER, 4]);
  for (const x of [30, 31]) for (const k of [2, 3]) blocks.set(key(x, k, 22), block('house', seq++));
  y = look();
  expect([y.tier, y.grow]).toEqual([WORKS_TIER, null]);
  const feet = stackFeet(y);
  expect(feet.map((f) => [f.x, f.z]).sort()).toEqual([[30.5, 22.5], [31.5, 22.5]]);
  expect(feet[0]!.y).toBeCloseTo(3.3 * CELL_H);
});
