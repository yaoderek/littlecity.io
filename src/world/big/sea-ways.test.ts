// The ways over the sea (./finds.ts `seaPath`, ./towns.ts `traderWay`): the very columns the search as first written gave,
// for a world is made by them and a game's ships sail them; found without reading the whole chart first (Platform 33).
import { describe, expect, test } from 'vitest';
import { distanceToLand, landDistance, seaPath } from './finds';
import { traderSea, traderWay } from './towns';

class Heap {
  private c: number[] = [];
  private i: number[] = [];
  get size(): number {
    return this.c.length;
  }
  push(cost: number, idx: number): void {
    const c = this.c, i = this.i;
    c.push(cost);
    i.push(idx);
    let k = c.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (c[p]! <= c[k]!) break;
      [c[p], c[k]] = [c[k]!, c[p]!];
      [i[p], i[k]] = [i[k]!, i[p]!];
      k = p;
    }
  }
  pop(): [number, number] {
    const c = this.c, i = this.i;
    const top: [number, number] = [c[0]!, i[0]!];
    const lc = c.pop()!, li = i.pop()!;
    if (c.length) {
      c[0] = lc;
      i[0] = li;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < c.length && c[l]! < c[m]!) m = l;
        if (r < c.length && c[r]! < c[m]!) m = r;
        if (m === k) break;
        [c[m], c[k]] = [c[k]!, c[m]!];
        [i[m], i[k]] = [i[k]!, i[m]!];
        k = m;
      }
    }
    return top;
  }
}

/** The search as it was first written: the ways drawn since are the same, column for column. */
function firstPath(size: number, dl: Uint8Array, open: (i: number) => boolean, from: number, goal: (i: number) => boolean): number[] | null {
  const cost = new Float64Array(size * size).fill(Infinity);
  const prev = new Int32Array(size * size).fill(-1);
  const h = new Heap();
  cost[from] = 0;
  h.push(0, from);
  while (h.size) {
    const [c0, c] = h.pop();
    if (c0 > cost[c]!) continue;
    if (goal(c)) {
      const out: number[] = [];
      for (let k = c; k >= 0; k = prev[k]!) out.push(k);
      return out.reverse();
    }
    const x = c % size, z = (c - x) / size;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const xx = x + dx, zz = z + dz;
      if (xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
      const m = xx + zz * size;
      if (!open(m)) continue;
      const far = dl[m]!;
      const step = (dx && dz ? Math.SQRT2 : 1) * (far > 8 ? 1 + (far - 8) * 0.12 : 1);
      const nc = c0 + step;
      if (nc < cost[m]!) {
        cost[m] = nc;
        prev[m] = c;
        h.push(nc, m);
      }
    }
  }
  return null;
}


const N = 72;
let seed = 1;
const rnd = (): number => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
/** Sea with islands and walls in it. */
function chart(): Uint8Array {
  const h = new Uint8Array(N * N);
  for (let k = 0; k < 14; k++) {
    const x = Math.floor(rnd() * N), z = Math.floor(rnd() * N), w = 1 + Math.floor(rnd() * (k % 3 ? 5 : 24)), d = 1 + Math.floor(rnd() * (k % 3 ? 5 : 2));
    for (let zz = z; zz < Math.min(N, z + d); zz++) for (let xx = x; xx < Math.min(N, x + w); xx++) h[xx + zz * N] = 1;
  }
  return h;
}
const water = (h: Uint8Array): number => {
  for (;;) {
    const c = Math.floor(rnd() * N * N);
    if (h[c] === 0) return c;
  }
};

describe('the ways over the sea', () => {
  test('are column for column those of the search as first written', () => {
    let found = 0;
    for (let k = 0; k < 120; k++) {
      const h = chart(), dl = distanceToLand(h, N), from = water(h), to = water(h), near = k % 4 === 0 ? 5 : 0;
      const open = (c: number): boolean => h[c] === 0 && (dl[c]! >= 1 + (k % 3) || c === to);
      const goal = (c: number): boolean => (near ? Math.hypot((c % N) - (to % N), Math.floor(c / N) - Math.floor(to / N)) <= near : c === to);
      const was = firstPath(N, dl, open, from, goal);
      expect(seaPath(N, dl, open, from, goal)).toEqual(was);
      if (was) found++;
    }
    expect(found).toBeGreaterThan(30);
    expect(found).toBeLessThan(120);
  });

  test('a trader’s way too, with the distances kept, and none where her berth lies in a pool of its own', () => {
    let none = 0;
    for (let k = 0; k < 120; k++) {
      const h = chart(), from = water(h), to = water(h), built = new Set(Array.from({ length: 12 }, () => water(h)));
      const { dl, open } = traderSea(h, N, built);
      const was = firstPath(N, dl, (c) => c === from || c === to || open(c), from, (c) => c === to);
      expect(traderWay(h, N, built, from, to)).toEqual(was);
      expect(traderWay(h, N, built, from, to, landDistance(h, N))).toEqual(was);
      if (!was) none++;
    }
    expect(none).toBeGreaterThan(5);
  });

  test('the distances are kept for as long as the heights are the same', () => {
    const h = chart(), was = landDistance(h, N);
    expect(landDistance(h, N)).toBe(was);
    expect(landDistance(h, N, 16)).toEqual(distanceToLand(h, N, 16));
    expect(landDistance(h, N)).toBe(was);
    const next = chart();
    expect(landDistance(next, N)).toEqual(distanceToLand(next, N));
  });
});
