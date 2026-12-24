import { afterEach, describe, expect, test } from 'vitest';
import { allChunks, CELL_H, chunkAt, columnIndex, key, SEA_Y, setMapSize, SIZE_X, SIZE_Z, type Chunk } from '@/core/grid';
import { MAT, type Terrain } from '@/core/world';
import { EDGE_FAR, MeshBuilder, PATTERN, vertexCount, type MeshData } from '@/gen/mesh';
import { emitSlab } from '@/gen/terrain/terrain.gen';
import { rand } from '@/core/rand';
import { PALETTE } from '@/style/palette';
import { terraceGrass } from '@/style/terrain';
import type { Structure } from '@/resolve/plan';
import { chunkDistance, chunkKey, drawsFromTiles, FAR, farHash, farTerrain, NEAR, silhouetteOf, SNAP, STILL_MS, streamPlan, TILE_ZOOM, type StreamPlan, BIG_FAR, BIG_NEAR } from './stream';

const flat = (level: number): Terrain => ({
  seed: 1,
  height: new Uint8Array(SIZE_X * SIZE_Z).fill(level),
  material: new Uint8Array(SIZE_X * SIZE_Z).fill(MAT.grass),
});

const house = (id: string, x0: number, z0: number, w: number, h: number, y0 = 1): Structure => {
  const cells = [];
  for (let y = y0; y < y0 + h; y++) for (let z = z0; z < z0 + w; z++) for (let x = x0; x < x0 + w; x++) cells.push(key(x, y, z));
  return { id, kind: 'house', color: 2, seed: 1, cells: cells.sort((a, b) => a - b), edges: [], hash: 7 } as unknown as Structure;
};

describe('which chunks stream', () => {
  test('a small screen keeps the landing detailed but skips subpixel detail, with hysteresis on return', () => {
    const chunks = [chunkAt(0, 0), chunkAt(3, 0), chunkAt(4, 0)];
    const low = streamPlan(chunks, new Set(), 0, 0, 0, 40);
    expect(low.enter.map(c => c.cx)).toEqual([0]);
    expect(streamPlan(chunks, new Set(chunks.map(chunkKey)), 0, 0, 0, 40).leave).toEqual(['4:0']);
    expect(streamPlan(chunks, new Set(), 0, 0, 0, 500).enter).toEqual(chunks);
  });
  test('distance is to the nearest edge of the chunk, zero inside it', () => {
    const c = chunkAt(1, 1); // columns 16..31
    expect(chunkDistance(c, 20, 20)).toBe(0);
    expect(chunkDistance(c, 10, 20)).toBe(6);
    expect(chunkDistance(c, 35, 20)).toBe(3);
    expect(chunkDistance(c, 13, 12)).toBeCloseTo(5);
  });

  test('chunks within NEAR come in nearest first; full ones go back only beyond FAR', () => {
    const chunks = Array.from({ length: 12 }, (_, i) => chunkAt(i, 0));
    const { enter, leave } = streamPlan(chunks, new Set(), 8, 8);
    expect(enter.map((c) => c.cx)).toEqual(enter.map((c) => c.cx).sort((a, b) => a - b));
    expect(enter.every((c) => chunkDistance(c, 8, 8) <= NEAR)).toBe(true);
    expect(enter.length).toBe(chunks.filter((c) => chunkDistance(c, 8, 8) <= NEAR).length);
    expect(leave).toEqual([]);
    // Between NEAR and FAR a full chunk stays as it is: no flicker when she sails along the line.
    const between = chunks.find((c) => chunkDistance(c, 8, 8) > NEAR && chunkDistance(c, 8, 8) <= FAR)!;
    const beyond = chunks.find((c) => chunkDistance(c, 8, 8) > FAR)!;
    const full = new Set([chunkKey(chunks[0]!), chunkKey(between), chunkKey(beyond)]);
    const p = streamPlan(chunks, full, 8, 8);
    expect(p.leave).toEqual([chunkKey(beyond)]);
    expect(p.enter.some((c) => full.has(chunkKey(c)))).toBe(false);
  });
});

describe('a place the view is about to be set down at (Platform 33)', () => {
  test('what is within SNAP of it comes in after her own, nearest first, and stays', () => {
    const chunks = Array.from({ length: 60 }, (_, i) => chunkAt(i, 0));
    const there = { x: 700, z: 8 };
    const own = streamPlan(chunks, new Set(), 8, 8).enter;
    const { enter } = streamPlan(chunks, new Set(), 8, 8, 0, Infinity, undefined, there);
    expect(enter.slice(0, own.length)).toEqual(own);
    const more = enter.slice(own.length);
    expect([...more].sort((a, b) => a.cx - b.cx)).toEqual(chunks.filter((c) => chunkDistance(c, there.x, there.z) <= SNAP));
    expect(more.map((c) => chunkDistance(c, there.x, there.z))).toEqual(more.map((c) => chunkDistance(c, there.x, there.z)).sort((a, b) => a - b));
    const full = new Set(more.map(chunkKey));
    expect(streamPlan(chunks, full, 8, 8, 0, Infinity, undefined, there).leave).toEqual([]);
    expect(new Set(streamPlan(chunks, full, 8, 8).leave)).toEqual(full);
  });
});

describe('the stream plan reused (Tiles 5)', () => {
  test('filled again in place it is the same plan as a new one, focus after focus, its arrays the same arrays', () => {
    const chunks = Array.from({ length: 24 * 24 }, (_, i) => chunkAt(i % 24, Math.floor(i / 24)));
    const out: StreamPlan = { enter: [], leave: [] };
    const enter = out.enter, leave = out.leave;
    let seed = 3;
    const r = (): number => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    for (let trial = 0; trial < 60; trial++) {
      const full = new Set(chunks.filter(() => r() < 0.3).map(chunkKey));
      const x = r() * 384, z = r() * 384, lift = r() < 0.5 ? 0 : r() * 200, focal = r() < 0.3 ? Infinity : 100 + r() * 900;
      const fresh = streamPlan(chunks, full, x, z, lift, focal);
      const again = streamPlan(chunks, full, x, z, lift, focal, out);
      expect(again).toBe(out);
      expect(again.enter).toBe(enter);
      expect(again.leave).toBe(leave);
      expect(again.enter).toEqual(fresh.enter);
      expect(again.leave).toEqual(fresh.leave);
      // Nearest first, and as a stable sort by distance would have them (ties in the list's order).
      const d = (c: Chunk): number => Math.hypot(chunkDistance(c, x, z), lift);
      const want = chunks.filter((c) => !full.has(chunkKey(c)) && d(c) <= Math.max(40, Math.min(NEAR, focal / 6))).sort((a, b) => d(a) - d(b));
      expect(again.enter.map(chunkKey)).toEqual(want.map(chunkKey));
      const far = Math.max(40, Math.min(NEAR, focal / 6)) * (FAR / NEAR);
      expect(again.leave).toEqual(chunks.filter((c) => full.has(chunkKey(c)) && d(c) > far).map(chunkKey));
      // (Platform 33) A list that is no whole grid is gone through as it is: the same plan.
      const some = chunks.slice(1), slow = streamPlan(some, full, x, z, lift, focal);
      expect(slow.enter.map(chunkKey)).toEqual(want.filter((c) => c !== chunks[0]).map(chunkKey));
    }
  });
});

describe('the silhouette', () => {
  test('a block of a house is one box: inner faces culled, floor on the ground left out', () => {
    const s = house('h', 4, 4, 3, 2);
    const m = silhouetteOf([s], flat(1));
    // 9 columns × one run each; outer faces only: top 9 quads + 12 side quads (each 2 cells high, one box a run).
    expect(vertexCount(m)).toBe((9 + 12) * 6);
    // Far fewer than one box per cell (18 cells × 36).
    expect(vertexCount(m)).toBeLessThan(18 * 36);
  });

  test('two structures side by side hide the faces between them', () => {
    const a = silhouetteOf([house('a', 4, 4, 1, 1)], flat(1));
    const ab = silhouetteOf([house('a', 4, 4, 1, 1), house('b', 5, 4, 1, 1)], flat(1));
    expect(vertexCount(a)).toBe(5 * 6);
    expect(vertexCount(ab)).toBe(2 * 4 * 6);
  });

  test('far land: a flat chunk is its tops, a sea sheet and the world edge; the sea alone is a sheet', () => {
    const c = allChunks()[0]!;
    const land = farTerrain(c, flat(1));
    const sea = farTerrain(c, flat(0));
    expect(vertexCount(sea)).toBeGreaterThanOrEqual(6);
    // (Platform 21) One top for the whole flat chunk, plus the sea sheet and the slab at the world's edge; no inner sides.
    expect(vertexCount(land)).toBeGreaterThanOrEqual(6 + 6);
    expect(vertexCount(land)).toBeLessThan(6 + 6 + 16 * 2 * 4 * 6 + 600);
  });

  test('the hash follows what it is drawn from', () => {
    const c = allChunks()[0]!;
    const t = flat(1);
    const s = house('h', 4, 4, 1, 1);
    expect(farHash(c, [s], t)).toBe(farHash(c, [s], t));
    expect(farHash(c, [s], t)).not.toBe(farHash(c, [], t));
    const t2 = flat(1);
    t2.height[0] = 2;
    expect(farHash(c, [s], t2)).not.toBe(farHash(c, [s], t));
  });
});

// (Platform 21) The far land with fewer faces is the same picture: the old drawing, one block a column, kept here.
const FOOT = SEA_Y - 0.3;
function farTerrainByColumn(chunk: Chunk, terrain: Terrain): MeshData {
  const b = new MeshBuilder({ ink: 'terrain' });
  const h = (x: number, z: number): number => (x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z ? terrain.height[columnIndex(x, z)]! : 0);
  for (let z = chunk.z0; z <= chunk.z1; z++) {
    for (let x = chunk.x0; x <= chunk.x1; x++) {
      const level = h(x, z);
      if (level <= 0) continue;
      const mat = terrain.material[columnIndex(x, z)];
      const top = level * CELL_H;
      if (mat === MAT.sand) b.setColor(PALETTE.sand).setPattern(PATTERN.sand);
      else if (mat === MAT.rock) b.setColor(PALETTE.rock).setPattern(PATTERN.rock);
      else b.setColor(terraceGrass(level)).setPattern(PATTERN.grass);
      b.setEdge(EDGE_FAR).setInk(`ground${level}`);
      b.box([x, FOOT, z], [x + 1, top, z + 1], { only: ['top'] });
      const sides: ('n' | 's' | 'e' | 'w')[] = [];
      if (h(x, z - 1) < level) sides.push('n');
      if (h(x, z + 1) < level) sides.push('s');
      if (h(x + 1, z) < level) sides.push('e');
      if (h(x - 1, z) < level) sides.push('w');
      if (sides.length > 0) {
        b.setColor(mat === MAT.rock ? PALETTE.rock : PALETTE.dirt).setPattern(mat === MAT.rock ? PATTERN.rock : PATTERN.earth);
        b.box([x, FOOT, z], [x + 1, top, z + 1], { only: sides });
      }
    }
  }
  const o = 0.02;
  b.setColor(PALETTE.sea).setPattern(PATTERN.water).setEdge(4).setInk('sea');
  b.box([chunk.x0 - o, SEA_Y, chunk.z0 - o], [chunk.x1 + 1 + o, SEA_Y, chunk.z1 + 1 + o], { only: ['top'] });
  emitSlab(b, chunk);
  return b.build();
}

/**
 * A mesh as the unit squares its faces cover: every face of two triangles whose corners are whole columns is cut
 * into its columns (a top into 1 × 1 squares, a side into 1-wide strips, each with its height), with everything a
 * vertex carries; any other triangle as it is. Two meshes with the same list draw the same picture.
 */
function units(m: MeshData): string[] {
  const out: string[] = [];
  const n = m.position.length / 3;
  const attrs = (v: number): string =>
    [m.normal[v * 3], m.normal[v * 3 + 1], m.normal[v * 3 + 2], m.color[v * 3], m.color[v * 3 + 1], m.color[v * 3 + 2], m.pattern[v], m.inkId[v], m.edge[v], m.sway[v]].join(',');
  for (let q = 0; q < n; q += 6) {
    const vs = [0, 1, 2, 3, 4, 5].map((i) => q + i);
    const a = attrs(q);
    const same = vs.every((v) => attrs(v) === a);
    const xs = vs.map((v) => m.position[v * 3]!), ys = vs.map((v) => m.position[v * 3 + 1]!), zs = vs.map((v) => m.position[v * 3 + 2]!);
    const [x0, x1, y0, y1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), Math.min(...zs), Math.max(...zs)];
    const whole = Number.isInteger(x0) && Number.isInteger(x1) && Number.isInteger(z0) && Number.isInteger(z1);
    if (!same || !whole || q + 6 > n) {
      for (let v = q; v < Math.min(n, q + 6); v += 3) out.push(`raw ${[v, v + 1, v + 2].map((u) => `${m.position[u * 3]},${m.position[u * 3 + 1]},${m.position[u * 3 + 2]} ${attrs(u)}`).join(' | ')}`);
      continue;
    }
    if (y0 === y1) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) out.push(`top ${x},${z},${y0} ${a}`);
    else if (z0 === z1) for (let x = x0; x < x1; x++) out.push(`ns ${x},${z0},${y0},${y1} ${a}`);
    else for (let z = z0; z < z1; z++) out.push(`ew ${x0},${z},${y0},${y1} ${a}`);
  }
  return out.sort();
}

describe('the far land with fewer faces (Platform 21)', () => {
  afterEach(() => setMapSize(48));

  test('every chunk of a rough land of terraces, rock, sand and sea draws as it did, with far fewer vertices', () => {
    setMapSize(128);
    const t: Terrain = { seed: 3, height: new Uint8Array(SIZE_X * SIZE_Z), material: new Uint8Array(SIZE_X * SIZE_Z) };
    for (let z = 0; z < SIZE_Z; z++) {
      for (let x = 0; x < SIZE_X; x++) {
        const i = columnIndex(x, z);
        // Broad terraces (runs to join) with noise on them (joins to break), up to level 16.
        const broad = Math.round(8 + 7 * Math.sin(x / 13) * Math.cos(z / 17));
        const r = rand(3, x, z);
        const level = Math.max(0, Math.min(16, broad + (r < 0.15 ? 1 : r > 0.9 ? -1 : 0)));
        t.height[i] = level;
        t.material[i] = level === 0 ? MAT.water : level <= 1 ? MAT.sand : level >= 12 || rand(4, x >> 2, z >> 2) < 0.2 ? MAT.rock : MAT.grass;
      }
    }
    let before = 0, after = 0;
    for (const c of allChunks()) {
      const old = farTerrainByColumn(c, t), now = farTerrain(c, t);
      expect(units(now)).toEqual(units(old));
      before += vertexCount(old);
      after += vertexCount(now);
    }
    expect(after).toBeLessThan(before * 0.75);
  });
});

describe('(Platform 31) the near area at the builder\'s zooms is always built in full', () => {
  test('never drawn from the tiles at a zoom a player builds at (harbour-full opens at 0.75), still or panning', () => {
    for (const zoom of [0.5, 0.6, 0.75, 1, 1.5, 2.2, 6, 14])
      for (const sinceMoved of [0, 100, 10000]) expect(drawsFromTiles({ eye: false, streaming: true, zoom, sinceMoved })).toBe(false);
  });
  test('only zoomed out past TILE_ZOOM, only while panning, never at an eye or on the Free island', () => {
    expect(drawsFromTiles({ eye: false, streaming: true, zoom: 0.4, sinceMoved: 0 })).toBe(true);
    expect(drawsFromTiles({ eye: false, streaming: true, zoom: 0.4, sinceMoved: STILL_MS + 1 })).toBe(false);
    expect(drawsFromTiles({ eye: true, streaming: true, zoom: 0.4, sinceMoved: 0 })).toBe(false);
    expect(drawsFromTiles({ eye: false, streaming: false, zoom: 0.4, sinceMoved: 0 })).toBe(false);
    expect(TILE_ZOOM).toBeLessThanOrEqual(0.5);
  });
});

describe('the far builds share their builders (Tiles 5)', () => {
  test('a silhouette and a far land built after bigger ones are what they were built alone', () => {
    const t = flat(2);
    const small = [house('a', 2, 2, 2, 2)];
    const alone = silhouetteOf(small, t);
    const landAlone = farTerrain(chunkAt(0, 0), t);
    silhouetteOf([house('b', 0, 0, 12, 6), house('c', 4, 4, 3, 9)], t);
    farTerrain(chunkAt(1, 1), t);
    const after = silhouetteOf(small, t), landAfter = farTerrain(chunkAt(0, 0), t);
    expect(Array.from(after.position)).toEqual(Array.from(alone.position));
    expect(Array.from(after.inkId)).toEqual(Array.from(alone.inkId));
    expect(Array.from(landAfter.position)).toEqual(Array.from(landAlone.position));
    expect(Array.from(landAfter.color)).toEqual(Array.from(landAlone.color));
  });
});

test('(Platform 33) a big piece is built well before its chunk comes in, and let go well after it has gone back', () => {
  // (A chunk comes in at NEAR and goes back at FAR: a wonder let go before that would be built again at once.)
  expect(BIG_NEAR).toBeGreaterThan(FAR + 32);
  expect(BIG_NEAR).toBeGreaterThan(2 * NEAR);
  expect(BIG_FAR).toBeGreaterThan(BIG_NEAR + 32);
  const c = { cx: 1, cz: 1, x0: 16, z0: 16, x1: 31, z1: 31 };
  expect(chunkDistance(c, 20, 12)).toBe(4);
  expect(chunkDistance(c, 20, 12, 3)).toBe(5);
});
