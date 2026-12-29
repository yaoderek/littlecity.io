import { describe, expect, test } from 'vitest';
import { chartPainter, chartWorld, COVER, type WorldMapInput } from '../worldmap';
import {
  childrenOf,
  createImageHost,
  depthFor,
  fillMips,
  halveInto,
  IN_FLIGHT,
  keyDepth,
  keyX,
  keyZ,
  mipOffset,
  parentOf,
  pyramidOf,
  resolveIndirection,
  spanAt,
  TILE,
  TILE_BYTES,
  TileLayers,
  tileKey,
  wantedTiles,
  type TileOut,
} from './image-tiles';

/** A small chart: two islands with hills, a wood and a few roofs, a shelf round them. */
function chart(size: number, bump = 0): WorldMapInput {
  const height = new Uint8Array(size * size), material = new Uint8Array(size * size).fill(2), cover = new Uint8Array(size * size), shelf = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const i = x + z * size;
      const a = Math.hypot(x - size * 0.3, z - size * 0.4), b = Math.hypot(x - size * 0.7, z - size * 0.65);
      if (a < size * 0.18 || b < size * 0.12) height[i] = 1 + Math.max(0, Math.round(4 - Math.min(a, b) / 6));
      shelf[i] = Math.max(0, 255 - Math.min(a, b) * 6);
      if (height[i]! > 0 && (x * 7 + z * 13) % 23 === 0) cover[i] = COVER.tree;
      if (height[i]! > 1 && (x * 5 + z * 3) % 37 === 0) cover[i] = COVER.roof;
    }
  }
  if (bump) for (let z = 10; z < 14; z++) for (let x = 10; x < 14; x++) height[x + z * size] = bump;
  return { size, height, material, cover, shelf };
}

describe('the chart as a pyramid of image tiles', () => {
  test('the pyramid of the 1024 chart: 4096 pixels in 16 × 16 tiles of 64 columns; the 512 chart: 32 columns', () => {
    expect(pyramidOf(1024)).toEqual({ size: 1024, scale: 4, depth: 4, grid: 16, cell: 64 });
    expect(pyramidOf(512)).toEqual({ size: 512, scale: 8, depth: 4, grid: 16, cell: 32 });
    expect(TILE_BYTES).toBe(mipOffset(9));
    expect(TILE_BYTES).toBe(349524);
  });

  test('a view asks for the coarsest depth whose pixels are no larger than a CSS pixel', () => {
    const p = pyramidOf(1024);
    expect(depthFor(p, 9)).toBe(4);
    expect(depthFor(p, 4)).toBe(4);
    expect(depthFor(p, 1.25)).toBe(3);
    expect(depthFor(p, 1)).toBe(2);
    expect(depthFor(p, 0.2)).toBe(0);
  });

  test('wanted: the root first, coarsest first, every tile on the way down with its three siblings', () => {
    const p = pyramidOf(1024);
    const w = wantedTiles(p, [{ x0: 400, z0: 400, x1: 540, z1: 490, css: 9 }], 128);
    expect(w[0]).toBe(tileKey(0, 0, 0));
    for (let i = 1; i < w.length; i++) expect(keyDepth(w[i]!)).toBeGreaterThanOrEqual(keyDepth(w[i - 1]!));
    const set = new Set(w);
    for (const k of w) {
      if (keyDepth(k) === 0) continue;
      expect(set.has(parentOf(k))).toBe(true);
      for (const s of childrenOf(parentOf(k))) expect(set.has(s)).toBe(true);
    }
    // The seen finest tiles: columns 400–540 × 400–490 are tiles 6–8 × 6–7.
    for (let z = 6; z <= 7; z++) for (let x = 6; x <= 8; x++) expect(set.has(tileKey(4, x, z))).toBe(true);
    expect(w.filter((k) => keyDepth(k) === 4).length).toBeLessThanOrEqual(16);
  });

  test('wanted: over the budget, the view asks one depth coarser', () => {
    const p = pyramidOf(1024);
    const all = wantedTiles(p, [{ x0: 0, z0: 0, x1: 1024, z1: 1024, css: 4 }], 1000);
    expect(all.length).toBe(1 + 4 + 16 + 64 + 256);
    const less = wantedTiles(p, [{ x0: 0, z0: 0, x1: 1024, z1: 1024, css: 4 }], 128);
    expect(less.length).toBe(1 + 4 + 16 + 64);
    expect(Math.max(...less.map(keyDepth))).toBe(3);
  });

  test('the indirection: a parent shows until all four of its children are held, and nothing is ever a hole', () => {
    const p = pyramidOf(1024);
    const out = new Uint8Array(p.grid * p.grid * 4);
    const held = new Map<number, number>();
    const layerOf = (k: number): number => held.get(k) ?? -1;
    resolveIndirection(p, layerOf, out);
    expect(out[3]).toBe(0);
    held.set(tileKey(0, 0, 0), 7);
    expect(resolveIndirection(p, layerOf, out)).toBe(true);
    for (let i = 0; i < p.grid * p.grid; i++) expect([out[i * 4], out[i * 4 + 1], out[i * 4 + 3]]).toEqual([7, 0, 255]);
    // Three of the root's four children: still the root.
    const kids = childrenOf(tileKey(0, 0, 0));
    kids.slice(0, 3).forEach((k, i) => held.set(k, 10 + i));
    expect(resolveIndirection(p, layerOf, out)).toBe(false);
    expect(out[0]).toBe(7);
    held.set(kids[3]!, 13);
    expect(resolveIndirection(p, layerOf, out)).toBe(true);
    expect([out[0], out[1]]).toEqual([10, 1]);
    expect([out[(15 + 15 * 16) * 4], out[(15 + 15 * 16) * 4 + 1]]).toEqual([13, 1]);
  });

  test('the indirection, 300 random sets of held tiles: every texel a held tile over it, whose siblings and ancestors are all held', () => {
    const p = pyramidOf(1024);
    const out = new Uint8Array(p.grid * p.grid * 4);
    let seed = 7;
    const rnd = (): number => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let trial = 0; trial < 300; trial++) {
      const held = new Map<number, number>([[tileKey(0, 0, 0), 0]]);
      let layer = 1;
      for (let d = 1; d <= p.depth; d++) {
        const n = 1 << d;
        for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (rnd() < 0.7) held.set(tileKey(d, x, z), layer++ % 256);
      }
      const byLayer = new Map<string, number>();
      for (const [k, l] of held) byLayer.set(`${l},${keyDepth(k)}`, k);
      resolveIndirection(p, (k) => held.get(k) ?? -1, out);
      for (let z = 0; z < p.grid; z++) {
        for (let x = 0; x < p.grid; x++) {
          const o = (x + z * p.grid) * 4;
          expect(out[o + 3]).toBe(255);
          const d = out[o + 1]!, n = 1 << (p.depth - d);
          const k = tileKey(d, Math.floor(x / n), Math.floor(z / n));
          expect(held.get(k)).toBe(out[o]);
          for (let a = k; keyDepth(a) > 0; a = parentOf(a)) for (const s of childrenOf(parentOf(a))) expect(held.has(s)).toBe(true);
          // And not all four children held (else it would have given way), unless it is the finest.
          if (d < p.depth) expect(childrenOf(k).every((c) => held.has(c))).toBe(false);
        }
      }
    }
  });

  test('layers: the least recently used tile not pinned gives its layer up; none if all are pinned', () => {
    const l = new TileLayers(3);
    const gone: number[] = [];
    const none = (): boolean => false;
    expect([l.take(1, none), l.take(2, none), l.take(3, none)].sort()).toEqual([0, 1, 2]);
    l.touch([1]);
    const layer2 = l.layerOf(2);
    expect(l.take(4, (k) => k === 1, (k) => gone.push(k))).toBe(layer2);
    expect(gone).toEqual([2]);
    expect(l.layerOf(2)).toBe(-1);
    expect(l.take(5, () => true)).toBe(-1);
    expect(l.take(4, () => true)).toBe(layer2);
    expect(l.size).toBe(3);
    // (Platform 39) Given more room: what is held stays where it lies, and the new layers are free.
    const at = [...l.keys()].map((k) => l.layerOf(k));
    l.grow(5);
    expect([...l.keys()].map((k) => l.layerOf(k))).toEqual(at);
    expect([l.take(6, () => true), l.take(7, () => true)].sort()).toEqual([3, 4]);
    expect(l.take(8, () => true)).toBe(-1);
  });

  test('mips and halving are 2 × 2 means', () => {
    const buf = new Uint8Array(TILE_BYTES);
    for (let i = 0; i < TILE * TILE; i++) buf.set([200, 100, (i % TILE) % 2 ? 0 : 100, 255], i * 4);
    fillMips(buf);
    expect(Array.from(buf.subarray(mipOffset(1), mipOffset(1) + 4))).toEqual([200, 100, 50, 255]);
    expect(Array.from(buf.subarray(mipOffset(8), mipOffset(8) + 4))).toEqual([200, 100, 50, 255]);
    const child = new Uint8ClampedArray(TILE * TILE * 4).fill(80), parent = new Uint8ClampedArray(TILE * TILE * 4);
    halveInto(child, parent, 1, 0);
    expect(parent[(0 * TILE + TILE / 2) * 4]).toBe(80);
    expect(parent[0]).toBe(0);
    expect(parent[((TILE / 2) * TILE + TILE / 2) * 4]).toBe(0);
  });
});

describe('the image host (the worker\'s painting)', () => {
  // A 128 chart: 8 pixels a column, 1024 a side, 4 × 4 finest tiles of 32 columns, depth 2.
  const size = 128;
  const run = (h: ReturnType<typeof createImageHost>, give = true, cap = 1000): TileOut[] => {
    const got: TileOut[] = [];
    for (let i = 0; i < cap; i++) {
      const r = h.pump();
      for (const o of r.out) {
        // (Copied: a buffer given back is painted into again.)
        got.push(give ? { ...o, buf: o.buf.slice(0) } : o);
        if (give) h.back(o.buf);
      }
      if (!r.more) break;
    }
    return got;
  };
  const whole = (input: WorldMapInput): Uint8ClampedArray => {
    const p = chartPainter(chartWorld(input));
    while (!p.step(1 << 20));
    return p.out;
  };

  test('the root comes first (quick), then the wanted tiles; the finest are the map\'s own pixels', () => {
    const p = pyramidOf(size);
    expect(p).toMatchObject({ depth: 2, grid: 4, cell: 32 });
    const input = chart(size);
    const h = createImageHost();
    h.setWorld(input);
    h.want(wantedTiles(p, [{ x0: 40, z0: 40, x1: 70, z1: 60, css: 9 }], 64));
    const first = h.pump().out;
    expect(first[0]!.key).toBe(tileKey(0, 0, 0));
    expect(first[0]!.exact).toBe(false);
    const got = run(h);
    const map = whole(input), W = size * 8;
    const fine = got.filter((o) => keyDepth(o.key) === 2);
    expect(fine.length).toBeGreaterThanOrEqual(4);
    for (const o of fine) {
      const u = new Uint8Array(o.buf);
      for (let y = 0; y < TILE; y += 17) {
        const row = (keyZ(o.key) * TILE + y) * W + keyX(o.key) * TILE;
        expect(Array.from(u.subarray(y * TILE * 4, (y + 1) * TILE * 4))).toEqual(Array.from(map.subarray(row * 4, (row + TILE) * 4)));
      }
    }
    // Everything painted in the end: the root comes again, made from its children (as a mipmap of the whole map is).
    const root = got.filter((o) => o.key === tileKey(0, 0, 0)).pop()!;
    expect(root.exact).toBe(true);
    expect(h.counts.painted).toBe(16);
  });

  test('no more than IN_FLIGHT tiles out before their buffers come back', () => {
    const p = pyramidOf(size);
    const h = createImageHost();
    h.setWorld(chart(size));
    h.want(wantedTiles(p, [{ x0: 0, z0: 0, x1: size, z1: size, css: 9 }], 64));
    const got = run(h, false);
    expect(got.length).toBe(IN_FLIGHT);
    h.back(got[0]!.buf);
    expect(run(h, false).length).toBe(1);
  });

  test('an edit: only the tiles over it are painted and sent again, the rest are not', () => {
    const p = pyramidOf(size);
    const h = createImageHost();
    h.setWorld(chart(size));
    h.want(wantedTiles(p, [{ x0: 0, z0: 0, x1: size, z1: size, css: 9 }], 64));
    run(h);
    const before = h.counts.painted;
    h.setWorld(chart(size, 3));
    const again = run(h);
    // The bump at columns 10–13 (and the margin) is in finest tile (0, 0): it and its ancestors.
    expect(h.counts.painted - before).toBe(1);
    expect(again.map((o) => o.key).sort((a, b) => a - b)).toEqual([tileKey(0, 0, 0), tileKey(1, 0, 0), tileKey(2, 0, 0)].sort((a, b) => a - b));
    expect(again.every((o) => o.exact)).toBe(true);
  });

  test('a tile the page let go is sent again when wanted again', () => {
    const p = pyramidOf(size);
    const h = createImageHost();
    h.setWorld(chart(size));
    const w = wantedTiles(p, [{ x0: 0, z0: 0, x1: 30, z1: 30, css: 9 }], 64);
    h.want(w);
    run(h);
    const k = tileKey(2, 0, 0);
    h.drop(k);
    expect(run(h).map((o) => o.key)).toEqual([k]);
    expect(spanAt(p, 2)).toBe(32);
  });

  test('(Platform 33) finest tiles are let go once used, and whatever is edited, dropped or asked for again, every tile is the map’s', () => {
    const p = pyramidOf(size), h = createImageHost();
    let seed = 5;
    const rnd = (n: number): number => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
    const page = new Map<number, Uint8Array>();
    const all = wantedTiles(p, [{ x0: 0, z0: 0, x1: size, z1: size, css: 9 }], 64);
    for (let round = 0; round < 12; round++) {
      const bump = rnd(5);
      h.setWorld(chart(size, bump));
      const views = round === 11 ? all : wantedTiles(p, [{ x0: rnd(90), z0: rnd(90), x1: 100, z1: 100, css: 1 + rnd(9) }], 64);
      if (round === 11) for (const k of [...page.keys()]) if (rnd(2)) {
        h.drop(k);
        page.delete(k);
      }
      h.want(views);
      // (Now and then the world changes again before it is done.)
      for (const o of run(h, true, round % 3 === 1 ? 4 : 1000)) page.set(o.key, new Uint8Array(o.buf).slice(0, TILE * TILE * 4));
      if (round !== 11) continue;
      const map = whole(chart(size, bump)), W = size * 8;
      for (const k of all) {
        const got = page.get(k)!;
        const want = new Uint8ClampedArray(TILE * TILE * 4);
        if (keyDepth(k) === p.depth) for (let y = 0; y < TILE; y++) {
          const row = ((keyZ(k) * TILE + y) * W + keyX(k) * TILE) * 4;
          want.set(map.subarray(row, row + TILE * 4), y * TILE * 4);
        } else childrenOf(k).forEach((c, i) => halveInto(new Uint8ClampedArray(page.get(c)!), want, i & 1, i >> 1));
        expect(Buffer.compare(Buffer.from(got), Buffer.from(want.buffer)), `tile ${keyDepth(k)}:${keyX(k)},${keyZ(k)}`).toBe(0);
      }
    }
    // Only the coarser tiles are held at rest (1 + 4 of 21).
    run(h);
    expect(h.counts.kept).toBe(5);
  });

  test('(Platform 33) the big chart painted ahead holds a few finest tiles at a time, not all 256', () => {
    const h = createImageHost();
    h.setWorld(chart(1024));
    h.want([tileKey(0, 0, 0)]);
    run(h, true, 5000);
    expect(h.counts.painted).toBe(256);
    expect(h.counts.kept).toBe(1 + 4 + 16 + 64);
    expect(h.counts.keptMost).toBeLessThan(150);
    process.stderr.write(`a finest tile painted: ${(h.counts.paintMs / h.counts.painted).toFixed(1)} ms; most tiles held at once ${h.counts.keptMost}\n`);
  }, 60_000);
});
