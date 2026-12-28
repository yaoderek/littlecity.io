// Where a treasure map's X lies, and where the next map drifts (Sea 42; World 25). Owner: Sea. Pure.
//
// (World 25; Derek, 2026-12-26: "they have terrible routes … it's not on the edge of the fog, it's in it".) An X is laid when
// its map is found, from where she is: the water is flooded outward from her, a cell of STEP columns at a time, keeping clear of
// every enemy she has not beaten (`shuns`). Each cell so reached knows how long the sail to it is and how far past the last
// explored water it lies. The best is one a voyage of LAY.secs off for her best ship, a little past the edge, on the side she has
// been going, straight out from her with nothing of an enemy's between; then the nearest bare shore to it (or it, open water).
// Asked once a map, and kept (./treasure.rules.ts).

import { hash } from '@/core/rand';
import type { MapDef, P } from './maps';
import type { Spot } from './treasure.rules';

/** An enemy, and the columns kept off it. */
export interface Shun extends P {
  keep: number;
}

export interface LayWorld {
  seed: number;
  water(x: number, z: number): boolean;
  /** The land's height (cells), 0 at sea. */
  ground(x: number, z: number): number;
  /** Nothing stands on this column. */
  bare(x: number, z: number): boolean;
  /** The columns of the shortest way her smallest ship can sail between two waters, or null. */
  way(from: P, to: P): readonly P[] | null;
  /** She has explored this column. */
  seen(x: number, z: number): boolean;
  /** Where she lies at home, where she is, and which way she has been going (a unit vector; null: nowhere yet). */
  home: P;
  her: P;
  to: P | null;
  /** Columns a second her best ship makes. */
  pace: number;
  shuns: readonly Shun[];
}

export const LAY = {
  /** The voyage to an X, in seconds of her best ship: least, the one looked for, most. */
  secs: [60, 85, 135],
  /** Columns past the explored water at which it lies, at best: least and most. */
  past: [10, 30],
  /** Nothing of a map so near her home. */
  clear: 70,
  /** Columns round a cell in which a shore is looked for, and from an X on it to the water she lies in. */
  round: 12, shore: 5,
  /** Columns round it with nothing built. */
  free: 7,
  /** Columns she lies off an X on the water. */
  aside: 4,
  /** Cells tried, so far apart; ways asked before one is taken as it is. */
  cells: 120, apart: 10, ways: 5,
  /** Where the next map drifts: columns ahead of her, least and most. */
  ahead: [46, 72],
} as const;

const STEP = 2;
const mid = (x: number, z: number): P => ({ x: Math.floor(x) + 0.5, z: Math.floor(z) + 0.5 });
const far = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);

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

interface Cell extends P {
  /** Columns' sail to it, and how many of them past the last explored water (0: explored). */
  len: number;
  dark: number;
}

/** Every cell of open water within `most` columns' sail of her that keeps off `shuns`. */
function flood(w: LayWorld, most: number, shuns: readonly Shun[]): Cell[] {
  const n = Math.ceil(most / STEP) + 2, side = 2 * n + 1;
  const x0 = Math.floor(w.her.x) - n * STEP, z0 = Math.floor(w.her.z) - n * STEP;
  // (One she lies inside already keeps her no further off than she is.)
  const near = shuns.map((s) => ({ ...s, keep: Math.min(s.keep, far(s, w.her) - 1) })).filter((s) => s.keep > 0 && far(s, w.her) < most + s.keep);
  /** 0 not looked at, 1 open, 2 not. */
  const is = new Uint8Array(side * side), cost = new Uint16Array(side * side), dark = new Uint16Array(side * side);
  const at = (i: number): P => ({ x: x0 + (i % side) * STEP, z: z0 + Math.floor(i / side) * STEP });
  const ok = (i: number): boolean => {
    if (is[i] === 0) {
      const { x, z } = at(i);
      let good = true;
      for (let b = -1; good && b <= 1; b++) for (let a = -1; good && a <= 1; a++) good = w.water(x + a, z + b);
      if (good) for (const s of near) if ((x - s.x) ** 2 + (z - s.z) ** 2 < s.keep * s.keep) good = false;
      is[i] = good ? 1 : 2;
    }
    return is[i] === 1;
  };
  // (Tenths of a cell: ten a straight step, fourteen a slant one; a list a cost, walked in order.)
  const lists: number[][] = Array.from({ length: 64 }, () => []), put = (c: number, i: number): void => void (left++, lists[c & 63]!.push(i));
  let left = 0;
  // (From every water close round her: the one nearest may be a pocket of this grid's own. `way` has the last word.)
  for (let b = -4; b <= 4; b++)
    for (let a = -4; a <= 4; a++) {
      const i = n + a + (n + b) * side, c = 1 + Math.round(10 * Math.hypot(a, b));
      if (ok(i)) put((cost[i] = c), i);
    }
  const out: Cell[] = [], end = (most / STEP) * 10;
  // (The lists are used round and round: nothing is put more than fifty-eight on.)
  for (let c = 1; left > 0 && c <= end; c++) {
    const now = lists[c & 63]!;
    for (const i of now) {
      left--;
      if (cost[i] !== c) continue;
      const p = at(i), known = w.seen(p.x, p.z);
      if (known) dark[i] = 0;
      // (One in four of them is choice enough.)
      if ((i % side) % 2 === 0 && Math.floor(i / side) % 2 === 0) out.push({ ...p, len: (c * STEP) / 10, dark: (dark[i]! * STEP) / 10 });
      const cx = i % side, cz = Math.floor(i / side);
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          if ((!a && !b) || cx + a < 0 || cz + b < 0 || cx + a >= side || cz + b >= side) continue;
          const k = i + a + b * side, d = a && b ? 14 : 10;
          if (!ok(k) || (cost[k] !== 0 && cost[k]! <= c + d)) continue;
          cost[k] = c + d;
          dark[k] = dark[i]! + d;
          put(c + d, k);
        }
    }
    now.length = 0;
  }
  return out;
}

/** The straight line from her to `p` keeps off every enemy. */
const calm = (w: LayWorld, p: P): boolean =>
  w.shuns.every((s) => {
    const dx = p.x - w.her.x, dz = p.z - w.her.z, t = Math.max(0, Math.min(1, ((s.x - w.her.x) * dx + (s.z - w.her.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(w.her.x + dx * t - s.x, w.her.z + dz * t - s.z) >= Math.min(s.keep, far(s, w.her) - 1);
  });

/** A bare level shore by `p`, not yet explored, with water she can lie in beside it. */
function layShore(w: LayWorld, p: P): Spot | null {
  return nearest(p.x, p.z, LAY.round, (x, z) => {
    const h = w.ground(x, z);
    if (h < 1 || h > 2 || w.seen(x, z)) return null;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (Math.abs(a) + Math.abs(b) < 4 && w.ground(x + a, z + b) !== h) return null;
    // (Nothing built close by, on the shore or on the water: at a pier E is for mooring.)
    for (let b = -LAY.free; b <= LAY.free; b++) for (let a = -LAY.free; a <= LAY.free; a++) if (!w.bare(x + a, z + b)) return null;
    const lie = nearest(x, z, LAY.shore, (a, b) => (Math.hypot(a - x, b - z) <= LAY.shore && open(w, a, b, 1) ? mid(a, b) : null));
    return lie && { ...mid(x, z), land: true, lie };
  });
}

/** What an X must keep to, tried in this order: `keep` of every enemy's circle, only where she has not been (`fresh`), this much
 *  of the least voyage, a `straight` one, `home` of the clear water round hers. First as it should be; then shorter or bent; then
 *  nearer past an enemy; only then where she has been; and, shut in by them, wherever there is water. */
const PASSES = [
  { keep: 1, fresh: true, least: 1, straight: true, home: 1 },
  { keep: 1, fresh: true, least: 0.6, straight: false, home: 1 },
  { keep: 0.6, fresh: true, least: 0.6, straight: false, home: 1 },
  { keep: 1, fresh: false, least: 0.6, straight: false, home: 1 },
  { keep: 0, fresh: false, least: 0.3, straight: false, home: 0.5 },
  { keep: 0, fresh: false, least: 0, straight: false, home: 0 },
] as const;

/** Where a map's X lies, from where she is now. Null: she has no water at all. */
export function laySpot(w: LayWorld, m: Pick<MapDef, 'id' | 'shore'>): Spot | null {
  const [least, aim, most] = LAY.secs.map((s) => s * w.pace) as [number, number, number];
  /** How ill a cell suits. */
  const ill = (c: Cell): number => {
    const d = far(c, w.her) || 1, side = w.to ? 1 - ((c.x - w.her.x) * w.to.x + (c.z - w.her.z) * w.to.z) / d : hash(w.seed, m.id, Math.round(Math.atan2(c.z, c.x) * 3)) % 7 / 20;
    return Math.abs(c.len - aim) / aim + 0.8 * side + (c.dark < LAY.past[0] ? 1.6 : Math.max(0, c.dark - LAY.past[1]) / 90) + 0.8 * Math.max(0, c.len / d - 1.15);
  };
  const floods = new Map<number, Cell[]>();
  for (const { keep, fresh, least: share, straight, home } of PASSES) {
    const shuns = keep ? w.shuns.map((o) => ({ ...o, keep: o.keep * keep })) : [];
    let cells = floods.get(keep), spare: Spot | null = null;
    if (!cells) floods.set(keep, (cells = flood(w, most, shuns)));
    const good = cells
      .filter((c) => far(c, w.home) >= LAY.clear * home && c.len >= least * share && (!fresh || c.dark > 0) && (!straight || (c.len <= 1.6 * far(c, w.her) && calm(w, c))))
      .map((c) => ({ c, ill: ill(c) }))
      .sort((a, b) => a.ill - b.ill);
    const tried: Cell[] = [];
    for (const { c } of good) {
      if (tried.length >= LAY.cells) break;
      if (tried.every((t) => far(t, c) >= LAY.apart)) tried.push(c);
    }
    let ways = 0;
    for (const shore of m.shore ? [true, false] : [false])
      for (const c of tried) {
        if (ways >= LAY.ways) break;
        const s = shore ? layShore(w, c) : open(w, c.x, c.z, 3) && w.bare(c.x, c.z) ? { ...mid(c.x, c.z), land: false, lie: mid(c.x, c.z) } : null;
        if (!s) continue;
        ways++;
        const way = w.way(w.her, s.lie) ?? w.way(w.home, s.lie);
        if (!way) continue;
        // On the water she lies a little off it, on the side she comes from: what comes up is before her bow, never under her.
        if (!s.land) s.lie = (({ x, z }) => ({ x, z }))([...way].reverse().find((q) => far(q, s) >= LAY.aside) ?? s.lie);
        if (way.length <= most * 1.1 && way.every((q) => shuns.every((o) => far(q, o) >= Math.min(o.keep, far(o, w.her) - 1) - 3))) return s;
        spare ??= s;
      }
    if (spare) return spare;
  }
  return null;
}

/** Where the next map drifts: open water ahead of her, a short straight sail, near neither home nor an enemy. Null: none such now. */
export function layLead(w: LayWorld): P | null {
  if (!w.to) return null;
  const ahead = Math.atan2(w.to.z, w.to.x);
  for (let k = 0; k < 7; k++)
    for (let r: number = LAY.ahead[0]; r <= LAY.ahead[1]; r += 13) {
      const a = ahead + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.22, p = mid(w.her.x + Math.cos(a) * r, w.her.z + Math.sin(a) * r);
      if (far(p, w.home) < LAY.clear || !open(w, Math.floor(p.x), Math.floor(p.z), 3) || w.shuns.some((s) => far(s, p) < s.keep) || !calm(w, p)) continue;
      // (Nothing of the land between: she sees it, and steers for it.)
      let wet = true;
      for (let d = 3; wet && d < r; d += 2) wet = w.water(Math.floor(w.her.x + ((p.x - w.her.x) * d) / r), Math.floor(w.her.z + ((p.z - w.her.z) * d) / r));
      if (wet) return p;
    }
  return null;
}
