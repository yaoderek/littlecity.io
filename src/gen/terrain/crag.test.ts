// (World 19) Steep rock as square blocks (./crag.ts): the same near and far and from chunk to chunk, near its land's
// levels, hers where she builds or digs, drawn again when she does; none on a Free island.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { chunkAt, columnIndex, key, setMapSize, SIZE_X, type CellKey, type Chunk } from '@/core/grid';
import { rand } from '@/core/rand';
import { MAT, type Terrain, type World } from '@/core/world';
import { farLandHash } from '@/render/stream';
import type { ShapePlan } from '@/resolve/plan';
import { steepBox, steepRock } from '@/terrain/steep';
import { Crag, standsIn, standsOn, taken } from './crag';
import { terrainRowsHash } from './terrain.gen';

const was = SIZE_X, N = 512;
let t: Terrain;
/** A rough mountain round (72, 72) over four by four chunks: rock above, green below, the sea round it. */
function mountain(): Terrain {
  const height = new Uint8Array(N * N), material = new Uint8Array(N * N);
  for (let z = 40; z < 104; z++) for (let x = 40; x < 104; x++) {
    const d = Math.hypot(x - 72, (z - 72) * 1.3);
    const h = Math.max(0, Math.min(20, Math.round((28 - d) * 0.8 + rand(3, x >> 2, z >> 2) * 3)));
    height[columnIndex(x, z)] = h;
    material[columnIndex(x, z)] = h === 0 ? MAT.water : h < 5 && x < 72 ? MAT.grass : MAT.rock;
  }
  return { seed: 5, height, material };
}
const town = (blocks: CellKey[] = [], dug: [number, number][] = []): World =>
  ({ blocks: new Map(blocks.map((k) => [k, {}])), floors: new Map(), edges: new Map(), ...(dug.length ? { terrainEdits: new Map(dug) } : {}) }) as unknown as World;
const plan = (world: World, terrain = t): ShapePlan => ({ world, terrain }) as unknown as ShapePlan;
const chunks = (): Chunk[] => [2, 3, 4, 5, 6].flatMap((cz) => [2, 3, 4, 5, 6].map((cx) => chunkAt(cx, cz)));
beforeAll(() => {
  setMapSize(N);
  t = mountain();
});
afterAll(() => setMapSize(was));

/** The level every column of rock in a box is drawn at, by column, as the box has it. */
function drawn(world: World, x0: number, z0: number, x1: number, z1: number, stands = standsIn(t, world)): Map<number, number> {
  const c = Crag.of(t, x0, z0, x1, z1, stands), out = new Map<number, number>();
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (c?.is(x, z)) out.set(columnIndex(x, z), c.levelOf(x, z));
  return out;
}
const AT = [72, 60], DUG = [66, 70];
const built = (): World => town([key(AT[0]!, t.height[columnIndex(AT[0]!, AT[1]!)]!, AT[1]!)], [[columnIndex(DUG[0]!, DUG[1]!), 9]]);

describe('steep rock', () => {
  test('is the same whichever box draws it: strips near, chunks far, and one chunk beside another', () => {
    for (const w of [town(), built()]) {
      const whole = drawn(w, 32, 32, 111, 111);
      expect(whole.size).toBeGreaterThan(500);
      const strips = new Map<number, number>(), far = new Map<number, number>();
      for (const c of chunks()) {
        for (let z = c.z0; z <= c.z1; z += 4) for (const [k, v] of drawn(w, c.x0, z, c.x1, z + 3)) strips.set(k, v);
        for (const [k, v] of drawn(w, c.x0, c.z0, c.x1, c.z1, standsOn(taken(t, w, c)))) far.set(k, v);
      }
      const sorted = (m: Map<number, number>): [number, number][] => [...m].sort((a, b) => a[0] - b[0]);
      expect(sorted(strips)).toEqual(sorted(whole));
      expect(sorted(far)).toEqual(sorted(whole));
    }
  });

  test('lies within two levels of the land everywhere, and at its own level where she built or dug', () => {
    const w = drawn(built(), 32, 32, 111, 111);
    for (const [k, level] of w) expect(Math.abs(level - t.height[k]!)).toBeLessThanOrEqual(2);
    for (const [x, z] of [AT, DUG]) {
      const floor = t.height[columnIndex(x!, z!)]!;
      expect(w.get(columnIndex(x!, z!))).toBe(floor);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const k = columnIndex(x! + dx, z! + dz);
        expect(w.get(k) ?? 0).toBeLessThanOrEqual(Math.max(floor, t.height[k]!));
      }
    }
  });

  test('is drawn again when she builds on it, and when a level changes beyond the chunk’s border', () => {
    const c = chunkAt(4, 3), plain = town();
    expect(terrainRowsHash(c, plan(built()), c.z0, c.z1)).not.toBe(terrainRowsHash(c, plan(plain), c.z0, c.z1));
    expect([...taken(t, built(), c)]).toContain(columnIndex(AT[0]!, AT[1]!));
    const d = chunkAt(4, 4), n = { ...t, height: t.height.slice() };
    n.height[columnIndex(d.x1 + 6, d.z0 + 4)]! += 1;
    expect(farLandHash(d, n)).not.toBe(farLandHash(d, t));
  });

  test('is found for a box as for each column', () => {
    const box = steepBox(t, 30, 30, 90, 90)!;
    for (let z = 0; z < 90; z++) for (let x = 0; x < 90; x++) if ((box[x + z * 90] === 1) !== steepRock(t, 30 + x, 30 + z)) expect([x, z]).toBe('the same');
  });

  test('is never on a Free island', () => {
    setMapSize(was);
    expect(Crag.of(t, 0, 0, 15, 15, () => false)).toBeNull();
    setMapSize(N);
  });
});
