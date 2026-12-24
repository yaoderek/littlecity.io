// (World 17b) Steep rock as one slanted sheet (./crag.ts): near its levels, closed, the same near and far and from chunk to
// chunk, ground again where she builds or digs; none on a Free island.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { CELL_H, chunkAt, columnIndex, key, SEA_Y, setMapSize, SIZE_X, type CellKey, type Chunk } from '@/core/grid';
import { rand } from '@/core/rand';
import { MAT, type Terrain, type World } from '@/core/world';
import { PATTERN, type MeshData } from '@/gen/mesh';
import { farLandHash, farTerrain } from '@/render/stream';
import type { ShapePlan } from '@/resolve/plan';
import { steepRock } from '@/terrain/steep';
import { standsOn, taken } from './crag';
import { terrainRows, terrainRowsHash } from './terrain.gen';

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
/** The rock's triangles of a mesh, each as its three corners. */
function rockOf(m: MeshData): string[] {
  const out: string[] = [], P = m.position;
  for (let v = 0; v < m.pattern.length; v += 3) if (m.pattern[v] === PATTERN.crag) out.push([0, 1, 2].map((i) => [0, 1, 2].map((c) => P[(v + i) * 3 + c]!.toFixed(4)).join(',')).join(' '));
  return out;
}
const near = (w: World): string[] => chunks().flatMap((c) => rockOf(terrainRows(c, plan(w), c.z0, c.z1, 'all')));
const far = (w: World): string[] => chunks().flatMap((c) => rockOf(farTerrain(c, t, standsOn(taken(t, w, c)))));

beforeAll(() => {
  setMapSize(N);
  t = mountain();
});
afterAll(() => setMapSize(was));

/** Sides of the sheet that belong to one triangle alone and are not on the rim, where it meets ground at that ground's level or under it. */
function holes(tris: string[]): string[] {
  const count = new Map<string, number>();
  for (const s of tris) {
    const c = s.split(' ');
    for (let i = 0; i < 3; i++) {
      const k = [c[i]!, c[(i + 1) % 3]!].sort().join(' ');
      count.set(k, (count.get(k) ?? 0) + 1);
    }
  }
  const out: string[] = [];
  for (const [k, n] of count) {
    if (n !== 1) continue;
    // A side on its own is all right only over ground, no higher than it (or upright, the end of a corner's wall).
    const [a, b] = k.split(' ').map((p) => p.split(',').map(Number)) as [number[], number[]];
    if (a[0] === b[0] && a[2] === b[2]) continue;
    const y = (x: number, z: number): number => {
      let top = -Infinity;
      for (const [dx, dz] of [[0.1, 0.1], [-0.1, 0.1], [0.1, -0.1], [-0.1, -0.1]] as const) {
        const X = Math.floor(x + dx), Z = Math.floor(z + dz);
        top = Math.max(top, (t.height[columnIndex(X, Z)]! || 0) * CELL_H || SEA_Y);
      }
      return top;
    };
    if (a[1]! > y(a[0]!, a[2]!) + 1e-3 || b[1]! > y(b[0]!, b[2]!) + 1e-3) out.push(k);
  }
  return out;
}

describe('steep rock', () => {
  test('is the same sheet near and far, and closed from chunk to chunk', () => {
    const w = town(), a = near(w);
    expect(a.length).toBeGreaterThan(1500);
    expect(a.slice().sort()).toEqual(far(w).sort());
    expect(new Set(a).size).toBe(a.length);
    expect(holes(a)).toEqual([]);
  });

  test('lies within a level and a half of its columns’ own', () => {
    let worst = 0;
    for (const s of near(town())) for (const p of s.split(' ')) {
      const [x, y, z] = p.split(',').map(Number) as [number, number, number];
      let lo = 99, hi = 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const h = t.height[columnIndex(Math.floor(x) + dx, Math.floor(z) + dz)]!;
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      }
      worst = Math.max(worst, y / CELL_H - hi, lo - y / CELL_H);
    }
    expect(worst).toBeLessThan(1.5);
  });

  test('a column she builds on or digs is ground again, near and far, with no hole at the join; the hashes tell', () => {
    // Steep columns well inside the rock.
    const at = [[72, 60], [66, 70], [80, 75]] as const;
    for (const [x, z] of at) expect(steepRock(t, x, z)).toBe(true);
    const built = town([key(72, t.height[columnIndex(72, 60)]!, 60)], [[columnIndex(66, 70), 9]]), plain = town();
    const a = near(built);
    expect(a.slice().sort()).toEqual(far(built).sort());
    expect(a.length).not.toBe(near(plain).length);
    expect(holes(a)).toEqual([]);
    const c = chunkAt(4, 3);
    expect(terrainRowsHash(c, plan(built), c.z0, c.z1)).not.toBe(terrainRowsHash(c, plan(plain), c.z0, c.z1));
    expect([...taken(t, built, c)]).toContain(columnIndex(72, 60));
    // The ground's own top is drawn there: a level face over the whole column.
    const m = terrainRows(c, plan(built), c.z0, c.z1, 'all'), y = t.height[columnIndex(72, 60)]! * CELL_H;
    let area = 0;
    for (let v = 0; v < m.pattern.length; v += 3) {
      const P = m.position, q = [0, 1, 2].map((i) => [P[(v + i) * 3]!, P[(v + i) * 3 + 1]!, P[(v + i) * 3 + 2]!]);
      if (q.every((p) => Math.abs(p[1]! - y) < 1e-4 && p[0]! > 71.8 && p[0]! < 73.2 && p[2]! > 59.8 && p[2]! < 61.2)) area += Math.abs((q[1]![0]! - q[0]![0]!) * (q[2]![2]! - q[0]![2]!) - (q[2]![0]! - q[0]![0]!) * (q[1]![2]! - q[0]![2]!)) / 2;
    }
    expect(area).toBeGreaterThan(0.75);
  });

  test('a level changed beyond the chunk’s border draws its rock again', () => {
    const c = chunkAt(4, 4), n = { ...t, height: t.height.slice() };
    n.height[columnIndex(c.x1 + 6, c.z0 + 4)]! += 1;
    expect(farLandHash(c, n)).not.toBe(farLandHash(c, t));
  });

  test('costs less than the steps did', () => {
    const w = town(), c = chunkAt(4, 4), withRock = terrainRows(c, plan(w), c.z0, c.z1).position.length;
    setMapSize(was);
    expect(steepRock(t, 10, 10)).toBe(false);
    setMapSize(N);
    const all = [...t.material].map((m) => (m === MAT.rock ? MAT.grass : m)), grass = { ...t, material: Uint8Array.from(all) };
    expect(withRock).toBeLessThan(terrainRows(c, plan(w, grass), c.z0, c.z1).position.length / 2);
  });
});
