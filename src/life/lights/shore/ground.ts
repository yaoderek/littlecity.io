// A ripe grower's ground (discovery-a mend 12). Owner: Shore. Pure.
//
// While a grower is ripe, a click anywhere on its ground gathers it, whatever piece is in hand, and never
// builds there (a House dropped on a ripe orchard once turned its apple trees into cypresses). The ground is
// the grower's own footprint (an orchard's trees, a field's squares, a pier's deck), each column a low box
// from the ground up: as tall as a tree where trees grow, a crop's height elsewhere, so a click meant for a
// house standing behind a field still reaches the house.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { ProducerKind } from '@/empire/lights-api';

export interface V3 {
  x: number;
  y: number;
  z: number;
}

/** How tall a grower's ground is for a click (world units over its cells). */
export function groundHeight(kind: ProducerKind): number {
  return kind === 'orchard' ? 1.5 : kind === 'hives' ? 0.6 : 0.35;
}

/** Where a ray (origin o, unit direction d) first meets an axis-aligned box, or null. */
export function hitBox(o: V3, d: V3, lo: V3, hi: V3): number | null {
  let t0 = 0, t1 = Infinity;
  for (const a of ['x', 'y', 'z'] as const) {
    if (Math.abs(d[a]) < 1e-9) {
      if (o[a] < lo[a] || o[a] > hi[a]) return null;
      continue;
    }
    let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a];
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0;
}

/** How far along the ray a grower's ground is first met (its cells, as columns of `height`), or null. */
export function hitGround(o: V3, d: V3, cells: readonly CellKey[], height: number): number | null {
  let best: number | null = null;
  const seen = new Set<number>();
  for (const c of cells) {
    const x = keyX(c), z = keyZ(c), y = keyY(c) * CELL_H;
    const k = x * 4096 + z;
    if (seen.has(k)) continue;
    seen.add(k);
    const t = hitBox(o, d, { x, y: y - 0.05, z }, { x: x + 1, y: y + height, z: z + 1 });
    if (t !== null && (best === null || t < best)) best = t;
  }
  return best;
}

/**
 * The ripe grower whose ground a ray meets first: `footprint(key)` gives each ripe one's cells (null: not
 * found). A bubble over it is a tap target of its own and nearer the eye, so it still wins.
 */
export function ripeGroundAt(o: V3, d: V3, ripe: readonly { key: string; kind: ProducerKind }[], footprint: (key: string) => readonly CellKey[] | null): { key: string; t: number } | null {
  let best: { key: string; t: number } | null = null;
  for (const r of ripe) {
    const cells = footprint(r.key);
    if (!cells || cells.length === 0) continue;
    const t = hitGround(o, d, cells, groundHeight(r.kind));
    if (t !== null && (!best || t < best.t)) best = { key: r.key, t };
  }
  return best;
}
