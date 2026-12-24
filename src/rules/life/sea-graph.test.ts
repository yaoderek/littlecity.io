// (Platform 09) The sea graph and the field, made faster, give the very same answers as before: the search as it
// was written before is kept here and the two are compared on whole graphs, on a town's map and on a 256 world;
// a big map's field read tile by tile is compared with the whole field, sample by sample.
import { afterAll, describe, expect, it } from 'vitest';
import { columnIndex, inScan, setMapSize, SIZE_X, SIZE_Z, withScanBox } from '@/core/grid';
import { rand } from '@/core/rand';
import { arrivalSteps, costAt, departureSteps, eagerSeaField, edgePoints, graphFrom, graphSteps, lazySeaField, planArrival, planDeparture, prevAt, routeTo, runToEnd, seaFieldUncached, wayToEdge, type Graph, type HullSize, type Mooring, type SeaField } from './ship-routes';

/** A graph as it was before Platform 14c: costs and the columns before, over the whole map. */
interface MapGraph {
  cost: Float64Array;
  prev: Int32Array;
}

afterAll(() => setMapSize(48));

/** The search as it was before Platform 09 (ship-routes.ts at b29c2018), word for word but for its name. */
function searchBefore(field: SeaField, sx: number, sz: number, r: number): MapGraph {
  const n = SIZE_X * SIZE_Z;
  const cost = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const g: MapGraph = { cost, prev };
  if (!inScan(sx, sz)) return g;
  // (Perf, Lights: each column's room is read once, not once for each of its eight neighbours, and the queue
  // is kept in typed arrays. The same order of settling as before: least cost first, then least column, a
  // total order, so the same graph. A ship leaving on a 256 world searched the whole sea: a 230 ms frame.)
  const room = new Float64Array(n).fill(NaN);
  const roomAt = (x: number, z: number): number => {
    const i = columnIndex(x, z);
    let v = room[i]!;
    if (v !== v) room[i] = v = field.at(x + 0.5, z + 0.5);
    return v;
  };
  const ok = (x: number, z: number): boolean => inScan(x, z) && roomAt(x, z) >= r;
  const start = columnIndex(sx, sz);
  cost[start] = 0;
  let hd = new Float64Array(1024), hi = new Int32Array(1024);
  let size = 0;
  const less = (a: number, b: number): boolean => hd[a]! < hd[b]! || (hd[a] === hd[b] && hi[a]! < hi[b]!);
  const swap = (a: number, b: number): void => {
    const d = hd[a]!, i = hi[a]!;
    hd[a] = hd[b]!;
    hi[a] = hi[b]!;
    hd[b] = d;
    hi[b] = i;
  };
  const push = (d: number, i: number): void => {
    if (size === hd.length) {
      const nd = new Float64Array(size * 2), ni = new Int32Array(size * 2);
      nd.set(hd);
      ni.set(hi);
      hd = nd;
      hi = ni;
    }
    hd[size] = d;
    hi[size] = i;
    for (let k = size++; k > 0; ) {
      const p = (k - 1) >> 1;
      if (!less(k, p)) break;
      swap(k, p);
      k = p;
    }
  };
  /** Takes the least off the queue into slot `size` (read hd[size], hi[size] after). */
  const pop = (): void => {
    swap(0, --size);
    for (let k = 0; ; ) {
      const l = 2 * k + 1, rr = l + 1;
      let s = k;
      if (l < size && less(l, s)) s = l;
      if (rr < size && less(rr, s)) s = rr;
      if (s === k) break;
      swap(k, s);
      k = s;
    }
  };
  push(0, start);
  const done = new Uint8Array(n);
  while (size > 0) {
    pop();
    const d = hd[size]!, i = hi[size]!;
    if (done[i]) continue;
    done[i] = 1;
    const x = i % SIZE_X, z = (i - x) / SIZE_X;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const ax = x + dx, az = z + dz;
        if (!ok(ax, az)) continue;
        if (dx !== 0 && dz !== 0 && (!ok(x + dx, z) || !ok(x, z + dz))) continue;
        const j = columnIndex(ax, az);
        // Dearer where the water is tight: ships keep to the middle of a channel and well off the land.
        const nd = d + (dx !== 0 && dz !== 0 ? Math.SQRT2 : 1) * (1 + 1.5 * Math.max(0, r + 1.5 - roomAt(ax, az)));
        if (nd < cost[j]!) {
          cost[j] = nd;
          prev[j] = i;
          push(nd, j);
        }
      }
    }
  }
  return g;
}


/** Islands: round blobs of land and a few single columns (piers, hulls), seeded. */
function islands(seed: number, n: number): Uint8Array {
  const m = new Uint8Array(SIZE_X * SIZE_Z);
  for (let k = 0; k < n; k++) {
    const cx = rand(seed, 'x', k) * SIZE_X, cz = rand(seed, 'z', k) * SIZE_Z, r = 1 + rand(seed, 'r', k) * SIZE_X * 0.08;
    for (let z = Math.max(0, Math.floor(cz - r)); z < Math.min(SIZE_Z, cz + r); z++) for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(SIZE_X, cx + r); x++) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) < r) m[columnIndex(x, z)] = 1;
  }
  for (let k = 0; k < n * 3; k++) m[Math.floor(rand(seed, 'pier', k) * m.length)] = 1;
  return m;
}

function sameGraph(a: MapGraph, b: Graph): void {
  let costs = 0, prevs = 0;
  for (let z = 0; z < SIZE_Z; z++) {
    for (let x = 0; x < SIZE_X; x++) {
      const i = columnIndex(x, z);
      if (!Object.is(a.cost[i], costAt(b, x, z))) costs++;
      if (a.prev[i] !== prevAt(b, x, z)) prevs++;
    }
  }
  expect([costs, prevs]).toEqual([0, 0]);
}

/** A start out on open water. */
function openAt(f: SeaField, seed: number): [number, number] {
  for (let k = 0; k < 400; k++) {
    const x = Math.floor(rand(seed, 'sx', k) * SIZE_X), z = Math.floor(rand(seed, 'sz', k) * SIZE_Z);
    if (inScan(x, z) && f.at(x + 0.5, z + 0.5) > 2.5) return [x + 0.3, z + 0.7];
  }
  return [1.5, 1.5];
}

describe('the sea graph (Platform 09)', () => {
  for (const size of [48, 96, 256]) {
    it(`is the very same graph as before on a ${size} map`, () => {
      setMapSize(size);
      for (let seed = 1; seed <= (size === 256 ? 3 : 6); seed++) {
        const m = islands(seed * 31 + size, size === 256 ? 40 : 8);
        for (const r of [0.75, 1.27, 1.6]) {
          const f = seaFieldUncached(m.slice());
          const from = openAt(f, seed);
          const before = searchBefore(seaFieldUncached(m.slice()), Math.floor(from[0]), Math.floor(from[1]), r);
          sameGraph(before, graphFrom(f, from, r));
        }
      }
    });
  }

  it('is the very same graph inside a scan box (a district)', () => {
    setMapSize(96);
    const m = islands(5, 10);
    withScanBox(20, 10, 80, 70, () => {
      const f = seaFieldUncached(m.slice());
      const from = openAt(f, 9);
      const g = graphFrom(f, from, 1.1);
      expect(g.cost.filter((c) => c < Infinity).length).toBeGreaterThan(500);
      // (Platform 14c) It keeps the box's columns only.
      expect(g.cost.length).toBe(60 * 60);
      sameGraph(searchBefore(seaFieldUncached(m.slice()), Math.floor(from[0]), Math.floor(from[1]), 1.1), g);
    });
  });
});

describe('the sea field (Platform 09)', () => {
  it('a 256 world read tile by tile is the whole field, sample by sample, and a column reads as its middle', () => {
    setMapSize(256);
    const m = islands(77, 60);
    const whole = eagerSeaField(m);
    const tiled = lazySeaField(m);
    for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) {
      const c = tiled.col(x, z);
      if (c !== tiled.at(x + 0.5, z + 0.5) || c !== whole.col(x, z)) expect([x, z, c, tiled.at(x + 0.5, z + 0.5), whole.col(x, z)]).toBe(null);
    }
    // Every tile now worked out: every sample the same.
    tiled.at(SIZE_X, SIZE_Z);
    let differ = 0;
    const got = tiled.dist;
    for (let i = 0; i < whole.dist.length; i++) if (whole.dist[i] !== got[i]) differ++;
    expect(differ).toBe(0);
  });

  it('a field that borrows tiles from one on nearly the same shore is still its own field, sample by sample', () => {
    setMapSize(256);
    const before = islands(78, 60);
    withScanBox(0, 0, 256, 256, () => {
      const donor = lazySeaField(before);
      // Half its tiles worked out, as a ship's plan leaves them.
      for (let z = 0; z < 128; z++) for (let x = 0; x < SIZE_X; x += 4) donor.col(x, z);
      for (const changes of [[], [[40, 40]], [[40, 40], [41, 40], [200, 20], [15, 255], [255, 100]], [[100, 47], [100, 48], [128, 96]]]) {
        const m = before.slice();
        for (const [x, z] of changes) m[columnIndex(x!, z!)] ^= 1;
        const whole = eagerSeaField(m);
        const borrowed = lazySeaField(m, donor);
        borrowed.at(SIZE_X, SIZE_Z);
        for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) borrowed.col(x, z);
        let differ = 0;
        const got = borrowed.dist;
        for (let i = 0; i < whole.dist.length; i++) if (whole.dist[i] !== got[i]) differ++;
        expect(differ).toBe(0);
      }
    });
  });
});

describe('a way out worked in steps (Platform 09b)', () => {
  it('is the very same voyage as planDeparture asked whole, however many steps it was worked before', () => {
    const h: HullSize = { stern: -1.6, bow: 2.4, halfBeam: 0.7 };
    let stepped = 0, found = 0;
    for (const size of [48, 96]) {
      setMapSize(size);
      for (let seed = 1; seed <= 4; seed++) {
        const mask = islands(seed * 7 + size, size === 96 ? 10 : 5);
        const at = openAt(seaFieldUncached(mask.slice()), seed);
        const yaw = rand(seed, 'yaw') * Math.PI * 2;
        const ox = Math.cos(yaw), oz = -Math.sin(yaw);
        const m: Mooring = { x: at[0], z: at[1], yaw, wx: at[0] + ox * 0.4, wz: at[1] + oz * 0.4, ox, oz };
        for (const avoid of [-1, seed % 4]) {
          const whole = planDeparture(seaFieldUncached(mask.slice()), h, m, 1.5, 0.35, 0.4, avoid);
          for (const k of [0, 1, 3, 100]) {
            const steps = departureSteps(seaFieldUncached(mask.slice()), h, m, 1.5, 0.35, 0.4, avoid);
            let s = 0;
            let v: ReturnType<typeof planDeparture> | undefined;
            for (; s < k; s++) {
              const r = steps.next();
              if (r.done) {
                v = r.value;
                break;
              }
            }
            if (s > 0) stepped++;
            expect(v === undefined ? runToEnd(steps) : v).toEqual(whole);
          }
          if (whole) found++;
        }
      }
    }
    expect(stepped).toBeGreaterThan(0);
    expect(found).toBeGreaterThan(4);
  });
});

describe('a way in worked in steps (Platform 23)', () => {
  it('is the very same voyage as planArrival asked whole, however many steps it was worked before', () => {
    const h: HullSize = { stern: -1.6, bow: 2.4, halfBeam: 0.7 };
    let stepped = 0, found = 0;
    for (const size of [48, 96]) {
      setMapSize(size);
      for (let seed = 1; seed <= 4; seed++) {
        const mask = islands(seed * 7 + size, size === 96 ? 10 : 5);
        const at = openAt(seaFieldUncached(mask.slice()), seed);
        const yaw = rand(seed, 'yaw') * Math.PI * 2;
        const ox = Math.cos(yaw), oz = -Math.sin(yaw);
        const m: Mooring = { x: at[0], z: at[1], yaw, wx: at[0] + ox * 0.4, wz: at[1] + oz * 0.4, ox, oz };
        for (const avoid of [-1, seed % 4]) {
          const whole = planArrival(seaFieldUncached(mask.slice()), h, m, 1.5, 0.35, 0.4, avoid);
          for (const k of [0, 1, 3, 100]) {
            const steps = arrivalSteps(seaFieldUncached(mask.slice()), h, m, 1.5, 0.35, 0.4, avoid);
            let s = 0;
            let v: ReturnType<typeof planArrival> | undefined;
            for (; s < k; s++) {
              const r = steps.next();
              if (r.done) {
                v = r.value;
                break;
              }
            }
            if (s > 0) stepped++;
            expect(v === undefined ? runToEnd(steps) : v).toEqual(whole);
          }
          if (whole) found++;
        }
      }
    }
    expect(stepped).toBeGreaterThan(0);
    expect(found).toBeGreaterThan(4);
  });

  it('(Platform 33) the way out to the nearest edge, searched only so far, is the very one by the whole graph', () => {
    setMapSize(96);
    let found = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const mask = islands(seed, 10 + seed), field = seaFieldUncached(mask);
      for (let k = 0; k < 6; k++) {
        const from = openAt(field, seed * 7 + k), r = k % 2 ? 0.45 : 0.9;
        const g = graphFrom(seaFieldUncached(mask), from, r);
        const cost = (e: { x: number; z: number }): number => costAt(g, Math.floor(e.x), Math.floor(e.z));
        const end = edgePoints(field, 1.4, r).filter((e) => cost(e) < Infinity).sort((p, q) => cost(p) - cost(q))[0];
        const way = runToEnd(wayToEdge(field, from, 1.4, r));
        if (end) found++;
        expect(way).toEqual(end ? { end, route: routeTo(g, from, [end.x, end.z]) } : null);
      }
    }
    expect(found).toBeGreaterThan(20);
    // One shut in by land has none.
    const pond = new Uint8Array(96 * 96).fill(1);
    for (let z = 40; z < 50; z++) for (let x = 40; x < 50; x++) pond[columnIndex(x, z)] = 0;
    expect(runToEnd(wayToEdge(seaFieldUncached(pond), [45.5, 45.5], 1.4, 0.45))).toBeNull();
  });

  it('a search of more than a part of the sea pauses, and finds the very same graph', () => {
    setMapSize(96);
    const field = seaFieldUncached(islands(3, 10));
    const from = openAt(field, 2);
    const steps = graphSteps(field, from, 0.9);
    let n = 0, r = steps.next();
    while (!r.done) {
      n++;
      r = steps.next();
    }
    expect(n).toBeGreaterThan(0);
    const whole = graphFrom(seaFieldUncached(islands(3, 10)), from, 0.9);
    expect([...r.value.cost]).toEqual([...whole.cost]);
    expect([...r.value.prev]).toEqual([...whole.prev]);
  });
});
