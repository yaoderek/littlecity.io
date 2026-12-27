// A* over the sea's columns where every column has its own weight (Sea 48: ./way-home.ts). Pure. Owner: Sea.
// (./sea-way.ts is the shortest way, every step alike; this one goes round what counts for more.)

const DX = [-1, 1, -1, 1, 0, -1, 1, 0], DZ = [-1, -1, 1, 1, -1, 0, 0, 1];

/** Columns gone on from before it rests: a millisecond or three. */
const PIECE = 6000;

/**
 * The columns of the lightest way from the column of `from` to any within `reach` of `to`, both ends in it; null: none.
 * `weigh`: what a step onto a column counts for, times its length (1 at the least), or 0: shut. A piece at a time: it rests
 * after every PIECE columns.
 */
export function* seaStep(size: number, from: { x: number; z: number }, to: { x: number; z: number }, reach: number, weigh: (c: number) => number): Generator<void, number[] | null> {
  const gx = to.x - 0.5, gz = to.z - 0.5, start = Math.floor(from.x) + Math.floor(from.z) * size;
  const cost = new Float32Array(size * size), by = new Uint8Array(size * size), shut = new Uint8Array(size * size);
  const keys: number[] = [], cols: number[] = [];
  const push = (key: number, c: number): void => {
    let k = keys.length;
    keys.push(key);
    cols.push(c);
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (keys[p]! <= key) break;
      keys[k] = keys[p]!;
      cols[k] = cols[p]!;
      k = p;
    }
    keys[k] = key;
    cols[k] = c;
  };
  const pop = (): number => {
    const top = cols[0]!, key = keys.pop()!, c = cols.pop()!, n = keys.length;
    if (!n) return top;
    let k = 0;
    for (;;) {
      let m = 2 * k + 1;
      if (m >= n) break;
      if (m + 1 < n && keys[m + 1]! < keys[m]!) m++;
      if (keys[m]! >= key) break;
      keys[k] = keys[m]!;
      cols[k] = cols[m]!;
      k = m;
    }
    keys[k] = key;
    cols[k] = c;
    return top;
  };
  const rest = (x: number, z: number): number => {
    const a = Math.abs(x - gx), b = Math.abs(z - gz);
    return Math.max(0, Math.max(a, b) + 0.41421 * Math.min(a, b) - reach * 1.0824);
  };
  cost[start] = 1;
  push(0, start);
  for (let n = 1; keys.length; n++) {
    if (n % PIECE === 0) yield;
    const c = pop();
    // (1: come to, 2: gone on from.)
    if (shut[c] === 2) continue;
    shut[c] = 2;
    const x = c % size, z = (c - x) / size, g = cost[c]!;
    if (Math.hypot(x - gx, z - gz) <= reach) {
      const out = [c];
      for (let m = c; m !== start; ) {
        const k = by[m]! - 1;
        m -= DX[k]! + DZ[k]! * size;
        out.push(m);
      }
      return out.reverse();
    }
    for (let k = 0; k < 8; k++) {
      const xx = x + DX[k]!, zz = z + DZ[k]!;
      if (xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
      const m = xx + zz * size;
      if (shut[m] === 2) continue;
      const w = weigh(m);
      if (w === 0) {
        shut[m] = 2;
        continue;
      }
      const ng = g + w * (k < 4 ? 1.41421 : 1), had = cost[m]!;
      if (had !== 0 && had <= ng) continue;
      cost[m] = ng;
      by[m] = k + 1;
      push(ng + rest(xx, zz), m);
    }
  }
  return null;
}
