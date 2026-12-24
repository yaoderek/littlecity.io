// (Sea 40) The iron works: a yard's sixth part, asked for and read only once the Iron City is hers.
import { expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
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
