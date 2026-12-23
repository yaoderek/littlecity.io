// (Platform 33) The search that looks toward its goal finds the very routes the one over the whole sea found.

import { afterAll, describe, expect, test } from 'vitest';
import { columnIndex, SIZE_X, SIZE_Z, setMapSize } from '@/core/grid';
import { clearRun, type Pt, waterRoute } from './waterway';

const wet = (m: Uint8Array, x: number, z: number): boolean => x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z && m[columnIndex(x, z)] === 1;

/** A straight run, every sample in order (as it was). */
function plainRun(m: Uint8Array, a: Pt, b: Pt, clear: number): boolean {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(len / 0.12));
  const nx = len > 0 ? -dz / len : 0, nz = len > 0 ? dx / len : 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = a[0] + dx * t, pz = a[1] + dz * t;
    for (const s of [-clear, 0, clear]) if (!wet(m, Math.floor(px + nx * s), Math.floor(pz + nz * s))) return false;
  }
  return true;
}

/** The search as it was: Dijkstra over the whole sea, the nearest column first and of two as near the smaller index. */
function plainRoute(m: Uint8Array, from: Pt, to: Pt, clear: number): Pt[] | null {
  const sx = Math.floor(from[0]), sz = Math.floor(from[1]);
  const tx = Math.floor(to[0]), tz = Math.floor(to[1]);
  if (!wet(m, sx, sz) || !wet(m, tx, tz)) return null;
  if (plainRun(m, from, to, clear)) return [from, to];
  const n = SIZE_X * SIZE_Z;
  const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  const start = columnIndex(sx, sz), goal = columnIndex(tx, tz);
  dist[start] = 0;
  const heap: [number, number][] = [[0, start]];
  const before = (a: number, b: number): boolean => heap[a]![0] < heap[b]![0] || (heap[a]![0] === heap[b]![0] && heap[a]![1] < heap[b]![1]);
  const push = (d: number, i: number): void => {
    heap.push([d, i]);
    for (let k = heap.length - 1; k > 0; ) {
      const p = (k - 1) >> 1;
      if (!before(k, p)) break;
      [heap[p], heap[k]] = [heap[k]!, heap[p]!];
      k = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0]!, last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let k = 0; ; ) {
        const l = 2 * k + 1, r = l + 1;
        let s = k;
        if (l < heap.length && before(l, s)) s = l;
        if (r < heap.length && before(r, s)) s = r;
        if (s === k) break;
        [heap[s], heap[k]] = [heap[k]!, heap[s]!];
        k = s;
      }
    }
    return top;
  };
  while (heap.length) {
    const [d, i] = pop();
    if (done[i]) continue;
    done[i] = 1;
    if (i === goal) break;
    const x = i % SIZE_X, z = (i - x) / SIZE_X;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        if (!wet(m, x + dx, z + dz)) continue;
        if (dx !== 0 && dz !== 0 && (!wet(m, x + dx, z) || !wet(m, x, z + dz))) continue;
        const j = columnIndex(x + dx, z + dz), nd = d + (dx !== 0 && dz !== 0 ? Math.SQRT2 : 1);
        if (nd < dist[j]!) {
          dist[j] = nd;
          prev[j] = i;
          push(nd, j);
        }
      }
  }
  if (prev[goal] === -1 && goal !== start) return null;
  const cols: Pt[] = [];
  for (let i = goal; i !== -1; i = prev[i]!) cols.push([(i % SIZE_X) + 0.5, Math.floor(i / SIZE_X) + 0.5]);
  cols.reverse();
  const pts: Pt[] = [from, ...cols.slice(1, -1), to];
  const out: Pt[] = [from];
  for (let i = 0; i < pts.length - 1; ) {
    let j = pts.length - 1;
    while (j > i + 1 && !plainRun(m, pts[i]!, pts[j]!, clear)) j--;
    out.push(pts[j]!);
    i = j;
  }
  return out;
}

/** A small generator, the same numbers every time. */
function numbers(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A sea with islands, walls with a gap, scattered rocks and pools. */
function seaOf(rnd: () => number): Uint8Array {
  const n = SIZE_X, m = new Uint8Array(n * n).fill(1);
  const land = (x: number, z: number): void => void (x >= 0 && z >= 0 && x < n && z < n && (m[columnIndex(x, z)] = 0));
  for (let k = 0; k < 3 + rnd() * 9; k++) {
    const cx = rnd() * n, cz = rnd() * n, r = 1 + rnd() * n * 0.16, q = 0.5 + rnd();
    for (let z = Math.floor(cz - r * q); z <= cz + r * q; z++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (((x - cx) / r) ** 2 + ((z - cz) / (r * q)) ** 2 < 1) land(x, z);
  }
  for (let k = 0; k < rnd() * 4; k++) {
    const at = Math.floor(rnd() * n), gap = Math.floor(rnd() * n), up = rnd() < 0.5, shut = rnd() < 0.2;
    for (let v = 0; v < n; v++) if (shut || Math.abs(v - gap) > 1) land(up ? at : v, up ? v : at);
  }
  for (let k = 0; k < rnd() * n; k++) land(Math.floor(rnd() * n), Math.floor(rnd() * n));
  return m;
}

const was = SIZE_X;
afterAll(() => setMapSize(was));

describe('the way through the water', () => {
  test('is the one the search of the whole sea found, on six hundred seas', () => {
    let found = 0, none = 0, straight = 0, turns = 0;
    for (const [size, seas] of [[24, 300], [48, 250], [128, 50]] as const) {
      setMapSize(size);
      for (let k = 0; k < seas; k++) {
        const rnd = numbers(size * 1000 + k), m = seaOf(rnd);
        for (let q = 0; q < 6; q++) {
          const on = rnd() < 0.5 ? 0.5 : rnd();
          const a: Pt = [Math.floor(rnd() * size) + on, Math.floor(rnd() * size) + on], b: Pt = [Math.floor(rnd() * size) + 0.5, Math.floor(rnd() * size) + 0.5];
          const clear = [0.15, 0.18, 0.2][q % 3]!;
          const now = waterRoute(m, a, b, clear);
          expect(now, `${size}/${k}/${q}`).toEqual(plainRoute(m, a, b, clear));
          expect(clearRun(m, a, b, clear)).toBe(plainRun(m, a, b, clear));
          if (!now) none++;
          else if (now.length === 2) straight++;
          else {
            found++;
            turns = Math.max(turns, now.length);
          }
        }
      }
    }
    // (And the seas ask something of it: ways round, ways shut, ways straight across.)
    expect(found).toBeGreaterThan(700);
    expect(none).toBeGreaterThan(300);
    expect(straight).toBeGreaterThan(300);
    expect(turns).toBeGreaterThan(8);
  });

  test('from and to the same column with land at its side', () => {
    setMapSize(24);
    const m = new Uint8Array(24 * 24).fill(1);
    m[columnIndex(4, 5)] = 0;
    for (const [a, b] of [[[5.1, 5.5], [5.1, 5.6]], [[5.05, 5.1], [5.9, 5.9]]] as [Pt, Pt][]) expect(waterRoute(m, a, b, 0.2)).toEqual(plainRoute(m, a, b, 0.2));
  });

  test('a pool shut off on a big sea is told without the whole sea', () => {
    setMapSize(512);
    const m = new Uint8Array(512 * 512).fill(1);
    for (let v = 300; v <= 320; v++) for (const [x, z] of [[300, v], [320, v], [v, 300], [v, 320]] as const) m[columnIndex(x, z)] = 0;
    expect(waterRoute(m, [40.5, 40.5], [310.5, 310.5])).toBeNull();
    expect(waterRoute(m, [310.5, 310.5], [40.5, 40.5])).toBeNull();
  });
});
