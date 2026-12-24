// Where her town looks out to sea (Slice 06): the shore the raid's film is played on, found in the town as it stands.
// Pure of the clock; asked once as the film is laid. Owner: Slice.

import { CELL_H, columnIndex, inColumnBounds, key, keyX, keyY, keyZ } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import { raidsOf } from '@/life/raid/raids';

export interface At {
  x: number;
  y: number;
  z: number;
}
export interface Shore {
  /** Where the alarm bell stands, and where people stand by it. */
  bell: At;
  people: readonly At[];
  /** The way out to sea from it (unit). */
  out: readonly [number, number];
  /** Nobody can stand there now (the shore was built over): the sea alone is shown. */
  bare: boolean;
}

/** Nothing of hers is built higher than this many levels over the ground of a shore. */
const LEVELS = 14;

/** The top of whatever stands in a column, ground or block (world units; the sea: 0). */
export function topAt(stage: LifeStage, x: number, z: number): number {
  const s = raidsOf(stage).shape, cx = Math.floor(x), cz = Math.floor(z);
  if (!s || !inColumnBounds(cx, cz)) return 0;
  const h = Math.max(0, s.terrain.height[columnIndex(cx, cz)] ?? 0);
  for (let y = h + LEVELS; y >= h; y--) if (s.world.blocks.has(key(cx, y, cz))) return (y + 1) * CELL_H;
  return h * CELL_H;
}
/** A house stands in a column. */
function built(stage: LifeStage, x: number, z: number): boolean {
  const s = raidsOf(stage).shape, cx = Math.floor(x), cz = Math.floor(z);
  if (!s || !inColumnBounds(cx, cz)) return false;
  const h = Math.max(0, s.terrain.height[columnIndex(cx, cz)] ?? 0);
  return h > 0 && s.kinds.get(key(cx, h, cz)) === 'house';
}
/** The highest thing between two places (their own columns with them). */
export function highest(stage: LifeStage, ax: number, az: number, bx: number, bz: number): number {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
  let top = 0;
  for (let i = 0; i <= n; i++) top = Math.max(top, topAt(stage, ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n));
  return top;
}

/** The shore of her town that looks on (x, z) out at sea, `back` being the way to the town from there (unit). */
export function shoreOf(stage: LifeStage, x: number, z: number, back: readonly [number, number]): Shore {
  const raids = raidsOf(stage), nav = raids.board?.nav, h = raids.shape?.terrain.height;
  let best: { x: number; y: number; z: number; ux: number; uz: number; near: At[] } | null = null, score = -Infinity;
  if (nav && h) {
    const spots: At[] = [], piers: { x: number; z: number }[] = [];
    nav.each((n) => {
      if (n.surface === 'deck') piers.push({ x: keyX(n.cell) + 0.5, z: keyZ(n.cell) + 0.5 });
      // (A pier has its cranes and its bollards: the ground behind it.)
      if (n.surface === 'roof' || n.surface === 'stairs' || n.surface === 'trail' || n.surface === 'deck' || n.clutter) return;
      const p = { x: keyX(n.cell) + 0.5, y: keyY(n.cell) * CELL_H, z: keyZ(n.cell) + 0.5 }, d = Math.hypot(p.x - x, p.z - z);
      if (d < 26 && d > 4 && ((p.x - x) * back[0] + (p.z - z) * back[1]) / d > 0.55) spots.push(p);
    });
    for (const p of spots) {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
      let shut = false, wet = 0;
      for (let k = 0.8; k <= 6 && !shut; k += 0.6) {
        const top = topAt(stage, p.x + ux * k, p.z + uz * k);
        if (top > p.y + 0.05) shut = true;
        else if (top <= 0) wet++;
        if (k < 4 && piers.some((q) => Math.hypot(q.x - p.x - ux * k, q.z - p.z - uz * k) < 1.9)) shut = true;
      }
      if (shut || topAt(stage, p.x, p.z) > p.y + 0.05) continue;
      const near = spots.filter((q) => q !== p && Math.abs(q.y - p.y) < 0.01 && Math.hypot(q.x - p.x, q.z - p.z) < 1.6 && (q.x - p.x) * ux + (q.z - p.z) * uz < 0.8);
      let town = 0;
      for (let k = 2; k <= 6; k++) for (const a of [-2, -1, 0, 1, 2]) if (built(stage, p.x - ux * k - uz * a, p.z - uz * k + ux * a)) town++;
      const s = Math.min(near.length, 5) + Math.min(town, 12) * 0.9 + Math.min(wet, 6) * 0.35 - d * 0.12;
      if (s > score) [best, score] = [{ ...p, ux, uz, near }, s];
    }
  }
  if (best && best.near.length >= 2) return { bell: best, people: best.near.slice(0, 5), out: [best.ux, best.uz], bare: false };
  // (No room on it: the nearest land that way.)
  let k = 0;
  while (k < 40 && topAt(stage, x + back[0] * k, z + back[1] * k) <= 0) k += 0.5;
  return { bell: { x: x + back[0] * k, y: topAt(stage, x + back[0] * k, z + back[1] * k), z: z + back[1] * k }, people: [], out: [-back[0], -back[1]], bare: true };
}
