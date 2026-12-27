// Which areas she has really sailed in, read out of what an older save has seen (Sea 49; the director, 2026-12-27: nothing is
// paid for water she never sailed). Pure.
//
// What is seen is seen for many reasons: clear land looks eight columns round itself, a rocket or a ruin's top opens a round
// piece of sea, and her boat opens a lane eighteen columns to each side of her (src/empire/voyage/voyage.ts SAIL_SIGHT). Only
// the lane has a long line down its middle, as far from the unseen as she looks: that line is where she sailed. What a light
// reaches, or lies beside, is no sign either way and is left out.

import type { AreaMap } from '@/world/big/areas';

/** Columns between the points looked at; how far (in those) the unseen must lie; to each side, how far it is compared, and by how much nearer it must be there. */
const STEP = 2, DEEP = 7, SIDE = 2, FALL = 1;
/** Columns of her way that must lie in an area. */
const LONG = 14;
const WAYS = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;

/** For each area: did she sail in it? `seen` and `clear` are the light field's, by column. */
export function sailedIn(map: AreaMap, size: number, seen: (x: number, z: number) => boolean, clear: (x: number, z: number) => boolean): boolean[] {
  const n = Math.floor(size / STEP), d = new Float32Array(n * n).fill(1e6), D = Math.SQRT2;
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (!seen(x * STEP, z * STEP) || clear(x * STEP, z * STEP)) d[z * n + x] = 0;
  // How far each point lies from the nearest that is not seen: once down the chart, once up.
  const near = (i: number, x: number, z: number, dx: number, dz: number, far: number): void => {
    if (x + dx >= 0 && x + dx < n && z + dz >= 0 && z + dz < n) d[i] = Math.min(d[i]!, d[i + dx + dz * n]! + far);
  };
  for (const s of [-1, 1])
    for (let k = 0; k < n * n; k++) {
      const i = s < 0 ? k : n * n - 1 - k, x = i % n, z = (i - x) / n;
      if (d[i] === 0) continue;
      near(i, x, z, s, 0, 1);
      near(i, x, z, 0, s, 1);
      near(i, x, z, s, s, D);
      near(i, x, z, -s, s, D);
    }
  const box = map.list.map(() => [Infinity, Infinity, -Infinity, -Infinity]);
  for (let z = SIDE; z < n - SIDE; z++)
    for (let x = SIDE; x < n - SIDE; x++) {
      const v = d[z * n + x]!;
      if (v < DEEP || v >= 1e5) continue;
      if (!WAYS.some(([a, b]) => { const o = (a + b * n) * SIDE, i = z * n + x; return v - d[i + o]! >= FALL && v - d[i - o]! >= FALL; })) continue;
      const b = box[map.at(x * STEP, z * STEP)];
      if (!b) continue;
      b[0] = Math.min(b[0]!, x);
      b[1] = Math.min(b[1]!, z);
      b[2] = Math.max(b[2]!, x);
      b[3] = Math.max(b[3]!, z);
    }
  return box.map(([x0, z0, x1, z1]) => Math.max(x1! - x0!, z1! - z0!) * STEP >= LONG);
}
