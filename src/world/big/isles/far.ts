// The far sea's ordinary islands remade (World 23), land 6: each island too small to have a range of its own is given a
// kind of its water, its ground and what stands on it made anew, its coast the same to the column (every way between
// islands, every mooring and race course stays). One with a place or a lookout on it keeps its ground too, and is only
// dressed. The karst towers are left as they are. Owner: World. Pure.
//
// Works on the chart as designed (../geography/geography.ts moves the islands with their blocks).

import { waterWarmth } from '@/core/warmth';
import { rand } from '@/core/rand';
import { arranged, BLOCK } from '../chart';
import { island, type IsleKind } from './isle';
import { laidAt, type LaidIsle } from './lay';
import { FAR_ISLES, farIslet, unlike } from './waters';

/** Columns of land an ordinary island has, and an islet at most. One up to `great` keeps its ground and is only dressed, and that only if it is bare: fewer trees of its own than `bare` of its columns. */
const SIZE = { least: 12, islet: 90, most: 1400, great: 7000, bare: 0.03 } as const;

export function remadeIsles(o: { size: number; height: Uint8Array; material: Uint8Array; keep: readonly { x: number; z: number; r: number }[]; karst: Uint8Array; trees: Iterable<number> }): { list: LaidIsle[]; own: Uint8Array } {
  const { size, height, material } = o, N = size * size;
  const seen = new Uint8Array(N), own = new Uint8Array(N), list: LaidIsle[] = [];
  const wooded = new Uint8Array(N);
  for (const k of o.trees) wooded[k] = 1;
  /** How many islands and islets each block has had. */
  const had = new Map<number, number>(), made: { kind: IsleKind; x: number; z: number }[] = [];
  for (let k0 = 0; k0 < N; k0++) {
    if (seen[k0] || !height[k0]) continue;
    const cells = [k0];
    seen[k0] = 1;
    let x0 = size, z0 = size, x1 = 0, z1 = 0, karst = false;
    for (let i = 0; i < cells.length; i++) {
      const k = cells[i]!, x = k % size, z = (k - x) / size;
      [x0, z0, x1, z1] = [Math.min(x0, x), Math.min(z0, z), Math.max(x1, x), Math.max(z1, z)];
      if (o.karst[k]) karst = true;
      for (const e of [k - 1, k + 1, k - size, k + size]) if (height[e] && !seen[e]) {
        seen[e] = 1;
        cells.push(e);
      }
    }
    if (karst || cells.length < SIZE.least || cells.length > SIZE.great) continue;
    const big = cells.length > SIZE.most;
    if (big && cells.reduce((s, k) => s + wooded[k]!, 0) > SIZE.bare * cells.length) continue;
    // Its grid: square, with room for a jetty.
    const n = Math.max(x1 - x0, z1 - z0) + 1 + 10, gx = x0 - 5, gz = z0 - 5, land = new Uint8Array(n * n);
    if (gx < 0 || gz < 0 || gx + n > size || gz + n > size) continue;
    for (const k of cells) land[(k % size) - gx + (Math.floor(k / size) - gz) * n] = 1;
    const [ax, az] = arranged(gx + (n >> 1), gz + (n >> 1)), bx = Math.floor(ax / BLOCK), bz = Math.floor(az / BLOCK), of = FAR_ISLES[bz]![bx]!;
    if (!of.length) continue;
    const islet = cells.length < SIZE.islet, b = bx + bz * 4 + (islet ? 16 : 0), nth = had.get(b) ?? 0;
    had.set(b, nth + 1);
    const near = o.keep.filter((a) => a.x + a.r > gx && a.x - a.r < gx + n && a.z + a.r > gz && a.z - a.r < gz + n && cells.some((k) => Math.hypot((k % size) - a.x, Math.floor(k / size) - a.z) < a.r + 6));
    const seed = Math.floor(rand(2323, gx, gz) * 1e9), front = rand(seed, 'front') * Math.PI * 2;
    const ground = near.length || big ? Uint8Array.from(land, (l, i) => (l ? height[gx + (i % n) + (gz + Math.floor(i / n)) * size]! : 0)) : undefined;
    let kind = islet && nth % 3 !== 2 ? farIslet(waterWarmth(ax, az)) : unlike(of, nth, gx + n / 2, gz + n / 2, made);
    // (Ground that is kept has no pools: a wood there.)
    if (ground && kind === 'marsh') kind = 'wood';
    made.push({ kind, x: gx + n / 2, z: gz + n / 2 });
    const isle = island(kind, n, n, land, front, seed, (x, z) => near.some((a) => Math.hypot(gx + x - a.x, gz + z - a.z) < a.r + 3), ground);
    for (const k of cells) {
      const i = (k % size) - gx + (Math.floor(k / size) - gz) * n;
      if (!big) {
        height[k] = isle.height[i]!;
        material[k] = isle.material[i]!;
      }
      own[k] = 1;
    }
    list.push(laidAt(isle, gx, gz));
  }
  return { list, own };
}
