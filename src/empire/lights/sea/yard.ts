// The shipyard, grown by building onto it (Sea order 06; Sea 24): recognised from the player's blocks. Owner: Sea.
// Pure: the world's blocks and the water in, the yards out (no clock, no chance, no DOM).
//
// Derek, 2026-12-16: "I should be able to build a really basic shipyard out of just a couple small dock pieces …
// if you build [an upgrade] then you have access to more … Shipyard building and complexity should correlate to the
// boat complexity." A yard has five tiers, each one piece built onto the one before (YARD_PARTS); each builds a
// bigger ship (SHIPS[kind].slip in ./tuning.ts is the tier she needs) and opens a higher level of her upgrades
// (./upgrades.ts UPGRADE_TIER). Laid out from the slip's land end, `i` out to sea and `k` across (`yardLayout`):
//
//   1 slip         Docks two wide, two or more out from the shore, nothing beside it   4 Docks   the skiff
//   2 timber shed  a House of one storey, 2 × 2, behind the slip's head                  4 Houses  the cog, upgrades 2
//   3 long slip    the slip run out to six                                               8 Docks   the pathfinder, upgrades 3
//   4 quay         Docks two wide and four along the shore beside the slip's head        8 Docks   the frigate
//   5 sail loft    a House of two storeys, 2 × 2, behind the quay beside the shed        8 Houses  the galleon
//
//   slip         a dock two wide running straight out from the shore, its land end against the shore, open water
//                past its end. Six or more long (the long slip): land or dock beside it only at its first two rows
//                (where the quay may touch it). Shorter: no dock beside it at all (so a quay's end, or two Docks
//                beside her pier, are never a slip)
//   quay         a dock two wide and four or more long along the shore (its landward side against the land)
//   timber shed  a house of one storey on a 2 × 2 footprint
//   sail loft    a house of two storeys on a 2 × 2 footprint
//
// The pieces set touching (side by side) are one yard; a group with a slip in it is a yard, of the tier its pieces
// reach in order (a loft with no shed is still a tier-1 yard: each tier needs the one before). Its key is
// `yard@<the smallest cell of the slip's land end>`, which never moves as the slip is run out; the base game's yard
// (a three-wide dock and a warehouse, recognised in ../shared/look.ts) is keyed by its dock's. Cells already in an
// old yard are left to it.

import { type CellKey, key, keyX, keyY, keyZ } from '@/core/grid';
import type { World } from '@/core/world';

export type PieceKind = 'slip' | 'quay' | 'shed' | 'loft';

/** The pieces' footprints (columns): across × along. The slip: `along` at the least, `long` for the long slip. */
export const PIECE = {
  slip: { across: 2, along: 2, long: 6 },
  quay: { across: 2, along: 4 },
  shed: { across: 2, along: 2, storeys: 1 },
  loft: { across: 2, along: 2, storeys: 2 },
} as const;

/** (Sea 24) What each tier adds, in order: tier n has the first n. */
export type YardPart = 'slip' | 'shed' | 'long' | 'quay' | 'loft';
export const YARD_PARTS: readonly YardPart[] = ['slip', 'shed', 'long', 'quay', 'loft'];
/** The top tier: every part. */
export const TOP_TIER = YARD_PARTS.length;
/** (Sea 24) The piece each part is built of, and its storeys. */
export const PART_OF: Readonly<Record<YardPart, { piece: 'dock' | 'house'; storeys: number }>> = {
  slip: { piece: 'dock', storeys: 1 },
  shed: { piece: 'house', storeys: 1 },
  long: { piece: 'dock', storeys: 1 },
  quay: { piece: 'dock', storeys: 1 },
  loft: { piece: 'house', storeys: 2 },
};

export interface YardPiece {
  kind: PieceKind;
  /** The columns it stands on (x, z), its corner nearest the land end (slip, quay) or its smallest (houses). */
  cols: { x: number; z: number }[];
  /** Its ground: 0 for the docks, the land's level for the houses. */
  y: number;
  /** Slip: the way out to sea; quay: from its landward side out to the water (dx, dz, one of them 0). */
  dx: number;
  dz: number;
  /** Slip and quay: their length in columns. */
  n: number;
  /** Its corner: the slip's land end on its first column (the slip runs from (x, z) along (dx, dz), across (−dz, dx)). */
  x: number;
  z: number;
}

export interface PieceYard {
  key: string;
  /** The smallest cell of the slip's land end (y 0). */
  at: CellKey;
  /** (Sea 24) Its tier, 1 to TOP_TIER: how many of YARD_PARTS stand, in order. */
  tier: number;
  /** What the rules read as its slip: its tier (a ship needs SHIPS[kind].slip). */
  slip: number;
  pieces: YardPiece[];
}

const DIRS: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export interface YardWorld {
  blocks: World['blocks'];
}

/**
 * The yards standing in a world. `water(x, z)`: open water there (no land); `mine(cells)`: the
 * player's (their pieces only count); `taken`: cells already in another yard (an old save's), left to it.
 */
export function findPieceYards(w: YardWorld, water: (x: number, z: number) => boolean, mine: (cells: readonly CellKey[]) => boolean = () => true, taken: ReadonlySet<CellKey> = new Set()): PieceYard[] {
  const docks = new Set<number>();
  const col = (x: number, z: number): number => x + z * 4096;
  /** The house columns: lowest house block standing on nothing, and how many house blocks rise from it. */
  const houses = new Map<number, { y: number; n: number }>();
  // (Platform 18) forEach: a for-of made a pair for every piece of the whole world, on every look.
  w.blocks.forEach((b, c) => {
    if (b.ruin || (b.kind !== 'dock' && b.kind !== 'house')) return;
    const x = keyX(c), y = keyY(c), z = keyZ(c);
    if (b.kind === 'dock' && y === 0 && !taken.has(c) && mine([c])) docks.add(col(x, z));
    if (b.kind === 'house' && !w.blocks.has(key(x, y - 1, z)) && mine([c])) {
      let n = 1;
      while (w.blocks.get(key(x, y + n, z))?.kind === 'house') n++;
      if (!w.blocks.has(key(x, y + n, z))) houses.set(col(x, z), { y, n });
    }
  });
  const dock = (x: number, z: number): boolean => docks.has(col(x, z));
  const land = (x: number, z: number): boolean => !water(x, z) && !dock(x, z);
  const used = new Set<number>();
  const pieces: YardPiece[] = [];

  // ── slips: two wide, from the shore straight out. The long ones first, then (after the quays, so that a quay's
  // end is never taken for one) the short ones, with no dock beside them at all ──
  const sorted = [...docks].sort((a, b) => a - b);
  const slips = (least: number, strict: boolean): void => {
    for (const c of sorted) {
      const x = c % 4096, z = Math.floor(c / 4096);
      for (const [dx, dz] of DIRS) {
        const ax = -dz, az = dx;
        // The land end: both columns against the land behind them.
        if (used.has(c) || !dock(x + ax, z + az) || used.has(col(x + ax, z + az))) continue;
        if (!land(x - dx, z - dz) || !land(x + ax - dx, z + az - dz)) continue;
        let n = 0;
        while (dock(x + dx * n, z + dz * n) && dock(x + ax + dx * n, z + az + dz * n) && !used.has(col(x + dx * n, z + dz * n)) && !used.has(col(x + ax + dx * n, z + az + dz * n))) n++;
        if (n < least) continue;
        // Out from the shore, not along it, and not a wider dock: land or dock beside it at most at its first two
        // columns (where the quay may touch it); a short one, no dock beside it anywhere. Open water past its end.
        let beside = 0;
        const side = (sx: number, sz: number, i: number): boolean => (i >= 2 && land(sx, sz)) || ((strict || i >= 2) && dock(sx, sz));
        for (let i = 0; i < n; i++) if (side(x - ax + dx * i, z - az + dz * i, i) || side(x + 2 * ax + dx * i, z + 2 * az + dz * i, i)) beside++;
        if (beside > 0 || !water(x + dx * n, z + dz * n) || dock(x + dx * n, z + dz * n)) continue;
        const cols: { x: number; z: number }[] = [];
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 2; k++) {
            cols.push({ x: x + ax * k + dx * i, z: z + az * k + dz * i });
            used.add(col(x + ax * k + dx * i, z + az * k + dz * i));
          }
        pieces.push({ kind: 'slip', cols, y: 0, dx, dz, n, x, z });
      }
    }
  };
  slips(PIECE.slip.long, false);

  // ── quays: two wide, along the shore ──
  for (const c of sorted) {
    if (used.has(c)) continue;
    const x = c % 4096, z = Math.floor(c / 4096);
    for (const [ox, oz] of DIRS) {
      if (used.has(c)) break;
      // (x, z) on the landward row (land behind it), (x + ox, z + oz) the row on the water side.
      if (!land(x - ox, z - oz) || !dock(x + ox, z + oz)) continue;
      for (const [ax, az] of [[-oz, ox], [oz, -ox]] as const) {
        if (used.has(c)) break;
        const free = (i: number): boolean =>
          dock(x + ax * i, z + az * i) && dock(x + ax * i + ox, z + az * i + oz) && land(x + ax * i - ox, z + az * i - oz) && !used.has(col(x + ax * i, z + az * i)) && !used.has(col(x + ax * i + ox, z + az * i + oz));
        // The start of the run: nothing of it behind.
        if (free(-1)) continue;
        let n = 0;
        while (free(n)) n++;
        if (n < PIECE.quay.along) continue;
        const cols: { x: number; z: number }[] = [];
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 2; k++) {
            cols.push({ x: x + ax * i + ox * k, z: z + az * i + oz * k });
            used.add(col(x + ax * i + ox * k, z + az * i + oz * k));
          }
        pieces.push({ kind: 'quay', cols, y: 0, dx: ox, dz: oz, n, x, z });
      }
    }
  }

  slips(PIECE.slip.along, true);

  // ── the shed and the loft: 2 × 2 houses of one and of two storeys ──
  const hs = [...houses.keys()].sort((a, b) => a - b);
  for (const c of hs) {
    if (used.has(c)) continue;
    const x = c % 4096, z = Math.floor(c / 4096);
    const h = houses.get(c)!;
    if (h.n > 2) continue;
    const four = [col(x, z), col(x + 1, z), col(x, z + 1), col(x + 1, z + 1)];
    if (!four.every((k) => !used.has(k) && houses.get(k)?.y === h.y && houses.get(k)?.n === h.n)) continue;
    for (const k of four) used.add(k);
    pieces.push({ kind: h.n === 1 ? 'shed' : 'loft', cols: [{ x, z }, { x: x + 1, z }, { x, z: z + 1 }, { x: x + 1, z: z + 1 }], y: h.y, dx: 0, dz: 0, n: 2, x, z });
  }

  // ── set touching: each group with a slip in it is a yard, of the tier its pieces reach ──
  const owner = new Map<number, number>();
  pieces.forEach((p, i) => p.cols.forEach((q) => owner.set(col(q.x, q.z), i)));
  const parent = pieces.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  pieces.forEach((p, i) => {
    for (const q of p.cols)
      for (const [dx, dz] of DIRS) {
        const j = owner.get(col(q.x + dx, q.z + dz));
        if (j !== undefined && j !== i) parent[find(i)] = find(j);
      }
  });
  const groups = new Map<number, YardPiece[]>();
  pieces.forEach((p, i) => {
    const r = find(i);
    groups.set(r, [...(groups.get(r) ?? []), p]);
  });
  const out: PieceYard[] = [];
  for (const g of groups.values()) {
    const slip = g.filter((p) => p.kind === 'slip').sort((a, b) => b.n - a.n)[0];
    if (!slip) continue;
    const has = (k: PieceKind): boolean => g.some((p) => p.kind === k);
    // Each tier needs the one before.
    const reached = [true, has('shed'), slip.n >= PIECE.slip.long, has('quay'), has('loft')];
    let tier = 0;
    while (tier < reached.length && reached[tier]) tier++;
    const at = Math.min(key(slip.cols[0]!.x, 0, slip.cols[0]!.z), key(slip.cols[1]!.x, 0, slip.cols[1]!.z));
    out.push({ key: `yard@${at}`, at, tier, slip: tier, pieces: g });
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * (Sea 24) A yard's parts laid out from its slip's land end (x, z): out to sea along (dx, dz), the slip's second
 * column across at (x + ax, z + az); the quay and the loft on the `side` across (+1: past the second column, −1:
 * past the first). Each part's columns; the houses' 2 × 2.
 */
export function yardLayout(x: number, z: number, dx: number, dz: number, ax: number, az: number, side: 1 | -1): Record<YardPart, { x: number; z: number }[]> {
  const at = (i: number, k: number) => ({ x: x + dx * i + ax * k, z: z + dz * i + az * k });
  const grid = (is: readonly number[], ks: readonly number[]) => is.flatMap((i) => ks.map((k) => at(i, k)));
  const q = side > 0 ? [2, 3, 4, 5] : [-1, -2, -3, -4];
  return {
    slip: grid([0, 1], [0, 1]),
    shed: grid([-1, -2], [0, 1]),
    long: grid([2, 3, 4, 5], [0, 1]),
    quay: grid([0, 1], q),
    loft: grid([-1, -2], q.slice(0, 2)),
  };
}

/** (Sea 24) The next part a yard grows by: which, its columns (still to build or not), the ground its houses stand on. */
export interface YardGrow {
  part: YardPart;
  cols: { x: number; z: number }[];
  /** The ground's level its houses stand on (0 for the docks). */
  y: number;
}

/**
 * (Sea 24) Where a yard's next tier goes, laid out from its slip (`yardLayout`): the shed behind the slip's head,
 * the slip run out to six, the quay along the shore on the side with water for it, the loft behind the quay. Null
 * at the top tier. `level(x, z)`: the ground's level there (0: the sea's).
 */
export function growOf(y: PieceYard, water: (x: number, z: number) => boolean, level: (x: number, z: number) => number): YardGrow | null {
  if (y.tier >= TOP_TIER || y.tier < 1) return null;
  const part = YARD_PARTS[y.tier]!;
  const s = slipOf(y);
  const ax = -s.dz, az = s.dx;
  // The quay's side: the quay's own, once it stands; else the side with water along the shore and land behind it.
  const quay = y.pieces.find((p) => p.kind === 'quay');
  let side: 1 | -1 = 1;
  if (quay) side = (quay.x - s.x) * ax + (quay.z - s.z) * az > 0 ? 1 : -1;
  else
    for (const sd of [1, -1] as const) {
      const l = yardLayout(s.x, s.z, s.dx, s.dz, ax, az, sd);
      if (l.quay.every((c) => water(c.x, c.z)) && l.loft.every((c) => !water(c.x, c.z))) {
        side = sd;
        break;
      }
    }
  const cols = yardLayout(s.x, s.z, s.dx, s.dz, ax, az, side)[part];
  // (The long slip: its rows past those standing.)
  const left = part === 'long' ? cols.filter((c) => (c.x - s.x) * s.dx + (c.z - s.z) * s.dz >= s.n) : cols;
  const house = PART_OF[part].piece === 'house';
  return { part, cols: left, y: house ? Math.max(1, level(left[0]!.x, left[0]!.z)) : 0 };
}

/** The slip of a yard (its longest). */
export function slipOf(y: PieceYard): YardPiece {
  return y.pieces.filter((p) => p.kind === 'slip').sort((a, b) => b.n - a.n)[0]!;
}

/** A point on a slip: `across` from its middle line (+ to the left looking out to sea), `u` along it from its land end. */
export function onPieceSlip(p: YardPiece, across: number, u: number): { x: number; z: number } {
  const ax = -p.dz, az = p.dx;
  // The middle line runs between the two columns.
  const mx = p.x + 0.5 + ax * 0.5, mz = p.z + 0.5 + az * 0.5;
  return { x: mx - p.dx * 0.5 + p.dx * u + ax * across, z: mz - p.dz * 0.5 + p.dz * u + az * across };
}
