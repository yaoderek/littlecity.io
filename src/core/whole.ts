// Pieces that stand on several squares and are one thing (Home 19): Empire's Brickworks (1 × 2) and Factory (2 × 3), and since
// Home 19b its Sawpit and Quarry (1 × 2); since Home 30 its Market post, and its Great market, Dry dock and Sea fort on the water. Pure.
//
// Each square holds a block of the kind; its `color` says which part of the footprint it is (0 is the first) and its `rot`
// the way the whole runs, so any square alone tells where the rest are. They are laid together, make one structure
// (src/resolve/structures.ts), and go together (src/world/world.ts `eraseBlock`).

import { DIR4, inBounds, key, keyX, keyY, keyZ, NO_CELL, type CellKey, type Dir4 } from './grid';
import { GUN_KINDS } from './guns';
import { PALETTE_SIZE, type PlacedKind } from './kinds';

export type WholeKind = 'brickworks' | 'factory' | 'sawpit' | 'quarry' | 'boatyard' | 'runway' | HarbourKind | EarnerKind;
/** Of those, the block works: each makes Blocks and takes a role of its name (a Boatyard builds boats: src/empire/lights/sea/boatyard.ts). */
export type BlockWorks = Exclude<WholeKind, 'boatyard' | 'runway' | HarbourKind | EarnerKind>;
/** (Home 30) What her harbour is given: these make nothing by themselves (src/empire/lights/home/realm.ts says what each does). */
export type HarbourKind = 'marketpost' | GreatKind;
/** Of those, the ones that stand on the water. */
export type GreatKind = 'greatmarket' | 'drydock' | 'seafort';
/** (Home 38) The five that pay gold, a bigger one with each class of ship: they pay as any building does (src/empire/lights/home/tuning.ts RATE). */
export type EarnerKind = 'fishmarket' | 'countinghouse' | 'glassworks' | 'exchange' | 'mint' | PlanKind;
/** (Sea 54) The two she builds once a trader has sold her their plans: they earn, and make things for her ships (src/life/lights/towns/makers). */
export type PlanKind = 'rocketworks' | 'charthouse';
export const PLAN_KINDS: readonly PlanKind[] = ['rocketworks', 'charthouse'];
export const isPlanned = (kind: string): kind is PlanKind => (PLAN_KINDS as readonly string[]).includes(kind);
export const EARNER_KINDS: readonly EarnerKind[] = ['fishmarket', 'countinghouse', 'glassworks', 'exchange', 'mint', 'rocketworks', 'charthouse'];
/** What stands on her harbour's water: the great works, and the Fish market. */
export type WaterKind = GreatKind | 'fishmarket';
export const HARBOUR_KINDS: readonly HarbourKind[] = ['marketpost', 'greatmarket', 'drydock', 'seafort'];
export const GREAT_KINDS: readonly GreatKind[] = ['greatmarket', 'drydock', 'seafort'];
/** Along the shore, and out from it (squares; the drawings': src/parts/lights/great-works.ts). */
export const WATER_SIZE: Readonly<Record<WaterKind, { w: number; l: number }>> = { greatmarket: { w: 7, l: 5 }, drydock: { w: 5, l: 8 }, seafort: { w: 7, l: 7 }, fishmarket: { w: 3, l: 3 } };

/** `l` rows of `w` squares, the first row at the shore. */
const rows = (w: number, l: number): readonly (readonly [number, number])[] => Array.from({ length: w * l }, (_, i) => [Math.floor(i / w), i % w] as const);

/** Each kind's squares, by part: [along the way it runs, to the right of it]. */
const SQUARES: Readonly<Record<WholeKind, readonly (readonly [along: number, side: number])[]>> = {
  // The furnace, then the firing shed.
  brickworks: [[0, 0], [1, 0]],
  // The hall's back pair, its front pair, the loading bay.
  factory: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]],
  // The saw shed, its log along both.
  sawpit: [[0, 0], [1, 0]],
  // The rail and the stones, then the cut face: it runs to the rock.
  quarry: [[0, 0], [1, 0]],
  // The stall, then the scales.
  marketpost: [[0, 0], [0, 1]],
  greatmarket: rows(7, 5),
  drydock: rows(5, 8),
  seafort: rows(7, 7),
  // (Home 38) Each runs to its front.
  fishmarket: rows(3, 3),
  countinghouse: rows(2, 2),
  glassworks: rows(3, 2),
  exchange: rows(4, 3),
  mint: rows(3, 3),
  rocketworks: rows(3, 2),
  charthouse: rows(2, 2),
  // (Sea 43) The boathouse's back pair and the paint shop's, then the front of both, at the water: it runs out to sea.
  boatyard: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]],
  // (Fighting 48) The hangar's three rows, then the strip: it runs the way her planes take off (src/parts/lights/planes/runway.ts).
  runway: rows(3, 12),
};

export const isWhole = (kind: PlacedKind | string): kind is WholeKind => kind in SQUARES;
export const isHarbour = (kind: PlacedKind | string): kind is HarbourKind => (HARBOUR_KINDS as readonly string[]).includes(kind);
export const isEarner = (kind: PlacedKind | string): kind is EarnerKind => (EARNER_KINDS as readonly string[]).includes(kind);
export const isBlockWorks = (kind: PlacedKind | string): kind is BlockWorks => isWhole(kind) && !isHarbour(kind) && !isEarner(kind) && kind !== 'boatyard' && kind !== 'runway';
export const onWater = (kind: PlacedKind | string): kind is WaterKind => kind in WATER_SIZE;
/** (Fighting 52) Marble's colour past the palette's: the dark stone the last ring is built of. Only a wonder's recipe lays it. */
export const DARK_STONE = PALETTE_SIZE;
export const isDarkStone = (s: { readonly kind: PlacedKind | string; readonly color: number }): boolean => s.kind === 'marble' && s.color === DARK_STONE;
/** (Home 30) How many values a block's `color` may take: the palette's, or one for each square of a whole that has more. */
export const colorsOf = (kind: PlacedKind | string): number => (kind === 'marble' ? PALETTE_SIZE + 1 : isWhole(kind) ? Math.max(PALETTE_SIZE, SQUARES[kind].length) : PALETTE_SIZE);
/** She turns it as she likes (R); a Quarry runs to its rock, whichever way that is. */
/** (Home 32) The single pieces with a front she may turn: a house's or a windmill's door, a stall's counter; (Home 40) a gun's muzzle. */
export const FRONTED: readonly string[] = ['house', 'stall', 'windmill', ...GUN_KINDS];
export const hasFront = (kind: PlacedKind | string): boolean => FRONTED.includes(kind);

export const turnsWhole = (kind: PlacedKind | string): kind is WholeKind => isWhole(kind) && kind !== 'quarry';
/** How many squares a kind stands on. */
export const wholeSize = (kind: WholeKind): number => SQUARES[kind].length;

/** Its squares by part, the first at `first`, running `rot`; null: off the map. */
export function wholeCells(kind: WholeKind, first: CellKey, rot: Dir4): CellKey[] | null {
  if (first === NO_CELL) return null;
  const [ax, az] = DIR4[rot]!, [sx, sz] = DIR4[((rot + 1) & 3) as Dir4]!;
  const out: CellKey[] = [];
  for (const [a, s] of SQUARES[kind]) {
    const x = keyX(first) + ax * a + sx * s, y = keyY(first), z = keyZ(first) + az * a + sz * s;
    if (!inBounds(x, y, z)) return null;
    out.push(key(x, y, z));
  }
  return out;
}

/** The first square of the whole that `cell` is part `part` of. */
export function wholeFirst(kind: WholeKind, cell: CellKey, part: number, rot: Dir4): CellKey {
  const at = SQUARES[kind][part];
  if (!at) return NO_CELL;
  const [ax, az] = DIR4[rot]!, [sx, sz] = DIR4[((rot + 1) & 3) as Dir4]!;
  const x = keyX(cell) - ax * at[0] - sx * at[1], y = keyY(cell), z = keyZ(cell) - az * at[0] - sz * at[1];
  return inBounds(x, y, z) ? key(x, y, z) : NO_CELL;
}

interface Part { kind: PlacedKind; color: number; rot: number }

/** Every square standing of the whole that the block at `cell` belongs to, that square among them; just it for any other piece. */
export function wholeAt(blocks: { get(c: CellKey): Part | undefined }, cell: CellKey): CellKey[] {
  const b = blocks.get(cell);
  if (!b || !isWhole(b.kind)) return [cell];
  const kind = b.kind, rot = b.rot as Dir4, first = wholeFirst(kind, cell, b.color, rot);
  const all = wholeCells(kind, first, rot);
  if (!all) return [cell];
  return all.filter((c, part) => {
    const o = blocks.get(c);
    return o?.kind === kind && o.rot === rot && o.color === part;
  });
}

/** (Home 30) Where a building on her harbour's water stands, for its drawing. */
export interface Site {
  /** The footprint's shore side: its middle, on the line between two columns or in one's middle. */
  x: number;
  z: number;
  /** Straight out to sea. */
  dx: number;
  dz: number;
}

/** The site a whole with its first square at `first`, running `rot`, stands on. */
export function siteOf(kind: WaterKind, first: CellKey, rot: Dir4): Site {
  const [dx, dz] = DIR4[rot]!, [sx, sz] = DIR4[((rot + 1) & 3) as Dir4]!, half = (WATER_SIZE[kind].w - 1) / 2;
  return { x: keyX(first) + 0.5 + sx * half - dx * 0.5, z: keyZ(first) + 0.5 + sz * half - dz * 0.5, dx, dz };
}

/** The turn (about Y) that lays a drawing's +Z the site's way out. */
export const siteYaw = (s: Site): number => Math.atan2(s.dx, s.dz);
