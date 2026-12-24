// The drawn route of the treasure map in hand (Sea 42). Owner: Sea. Pure.
//
// The ways over the water between her, the points the route goes by and the X (src/empire/voyage/sea-way.ts), made into
// one line a hand would draw: the ways' corners rounded off, a little unsteady, laid out as points PITCH apart. She sails
// along it: `at` is the point of it abreast of her, only ever going on; far off it, it is asked again from where she is.

import type { P } from './maps';

export const ROUTE = {
  /** Columns between the line's points. */
  pitch: 1.3,
  /** Columns off the line at which it is drawn again from where she is, and seconds between two such. */
  astray: 11,
  again: 3,
  /** How far the hand strays from the way itself (columns). */
  shake: 0.32,
  /** How often its bends are eased (./drawnLine). */
  ease: 70,
} as const;

/** Is a point of the line clear of the land (her small hull's room round it)? */
export type Clear = (x: number, z: number) => boolean;

/**
 * A way's columns as a line a hand would draw: every second of them pulled toward its neighbours over and over, so its
 * corners open into long bends, never nearer to land than `clear` lets it; then points `pitch` apart.
 */
export function drawnLine(way: readonly P[], clear: Clear = () => true, pitch: number = ROUTE.pitch): P[] {
  if (way.length < 2) return [...way];
  const n0 = way.length - 1;
  const pts: P[] = way.filter((_, i) => i % 2 === 0 || i === n0).map((p) => ({ x: p.x, z: p.z }));
  for (let k = 0; k < ROUTE.ease; k++)
    for (let i = 1; i + 1 < pts.length; i++) {
      const a = pts[i - 1]!, p = pts[i]!, b = pts[i + 1]!;
      const x = p.x * 0.4 + (a.x + b.x) * 0.3, z = p.z * 0.4 + (a.z + b.z) * 0.3;
      if (clear(x, z)) [p.x, p.z] = [x, z];
    }
  const out: P[] = [pts[0]!];
  let need = pitch, run = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!, d = Math.hypot(b.x - a.x, b.z - a.z);
    if (d === 0) continue;
    let s = need;
    while (s <= d) {
      // The hand's own unsteadiness: two slow swings across the line.
      const u = run + s, off = ROUTE.shake * (0.65 * Math.sin(u * 0.21) + 0.35 * Math.sin(u * 0.53 + 1.3));
      out.push({ x: a.x + ((b.x - a.x) * s) / d - ((b.z - a.z) / d) * off, z: a.z + ((b.z - a.z) * s) / d + ((b.x - a.x) / d) * off });
      s += pitch;
    }
    need = s - d;
    run += d;
  }
  return out;
}

export interface Route {
  /** The line, from where she was when it was drawn to the X. */
  readonly pts: readonly P[];
  /** The points of the line at which those it goes by, still ahead, lie. */
  by: number[];
  /** The point abreast of her now. */
  at: number;
  /** The ways it was drawn from, one between each two stops. */
  readonly legs: readonly (readonly P[])[];
}

/** The whole route from `from` by `by` to `to`; null while there is no way. `had`: the one she strayed from. */
export function plot(way: (a: P, b: P) => readonly P[] | null, from: P, by: readonly P[], to: P, had?: Route | null, clear?: Clear): Route | null {
  const stops = [from, ...by, to];
  // (Only her own first stretch is asked again when she strays: the ways after it stand.)
  const kept = by.length && had && had.legs.length > by.length ? had.legs.slice(-by.length) : null;
  const legs: (readonly P[])[] = [];
  for (let i = 0; i + 1 < stops.length; i++) {
    const w = i > 0 && kept ? kept[i - 1]! : way(stops[i]!, stops[i + 1]!);
    if (!w) return null;
    legs.push(w);
  }
  const pts = drawnLine(legs.flatMap((l, i) => (i ? l.slice(1) : l)), clear);
  let from0 = 0;
  const marks = by.map((b) => {
    let best = Infinity, at = from0;
    for (let i = from0; i < pts.length; i++) {
      const d = Math.hypot(pts[i]!.x - b.x, pts[i]!.z - b.z);
      if (d < best) [best, at] = [d, i];
    }
    return (from0 = at);
  });
  return { pts, by: marks, at: 0, legs };
}

/** Room for her smallest hull round a point of open water. */
export const clearOf = (water: (x: number, z: number) => boolean, r = 2.6): Clear => (x, z) => {
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]] as const) if (!water(Math.floor(x + dx), Math.floor(z + dz))) return false;
  return true;
};

/** She is at (x, z): the point abreast of her goes on (never back, never past the next bend unseen). Returns how far off the line she is. */
export function follow(r: Route, x: number, z: number): number {
  let best = Infinity, at = r.at;
  const end = Math.min(r.pts.length, r.at + 24);
  for (let i = r.at; i < end; i++) {
    const p = r.pts[i]!, d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
    if (d < best) [best, at] = [d, i];
  }
  r.at = at;
  return Math.sqrt(best);
}
