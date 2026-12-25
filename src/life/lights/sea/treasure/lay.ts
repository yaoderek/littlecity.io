// Where a treasure map's things lie in this world (Sea 42). Owner: Sea. Pure.
//
// ./maps.ts says a point of the chart; here it is brought to the nearest shore or water her smallest ship can sail to from
// her own harbour, on any seed and any save: an X stands on a bare low shore with open water within a few columns of it
// (or on open water), a map lies on open water, and the points a route goes by are open water clear of the thing they go
// by. A point with none (an old save's sea, a harbour built shut) is laid round her harbour instead, further out for a
// later map. Asked once a map and kept (./treasure.rules.ts).

import { rand } from '@/core/rand';
import { MAPS, type MapDef, type P } from './maps';
import type { Spot } from './treasure.rules';

export interface LayWorld {
  seed: number;
  water(x: number, z: number): boolean;
  /** The land's height (cells), 0 at sea. */
  ground(x: number, z: number): number;
  /** Nothing stands on this column. */
  bare(x: number, z: number): boolean;
  /** The columns of the shortest way her smallest ship can sail between two waters, or null. */
  way(from: P, to: P): readonly P[] | null;
  /** Where she lies at home. */
  home: P;
  /** The berth of the first town she met, or null: none yet. */
  town?: P | null;
  /** What would fire on her out there now: the first map keeps LAY.quiet columns off it, and its trail `keep` (left out: the same). */
  foes?: readonly (P & { keep?: number })[];
}

export const LAY = {
  /** Columns looked round a point for a place. */
  round: 44,
  /** Columns from an X to the water she lies in. */
  shore: 4,
  /** Columns she lies off an X on the water. */
  aside: 4,
  /** The first map drifts so many columns off the first town's berth, least and most, and no nearer home than this. */
  off: [13, 46],
  clear: 70,
  quiet: 45,
  /** Columns' sail to a map or an X laid round home, least and most. */
  ring: [90, 200],
  /** Tries before a place is given up (each asks a way). */
  tries: 6,
} as const;

const mid = (x: number, z: number): P => ({ x: Math.floor(x) + 0.5, z: Math.floor(z) + 0.5 });

/** Water with nothing but water within `r` columns. */
function open(w: LayWorld, x: number, z: number, r: number): boolean {
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (!w.water(x + a, z + b)) return false;
  return true;
}

/** The columns round (px, pz), nearest first, ring by ring, until `is` answers. */
function nearest<T>(px: number, pz: number, r: number, is: (x: number, z: number) => T | null): T | null {
  const cx = Math.floor(px), cz = Math.floor(pz);
  for (let k = 0; k <= r; k++)
    for (let b = -k; b <= k; b++)
      for (let a = -k; a <= k; a += Math.abs(b) === k ? 1 : 2 * k || 1) {
        const got = is(cx + a, cz + b);
        if (got !== null) return got;
      }
  return null;
}

/** The nearest open water to `p` she can sail to from home. */
export function layWater(w: LayWorld, p: P, r: number = LAY.round, clear = 2): P | null {
  // (A pool shut in by land is found out at once; the next is looked for well off it.)
  const pools: P[] = [];
  return nearest(p.x, p.z, r, (x, z) => {
    if (pools.length >= LAY.tries || !open(w, x, z, clear)) return null;
    const at = mid(x, z);
    if (pools.some((q) => Math.hypot(q.x - at.x, q.z - at.z) < 6)) return null;
    if (w.way(w.home, at)) return at;
    pools.push(at);
    return null;
  });
}

/** A bare level shore by `p` with water she can lie in beside it. */
export function layShore(w: LayWorld, p: P, r: number = LAY.round): Pick<Spot, 'x' | 'z' | 'lie'> | null {
  const pools: P[] = [];
  return nearest(p.x, p.z, r, (x, z) => {
    const h = w.ground(x, z);
    if (pools.length >= LAY.tries || h < 1 || h > 2) return null;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (w.ground(x + a, z + b) !== h || !w.bare(x + a, z + b)) return null;
    const lie = nearest(x, z, LAY.shore, (a, b) => (Math.hypot(a - x, b - z) <= LAY.shore && open(w, a, b, 1) ? mid(a, b) : null));
    if (!lie || pools.some((q) => Math.hypot(q.x - lie.x, q.z - lie.z) < 6)) return null;
    if (w.way(w.home, lie)) return { ...mid(x, z), lie };
    pools.push(lie);
    return null;
  });
}

/** The nearest place of the kind asked, a shore given up for open water. */
function layX(w: LayWorld, p: P, shore: boolean, r?: number): Omit<Spot, 'by'> | null {
  const s = shore ? layShore(w, p, r) : null;
  if (s) return { ...s, land: true };
  const at = layWater(w, p, r, LAY.aside + 1) ?? layWater(w, p, r);
  if (!at) return null;
  // On the water she lies a little off it, on the side she comes from: what comes up is before her bow, never under her.
  const way = w.way(w.home, at) ?? [];
  const lie = [...way].reverse().find((q) => Math.hypot(q.x - at.x, q.z - at.z) >= LAY.aside) ?? at;
  return { ...at, land: false, lie: { x: lie.x, z: lie.z } };
}

/** Round her own harbour, between `near` and `far` columns' sail. */
function layRound(w: LayWorld, m: MapDef, near: number, far: number): Omit<Spot, 'by'> | null {
  let last: Omit<Spot, 'by'> | null = null;
  const turn = rand(w.seed, 'treasure', m.id, 'turn') * Math.PI * 2;
  for (let i = 0; i < 16; i++) {
    const a = turn + i * 2.399963, d = near * 0.75 + (((i * 5) % 16) / 16) * (far * 0.75 - near * 0.75);
    const p = { x: w.home.x + Math.cos(a) * d, z: w.home.z + Math.sin(a) * d };
    if (p.x < 24 || p.z < 24) continue;
    const s = layX(w, p, m.shore && i < 12, 10);
    if (!s) continue;
    const n = w.way(w.home, s.lie)?.length ?? 0;
    if (n >= near && n <= far) return s;
    if (n >= near * 0.6) last ??= s;
  }
  return last;
}

/** A point the route goes by: open water `off` columns clear of it, where the way there and on is shortest. */
function layBy(w: LayWorld, p: P & { off?: number }, from: P, to: P): P | null {
  const off = p.off ?? 6;
  const found: { at: P; d: number }[] = [];
  for (let r = off; r <= off + 14; r += 3)
    for (let k = 0; k < 24; k++) {
      const at = mid(p.x + Math.cos((k / 24) * Math.PI * 2) * r, p.z + Math.sin((k / 24) * Math.PI * 2) * r);
      if (open(w, Math.floor(at.x), Math.floor(at.z), 2)) found.push({ at, d: Math.hypot(at.x - from.x, at.z - from.z) + Math.hypot(at.x - to.x, at.z - to.z) + (r - off) });
    }
  found.sort((a, b) => a.d - b.d);
  for (let i = 0, tries = 0; i < found.length && tries < 3; i += 5, tries++) if (w.way(w.home, found[i]!.at)) return found[i]!.at;
  return null;
}

/** How far round home a map without a place of its own is laid: further for a later one. */
const ring = (m: MapDef): [number, number] => {
  const i = MAPS.indexOf(m);
  return [LAY.ring[0] + i * 12, LAY.ring[1] + i * 24];
};

/** Where a map's X lies, and the points its route goes by from `from`. Null: she has no water at all. */
export function laySpot(w: LayWorld, m: MapDef, from: P): Spot | null {
  const s = layX(w, m.x, m.shore) ?? layRound(w, m, ...ring(m)) ?? layX(w, w.home, false);
  if (!s) return null;
  const by: P[] = [];
  let at = from;
  for (const p of m.by) {
    const q = layBy(w, p, at, s.lie);
    if (!q) continue;
    if (m.lies?.at === 'town') by.push(...quietly(w, at, q));
    by.push((at = q));
  }
  return { ...s, by };
}

const off = (way: readonly P[] | null, f: P): number => (way ?? []).reduce((d, p) => Math.min(d, Math.hypot(p.x - f.x, p.z - f.z)), way ? Infinity : 0);

/** The first map asks for no fight: where the way from `a` to `b` runs under some foe's guns, the points that take it round that foe in a wide bend; none: none needed, or no calm way. */
function quietly(w: LayWorld, a: P, b: P): P[] {
  const keep = (f: P & { keep?: number }): number => f.keep ?? LAY.quiet;
  const calm = (way: readonly P[] | null): boolean => !!way && w.foes!.every((f) => Math.min(keep(f), Math.hypot(f.x - a.x, f.z - a.z)) <= off(way, f) + 1);
  const straight = w.foes?.length ? w.way(a, b) : null;
  if (!straight || calm(straight)) return [];
  const f = w.foes!.filter((o) => off(straight, o) < keep(o)).sort((p, q) => off(straight, p) - off(straight, q))[0]!;
  const from = Math.atan2(a.z - f.z, a.x - f.x);
  // (A quarter of the way round at a time; wider where land is in the way of the near bend.)
  for (const [wide, side] of [[1.5, 1], [1.5, -1], [2.3, 1], [2.3, -1]] as const) {
    const r = keep(f) * wide;
    const bend = [1, 2, 3].map((k) => mid(f.x + Math.cos(from + (side * k * Math.PI) / 2) * r, f.z + Math.sin(from + (side * k * Math.PI) / 2) * r)).filter((p) => open(w, Math.floor(p.x), Math.floor(p.z), 2));
    if (bend.length && [a, ...bend].every((p, i) => calm(w.way(p, bend[i] ?? b)))) return bend;
  }
  return [];
}

/** Open water off the first town's pier, in sight of it, on the side away from home and never in home's own waters. */
function layByTown(w: LayWorld, t: P): P | null {
  const out = Math.atan2(t.z - w.home.z, t.x - w.home.x);
  for (const [open3, quiet] of [[4, LAY.quiet], [2, LAY.quiet], [4, LAY.quiet / 2], [2, 0]] as const)
    for (let r = LAY.off[0]; r <= LAY.off[1]; r += 3)
      for (let k = 0; k < 16; k++) {
        const a = out + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8), at = mid(t.x + Math.cos(a) * r, t.z + Math.sin(a) * r);
        if (Math.hypot(at.x - w.home.x, at.z - w.home.z) >= LAY.clear && !w.foes?.some((f) => Math.hypot(f.x - at.x, f.z - at.z) < quiet) && open(w, Math.floor(at.x), Math.floor(at.z), open3) && w.way(w.home, at)) return at;
      }
  return null;
}

/** Where the next map lies to be found: off its place, or (the first) off the first town she met. */
export function layLead(w: LayWorld, m: MapDef): P | null {
  if (!m.lies) return null;
  const at = m.lies.at;
  return (at === 'town' ? w.town && layByTown(w, w.town) : (layWater(w, at, LAY.round, 4) ?? layWater(w, at))) || (layRound(w, m, ...LAY.ring)?.lie ?? null);
}
