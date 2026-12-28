// What a thrown body (thrown.ts) lands on and bounces off (design section
// 13b, "blown about"). Owner: Mischief. Pure.
//
// Per column of the map, the solid things in it as spans of height: the
// terrain (or the sea, where the terrain is at 0), and the blocks a body
// cannot pass through (buildings, towers, marble, docks, walls, arches,
// stairs, stalls and fountains), each with the roof over a building's top
// storey as a low pyramid on the cell (so a body landing on a roof lies on
// a slope, and slides off it). A building flattened by a blast is a low
// heap; trees and flower beds are flown through. Off the map is the sea.

import { CELL_H, key, SEA_Y, SIZE_X, SIZE_Y, SIZE_Z } from '@/core/grid';
import type { Kind } from '@/core/kinds';
import type { ShapePlan } from '@/resolve/plan';
import type { Walks } from '@/resolve/walks';
import { ruinStage } from '@/world/damage';

const SOLID: ReadonlySet<Kind> = new Set<Kind>(['house', 'tower', 'lighthouse', 'marble', 'pillar', 'windmill', 'dock', 'wall', 'arch', 'stairs', 'stall', 'fountain', 'brickworks', 'factory', 'sawpit', 'quarry', 'marketpost', 'runway', 'greatmarket', 'drydock', 'seafort', 'boatyard', 'fishmarket', 'countinghouse', 'glassworks', 'exchange', 'mint', 'rocketworks', 'charthouse']);
/** How high a building's roof rises over its top storey at the middle of the cell (world units). */
const ROOF: Partial<Record<Kind, number>> = { house: 0.55, tower: 0.7, lighthouse: 0.5, windmill: 0.5, brickworks: 0.5, factory: 0.7, sawpit: 0.3, quarry: 0.3, greatmarket: 2.4, drydock: 0.4, seafort: 2.2, boatyard: 0.7, fishmarket: 1.6, countinghouse: 1.9, glassworks: 1.0, exchange: 1.6, mint: 1.4, rocketworks: 1.0, charthouse: 1.9 };

export interface Surface {
  /** The height of the top (world units). */
  h: number;
  /** It is the sea (or a pond): a body splashes in. */
  water: boolean;
  /** A roof (a body slides off it). */
  roof: boolean;
}

export interface Ground {
  /** The top of the highest solid thing in the column at (x, z) that is at or below `below` (the sea where nothing is). */
  surface(x: number, z: number, below: number, out?: Surface): Surface;
  /** Is (x, y, z) inside something solid (the terrain, a building, a roof)? Off the map nothing is. */
  blocked(x: number, y: number, z: number): boolean;
  /** The lowest height at or above `y` in the column at (x, z) that is not inside anything (out of the ground, over a heap). */
  freeAbove(x: number, y: number, z: number): number;
  /** Is the column at (x, z) open water at the sea's level (or off the map)? */
  wet(x: number, z: number): boolean;
}

/** One solid span of a column: [bottom, top) and the roof's rise over the top (0: flat). */
type Span = [number, number, number];
const NONE: readonly Span[] = [];

export function createGround(shape: ShapePlan, nav: Walks | null): Ground {
  // (Platform 18) The land's height is read from the terrain when asked (rounded as the Float32Array table it was
  // held in rounded it), and only the columns with something solid in them are kept: on the big world's 1024 chart
  // the two whole-map tables were 12 MB, made again whenever the town changed.
  const height = shape.terrain.height;
  const landAt = (i: number): number => Math.fround(height[i]! * CELL_H);
  // (Platform 33) …and those only when somebody comes to them: a town is asked about a handful of its columns, and it was
  // read whole each time it changed (five milliseconds a district under sail, with nobody thrown at all).
  const spans = new Map<number, readonly Span[]>();
  const spansAt = (i: number): readonly Span[] => {
    let list = spans.get(i);
    if (!list) spans.set(i, (list = readColumn(i % SIZE_X, Math.floor(i / SIZE_X))));
    return list;
  };
  const readColumn = (x: number, z: number): readonly Span[] => {
    let list: Span[] = NONE as Span[];
    for (let y = 0; y < SIZE_Y; y++) {
      const c = key(x, y, z), k = shape.kinds.get(c);
      if (k === undefined || !SOLID.has(k)) continue;
      // Somewhere people walk (stairs, a stall's or a fountain's cell): its floor is what the walking graph says.
      if (nav?.nodeAt.has(c)) continue;
      const stage = ruinStage(shape.world.blocks.get(c)?.ruin);
      const bottom = y * CELL_H;
      let top = bottom + CELL_H;
      if (stage >= 3) top = bottom + 0.2;
      else if (k === 'stairs') top = bottom + CELL_H * 0.5;
      else if (k === 'stall' || k === 'fountain') top = bottom + 0.45;
      let rise = 0;
      const r = ROOF[k];
      if (r !== undefined && stage < 2 && shape.kinds.get(key(x, y + 1, z)) !== k && !nav?.nodeAt.has(key(x, y + 1, z))) rise = r;
      if (list === NONE) list = [];
      list.push([bottom, top, rise]);
    }
    return list;
  };

  const roofAt = (x: number, z: number, rise: number): number => {
    if (rise === 0) return 0;
    const fx = x - Math.floor(x) - 0.5, fz = z - Math.floor(z) - 0.5;
    return rise * Math.max(0, 1 - 2 * Math.max(Math.abs(fx), Math.abs(fz)));
  };
  const inMap = (cx: number, cz: number): boolean => cx >= 0 && cz >= 0 && cx < SIZE_X && cz < SIZE_Z;

  const ground: Ground = {
    surface(x, z, below, out = { h: 0, water: false, roof: false }) {
      const cx = Math.floor(x), cz = Math.floor(z);
      out.h = SEA_Y;
      out.water = true;
      out.roof = false;
      if (!inMap(cx, cz)) return out;
      const i = cx + cz * SIZE_X;
      const t = landAt(i);
      if (t > 0 && t <= below + 1e-3) {
        out.h = t;
        out.water = false;
      } else if (t > 0) {
        // Under the ground (a body pushed into a cliff): its top.
        out.h = t;
        out.water = false;
      }
      for (const s of spansAt(i)) {
        const top = s[1] + roofAt(x, z, s[2]);
        if (top > below + 1e-3 || top < out.h) continue;
        out.h = top;
        out.water = false;
        out.roof = s[2] > 0;
      }
      return out;
    },
    blocked(x, y, z) {
      const cx = Math.floor(x), cz = Math.floor(z);
      if (!inMap(cx, cz)) return false;
      const i = cx + cz * SIZE_X;
      if (y < landAt(i)) return true;
      for (const s of spansAt(i)) if (y >= s[0] && y < s[1] + roofAt(x, z, s[2])) return true;
      return false;
    },
    freeAbove(x, y, z) {
      const cx = Math.floor(x), cz = Math.floor(z);
      if (!inMap(cx, cz)) return y;
      const i = cx + cz * SIZE_X;
      let h = Math.max(y, landAt(i));
      for (const s of spansAt(i)) if (h >= s[0] && h < s[1] + roofAt(x, z, s[2])) h = s[1] + roofAt(x, z, s[2]);
      return h;
    },
    wet(x, z) {
      const cx = Math.floor(x), cz = Math.floor(z);
      if (!inMap(cx, cz)) return true;
      const i = cx + cz * SIZE_X;
      return landAt(i) <= 0 && !spansAt(i).some((s) => s[0] <= SEA_Y + 0.05);
    },
  };
  return ground;
}
