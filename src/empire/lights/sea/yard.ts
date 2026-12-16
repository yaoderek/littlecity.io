// The shipyard of four pieces (Sea order 06): recognised from the player's blocks. Owner: Sea. Pure: the world's
// blocks and the water in, the yards out (no clock, no chance, no DOM).
//
//   slip         a dock two wide running straight out from the shore, six or more long, open water past its end;
//                its land end against the shore. A second set end to end with the first (twelve long) is the long
//                slip a galleon needs: the slip counts 6 for each whole six of its length
//   quay         a dock two wide and four or more long along the shore (its landward side against the land)
//   timber shed  a house of one storey on a 2 × 2 footprint
//   sail loft    a house of two storeys on a 2 × 2 footprint
//
// Set so that each touches another (side by side, any arrangement), a slip, a shed, a loft and a quay are a
// shipyard. Its key is `yard@<the slip's smallest cell>`, as the base game's yard (a three-wide dock and a
// warehouse, recognised in ../shared/look.ts) is keyed by its dock's: an old save's yard stays a yard, and the
// ships saved with its key keep it. Cells already in an old yard are left to it.
//
// The four cost about what the old dock and warehouse did: 12 + 8 dock and 4 + 8 house blocks (32; the old: 30).

import { type CellKey, key, keyX, keyY, keyZ } from '@/core/grid';
import type { World } from '@/core/world';

export type PieceKind = 'slip' | 'quay' | 'shed' | 'loft';

/** The pieces' footprints (columns): across × along. */
export const PIECE = {
  slip: { across: 2, along: 6 },
  quay: { across: 2, along: 4 },
  shed: { across: 2, along: 2, storeys: 1 },
  loft: { across: 2, along: 2, storeys: 2 },
} as const;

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
  /** The slip's smallest cell (y 0). */
  at: CellKey;
  /** The slipway the rules read: 6 for each whole six of the slip's length. */
  slip: number;
  pieces: YardPiece[];
}

const DIRS: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export interface YardWorld {
  blocks: World['blocks'];
}

/**
 * The four-piece yards standing in a world. `water(x, z)`: open water there (no land); `mine(cells)`: the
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

  // ── slips: two wide, from the shore straight out ──
  const sorted = [...docks].sort((a, b) => a - b);
  for (const c of sorted) {
    const x = c % 4096, z = Math.floor(c / 4096);
    for (const [dx, dz] of DIRS) {
      const ax = -dz, az = dx;
      // The land end: both columns against the land behind them.
      if (used.has(c) || !dock(x + ax, z + az) || used.has(col(x + ax, z + az))) continue;
      if (!land(x - dx, z - dz) || !land(x + ax - dx, z + az - dz)) continue;
      let n = 0;
      while (dock(x + dx * n, z + dz * n) && dock(x + ax + dx * n, z + az + dz * n) && !used.has(col(x + dx * n, z + dz * n)) && !used.has(col(x + ax + dx * n, z + az + dz * n))) n++;
      if (n < PIECE.slip.along) continue;
      // Out from the shore, not along it, and not a wider dock: land or dock beside it at most at its first two
      // columns (where the quay may touch it); open water past its end.
      let beside = 0;
      const side = (sx: number, sz: number): boolean => land(sx, sz) || dock(sx, sz);
      for (let i = 2; i < n; i++) if (side(x - ax + dx * i, z - az + dz * i) || side(x + 2 * ax + dx * i, z + 2 * az + dz * i)) beside++;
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

  // ── set touching: each group with all four is a yard ──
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
    const kinds = new Set(g.map((p) => p.kind));
    if (!(['slip', 'quay', 'shed', 'loft'] as const).every((k) => kinds.has(k))) continue;
    const slip = g.filter((p) => p.kind === 'slip').sort((a, b) => b.n - a.n)[0]!;
    const at = Math.min(...slip.cols.map((q) => key(q.x, 0, q.z)));
    out.push({ key: `yard@${at}`, at, slip: Math.floor(slip.n / PIECE.slip.along) * PIECE.slip.along, pieces: g });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The slip of a four-piece yard (its longest). */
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
