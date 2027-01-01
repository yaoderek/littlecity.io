// The level sea and lawn laid in large pieces (./sheets.ts): the same ground at every point as cut small, and no seams.
import { beforeAll, afterAll, describe, expect, test } from 'vitest';
import { chunkAt, columnIndex, key, SEA_Y, setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { rand } from '@/core/rand';
import { MAT, type Terrain } from '@/core/world';
import type { ShapePlan } from '@/resolve/plan';
import { MAT_RIVER } from '@/terrain/terrain2';
import { PATTERN, type MeshData } from '../mesh';
import { rects, SHORE_REACH } from './sheets';
import { terrainRows, terrainRowsHash } from './terrain.gen';

const was = SIZE_X;
beforeAll(() => setMapSize(96));
afterAll(() => setMapSize(was));

/** Islands with straight coasts, corners, coves, sand, rock and a river, and open sea. */
function islands(seed: number): Terrain {
  const t: Terrain = { seed, height: new Uint8Array(SIZE_X * SIZE_Z), material: new Uint8Array(SIZE_X * SIZE_Z).fill(MAT.water) };
  const lay = (x0: number, z0: number, x1: number, z1: number, h: number, m: number): void => {
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      t.height[columnIndex(x, z)] = h;
      t.material[columnIndex(x, z)] = m;
    }
  };
  lay(10, 10, 34, 30, 1, MAT.sand);
  lay(12, 12, 32, 28, 1, MAT.grass);
  lay(16, 14, 26, 24, 3, MAT.grass);
  lay(20, 16, 24, 20, 4, MAT.rock);
  lay(36, 40, 60, 62, 2, MAT.grass);
  for (let k = 0; k < 26; k++) lay(34 + k, 50, 35 + k, 52, 0, MAT_RIVER);
  for (let k = 0; k < 30; k++) {
    const x = 36 + Math.floor(rand(seed, 'x', k) * 24), z = 40 + Math.floor(rand(seed, 'z', k) * 22);
    if (t.height[columnIndex(x, z)]! > 0) lay(x, z, x + 1, z + 1, k % 3, k % 3 ? MAT.grass : MAT.water);
  }
  return t;
}
const planOf = (t: Terrain): ShapePlan => ({ terrain: t, world: { blocks: new Set(), floors: new Set() } }) as unknown as ShapePlan;

interface Top {
  y: number;
  pattern: number;
  ink: number;
  edge: number;
  color: string;
}
/** Triangles that face up, in squares of a column. */
function upward(m: MeshData): Map<number, number[]> {
  const by = new Map<number, number[]>(), p = m.position;
  for (let v = 0; v < p.length / 3; v += 3) {
    const o = v * 3, cross = (p[o + 5]! - p[o + 2]!) * (p[o + 6]! - p[o]!) - (p[o + 3]! - p[o]!) * (p[o + 8]! - p[o + 2]!);
    if (cross <= 0) continue;
    const xs = [p[o]!, p[o + 3]!, p[o + 6]!], zs = [p[o + 2]!, p[o + 5]!, p[o + 8]!];
    for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      const k = x + z * 4096;
      if (!by.has(k)) by.set(k, []);
      by.get(k)!.push(v);
    }
  }
  return by;
}
/** What lies uppermost at a point; `within`: how far inside a triangle a point must be to be on it (columns, about). */
function topAt(m: MeshData, by: Map<number, number[]>, x: number, z: number, within = 0): Top | null {
  const p = m.position;
  let best: Top | null = null;
  for (const v of by.get(Math.floor(x) + Math.floor(z) * 4096) ?? []) {
    const o = v * 3, ax = p[o]!, az = p[o + 2]!, bx = p[o + 3]!, bz = p[o + 5]!, cx = p[o + 6]!, cz = p[o + 8]!;
    const area = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const u = ((z - az) * (cx - ax) - (x - ax) * (cz - az)) / area, w = ((bz - az) * (x - ax) - (bx - ax) * (z - az)) / area, t = 1 - u - w;
    if (Math.min(u, w, t) < within) continue;
    const y = p[o + 1]! * t + p[o + 4]! * u + p[o + 7]! * w;
    if (best && y <= best.y + 1e-6) continue;
    best = { y, pattern: m.pattern[v]!, ink: m.inkId[v]!, edge: m.edge[v]! * t + m.edge[v + 1]! * u + m.edge[v + 2]! * w, color: `${m.color[o]},${m.color[o + 1]},${m.color[o + 2]}` };
  }
  return best;
}
/** Every chunk of the map, whole. */
const chunks = (): ReturnType<typeof chunkAt>[] => Array.from({ length: (SIZE_X / 16) * (SIZE_Z / 16) }, (_, i) => chunkAt(i % (SIZE_X / 16), Math.floor(i / (SIZE_X / 16))));

describe('the level ground in large pieces', () => {
  test('is the same ground at every point: height, kind, colour, ink, and the distance from the shore wherever a mark reads it', () => {
    const plan = planOf(islands(5));
    let looked = 0, before = 0, after = 0;
    for (const c of chunks()) {
      const small = terrainRows(c, plan, c.z0, c.z1), large = terrainRows(c, plan, c.z0, c.z1, 'all');
      before += small.position.length / 9;
      after += large.position.length / 9;
      const a = upward(small), b = upward(large);
      for (let k = 0; k < 1500; k++) {
        const x = c.x0 + 0.02 + 15.96 * rand(9, 'x', c.cx, c.cz, k), z = c.z0 + 0.02 + 15.96 * rand(9, 'z', c.cx, c.cz, k);
        const s = topAt(small, a, x, z), l = topAt(large, b, x, z);
        expect(l === null).toBe(s === null);
        if (!s || !l) continue;
        looked++;
        expect(l.y).toBeCloseTo(s.y, 5);
        expect([l.pattern, l.ink]).toEqual([s.pattern, s.ink]);
        if (s.pattern === PATTERN.water) {
          expect(l.color).toBe(s.color);
          // (Where open water meets a column told near a shore the distance always jumped, past every mark; the open
          // water is laid a hair over that line.)
          const off = (v: number, by: number): number => Math.abs(v - Math.round(v / by) * by), hair = 1 / 60;
          if (Math.min(off(x, 1), off(z, 1)) < hair && l.edge === 4 && s.edge > 1.6) continue;
          // (Cut at SHORE_REACH: a quarter across that line may carry on to open water.)
          if (s.edge < SHORE_REACH - 0.36) expect(Math.abs(l.edge - s.edge)).toBeLessThan(Math.min(off(x, 0.25), off(z, 0.25)) < hair ? (s.edge > 1.6 ? 0.15 : 0.07) : 0.012);
          else expect(l.edge).toBeGreaterThan(SHORE_REACH - 0.4);
        } else expect(l.edge).toBeCloseTo(s.edge, 4);
      }
    }
    expect(looked).toBeGreaterThan(50_000);
    expect(after).toBeLessThan(before * 0.35);
  });

  test('has no seam: every point of the quarters’ lines lies well within a piece, or its pieces share the corners there', () => {
    const plan = planOf(islands(11));
    for (const c of chunks()) {
      const m = terrainRows(c, plan, c.z0, c.z1, 'all'), by = upward(m), p = m.position;
      for (let k = 0; k < 600; k++) {
        const x = c.x0 + 0.25 * Math.floor(1 + 62 * rand(3, 'x', c.cx, c.cz, k)), z0 = c.z0 + 0.25 * Math.floor(1 + 62 * rand(3, 'z', c.cx, c.cz, k)), z = z0 + 0.11;
        const on = topAt(m, by, x, z);
        if (!on || on.pattern !== PATTERN.water || Math.abs(on.y - SEA_Y) > 1e-6) continue;
        // Strictly inside one, or on a side that two have whole, corner to corner.
        if (topAt(m, by, x, z, 1e-4)) continue;
        const sides = new Map<string, number>();
        for (const v of by.get(Math.floor(x) + Math.floor(z) * 4096)!) for (let i = 0; i < 3; i++) {
          const a = (v + i) * 3, e = (v + ((i + 1) % 3)) * 3, dx = p[e]! - p[a]!, dz = p[e + 2]! - p[a + 2]!, t = ((x - p[a]!) * dx + (z - p[a + 2]!) * dz) / (dx * dx + dz * dz);
          if (t < 0 || t > 1 || Math.hypot(p[a]! + dx * t - x, p[a + 2]! + dz * t - z) > 1e-4) continue;
          const id = [`${p[a]},${p[a + 2]}`, `${p[e]},${p[e + 2]}`].sort().join(' ');
          sides.set(id, (sides.get(id) ?? 0) + 1);
        }
        expect(Math.max(...sides.values())).toBe(2);
      }
    }
  });

  test('open sea is a handful of triangles, and stays cut in quarters where a storm will lift it', () => {
    const plan = planOf({ seed: 1, height: new Uint8Array(SIZE_X * SIZE_Z), material: new Uint8Array(SIZE_X * SIZE_Z).fill(MAT.water) });
    const c = chunkAt(2, 2);
    expect(terrainRows(c, plan, c.z0, c.z1).position.length / 9).toBe(4096);
    expect(terrainRows(c, plan, c.z0, c.z1, 'all').position.length / 9).toBe(2);
    expect(terrainRows(c, plan, c.z0, c.z1, 'lawn').position.length / 9).toBe(4096);
  });
});

test('a strip is drawn again only when what stands on a step it asks about changes, and then its hash changes', () => {
  const t = islands(5), blocks = new Set<number>(), plan = { terrain: t, world: { blocks, floors: new Set<number>() } } as unknown as ShapePlan;
  const strips = chunks().flatMap((c) => [0, 1, 2, 3].map((n) => ({ c, z0: c.z0 + n * 4, z1: c.z0 + n * 4 + 3 })));
  const all = (): { hash: number; mesh: string }[] => strips.map(({ c, z0, z1 }) => ({ hash: terrainRowsHash(c, plan, z0, z1), mesh: terrainRows(c, plan, z0, z1, 'all').position.join() }));
  let was = all(), moved = 0;
  // (Columns at an outer corner of their ground: what stands there squares it.)
  const h = (x: number, z: number): number => t.height[columnIndex(x, z)]!, steps: [number, number][] = [];
  for (let z = 8; z < 64; z++) for (let x = 8; x < 64; x++) if (h(x, z) > 0 && (h(x + 1, z) < h(x, z) || h(x - 1, z) < h(x, z)) && (h(x, z + 1) < h(x, z) || h(x, z - 1) < h(x, z))) steps.push([x, z]);
  for (let k = 0; k < 14; k++) {
    const [x, z] = steps[Math.floor(rand(2, k) * steps.length)]!, at = key(x, h(x, z), z);
    if (!blocks.delete(at)) blocks.add(at);
    const now = all();
    now.forEach((s, i) => {
      if (s.mesh === was[i]!.mesh) return;
      moved++;
      expect(s.hash).not.toBe(was[i]!.hash);
    });
    was = now;
  }
  expect(moved).toBeGreaterThan(8);
});

test('ground dug and raised, by the shore and inland: every strip drawn otherwise has another hash, and few others have', () => {
  let t = islands(5), drawn = 0, asked = 0;
  const world = { blocks: new Set<number>(), floors: new Set<number>() }, strips = chunks().flatMap((c) => [0, 1, 2, 3].map((n) => ({ c, z0: c.z0 + n * 4, z1: c.z0 + n * 4 + 3 })));
  const all = (): { hash: number; mesh: MeshData }[] => strips.map(({ c, z0, z1 }) => ({ hash: terrainRowsHash(c, { terrain: t, world } as unknown as ShapePlan, z0, z1), mesh: terrainRows(c, { terrain: t, world } as unknown as ShapePlan, z0, z1, 'all') }));
  const same = (a: MeshData, b: MeshData): boolean => (['position', 'normal', 'color', 'pattern', 'edge'] as const).every((k) => a[k].length === b[k].length && a[k].every((v, i) => v === b[k][i]));
  let was = all();
  for (let k = 0; k < 40; k++) {
    const x = 8 + Math.floor(rand(3, k) * 56), z = 8 + Math.floor(rand(4, k) * 56), i = columnIndex(x, z), height = t.height.slice(), material = t.material.slice();
    height[i] = k % 3 ? Math.max(0, height[i]! - 1) : height[i]! + 1;
    material[i] = height[i] === 0 ? MAT.water : [MAT.grass, MAT.rock, MAT.sand][k % 3]!;
    t = { ...t, height, material };
    const now = all();
    now.forEach((s, n) => {
      if (s.hash !== was[n]!.hash) asked++;
      if (same(s.mesh, was[n]!.mesh)) return;
      drawn++;
      expect(s.hash, `dab ${k}, strip ${n}`).not.toBe(was[n]!.hash);
    });
    was = now;
  }
  expect(drawn).toBeGreaterThan(40);
  expect(asked).toBeLessThan(40 * 6);
});

test('rectangles: each cell in exactly one, none beside them', () => {
  for (let n = 0; n < 40; n++) {
    const w = 24, d = 12, at = Uint8Array.from({ length: w * d }, (_, i) => (rand(n, i) < 0.75 ? 1 : 0)), want = at.slice(), got = new Uint8Array(w * d);
    rects(at, w, d, (i0, j0, i1, j1) => {
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) got[i + j * w]!++;
    });
    expect(got).toEqual(want);
  }
});
