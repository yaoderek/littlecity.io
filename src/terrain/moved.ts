// Which columns differ between two islands: their height, their ground or their shelf. After a dab of Dig or Raise the view,
// life, the districts and the rivers each ask it of the same two islands, and each went through the chart's million columns
// for the one or two that moved. Asked once, and remembered for the last two islands. Owner: Logic (Perf).

import type { Terrain } from '@/core/world';

/** So many columns moved are a blast's or a stroke of the land tools; more is another island, and all of it is looked at. */
const MOST_COLUMNS = 2000;

let last: { a: Terrain; b: Terrain; moved: readonly number[] | null } | null = null;

/** Known to whoever made island `b` from `a`: only these may differ (told so, they are looked at and no others). */
export function noteMoved(a: Terrain, b: Terrain, among: readonly number[]): void {
  if (among.length > MOST_COLUMNS) return;
  const cols = [...new Set(among)].sort((p, q) => p - q);
  last = { a, b, moved: cols.filter((i) => a.height[i] !== b.height[i] || a.material[i] !== b.material[i] || a.shelf?.[i] !== b.shelf?.[i]) };
}

/** The columns that differ, ascending, or null: another chart, or too many. */
export function movedColumns(a: Terrain, b: Terrain): readonly number[] | null {
  if (a === b) return [];
  if (last && ((last.a === a && last.b === b) || (last.a === b && last.b === a))) return last.moved;
  const moved = scan(a, b);
  last = { a, b, moved };
  return moved;
}

function scan(a: Terrain, b: Terrain): number[] | null {
  if (a.seed !== b.seed || a.height.length !== b.height.length || !a.shelf !== !b.shelf) return null;
  const pairs: [ArrayLike<number>, ArrayLike<number>][] = [[a.height, b.height], [a.material, b.material]];
  if (a.shelf && b.shelf && a.shelf !== b.shelf) pairs.push([a.shelf, b.shelf]);
  const n = a.height.length, out: number[] = [];
  const at = (i: number): boolean => !pairs.some(([p, q]) => p[i] !== q[i]) || out.push(i) <= MOST_COLUMNS;
  const { height: ha, material: ma } = a, { height: hb, material: mb } = b;
  // (Four columns at a time where the tables allow.)
  const words = pairs.length === 2 && [ha, hb, ma, mb].every((v) => v.byteOffset % 4 === 0) ? n >> 2 : 0;
  if (words) {
    const [h, k, m, o] = [ha, hb, ma, mb].map((v) => new Uint32Array(v.buffer, v.byteOffset, words)) as [Uint32Array, Uint32Array, Uint32Array, Uint32Array];
    for (let w = 0; w < words; w++) {
      if (h[w] === k[w] && m[w] === o[w]) continue;
      for (let i = w * 4; i < w * 4 + 4; i++) if (!at(i)) return null;
    }
  }
  for (let i = words * 4; i < n; i++) if (!at(i)) return null;
  return out;
}
