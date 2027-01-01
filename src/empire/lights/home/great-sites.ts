// Where a building fits on her harbour's water (Home 18; Home 30: she sets it down herself, so this says where it may stand
// and which places are good). The great market and the dry dock grow out from the shore, the sea fort stands off it. Each on
// open water in her light, on nothing built, clear of the way in and out of every pier and slip. Owner: Home. Pure.
//
// A site is the middle of the shore side of the footprint and the way straight out from it.

import { DIR4, key, NO_CELL, inColumnBounds, keyX, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { siteOf, siteYaw, WATER_SIZE, wholeCells, wholeFirst, type Site, type WaterKind } from '@/core/whole';

export { siteOf, siteYaw, type Site };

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
  /** Nothing built there, no hull lying there, and in her light. */
  free(x: number, z: number): boolean;
  /** Of a square that is not free: a hull lies there, or it is out of her light; null: something is built there. */
  why?(x: number, z: number): 'ship' | 'dark' | null;
  ways: readonly Way[];
}

/** Why it does not stand there: 'water' not all on open water; 'shore' its back not on the shore; 'taken' something built there; 'ship' a hull lying there; 'dark' out of her light; 'open' too near the shore (a fort); 'way' in the way of her ships. */
export type NoSite = 'water' | 'shore' | 'taken' | 'ship' | 'dark' | 'open' | 'way';

/** Columns of open water a fort keeps between it and the shore. */
const OFFING = 2;
/** `side` columns clear of a pier's way on both sides, and `run` past its end. */
const CLEAR = { side: 1, run: 4 } as const;
/** Squares of its back on the shore at least, as a share of its width. (A container port, 2026-12-31: one square will do, and it is pulled to the shore from far off.) */
const BACKED = 0.4;
/** How far from the pointer a place is looked for (columns). */
const REACH: Partial<Record<WaterKind, number>> = { greatmarket: 14 };
/** Water a container port leaves a pier's way: only what her ships need. */
const PORT_CLEAR = { side: 0, run: 2 } as const;
/** A good place leaves her ships more. */
const ROOMY = { side: 4, run: 14 } as const;

/** Is a column in the way in or out of a pier? */
function inWay(ways: readonly Way[], x: number, z: number, { side, run }: { side: number; run: number }): boolean {
  for (const p of ways) {
    const rx = x + 0.5 - p.x, rz = z + 0.5 - p.z;
    const u = rx * p.dx + rz * p.dz, v = Math.abs(rx * p.dz - rz * p.dx);
    if (u > -1 && u < p.n + run && v < p.w / 2 + side) return true;
  }
  return false;
}

/** Whether these squares do for it; null: they do. */
export function judge(kind: WaterKind, cells: readonly CellKey[], rot: Dir4, h: Harbourside, clear: { side: number; run: number } = kind === 'greatmarket' ? PORT_CLEAR : CLEAR): NoSite | null {
  const { w } = WATER_SIZE[kind], [dx, dz] = DIR4[rot]!;
  for (const c of cells) if (!h.water(keyX(c), keyZ(c))) return 'water';
  if (kind === 'seafort') {
    for (const c of cells) for (let i = -OFFING; i <= OFFING; i++) for (const [x, z] of [[keyX(c) + i, keyZ(c)], [keyX(c), keyZ(c) + i]] as const) if (h.land(x, z)) return 'open';
  } else {
    let on = 0;
    for (let i = 0; i < w; i++) if (h.land(keyX(cells[i]!) - dx, keyZ(cells[i]!) - dz)) on++;
    if (on < (kind === 'greatmarket' ? 1 : Math.ceil(w * BACKED))) return 'shore';
  }
  for (const c of cells) if (!h.free(keyX(c), keyZ(c))) return h.why?.(keyX(c), keyZ(c)) ?? 'taken';
  for (const c of cells) if (inWay(h.ways, keyX(c), keyZ(c), clear)) return 'way';
  return null;
}

export interface Fit {
  cells: CellKey[];
  rot: Dir4;
  no: NoSite | null;
}
/** How near a miss each reason is: the one said is of the place that came nearest to doing. */
const NEAR: Readonly<Record<NoSite, number>> = { water: 0, shore: 1, open: 1, taken: 2, ship: 2, dark: 2, way: 3 };

/**
 * Where it stands with the pointer at column (px, pz): the place that does whose middle is nearest the pointer, within
 * `reach` columns; else the one under the pointer, with why not. `turn`: the way she turned it.
 */
export function fitAt(kind: WaterKind, px: number, pz: number, h: Harbourside, turn: Dir4 | null = null, reach = REACH[kind] ?? 5): Fit | null {
  const { w, l } = WATER_SIZE[kind], tries: { first: CellKey; rot: Dir4; d: number }[] = [];
  const cx = px + 0.5, cz = pz + 0.5, far = Math.ceil(reach + Math.max(w, l) / 2) + 1;
  for (const rot of turn === null ? ([2, 1, 0, 3] as const) : [turn])
    for (let z = pz - far; z <= pz + far; z++)
      for (let x = px - far; x <= px + far; x++) {
        if (!inColumnBounds(x, z)) continue;
        const first = key(x, 0, z), s = siteOf(kind, first, rot);
        const d = Math.hypot(s.x + (s.dx * l) / 2 - cx, s.z + (s.dz * l) / 2 - cz);
        if (d <= reach) tries.push({ first, rot, d });
      }
  tries.sort((a, b) => a.d - b.d);
  let miss: Fit | null = null;
  for (const t of tries) {
    const cells = wholeCells(kind, t.first, t.rot);
    if (!cells) continue;
    const no = judge(kind, cells, t.rot, h);
    if (no === null) return { cells, rot: t.rot, no };
    // (The nearest four ways it could stand say why; the rest only look for one that does.)
    if (t.d <= 1 && (!miss || NEAR[no] > NEAR[miss.no!])) miss = { cells, rot: t.rot, no };
  }
  return miss;
}

/** The best places near `at`, up to `most`, apart from one another: shown softly while it is in hand. */
export function goodSites(kind: WaterKind, h: Harbourside, at: { x: number; z: number }, most = 2, reach = 30): Site[] {
  const { l } = WATER_SIZE[kind], out: Site[] = [], tries: { first: CellKey; rot: Dir4; s: Site; d: number }[] = [];
  const cx = Math.floor(at.x), cz = Math.floor(at.z);
  for (let z = cz - reach; z <= cz + reach; z++)
    for (let x = cx - reach; x <= cx + reach; x++) {
      if (!inColumnBounds(x, z) || !h.water(x, z)) continue;
      for (const rot of [2, 1, 0, 3] as const) {
        const first = key(x, 0, z), s = siteOf(kind, first, rot);
        tries.push({ first, rot, s, d: Math.hypot(s.x + (s.dx * l) / 2 - at.x, s.z + (s.dz * l) / 2 - at.z) });
      }
    }
  tries.sort((a, b) => a.d - b.d);
  for (const clear of [ROOMY, CLEAR]) {
    for (const t of tries) {
      if (out.length >= most) return out;
      if (out.some((o) => Math.hypot(o.x - t.s.x, o.z - t.s.z) < 14)) continue;
      const cells = wholeCells(kind, t.first, t.rot);
      if (cells && judge(kind, cells, t.rot, h, clear) === null) out.push(t.s);
    }
    if (out.length) return out;
  }
  return out;
}

const DIRS: readonly (readonly [number, number])[] = DIR4;
/** (Home 30) A site as saves before kept it, as its first square and way; null where it is broken. */
export function readSite(kind: WaterKind, v: unknown): { first: CellKey; rot: Dir4 } | null {
  const o = v as Partial<Site> | null;
  if (!o || typeof o !== 'object' || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return null;
  const rot = DIRS.findIndex(([a, b]) => a === o.dx && b === o.dz) as Dir4 | -1;
  if (rot < 0) return null;
  // (The middle square of its shore side, and from it back to the first.)
  const mid = key(Math.floor(o.x! + o.dx! * 0.5), 0, Math.floor(o.z! + o.dz! * 0.5));
  const first = wholeFirst(kind, mid, (WATER_SIZE[kind].w - 1) / 2, rot as Dir4);
  return first === NO_CELL ? null : { first, rot: rot as Dir4 };
}
