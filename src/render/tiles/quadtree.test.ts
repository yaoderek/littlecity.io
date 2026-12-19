import { describe, expect, test } from 'vitest';
import { boxDistance, HYSTERESIS, Quadtree, rhoOrtho, rhoPerspective, TAU, tileKey, tileLevel, tileSide, tileX, tileY, type TileSource, type TileView } from './quadtree';

/** A chart of 16 × 16 chunks: the root level 4 (one tile), pages at level 2 (4 × 4), chunks at level 0. */
const LEVELS = [4, 2, 0];
const make = (): Quadtree => new Quadtree(LEVELS, 16, 16);

/** A source whose answers are sets the test changes. */
function source(q: Quadtree, opts: { errors?: Record<number, number>; hidden?: Set<number>; must?: Set<number> } = {}) {
  const ready = new Set<number>();
  const stale = new Set<number>();
  const src: TileSource = {
    visible: (k) => !opts.hidden?.has(k),
    ready: (k) => ready.has(k),
    stale: (k) => stale.has(k),
    mustRefine: (k) => opts.must?.has(k) ?? false,
    error: (k) => opts.errors?.[tileLevel(k)] ?? [0, 0, 1.41, 0, 9.9][tileLevel(k)]!,
  };
  const all = (level: number): number[] => {
    const i = q.levelIndex(level);
    const out: number[] = [];
    for (let y = 0; y < q.countZ(i); y++) for (let x = 0; x < q.countX(i); x++) out.push(tileKey(level, x, y));
    return out;
  };
  return { src, ready, stale, all };
}
const ortho = (pxPerCol: number): TileView => ({ perspective: false, x: 128, y: 0, z: 128, focal: 0, pxPerCol });
const eye = (x: number, y: number, z: number, focal = 566): TileView => ({ perspective: true, x, y, z, focal, pxPerCol: 0 });
const drawn = (q: Quadtree): number[] => Array.from(q.drawn.subarray(0, q.drawnCount));
const wanted = (q: Quadtree): number[] => Array.from(q.wanted.subarray(0, q.wantedCount));

/** Every chunk of the chart covered by exactly one drawn tile (or none where hidden). */
function coverage(q: Quadtree, hidden: Set<number> = new Set()): number[] {
  const n = new Array<number>(256).fill(0);
  for (const k of drawn(q)) {
    const s = 1 << tileLevel(k);
    for (let y = tileY(k) * s; y < tileY(k) * s + s; y++) for (let x = tileX(k) * s; x < tileX(k) * s + s; x++) if (!hidden.has(tileKey(0, x, y))) n[y * 16 + x]!++;
  }
  return n;
}

describe('tile keys and errors', () => {
  test('keys round-trip and tiles are 16 · 2^L columns', () => {
    const k = tileKey(3, 517, 1001);
    expect([tileLevel(k), tileX(k), tileY(k)]).toEqual([3, 517, 1001]);
    expect(tileSide(0)).toBe(16);
    expect(tileSide(2)).toBe(64);
    expect(tileSide(6)).toBe(1024);
  });
  test('projected error: perspective falls with distance, orthographic is the same everywhere', () => {
    expect(rhoPerspective(1.41, 566, 532)).toBeCloseTo(1.5, 1);
    expect(rhoPerspective(0, 566, 0)).toBe(0);
    expect(rhoOrtho(2, 8.4)).toBeCloseTo(16.8);
    expect(boxDistance(0, 0, 0, 3, 0, 4, 10, 1, 10)).toBe(5);
    expect(boxDistance(5, 0, 5, 3, 0, 4, 10, 1, 10)).toBe(0);
  });
  test('index, parent and bounds', () => {
    const q = make();
    expect(q.total).toBe(1 + 16 + 256);
    expect(q.parent(tileKey(0, 5, 9))).toBe(tileKey(2, 1, 2));
    expect(q.parent(tileKey(2, 3, 3))).toBe(tileKey(4, 0, 0));
    expect(q.parent(tileKey(4, 0, 0))).toBe(-1);
    expect(q.index(tileKey(1, 0, 0))).toBe(-1);
    const b = [0, 0, 0, 0];
    q.bounds(tileKey(2, 1, 2), b);
    expect(b).toEqual([64, 128, 128, 192]);
  });
});

describe('selection', () => {
  test('far out the root alone is drawn; it is never dropped for children that are not ready', () => {
    const q = make();
    const s = source(q);
    s.ready.add(tileKey(4, 0, 0));
    q.select(s.src, ortho(0.05));
    expect(drawn(q)).toEqual([tileKey(4, 0, 0)]);
    // Zoomed in: the pages are wanted, the root stands in until they all are ready.
    q.select(s.src, ortho(8));
    expect(drawn(q)).toEqual([tileKey(4, 0, 0)]);
    expect(wanted(q).length).toBeGreaterThan(0);
  });

  test('a parent is never dropped while a visible child is missing, and the swap is whole', () => {
    const q = make();
    const s = source(q);
    s.ready.add(tileKey(4, 0, 0));
    for (const k of s.all(2)) s.ready.add(k);
    const chunks = s.all(0);
    // All but one chunk ready: zoomed in close (every page wants its chunks), the page with the missing one stays.
    for (const k of chunks) s.ready.add(k);
    s.ready.delete(tileKey(0, 5, 5));
    q.select(s.src, ortho(8));
    const d = drawn(q);
    expect(d).toContain(tileKey(2, 1, 1));
    for (let y = 4; y < 8; y++) for (let x = 4; x < 8; x++) expect(d).not.toContain(tileKey(0, x, y));
    expect(coverage(q).every((n) => n === 1)).toBe(true);
    expect(wanted(q)).toContain(tileKey(0, 5, 5));
    expect(q.holes).toBe(0);
    // Once it is in, the page gives way to all sixteen chunks in the same frame.
    s.ready.add(tileKey(0, 5, 5));
    q.select(s.src, ortho(8));
    expect(drawn(q)).not.toContain(tileKey(2, 1, 1));
    for (let y = 4; y < 8; y++) for (let x = 4; x < 8; x++) expect(drawn(q)).toContain(tileKey(0, x, y));
    expect(coverage(q).every((n) => n === 1)).toBe(true);
  });

  test('no holes: over random readiness and eyes, every chunk is covered by exactly one ready tile', () => {
    const q = make();
    let seed = 7;
    const rnd = (): number => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    for (let trial = 0; trial < 300; trial++) {
      const s = source(q);
      s.ready.add(tileKey(4, 0, 0));
      for (const k of [...s.all(2), ...s.all(0)]) if (rnd() < 0.7) s.ready.add(k);
      const view = rnd() < 0.5 ? ortho(rnd() * 10) : eye(rnd() * 256, 5 + rnd() * 600, rnd() * 256);
      q.select(s.src, view);
      expect(coverage(q).every((n) => n === 1)).toBe(true);
      for (const k of drawn(q)) expect(s.ready.has(k)).toBe(true);
      expect(q.holes).toBe(0);
    }
  });

  test('(Tiles 3) the view\'s four levels (blocks, vector tiles, pages, chunks) over a wider chart: no holes, nothing drawn unbuilt, coarser where farther', () => {
    // 64 × 64 chunks, as the 1024 chart: blocks 4 × 4, vector tiles 8 × 8, pages 16 × 16.
    const q = new Quadtree([4, 3, 2, 0], 64, 64, 0, 16);
    let seed = 11;
    const rnd = (): number => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    const err: Record<number, number> = { 0: 0, 2: 1.41, 3: 2, 4: 4.2 };
    const src = (ready: Set<number>): TileSource => ({ visible: () => true, ready: (k) => ready.has(k), stale: () => false, mustRefine: () => false, error: (k) => err[tileLevel(k)]! });
    const all: number[] = [];
    for (const L of [3, 2, 0]) for (let y = 0; y < 64 >> L; y++) for (let x = 0; x < 64 >> L; x++) all.push(tileKey(L, x, y));
    for (let trial = 0; trial < 200; trial++) {
      const ready = new Set<number>();
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) ready.add(tileKey(4, x, y));
      for (const k of all) if (rnd() < 0.75) ready.add(k);
      q.select(src(ready), eye(rnd() * 1024, 20 + rnd() * 600, rnd() * 1024, 700));
      const n = new Array<number>(64 * 64).fill(0);
      for (const k of Array.from(q.drawn.subarray(0, q.drawnCount))) {
        expect(ready.has(k)).toBe(true);
        const s = 1 << tileLevel(k);
        for (let y = tileY(k) * s; y < tileY(k) * s + s; y++) for (let x = tileX(k) * s; x < tileX(k) * s + s; x++) n[y * 64 + x]!++;
      }
      expect(n.every((c) => c === 1)).toBe(true);
      expect(q.holes).toBe(0);
    }
    // All built, an eye low over one corner: chunks near it, vector tiles at the far corner (ε·f/d ≤ τ there).
    const ready = new Set<number>(all);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) ready.add(tileKey(4, x, y));
    q.select(src(ready), eye(8, 40, 8, 700));
    const got = Array.from(q.drawn.subarray(0, q.drawnCount));
    expect(got).toContain(tileKey(0, 0, 0));
    expect(got).toContain(tileKey(3, 7, 7));
  });

  test('a child not visible does not hold the swap back, and is not drawn', () => {
    const q = make();
    const hidden = new Set<number>();
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (x > 0) hidden.add(tileKey(0, x, y));
    const s = source(q, { hidden });
    s.ready.add(tileKey(4, 0, 0));
    for (const k of s.all(2)) s.ready.add(k);
    for (const k of s.all(0)) if (!hidden.has(k)) s.ready.add(k);
    q.select(s.src, ortho(8));
    expect(drawn(q)).not.toContain(tileKey(2, 0, 0));
    expect(drawn(q)).toContain(tileKey(0, 0, 0));
    expect(drawn(q)).not.toContain(tileKey(0, 1, 0));
  });

  test('hysteresis: between τ / 1.33 and τ a tile keeps what it had', () => {
    const q = make();
    const s = source(q, { errors: { 4: 100, 2: 1 } });
    s.ready.add(tileKey(4, 0, 0));
    for (const k of [...s.all(2), ...s.all(0)]) s.ready.add(k);
    const page = tileKey(2, 0, 0);
    const between = (TAU + TAU / HYSTERESIS) / 2;
    q.select(s.src, ortho(TAU * 0.5));
    expect(drawn(q)).toContain(page);
    q.select(s.src, ortho(between));
    expect(drawn(q)).toContain(page);
    q.select(s.src, ortho(TAU * 1.1));
    expect(drawn(q)).not.toContain(page);
    q.select(s.src, ortho(between));
    expect(drawn(q)).not.toContain(page);
    q.select(s.src, ortho(TAU / HYSTERESIS - 0.05));
    expect(drawn(q)).toContain(page);
  });

  test('coarsening onto a parent not built yet keeps its children drawn and asks for it', () => {
    const q = make();
    const s = source(q);
    s.ready.add(tileKey(4, 0, 0));
    for (const k of s.all(0)) s.ready.add(k);
    // Pages not built: far out (a page would do) the chunks stay, and the pages are asked for.
    q.select(s.src, ortho(0.5));
    expect(drawn(q)).toContain(tileKey(0, 0, 0));
    expect(wanted(q)).toContain(tileKey(2, 0, 0));
    expect(coverage(q).every((n) => n === 1)).toBe(true);
  });

  test('a tile with a full chunk under it is always refined', () => {
    const q = make();
    const must = new Set([tileKey(4, 0, 0), tileKey(2, 0, 0)]);
    const s = source(q, { must });
    s.ready.add(tileKey(4, 0, 0));
    for (const k of [...s.all(2), ...s.all(0)]) s.ready.add(k);
    q.select(s.src, ortho(0.01));
    expect(drawn(q)).not.toContain(tileKey(2, 0, 0));
    expect(drawn(q)).toContain(tileKey(0, 0, 0));
    expect(drawn(q)).toContain(tileKey(2, 1, 0));
  });

  test('perspective: near pages refine, far ones stay coarse', () => {
    const q = make();
    const s = source(q);
    s.ready.add(tileKey(4, 0, 0));
    for (const k of [...s.all(2), ...s.all(0)]) s.ready.add(k);
    q.select(s.src, eye(10, 20, 10, 100));
    const d = drawn(q);
    expect(d).toContain(tileKey(0, 0, 0));
    expect(d).toContain(tileKey(2, 3, 3));
  });

  test("prefetch: a drawn tile's parent is built ahead only when a zoom out by half would draw it", () => {
    const q = make();
    const s = source(q);
    s.ready.add(tileKey(4, 0, 0));
    for (const k of s.all(0)) s.ready.add(k);
    q.select(s.src, ortho(8));
    expect(wanted(q).filter((k) => tileLevel(k) === 2)).toEqual([]);
    q.select(s.src, ortho(1.5));
    expect(wanted(q)).toContain(tileKey(2, 0, 0));
  });

  test('the build order: coarser before finer, and stale tiles are rebuilt behind what is missing', () => {
    const q = make();
    const s = source(q);
    s.ready.add(tileKey(4, 0, 0));
    s.ready.add(tileKey(2, 0, 0));
    s.stale.add(tileKey(4, 0, 0));
    q.select(s.src, ortho(0.5));
    const first = q.takeBest();
    expect(tileLevel(first)).toBe(2);
    const all: number[] = [first];
    for (let k = q.takeBest(); k >= 0; k = q.takeBest()) all.push(k);
    expect(all).toContain(tileKey(4, 0, 0));
    expect(q.takeBest()).toBe(-1);
  });
});
