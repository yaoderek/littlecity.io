// Where ships lie at a pier (Sea order 06): one rule for every hull that comes in. Owner: Sea. Pure: a pier and
// the hulls in, where each lies out (no clock, no chance, no stage).
//
//   berths     along each side of the pier, from its end back toward the shore: 4 columns of side for a skiff
//              or the first boat, 6 for a cog (the player's or a trader's), 10 for a galleon. She lies alongside,
//              half a column off the pier's edge, her bow to the shore (a pier shorter than her berth: she
//              lies on past its end)
//   anchorage  no berth free: she lies at anchor on the pier's line 5 columns off its end, the next 5 columns
//              beyond her, her bow to the pier (clear of both sides' lanes); where the line meets land (a bay's far
//              shore), in rows beside it
//   the lane   a ship casting off or coming in keeps to her side's fairway, outside the berthed hulls (the
//              widest's beam and half a column more), from her berth to two columns past the pier's end; she
//              waits while another ship is under way in it
//
// At rest no two hulls are nearer than half a column, and none lies on the pier (./berths.test.ts).

import { ofBoats, type BoatKind } from './boats';
import { ofGifts, type GiftKind } from './gifts';

export type BerthKind = 'skiff' | 'first' | 'cog' | 'trader' | 'galleon' | 'pathfinder' | 'frigate' | 'ironclad' | GiftKind | BoatKind;

/** Columns of the pier's side a hull of each kind takes (her length and the room either end). */
export const BERTH_LENGTH: Record<BerthKind, number> = { skiff: 4, first: 4, cog: 6, trader: 6, galleon: 10, pathfinder: 7, frigate: 8, ironclad: 13, ...ofGifts((g) => g.berth), ...ofBoats((b) => b.berth) };
/** A hull's length and beam as she lies (columns): within her berth with room to spare. */
export const HULL: Record<BerthKind, { length: number; beam: number }> = {
  skiff: { length: 2.6, beam: 1 },
  first: { length: 3, beam: 1.1 },
  cog: { length: 4.8, beam: 1.6 },
  trader: { length: 4.8, beam: 1.6 },
  galleon: { length: 8.6, beam: 2.4 },
  pathfinder: { length: 5.6, beam: 1.2 },
  frigate: { length: 6.6, beam: 1.9 },
  // (Sea 40: broader than any: the fairway is further out for her own casting off only, `fairway`.)
  ironclad: { length: 11.4, beam: 2.8 },
  ...ofBoats((b) => b.hull),
  ...ofGifts((g) => g.hull),
};
/** The gap kept between hulls, and between a hull and the pier (columns). */
export const GAP = 0.5;
/** The anchorage: this far off the pier's end, and this far apart. */
export const ANCHOR_OFF = 5;
export const ANCHOR_APART = 5;
/** (World 12) Rows of the anchorage beside the pier's line, this far apart (a galleon's beam and room to swing). */
export const ANCHOR_ROW = 5;
/** The lane runs this far past the pier's end. */
export const LANE_PAST = 2;

/** A pier: its land end's middle (x, z), the way out to sea (dx, dz: a unit step), its length and width. */
export interface Pier {
  x: number;
  z: number;
  dx: number;
  dz: number;
  n: number;
  /** Columns across (1 for a plain jetty). */
  w: number;
}

export interface Lie<Id = number> {
  id: Id;
  kind: BerthKind;
  /** Her middle (world columns) and her heading as place() turns it (bow along +Z at 0). */
  x: number;
  z: number;
  yaw: number;
  at: 'berth' | 'anchorage';
  /** Which side of the pier (1: left looking out to sea, −1: right); 0 at anchor. */
  side: 1 | -1 | 0;
  /** Along the pier from its land end (her middle), and out from its middle line. */
  u: number;
  across: number;
}

/** A point in the pier's frame (u along from its land end, across + to the left looking out). */
export function onPier(p: Pier, u: number, across: number): { x: number; z: number } {
  const ax = -p.dz, az = p.dx;
  return { x: p.x + p.dx * u + ax * across, z: p.z + p.dz * u + az * across };
}

/** The heading of a hull lying along the pier with her bow to the shore (or out, `out`). */
function yawAlong(p: Pier, out: boolean): number {
  return out ? Math.atan2(p.dx, p.dz) : Math.atan2(-p.dx, -p.dz);
}

/** How far out from the pier's middle line a hull of this beam lies alongside it. */
export function alongside(p: Pier, beam: number): number {
  return p.w / 2 + GAP + beam / 2;
}

/**
 * Where each hull lies at this pier, in the order given (the first comes first to the berths nearest the end).
 * `fits` (Sea 06b): a place the world refuses (land, something built, a hull lying there already) is passed over:
 * a berth slides back toward the shore half a column at a time, then the other side, then the anchorage steps out.
 */
export function berths<Id>(p: Pier, hulls: readonly { id: Id; kind: BerthKind }[], fits: (lie: Lie<Id>) => boolean = () => true): Lie<Id>[] {
  const out: Lie<Id>[] = [];
  // From the pier's end back toward the shore, each side; never nearer the shore than half a column. (Sea 06b) A pier
  // shorter than her berth (a fresh town's jetty is three columns, a yard's slip six): the first berth on a side runs
  // on past the pier's end, her bow by the shore, and the anchorage lies beyond the longest berth's end.
  const cursor: Record<1 | -1, number> = { 1: p.n, [-1]: p.n } as Record<1 | -1, number>;
  const first: Record<1 | -1, boolean> = { 1: true, [-1]: true } as Record<1 | -1, boolean>;
  const reach = Math.max(p.n, ...hulls.map((h) => BERTH_LENGTH[h.kind] + GAP));
  let anchorU = reach + ANCHOR_OFF;
  const yaw = yawAlong(p, false);
  for (const h of hulls) {
    const len = BERTH_LENGTH[h.kind];
    let lie: Lie<Id> | null = null;
    for (const side of [1, -1] as const) {
      const from = first[side] ? Math.max(cursor[side], len + GAP) : cursor[side];
      for (let c = from; !lie && c - len >= GAP; c -= 0.5) {
        const u = c - len / 2;
        const across = side * alongside(p, HULL[h.kind].beam);
        const at = onPier(p, u, across);
        const l: Lie<Id> = { id: h.id, kind: h.kind, x: at.x, z: at.z, yaw, at: 'berth', side, u, across };
        if (fits(l)) {
          lie = l;
          cursor[side] = c - len;
          first[side] = false;
        }
      }
      if (lie) break;
    }
    if (!lie) {
      // At anchor on the pier's line off its end, each next 5 columns beyond the one before (a column further out
      // while the place is refused; the first place tried if none within 24 is taken).
      const half = HULL[h.kind].length / 2;
      const anchorAt = (u: number, across = 0): Lie<Id> => {
        const at = onPier(p, u, across);
        return { id: h.id, kind: h.kind, x: at.x, z: at.z, yaw, at: 'anchorage', side: 0, u, across };
      };
      for (let k = 0; k < 24 && !lie; k++) {
        const l = anchorAt(anchorU + k + half);
        if (fits(l)) lie = l;
      }
      // (World 12) In a bay the pier's line soon meets the far shore: then in rows beside it, either side, nearest
      // first (else every ship after the first lay at the first's place, hull through hull).
      for (let row = 1; row <= 4 && !lie; row++)
        for (const side of [1, -1])
          for (let k = 0; k < 24 && !lie; k++) {
            const l = anchorAt(anchorU + k + half, side * row * ANCHOR_ROW);
            if (fits(l)) lie = l;
          }
      lie ??= anchorAt(anchorU + half);
      anchorU = lie.u + half + ANCHOR_APART;
    }
    out.push(lie);
  }
  return out;
}

/** Every kind's widest hull but the ironclad's: a side's fairway lies past it. */
const WIDEST = Math.max(...Object.entries(HULL).filter(([k]) => k !== 'ironclad').map(([, h]) => h.beam));
/**
 * The fairway of a side: out from the pier's middle line, past the widest hull berthed there (from, to). (Sea 40) The
 * ironclad's own is wider and further out; every other ship's is where it was, clear of her berthed there too.
 */
export function fairway(p: Pier, side: 1 | -1, kind?: BerthKind): { from: number; to: number } {
  const widest = kind === 'ironclad' ? HULL.ironclad.beam : WIDEST;
  const from = p.w / 2 + GAP + widest + GAP;
  return side > 0 ? { from, to: from + widest } : { from: -from - widest, to: -from };
}

/**
 * A ship casting off from her berth: where she is at `k` (0 at her berth, 1 at the lane's end two columns past
 * the pier's end). She steps out sideways into her side's fairway (the first quarter), then runs out along it.
 */
export function castOff(p: Pier, lie: Pick<Lie, 'kind' | 'side' | 'u' | 'across'>): (k: number) => { x: number; z: number; yaw: number; u: number; across: number } {
  const side = (lie.side || 1) as 1 | -1;
  const f = fairway(p, side, lie.kind);
  const mid = (f.from + f.to) / 2;
  const end = p.n + LANE_PAST + HULL[lie.kind].length / 2;
  const yaw = yawAlong(p, true);
  return (k) => {
    const s = Math.max(0, Math.min(1, k));
    const a = Math.min(1, s / 0.25), b = Math.max(0, (s - 0.25) / 0.75);
    const across = lie.across + (mid - lie.across) * a;
    const u = lie.u + (end - lie.u) * b;
    const at = onPier(p, u, across);
    return { x: at.x, z: at.z, yaw, u, across };
  };
}

/** Coming in: the cast-off run backwards (from the lane's end along the fairway, then in sideways to her berth). */
export function comeIn(p: Pier, lie: Pick<Lie, 'kind' | 'side' | 'u' | 'across'>): (k: number) => { x: number; z: number; yaw: number; u: number; across: number } {
  const out = castOff(p, lie);
  const yaw = yawAlong(p, false);
  return (k) => ({ ...out(1 - k), yaw });
}

/** May a ship start along her side's lane now? Not while another is under way in it (casting off or coming in). */
export function laneClear<Id>(side: 1 | -1, id: Id, moving: readonly { id: Id; side: 1 | -1 | 0 }[]): boolean {
  return !moving.some((m) => m.id !== id && m.side === side);
}

/** A hull's box on the water: her middle, heading, length and beam (corners, for the tests and the scenes). */
export function hullBox(x: number, z: number, yaw: number, kind: BerthKind): [number, number][] {
  const { length, beam } = HULL[kind];
  const fx = Math.sin(yaw), fz = Math.cos(yaw), sx = fz, sz = -fx;
  const out: [number, number][] = [];
  for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) out.push([x + (fx * a * length) / 2 + (sx * b * beam) / 2, z + (fz * a * length) / 2 + (sz * b * beam) / 2]);
  return out;
}

/** The least distance between two convex boxes (0 when they touch or overlap). */
export function boxGap(a: readonly [number, number][], b: readonly [number, number][]): number {
  const overlap = (p: readonly [number, number][], q: readonly [number, number][]): boolean => {
    for (const poly of [p, q])
      for (let i = 0; i < poly.length; i++) {
        const [x1, z1] = poly[i]!, [x2, z2] = poly[(i + 1) % poly.length]!;
        const nx = z2 - z1, nz = x1 - x2;
        const proj = (r: readonly [number, number][]) => r.map(([x, z]) => x * nx + z * nz);
        const pa = proj(p), pb = proj(q);
        if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
      }
    return true;
  };
  if (overlap(a, b)) return 0;
  const seg = (px: number, pz: number, [x1, z1]: readonly [number, number], [x2, z2]: readonly [number, number]): number => {
    const dx = x2 - x1, dz = z2 - z1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(px - x1 - dx * t, pz - z1 - dz * t);
  };
  let best = Infinity;
  for (const [p, q] of [[a, b], [b, a]] as const) for (const [x, z] of p) for (let i = 0; i < q.length; i++) best = Math.min(best, seg(x, z, q[i]!, q[(i + 1) % q.length]!));
  return best;
}

/** The pier's own box (its deck, from its land end to its end). */
export function pierBox(p: Pier): [number, number][] {
  return [onPier(p, 0, p.w / 2), onPier(p, p.n, p.w / 2), onPier(p, p.n, -p.w / 2), onPier(p, 0, -p.w / 2)].map((q) => [q.x, q.z] as [number, number]);
}
