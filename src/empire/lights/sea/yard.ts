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
//   6 iron works   a House of three storeys, 2 × 2, behind the quay beside the loft      12 Houses the ironclad
//                  (Sea 40: asked for, and read, only once the Iron City is hers, `YardSight.works`)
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

import { below, type CellKey, columnIndex, inColumnBounds, key, keyX, keyY, keyZ, SIZE_Y } from '@/core/grid';
import type { Block, World } from '@/core/world';

/** `more` (Home 30): what she built onto it in a shape of her own, counted for a tier and drawn as it stands. */
export type PieceKind = 'slip' | 'quay' | 'shed' | 'loft' | 'works' | 'more';

/** The pieces' footprints (columns): across × along. The slip: `along` at the least, `long` for the long slip. */
export const PIECE = {
  slip: { across: 2, along: 2, long: 6 },
  quay: { across: 2, along: 4 },
  shed: { across: 2, along: 2, storeys: 1 },
  loft: { across: 2, along: 2, storeys: 2 },
  works: { across: 2, along: 2, storeys: 3 },
} as const;

/** (Sea 24) What each tier adds, in order: tier n has the first n. */
export type YardPart = 'slip' | 'shed' | 'long' | 'quay' | 'loft' | 'works';
export const YARD_PARTS: readonly YardPart[] = ['slip', 'shed', 'long', 'quay', 'loft'];
/** The top tier: every part. */
export const TOP_TIER = YARD_PARTS.length;
/** (Sea 40) The tier past it, once the Iron City is hers: the iron works, where the ironclad is built. */
export const WORKS_TIER = TOP_TIER + 1;
/** (Sea 40) The parts a yard has to grow by: five, and the iron works once the Iron City is hers. */
export const partsOf = (works: boolean): readonly YardPart[] => (works ? [...YARD_PARTS, 'works'] : YARD_PARTS);
/** (Sea 24) The piece each part is built of, and its storeys. */
export const PART_OF: Readonly<Record<YardPart, { piece: 'dock' | 'house'; storeys: number }>> = {
  slip: { piece: 'dock', storeys: 1 },
  shed: { piece: 'house', storeys: 1 },
  long: { piece: 'dock', storeys: 1 },
  quay: { piece: 'dock', storeys: 1 },
  loft: { piece: 'house', storeys: 2 },
  works: { piece: 'house', storeys: 3 },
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
  /** (Home 30) `more`: the level each of its columns' top is at, in the order of `cols`. */
  tops?: readonly number[];
  /** Its corner: the slip's land end on its first column (the slip runs from (x, z) along (dx, dz), across (−dz, dx)). */
  x: number;
  z: number;
}

export interface PieceYard {
  key: string;
  /** The smallest cell of the slip's land end (y 0). */
  at: CellKey;
  /** (Sea 24) Its tier, 1 to TOP_TIER (Sea 40: or WORKS_TIER): how many of YARD_PARTS stand, in order. */
  tier: number;
  /** What the rules read as its slip: its tier (a ship needs SHIPS[kind].slip). */
  slip: number;
  pieces: YardPiece[];
}

const DIRS: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export interface YardWorld {
  blocks: World['blocks'];
  /** (Platform 33) Its sound Docks at the water, and its sound house blocks with nothing under them, when they are known already (../shared/pieces.ts). */
  docks?: readonly CellKey[];
  bases?: readonly CellKey[];
  /** (Platform 33) How many blocks stand in a column (`columnIndex`), when it is known already (@/world/standing). */
  built?: { count(column: number): number };
}

/** A world's sound house blocks with nothing under them, as given or found. */
function basesIn(w: YardWorld): Iterable<CellKey> {
  if (w.bases) return w.bases;
  const out: CellKey[] = [];
  w.blocks.forEach((b, c) => void (b.kind === 'house' && !b.ruin && !w.blocks.has(below(c)) && out.push(c)));
  return out;
}

/**
 * (Platform 33) `seen` told of the houses that can be of a yard, and no others: a yard's pieces touch, so its sheds and
 * lofts stand in houses that go on, side by side, to a dock. From the docks' columns outward, house to house: a few
 * dozen, where every house of the world was looked at after every edit. False: a column with two houses in it, one over
 * the other (which is meant goes by the world's order): then all are to be told.
 */
function housesBy({ blocks, built }: YardWorld, docks: ReadonlySet<number>, seen: (b: Block, c: CellKey) => void): boolean {
  const col = (x: number, z: number): number => x + z * 4096;
  const told = new Set<number>(), next: number[] = [...docks], found: CellKey[] = [];
  while (next.length) {
    const c = next.pop()!, x0 = c % 4096, z0 = Math.floor(c / 4096);
    for (const [dx, dz] of DIRS) {
      const x = x0 + dx, z = z0 + dz;
      if (told.has(col(x, z)) || !inColumnBounds(x, z)) continue;
      told.add(col(x, z));
      let at: CellKey | null = null;
      // (As far up as the column has blocks.)
      let left = built ? built.count(columnIndex(x, z)) : SIZE_Y;
      for (let y = 0; y < SIZE_Y && left > 0; y++) {
        const k = key(x, y, z), b = blocks.get(k);
        if (b || !built) left--;
        if (b?.kind !== 'house' || b.ruin || (y > 0 && blocks.has(key(x, y - 1, z)))) continue;
        if (at !== null) return false;
        at = k;
      }
      if (at === null) continue;
      found.push(at);
      next.push(col(x, z));
    }
  }
  for (const c of found) seen(blocks.get(c)!, c);
  return true;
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
  const seen = (b: Block, c: CellKey): void => {
    if (b.ruin || (b.kind !== 'dock' && b.kind !== 'house')) return;
    const x = keyX(c), y = keyY(c), z = keyZ(c);
    if (b.kind === 'dock' && y === 0 && mine([c])) docks.add(col(x, z));
    if (b.kind === 'house' && !w.blocks.has(key(x, y - 1, z)) && mine([c])) {
      let n = 1;
      while (w.blocks.get(key(x, y + n, z))?.kind === 'house') n++;
      if (!w.blocks.has(key(x, y + n, z))) houses.set(col(x, z), { y, n });
    }
  };
  // (Platform 18) forEach: a for-of made a pair for every piece of the whole world, on every look.
  if (w.docks) {
    for (const c of w.docks) seen(w.blocks.get(c)!, c);
    if (!housesBy(w, docks, seen)) for (const c of basesIn(w)) seen(w.blocks.get(c)!, c);
  } else w.blocks.forEach(seen);
  const dock = (x: number, z: number): boolean => docks.has(col(x, z));
  const land = (x: number, z: number): boolean => !water(x, z) && !dock(x, z);
  // (Cells taken by another yard are left to it, but stand there: a dock of theirs beside a short slip is a dock.)
  const used = new Set<number>();
  taken.forEach((c) => used.add(col(keyX(c), keyZ(c))));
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
    works: grid([-1, -2], q.slice(2, 4)),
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

// ── (Sea 28) A shipyard that stays ─────────────────────────────────────────────────────────────────────────────────
//
// Derek, 2026-12-16: "I'll build a shipyard and as I'm upgrading it, it'll tell me to build a new one, in a new place."
// Read afresh from the blocks on every look, a yard came and went with the pattern: one Dock of the slip's fifth row
// laid before its partner (a dock past the slip's end), a quay begun before the slip was run out (a dock beside a short
// slip), and the yard was no yard, and the guide asked for a new one somewhere else. Now a yard, once its slip of four
// Docks is first seen (`findPieceYards`), is kept in the save (`KeptYard`: its key and its slip's frame) and stands
// for good, whatever she builds beside it, until every Dock of its slip is taken up. Its tier is read where it stands:
// the slip's own rows, then each part at the place it was found (kept), its usual place (`yardLayout`), or any place
// touching the yard where its piece stands. Its next part's squares (`grow`) go in its usual place when they fit,
// else in the nearest place beside the yard that fits; none fits: `cramped`.
//
// (Home 30) Derek, 2026-12-22: "unintuitive as a mechanic and confusing as to how dynamic it can truly be". The shapes
// above are only where the pale squares go. A tier is reached by as much built onto the yard, wherever and in any shape:
// as many Docks (or Houses) of hers as the part takes, joined to the yard side by side (`onto`). `grow` says how many are
// still wanted (`more`) and what counts for it already (`onto`).

/** A part grown onto a slip. */
export type GrownPart = Exclude<YardPart, 'slip'>;
const GROWN: readonly GrownPart[] = ['shed', 'long', 'quay', 'loft', 'works'];

/** (Sea 28) A shipyard as the save keeps it: its slip's frame, the side its quay goes, where its parts were found. */
export interface KeptYard {
  key: string;
  /** The slip's land end, its first column; out to sea (dx, dz); its second column across at (x − dz, z + dx). */
  x: number;
  z: number;
  dx: number;
  dz: number;
  /** The quay's and the tall house's usual side (`yardLayout`). */
  side: 1 | -1;
  /** Where each part was found standing (its columns): read there first, for good. */
  parts: Partial<Record<GrownPart, { x: number; z: number }[]>>;
}

/** (Sea 28) Where a yard's next part goes: as `YardGrow`; `cramped`: no place beside the yard fits it. */
export interface YardGrowAt extends YardGrow {
  /** Its squares are not in its usual place (that is taken): the nearest place beside the yard that fits. */
  moved?: boolean;
  cramped?: boolean;
  /** (Home 30) How many more Docks or Houses of hers, joined to the yard anywhere, make the tier. */
  more?: number;
  /** (Home 30) Those that count for it already. */
  onto?: { x: number; z: number }[];
}

/** (Sea 28) A kept yard as it stands now. Tier 0: its slip is missing a Dock (`grow` then the slip's squares). */
export interface SeenYard extends PieceYard {
  grow: YardGrowAt | null;
}

/** (Sea 28) The ground the yards are read on. */
export interface YardSight {
  /** Open water (the sea's level) here. */
  water(x: number, z: number): boolean;
  /** The ground's level here (0: the sea's). */
  level(x: number, z: number): number;
  /** Her own pieces (new yards and their parts count only of these). */
  mine?(cells: readonly CellKey[]): boolean;
  /** (Sea 40) The Iron City is hers: a yard whole but for it grows by the iron works. */
  works?: boolean;
  /** She may build here (her light). */
  may?(x: number, z: number): boolean;
  /** Cells in another yard (an old save's), left to it. */
  taken?: ReadonlySet<CellKey>;
  /** (Sea 43) The Docks of her Boatyards' slips: never a part of a shipyard. */
  slips?: ReadonlySet<CellKey>;
  /** (Home 30) Of those taken, Docks built onto a Boatyard: where the two yards touch they count for both, so neither loses a level by the other. */
  shared?: ReadonlySet<CellKey>;
}

const DIR_OK = (dx: number, dz: number): boolean => DIRS.some(([a, b]) => a === dx && b === dz);
const int = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) ? v : null);

/** (Sea 28) The kept yards from a save: whatever is broken is dropped, never thrown on. */
export function readKeptYards(saved: unknown): KeptYard[] {
  if (!Array.isArray(saved)) return [];
  const out: KeptYard[] = [];
  for (const raw of saved) {
    if (!raw || typeof raw !== 'object') continue;
    const o = raw as Record<string, unknown>;
    const x = int(o.x), z = int(o.z), dx = int(o.dx), dz = int(o.dz);
    if (x === null || z === null || dx === null || dz === null || !DIR_OK(dx, dz) || typeof o.key !== 'string') continue;
    if (out.some((k) => k.key === o.key)) continue;
    const parts: KeptYard['parts'] = {};
    const ps = o.parts && typeof o.parts === 'object' ? (o.parts as Record<string, unknown>) : {};
    for (const p of GROWN) {
      const cols = ps[p];
      if (!Array.isArray(cols)) continue;
      const cs = cols.map((c) => (c && typeof c === 'object' ? { x: int((c as { x?: unknown }).x), z: int((c as { z?: unknown }).z) } : { x: null, z: null }));
      if (cs.length > 0 && cs.length <= 8 && cs.every((c) => c.x !== null && c.z !== null)) parts[p] = cs as { x: number; z: number }[];
    }
    out.push({ key: o.key, x, z, dx, dz, side: o.side === -1 ? -1 : 1, parts });
  }
  return out;
}

/** The footprint of each grown part: columns across × along, storeys (houses), and its piece. */
const SHAPE: Readonly<Record<GrownPart, { piece: 'dock' | 'house'; w: number; l: number; storeys: number }>> = {
  shed: { piece: 'house', w: 2, l: 2, storeys: 1 },
  long: { piece: 'dock', w: 2, l: 4, storeys: 1 },
  quay: { piece: 'dock', w: 2, l: 4, storeys: 1 },
  loft: { piece: 'house', w: 2, l: 2, storeys: 2 },
  works: { piece: 'house', w: 2, l: 2, storeys: 3 },
};

/** (Home 30) How far from its slip's head what is built onto a yard counts (columns): a street that begins at it is not all yard. */
const ONTO_REACH = 10;

/** (Sea 28) A yard's key from its slip's land end: the smaller cell of its two columns (as `findPieceYards` keys it). */
export function keptKey(x: number, z: number, dx: number, dz: number): { key: string; at: CellKey } {
  const at = Math.min(key(x, 0, z), key(x - dz, 0, z + dx));
  return { key: `yard@${at}`, at };
}

/**
 * (Sea 28) The yards standing: each kept yard read where it stands (gone only when every Dock of its slip is taken up),
 * and any new slip of four Docks (`findPieceYards`) kept from now on. `kept` is not written: the yards to keep are
 * answered (`kept`), with the keys of those gone (`gone`).
 */
export function seeYards(kept: readonly KeptYard[], w: YardWorld, g: YardSight): { kept: KeptYard[]; yards: SeenYard[]; gone: string[] } {
  const mine = g.mine ?? (() => true);
  const may = g.may ?? (() => true);
  const out: SeenYard[] = [];
  const keep: KeptYard[] = [];
  const gone: string[] = [];
  /** Cells of every yard read so far (a later yard, or a new slip, never takes them). */
  const claimed = new Set<number>();
  const col = (x: number, z: number): number => x + z * 4096;
  const blockAt = (x: number, y: number, z: number) => w.blocks.get(key(x, y, z));
  const anyDock = (x: number, z: number): boolean => blockAt(x, 0, z)?.kind === 'dock';
  const goodDock = (x: number, z: number): boolean => {
    const b = blockAt(x, 0, z);
    return !!b && b.kind === 'dock' && !b.ruin && mine([key(x, 0, z)]);
  };

  const read = (k0: KeptYard): SeenYard | null => {
    const k: KeptYard = { ...k0, parts: { ...k0.parts } };
    const ax = -k.dz, az = k.dx;
    const at = (i: number, j: number) => ({ x: k.x + k.dx * i + ax * j, z: k.z + k.dz * i + az * j });
    const head = [at(0, 0), at(0, 1), at(1, 0), at(1, 1)];
    if (!head.some((c) => anyDock(c.x, c.z))) return null;
    let n = 0;
    while (n < 16 && goodDock(at(n, 0).x, at(n, 0).z) && goodDock(at(n, 1).x, at(n, 1).z) && !claimed.has(col(at(n, 0).x, at(n, 0).z)) && !claimed.has(col(at(n, 1).x, at(n, 1).z))) n++;
    const { key: kk, at: cell } = keptKey(k.x, k.z, k.dx, k.dz);
    const cells = new Set<number>();
    for (let i = 0; i < Math.max(2, n); i++) for (let j = 0; j < 2; j++) cells.add(col(at(i, j).x, at(i, j).z));
    const pieces: YardPiece[] = [];
    const yard: SeenYard = { key: kk, at: cell, tier: 0, slip: 0, pieces, grow: null };
    keep.push(k);
    if (n < 2) {
      // (A Dock of its slip taken up, or broken: its squares to put back.)
      yard.grow = { part: 'slip', cols: head.filter((c) => !anyDock(c.x, c.z)), y: 0 };
      for (const c of cells) claimed.add(c);
      return yard;
    }
    const slipCols: { x: number; z: number }[] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) slipCols.push(at(i, j));
    pieces.push({ kind: 'slip', cols: slipCols, y: 0, dx: k.dx, dz: k.dz, n, x: k.x, z: k.z });
    let tier = 1;
    /** House Blocks counted for a tier over what it took: they count for the next. */
    let over = 0;
    for (const part of GROWN) {
      if (part === 'works' && !g.works) break;
      const s = SHAPE[part], need = s.l * s.w * s.storeys - (s.piece === 'house' ? over : 0);
      let found = place(k, part, cells);
      // (Eight Docks of their own beside a slip already part run out are counted with its rows, so none of hers is wasted.)
      if (part === 'long' && found && found.moved && !found.left.length && !k0.parts.long && n > 2) found = null;
      // (Home 30) Not standing in its own shape: as much of hers joined to the yard in any other makes the tier.
      let joined: Joined[] = [], have = 0;
      if (!found || found.left.length > 0) {
        // (The slip's own rows past its first two are part of its running out.)
        joined = [...(part === 'long' ? slipCols.slice(4).map((c) => ({ ...c, y: 0, n: 1, d: 0 })) : []), ...onto(cells, s.piece, k)];
        have = joined.reduce((a, c) => a + c.n, 0);
        if (have >= need) {
          const took: Joined[] = [];
          let sum = 0;
          for (const c of joined) if (sum < need) {
            sum += c.n;
            if (!cells.has(col(c.x, c.z))) took.push(c);
          }
          if (s.piece === 'house') over = sum - need;
          tier++;
          for (const c of took) cells.add(col(c.x, c.z));
          if (took.length) pieces.push({ kind: 'more', cols: took.map(({ x, z }) => ({ x, z })), y: took[0]!.y, dx: 0, dz: 0, n: Math.max(...took.map((c) => c.n)), tops: took.map((c) => c.y + c.n), x: took[0]!.x, z: took[0]!.z });
          continue;
        }
      }
      const counts = { more: need - have, onto: joined.map(({ x, z }) => ({ x, z })) };
      // (No more pale squares than are still wanted.)
      if (found && found.left.length > 0) found = { ...found, left: found.left.slice(0, Math.ceil(counts.more / s.storeys)) };
      if (!found) {
        yard.grow = { part, cols: [], y: 0, cramped: true, ...counts };
        break;
      }
      if (found.left.length > 0) {
        yard.grow = { part, cols: found.left, y: found.y, ...(found.moved ? { moved: true } : {}), ...counts };
        break;
      }
      tier++;
      for (const c of found.cols) cells.add(col(c.x, c.z));
      // (Run out in its usual place, the long slip is the slip itself, longer; elsewhere, its Docks are kept as the
      // yard's, not drawn as a second slip.)
      if (part === 'long') {
        if (found.moved) k.parts.long = found.cols;
        continue;
      }
      k.parts[part] = found.cols;
      // (The tall house goes behind the quay: the side the quay stands on.)
      if (part === 'quay') {
        const across = found.cols.reduce((a, c) => a + (c.x - k.x) * ax + (c.z - k.z) * az, 0) / found.cols.length;
        if (Math.abs(across) > 1) k.side = across > 0 ? 1 : -1;
      }
      pieces.push(pieceOf(part, found, k));
    }
    yard.tier = tier;
    yard.slip = tier;
    // (The next part's squares are the yard's too: no new slip is read in them while she lays them.)
    for (const c of cells) claimed.add(c);
    for (const c of yard.grow?.cols ?? []) claimed.add(col(c.x, c.z));
    return yard;
  };

  /** (Home 30) Her Docks, or her Houses, joined to the yard side by side, one to the next, nearest its slip's head first. */
  type Joined = { x: number; z: number; y: number; n: number; d: number };
  const onto = (cells: ReadonlySet<number>, piece: 'dock' | 'house', k: KeptYard): Joined[] => {
    const hx = k.x + (k.dx - k.dz) / 2, hz = k.z + (k.dz + k.dx) / 2;
    const told = new Set<number>(cells), next = [...cells], out: Joined[] = [];
    while (next.length) {
      const c = next.pop()!, x0 = c % 4096, z0 = Math.floor(c / 4096);
      for (const [dx, dz] of DIRS) {
        const x = x0 + dx, z = z0 + dz, cc = col(x, z), d = Math.hypot(x - hx, z - hz);
        if (told.has(cc) || claimed.has(cc) || d > ONTO_REACH || !inColumnBounds(x, z)) continue;
        told.add(cc);
        const y = piece === 'dock' ? 0 : g.level(x, z);
        if (piece === 'dock' ? !goodDock(x, z) : y <= 0) continue;
        let n = 0;
        while (n < SIZE_Y && blockAt(x, y + n, z)?.kind === piece && !blockAt(x, y + n, z)!.ruin && mine([key(x, y + n, z)]) && (piece !== 'dock' || n < 1)) n++;
        if (n === 0 || (g.taken?.has(key(x, y, z)) && !g.shared?.has(key(x, y, z)))) continue;
        out.push({ x, z, y, n, d });
        next.push(cc);
      }
    }
    return out.sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);
  };

  /** A part's place: the cells to build there still (`left`), its columns, its ground; null: none fits. */
  type Found = { cols: { x: number; z: number }[]; left: { x: number; z: number }[]; y: number; moved: boolean; out: [number, number] };
  const place = (k: KeptYard, part: GrownPart, cells: ReadonlySet<number>): Found | null => {
    const s = SHAPE[part];
    const ax = -k.dz, az = k.dx;
    const l1 = yardLayout(k.x, k.z, k.dx, k.dz, ax, az, k.side), l2 = yardLayout(k.x, k.z, k.dx, k.dz, ax, az, k.side === 1 ? -1 : 1);
    /** Each column: built (the right piece, its storeys: their count), free to build, or not. Null: the place does not do. */
    const judge = (cols: readonly { x: number; z: number }[], own: boolean): { built: number; y: number } | null => {
      let built = 0, y = -1;
      for (const c of cols) {
        const cc = col(c.x, c.z);
        if (claimed.has(cc) || (!own && cells.has(cc))) return null;
        if (s.piece === 'dock') {
          if (!g.water(c.x, c.z) || g.slips?.has(key(c.x, 0, c.z))) return null;
          const b = blockAt(c.x, 0, c.z);
          if (b) {
            if (b.kind !== 'dock' || b.ruin || !mine([key(c.x, 0, c.z)])) return null;
            built++;
          } else if (!may(c.x, c.z) || (g.taken?.has(key(c.x, 0, c.z)) ?? false)) return null;
          y = 0;
        } else {
          const h = g.level(c.x, c.z);
          if (h <= 0 || g.water(c.x, c.z) || (y >= 0 && h !== y)) return null;
          y = h;
          const b = blockAt(c.x, h, c.z);
          if (b) {
            if (b.kind !== 'house' || b.ruin || !mine([key(c.x, h, c.z)])) return null;
            let m = 1;
            while (m <= s.storeys && blockAt(c.x, h + m, c.z)?.kind === 'house') m++;
            if (m > s.storeys || blockAt(c.x, h + m, c.z)) return null;
            built += m;
          } else if (!may(c.x, c.z)) return null;
        }
      }
      return { built, y: Math.max(0, y) };
    };
    const need = s.l * s.w * s.storeys;
    // The places tried, in order: where it was found before, its usual place (the quay's side first), then every
    // place touching the yard, nearest its slip's head first.
    const tries: { cols: { x: number; z: number }[]; own: boolean; moved: boolean }[] = [];
    const usualCols = part === 'long' ? [l1.long] : part === 'shed' ? [l1.shed] : [l1[part], l2[part]];
    const same = (a: readonly { x: number; z: number }[], b: readonly { x: number; z: number }[]): boolean => a.length === b.length && a.every((c) => b.some((d) => d.x === c.x && d.z === c.z));
    const kept0 = k.parts[part];
    if (kept0) tries.push({ cols: kept0, own: false, moved: !usualCols.some((u) => same(u, kept0)) });
    for (const u of usualCols) if (!kept0 || !same(u, kept0)) tries.push({ cols: u, own: part === 'long', moved: false });
    const leftOf = (cols: readonly { x: number; z: number }[]): { x: number; z: number }[] =>
      cols.filter((c) => {
        if (s.piece === 'dock') return !blockAt(c.x, 0, c.z);
        const h = g.level(c.x, c.z);
        let m = 0;
        while (m < s.storeys && blockAt(c.x, h + m, c.z)?.kind === 'house') m++;
        return m < s.storeys;
      });
    const found = (t: (typeof tries)[number], j: { built: number; y: number }, whole: boolean): Found => ({ cols: t.cols, left: whole ? [] : leftOf(t.cols), y: j.y, moved: t.moved, out: outOf(t.cols, k) });
    // Standing whole where it was found or in its usual place: found (the usual case, every look: nothing more read).
    const usual = tries.map((t) => ({ t, j: judge(t.cols, t.own) }));
    for (const u of usual) if (u.j && u.j.built >= need) return found(u.t, u.j, true);
    // Else every place touching the yard, nearest its slip's head first: standing whole there, found; else its usual
    // place where it fits; else the place beside the yard where most of it stands already.
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const c of cells) {
      const x = c % 4096, z = Math.floor(c / 4096);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    const touches = (cols: readonly { x: number; z: number }[]): boolean => cols.some((c) => DIRS.some(([dx, dz]) => cells.has(col(c.x + dx, c.z + dz))));
    const around: { cols: { x: number; z: number }[]; d: number }[] = [];
    const hx = k.x + 0.5 + ax * 0.5, hz = k.z + 0.5 + az * 0.5;
    // (A long slip elsewhere runs out to sea as the slip does; a quay either way; the houses are square.)
    const shapes: [number, number][] = part === 'long' ? [[k.dx === 0 ? s.w : s.l, k.dx === 0 ? s.l : s.w]] : s.l === s.w ? [[s.w, s.l]] : [[s.w, s.l], [s.l, s.w]];
    for (const [wx, wz] of shapes)
      for (let x0 = minX - 5; x0 <= maxX + 5; x0++)
        for (let z0 = minZ - 5; z0 <= maxZ + 5; z0++) {
          const cols: { x: number; z: number }[] = [];
          for (let dz = 0; dz < wz; dz++) for (let dx = 0; dx < wx; dx++) cols.push({ x: x0 + dx, z: z0 + dz });
          if (!touches(cols)) continue;
          around.push({ cols, d: Math.hypot(x0 + wx / 2 - hx, z0 + wz / 2 - hz) });
        }
    around.sort((a, b) => a.d - b.d);
    let best: { t: (typeof tries)[number]; j: { built: number; y: number } } | null = null;
    for (const a of around) {
      const t = { cols: a.cols, own: false, moved: true };
      const j = judge(t.cols, false);
      if (!j) continue;
      if (j.built >= need) return found(t, j, true);
      if (!best || j.built > best.j.built) best = { t, j };
    }
    const fits = usual.find((u) => u.j);
    if (fits) return found(fits.t, fits.j!, false);
    return best ? found(best.t, best.j, false) : null;
  };
  /** Which way is out to the water from a quay's columns: across its run, toward the side with less land. */
  const outOf = (cols: readonly { x: number; z: number }[], k: KeptYard): [number, number] => {
    const xs = cols.map((c) => c.x), zs = cols.map((c) => c.z);
    const wide = Math.max(...xs) - Math.min(...xs) >= Math.max(...zs) - Math.min(...zs);
    const opts: [number, number][] = wide ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
    const landBy = ([ox, oz]: [number, number]): number => cols.filter((c) => !g.water(c.x - ox, c.z - oz) && !anyDock(c.x - ox, c.z - oz)).length;
    const a = landBy(opts[0]!), b = landBy(opts[1]!);
    if (a !== b) return a > b ? opts[0]! : opts[1]!;
    return opts.find(([ox, oz]) => ox === k.dx && oz === k.dz) ?? opts[0]!;
  };
  const pieceOf = (part: GrownPart, f: Found, k: KeptYard): YardPiece => {
    if (part === 'shed' || part === 'loft' || part === 'works') {
      const x = Math.min(...f.cols.map((c) => c.x)), z = Math.min(...f.cols.map((c) => c.z));
      return { kind: part, cols: f.cols, y: f.y, dx: 0, dz: 0, n: 2, x, z };
    }
    // A run of docks: its first column on the landward row, along its length, out to the water.
    const [ox, oz] = part === 'long' ? [k.dx, k.dz] : f.out;
    const landward = f.cols.filter((c) => !f.cols.some((d) => d.x === c.x - ox && d.z === c.z - oz));
    const sx = landward.map((c) => c.x);
    const along: [number, number] = Math.max(...sx) - Math.min(...sx) > 0 ? [1, 0] : [0, 1];
    const first = landward.reduce((a, c) => (c.x * along[0] + c.z * along[1] < a.x * along[0] + a.z * along[1] ? c : a));
    const nn = landward.length;
    const cols: { x: number; z: number }[] = [];
    for (let i = 0; i < nn; i++) for (let j = 0; j < 2; j++) cols.push({ x: first.x + along[0] * i + ox * j, z: first.z + along[1] * i + oz * j });
    return { kind: part === 'long' ? 'slip' : 'quay', cols, y: 0, dx: ox, dz: oz, n: nn, x: first.x, z: first.z };
  };

  for (const k of kept) {
    const y = read(k);
    if (y) out.push(y);
    else gone.push(k.key);
  }
  // New slips: a slip of four Docks of hers no kept yard has, kept from now on (its quay's side: the side its quay
  // stands, else the side with water along the shore and land behind it).
  const taken = new Set<CellKey>(g.taken ?? []);
  for (const c of claimed) taken.add(key(c % 4096, 0, Math.floor(c / 4096)));
  for (const p of findPieceYards(w, g.water, mine, taken)) {
    if (out.some((y) => y.key === p.key)) continue;
    const s = slipOf(p);
    const ax = -s.dz, az = s.dx;
    const quay = p.pieces.find((q) => q.kind === 'quay');
    const fits = (sd: 1 | -1): number => {
      const l = yardLayout(s.x, s.z, s.dx, s.dz, ax, az, sd);
      return (l.quay.every((c) => g.water(c.x, c.z) && !w.blocks.has(key(c.x, 0, c.z))) ? 2 : 0) + (l.loft.every((c) => !g.water(c.x, c.z)) ? 1 : 0);
    };
    const side: 1 | -1 = quay ? ((quay.x - s.x) * ax + (quay.z - s.z) * az > 0 ? 1 : -1) : fits(-1) > fits(1) ? -1 : 1;
    const y = read({ key: p.key, x: s.x, z: s.z, dx: s.dx, dz: s.dz, side, parts: {} });
    if (y) out.push(y);
  }
  return { kept: keep, yards: out, gone };
}
