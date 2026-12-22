// Where her great works stand (Home 18, part 2): all three on the water of her harbour, so none asks for ground her town has
// filled. The great market and the dry dock grow out from the shore, the sea fort stands off it. Each on open water in her
// light, on nothing built, clear of the way in and out of every pier and slip. Owner: Home. Pure.
//
// A site is the middle of the shore side of the footprint (a corner of columns) and the way straight out from it.

import type { GreatKind } from './realm';

export interface Site {
  /** The footprint's shore side: its middle, on the line between two columns or in one's middle. */
  x: number;
  z: number;
  /** Straight out to sea. */
  dx: -1 | 0 | 1;
  dz: -1 | 0 | 1;
}

/** Along the shore, and out from it (columns; the drawings': src/parts/lights/great-works.ts GREAT_SIZE). */
export const FOOTPRINT: Readonly<Record<GreatKind, { w: number; l: number }>> = { market: { w: 7, l: 5 }, dock: { w: 5, l: 8 }, fort: { w: 7, l: 7 } };

/** A pier or a slip: its shore end's middle, the way out, its length and width. */
export interface Way {
  x: number;
  z: number;
  dx: number;
  dz: number;
  n: number;
  w: number;
}

export interface Harbourside {
  water(x: number, z: number): boolean;
  land(x: number, z: number): boolean;
  /** Nothing built there and in her light. */
  free(x: number, z: number): boolean;
  ways: readonly Way[];
}

/** The columns a site's footprint covers, `margin` more on its three sea sides. */
export function siteColumns(kind: GreatKind, s: Site, margin = 0): [number, number][] {
  const { w, l } = FOOTPRINT[kind], out: [number, number][] = [];
  const ax = Math.abs(s.dz), az = Math.abs(s.dx);
  for (let i = -margin; i < w + margin; i++)
    for (let k = 0; k < l + margin; k++) {
      const a = i - w / 2 + 0.5, b = k + 0.5;
      out.push([Math.floor(s.x + ax * a + s.dx * b), Math.floor(s.z + az * a + s.dz * b)]);
    }
  return out;
}

/** The turn (about Y) that lays a drawing's +Z the site's way out. */
export const siteYaw = (s: Site): number => Math.atan2(s.dx, s.dz);

/** How far a fort stands off the shore. */
const OFFING = { near: 3, far: 14 } as const;
/** `side` clear of a pier's way and `run` past its end, from the roomiest to what a crowded harbour gives. */
const PASSES: readonly (readonly [number, number])[] = [[6, 16], [4.5, 16], [3, 16], [3, 9], [2, 5]];

/** Is a column in the way in or out of a pier (`run` past its end out to sea, `side` columns clear of it on both sides)? */
function inWay(ways: readonly Way[], x: number, z: number, side: number, run: number): boolean {
  for (const p of ways) {
    const rx = x + 0.5 - p.x, rz = z + 0.5 - p.z;
    const u = rx * p.dx + rz * p.dz, v = Math.abs(rx * p.dz - rz * p.dx);
    if (u > -1 && u < p.n + run && v < p.w / 2 + side) return true;
  }
  return false;
}

/** The best site for `kind` near (at.x, at.z), clear of the columns `taken` (the other great works'); null: no room. */
export function findSite(kind: GreatKind, h: Harbourside, at: { x: number; z: number }, taken: ReadonlySet<string> = new Set(), reach = 30): Site | null {
  const { w, l } = FOOTPRINT[kind];
  const cx = Math.floor(at.x), cz = Math.floor(at.z);
  const ok = (s: Site, side: number, run: number): boolean => {
    for (const [x, z] of siteColumns(kind, s)) if (!h.water(x, z) || !h.free(x, z) || taken.has(`${x},${z}`) || inWay(h.ways, x, z, side, run)) return false;
    // Open water round it, so it never closes a cove and a hull passes.
    for (const [x, z] of siteColumns(kind, s, 2)) if (taken.has(`${x},${z}`) || (!h.water(x, z) && kind === 'fort')) return false;
    return true;
  };
  // (A pier's own way is kept widest; a crowded harbour gives a little.)
  for (const [side, run] of PASSES) {
    let best: Site | null = null, bd = Infinity;
    for (let z = cz - reach; z <= cz + reach; z++)
      for (let x = cx - reach; x <= cx + reach; x++)
        for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
          // The middle column of the shore side, its inner edge's middle.
          const s: Site = { x: x + 0.5 - dx * 0.5, z: z + 0.5 - dz * 0.5, dx, dz };
          const mx = s.x + (dx * l) / 2, mz = s.z + (dz * l) / 2;
          let d = Math.hypot(mx - at.x, mz - at.z);
          if (d >= bd || !h.water(x, z)) continue;
          if (kind === 'fort') {
            // Off the shore, facing out: land behind its gate within the offing, none nearer.
            let off = 0;
            while (off <= OFFING.far && !h.land(x - dx * (off + 1), z - dz * (off + 1))) off++;
            if (off < OFFING.near || off > OFFING.far) continue;
            d += Math.abs(off - 6) * 0.6;
          } else {
            // Its shore side on the shore: land behind most of it.
            const ax = Math.abs(dz), az = Math.abs(dx), half = (w - 1) / 2;
            let on = 0;
            for (let i = -half; i <= half; i++) if (h.land(x + ax * i - dx, z + az * i - dz)) on++;
            if (on < Math.ceil(w * 0.55) || !h.land(x - dx, z - dz)) continue;
            d += (w - on) * 1.5;
          }
          if (d < bd && ok(s, side, run)) [bd, best] = [d, s];
        }
    if (best) return best;
  }
  return null;
}

const DIRS: readonly (readonly [number, number])[] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
/** A site from a save, or null where it is broken. */
export function readSite(v: unknown): Site | null {
  const o = v as Partial<Site> | null;
  if (!o || typeof o !== 'object' || !Number.isFinite(o.x) || !Number.isFinite(o.z) || !DIRS.some(([a, b]) => a === o.dx && b === o.dz)) return null;
  return { x: o.x!, z: o.z!, dx: o.dx!, dz: o.dz! };
}
