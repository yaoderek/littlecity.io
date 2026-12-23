import { afterEach, describe, expect, test } from 'vitest';
import { allChunks, columnIndex, key, setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { rand } from '@/core/rand';
import { allStyles, resetStyles } from '@/core/style';
import { MAT, type Terrain } from '@/core/world';
import type { MeshData } from '@/gen/mesh';
import type { Structure } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';
import { VertexPool } from '../pool';
import { farTerrain, silhouetteOf } from '../stream';
import { coarseTile } from './coarse';
import { vectorTile } from './vector';
import { terrainRows } from '@/gen/terrain/terrain.gen';
import type { ShapePlan } from '@/resolve/plan';
import { builtAt, createTileHost, packStructures, partViews, stripRows, styleSnapshot, unpackStructures, type TileJob, type TileResult } from './tile-build';
import { changedRect, poolSize } from './workers';

/** A rough land of terraces, rock, sand and sea (as stream.test.ts's far land test). */
function rough(seed: number): Terrain {
  const t: Terrain = { seed, height: new Uint8Array(SIZE_X * SIZE_Z), material: new Uint8Array(SIZE_X * SIZE_Z) };
  for (let z = 0; z < SIZE_Z; z++) {
    for (let x = 0; x < SIZE_X; x++) {
      const i = columnIndex(x, z);
      const broad = Math.round(8 + 7 * Math.sin(x / 13) * Math.cos(z / 17));
      const r = rand(seed, x, z);
      const level = Math.max(0, Math.min(16, broad + (r < 0.15 ? 1 : r > 0.9 ? -1 : 0)));
      t.height[i] = level;
      t.material[i] = level === 0 ? MAT.water : level <= 1 ? MAT.sand : level >= 12 || rand(seed + 1, x >> 2, z >> 2) < 0.2 ? MAT.rock : MAT.grass;
    }
  }
  return t;
}

const house = (id: number, x0: number, z0: number, w: number, h: number, y0: number, kind = 'house'): Structure => {
  const cells: number[] = [];
  for (let y = y0; y < y0 + h; y++) for (let z = z0; z < z0 + w; z++) for (let x = x0; x < x0 + w; x++) cells.push(key(x, y, z));
  return { id, kind, color: id % 8, seed: 1, cells: cells.sort((a, b) => a - b), edges: kind === 'wall' ? [key(x0, y0, z0) * 2, key(x0 + 1, y0, z0) * 2 + 1] : [], hash: id } as unknown as Structure;
};

/** What VertexPool.put packs of a mesh (the main thread's own way): positions, normals, colours, inks. */
function packedByPool(m: MeshData): { position: Float32Array; normal: Int8Array; color: Uint8Array; ink: Uint16Array } {
  const p = new VertexPool();
  const e = p.put('m', 0, m);
  return {
    position: p.position.slice(e.offset * 3, (e.offset + e.count) * 3),
    normal: p.normal.slice(e.offset * 4, (e.offset + e.count) * 4),
    color: p.color.slice(e.offset * 4, (e.offset + e.count) * 4),
    ink: p.ink.slice(e.offset * 2, (e.offset + e.count) * 2),
  };
}
function expectSame(r: TileResult, part: number, m: MeshData): void {
  const p = r.parts[part]!;
  expect(p).not.toBeNull();
  expect(p.count).toBe(m.position.length / 3);
  const got = partViews(r.buffer, p.at, p.count), want = packedByPool(m);
  expect(Array.from(got.position)).toEqual(Array.from(want.position));
  expect(Array.from(got.normal)).toEqual(Array.from(want.normal));
  expect(Array.from(got.color)).toEqual(Array.from(want.color));
  expect(Array.from(got.ink)).toEqual(Array.from(want.ink));
}

/** A worker's host fed as the view feeds one: the chart (copied, as a worker has its own), the style values. */
function hostWith(t: Terrain) {
  const host = createTileHost();
  host.handle({ t: 'terrain', size: SIZE_X, seed: t.seed, height: t.height.slice(), material: t.material.slice() });
  host.handle({ t: 'style', values: styleSnapshot() });
  return host;
}

describe('a tile built by a worker', () => {
  afterEach(() => {
    setMapSize(48);
    resetStyles();
  });

  test('structures packed into typed arrays come back as they were (what the builders read)', () => {
    const list = [house(1, 2, 3, 2, 2, 1), house(2, 9, 9, 1, 3, 2, 'wall'), house(99_000_001, 5, 5, 1, 1, 1, 'tower')];
    const back = unpackStructures(packStructures(list));
    expect(back.map((s) => [s.id, s.kind, s.color, s.cells, s.edges])).toEqual(list.map((s) => [s.id, s.kind, s.color, [...s.cells], [...s.edges]]));
  });

  test('every chunk of a rough land: silhouette and far land are byte for byte what the main thread packs', () => {
    setMapSize(64);
    const t = rough(3);
    const host = hostWith(t);
    const structures = [house(1, 2, 3, 2, 2, t.height[columnIndex(2, 3)]!), house(2, 20, 21, 3, 4, 9), house(3, 40, 7, 1, 2, 5, 'wall')];
    let id = 1;
    for (const c of allChunks()) {
      const mine = structures.filter((s) => s.cells.some((k) => Math.floor((k & 63) / 16) === c.cx && Math.floor(((k >> 6) & 63) / 16) === c.cz));
      const job: TileJob = { kind: 'chunk', id: id++, cx: c.cx, cz: c.cz, sil: true, land: true, structures: packStructures(mine) };
      const r = host.handle({ t: 'job', job })!;
      expect(r.id).toBe(job.id);
      expectSame(r, 0, silhouetteOf(mine, t));
      expectSame(r, 1, farTerrain(c, t));
    }
  });

  test("a chunk's land in its strips is byte for byte what the main thread packs, with what is built on it", () => {
    setMapSize(64);
    const t = rough(3);
    const host = hostWith(t);
    // A town scattered over the steps of the ground: pieces on it, against its banks and hanging above, and floors.
    const blocks = new Map<number, unknown>(), floors = new Map<number, unknown>();
    for (let i = 0; i < 900; i++) {
      const x = Math.floor(rand(5, i, 'x') * 64), z = Math.floor(rand(5, i, 'z') * 64), h = t.height[columnIndex(x, z)]!;
      (rand(5, i, 'f') < 0.2 ? floors : blocks).set(key(x, h + Math.floor(rand(5, i, 'y') * 3), z), {});
    }
    const world = { blocks, floors } as unknown as ShapePlan['world'];
    const plan = { terrain: t, world } as unknown as ShapePlan;
    let squared = 0;
    for (const c of allChunks().filter((c) => (c.cx + 2 * c.cz) % 5 === 0)) {
      const r = host.handle({ t: 'job', job: { kind: 'ground', id: 1, cx: c.cx, cz: c.cz, flat: c.cx % 2 ? 'all' : 'lawn', ...builtAt(c, t, world), structures: packStructures([]) } })!;
      const bare = host.handle({ t: 'job', job: { kind: 'ground', id: 2, cx: c.cx, cz: c.cz, flat: c.cx % 2 ? 'all' : 'lawn', blocks: new Int32Array(0), floors: new Int32Array(0), structures: packStructures([]) } })!;
      r.parts.forEach((_, n) => expectSame(r, n, terrainRows(c, plan, ...stripRows(c, n), c.cx % 2 ? 'all' : 'lawn')));
      if (r.parts.some((p, n) => p!.count !== bare.parts[n]!.count)) squared++;
    }
    // (The town does change the land it stands on: what is sent of it matters.)
    expect(squared).toBeGreaterThan(2);
  });

  test('a coarse page and a block are what coarseTile packs, with its error', () => {
    setMapSize(256);
    const t = rough(5);
    const host = hostWith(t);
    const s = [house(1, 70, 70, 2, 3, 12), house(2, 100, 90, 4, 2, 10)];
    for (const [x0, z0, side, step] of [[64, 64, 64, 2], [0, 0, 256, 8]] as const) {
      const r = host.handle({ t: 'job', job: { kind: 'coarse', id: 1, x0, z0, side, step, structures: packStructures(s) } })!;
      const want = coarseTile(x0, z0, side, step, t, s);
      expectSame(r, 0, want.mesh);
      expect(r.error).toBe(want.error);
    }
  });

  test('a vector tile is what vectorTile packs (land, then pieces), and its land is traced once while it is the same', () => {
    setMapSize(256);
    const t = rough(5);
    const host = hostWith(t);
    const s = [house(1, 70, 70, 2, 3, 12), house(2, 100, 90, 4, 2, 10)];
    const job = (id: number, land: number, list: Structure[]): TileJob => ({ kind: 'vector', id, key: 7, land, x0: 0, z0: 0, side: 128, tol: 2, step: 2, structures: packStructures(list) });
    const want = vectorTile(0, 0, 128, 2, 2, t, s);
    const a = host.handle({ t: 'job', job: job(1, 42, s) })!;
    expectSame(a, 0, want.land.mesh);
    expectSame(a, 1, want.pieces!);
    expect(a.error).toBe(want.error);
    expect(a.traced).toBe(true);
    // The same land, other pieces: the land kept, the pieces new.
    const b = host.handle({ t: 'job', job: job(2, 42, s.slice(0, 1)) })!;
    expect(b.traced).toBe(false);
    expectSame(b, 0, want.land.mesh);
    expectSame(b, 1, vectorTile(0, 0, 128, 2, 2, t, s.slice(0, 1)).pieces!);
    // Another land hash (an edit under it): traced again.
    expect(host.handle({ t: 'job', job: job(3, 43, []) })!.traced).toBe(true);
    // New style values: traced again (its colours are the style's).
    host.handle({ t: 'style', values: styleSnapshot().map(([n, v]) => [n, n === 'palette' ? { ...v, sand: '#123456' } : v] as [string, typeof v]) });
    expect(host.handle({ t: 'job', job: job(4, 43, []) })!.traced).toBe(true);
  });

  test("an edit's rectangle patches the worker's copy of the chart", () => {
    setMapSize(64);
    const t = rough(7);
    const host = hostWith(t);
    const edited: Terrain = { seed: t.seed, height: t.height.slice(), material: t.material.slice() };
    for (let z = 20; z < 26; z++) for (let x = 30; x < 35; x++) edited.height[columnIndex(x, z)] = 0;
    const w = 5, d = 6, height = new Uint8Array(w * d), material = new Uint8Array(w * d);
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      height[z * w + x] = edited.height[columnIndex(30 + x, 20 + z)]!;
      material[z * w + x] = edited.material[columnIndex(30 + x, 20 + z)]!;
    }
    host.handle({ t: 'patch', x0: 30, z0: 20, w, d, height, material });
    expect(Array.from(host.terrain()!.height)).toEqual(Array.from(edited.height));
    const c = allChunks().find((k) => k.cx === 1 && k.cz === 1)!;
    const r = host.handle({ t: 'job', job: { kind: 'chunk', id: 1, cx: 1, cz: 1, sil: false, land: true, structures: packStructures([]) } })!;
    expect(r.parts[0]).toBeNull();
    expectSame(r, 1, farTerrain(c, edited));
  });

  test("the style values sent are the worker's (a colour changed on the main thread colours the tile)", () => {
    const host = createTileHost();
    const values = styleSnapshot().map(([n, v]) => [n, n === 'palette' ? { ...v, sand: '#123456' } : v] as [string, typeof v]);
    host.handle({ t: 'style', values });
    expect(PALETTE.sand).toBe('#123456');
    expect(allStyles().find((m) => m.name === 'palette')!.values.sand).toBe('#123456');
  });

  test('a buffer given back is filled again: steady building makes no new buffers', () => {
    setMapSize(64);
    const t = rough(9);
    const host = hostWith(t);
    const job = (id: number): TileJob => ({ kind: 'chunk', id, cx: 2, cz: 2, sil: false, land: true, structures: packStructures([]) });
    const a = host.handle({ t: 'job', job: job(1) })!;
    host.handle({ t: 'recycle', buffer: a.buffer });
    const b = host.handle({ t: 'job', job: job(2) })!;
    expect(b.buffer).toBe(a.buffer);
    // A spare far bigger than the result is kept for a big one: what crosses to the main thread is about its size.
    const big = new ArrayBuffer(4 << 20);
    host.handle({ t: 'recycle', buffer: big });
    expect(host.handle({ t: 'job', job: job(3) })!.buffer).not.toBe(big);
  });

  test("the rectangle sent to the workers holds every column that changed, and no more", () => {
    setMapSize(64);
    const a = rough(11).height, b = a.slice();
    expect(changedRect(a, b, null)).toBeNull();
    b[columnIndex(5, 40)] = 99;
    b[columnIndex(17, 3)] = 99;
    expect(changedRect(a, b, null)).toEqual([5, 3, 18, 41]);
    expect(changedRect(a, a.slice(), [1, 1, 2, 2])).toEqual([1, 1, 2, 2]);
  });

  test('the pool: a core each, less the page and the other workers, 1 to 4', () => {
    expect(poolSize(8)).toBe(4);
    expect(poolSize(6)).toBe(2);
    expect(poolSize(2)).toBe(1);
    expect(poolSize(32)).toBe(4);
    expect(poolSize(undefined)).toBe(1);
  });
});
