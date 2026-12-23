// Only the player's own things count (Stage 3 fix): what may be discovered, earn, house, feed a want, chain,
// build ships or found a town. Owner: Rules. Pure.
//
// A structure is the player's when a piece of it was placed by the player (not the world's own: `isWorlds`, a
// `seq` below the empire's `baseSeq` or in a `laid` range), or it is made only of ground (a floor region: survivor towns' floors never lie on the player's
// land; a wonder's do once its light is lit, and are told apart: `worlds`), or it is another's building that became the player's: a ruin the player mended (within MEND_NEAR of the
// mend), or a town that joined the empire (asked and paid for, Neighbours 02: within ALLY_REACH of her). (The
// Flag that once claimed a town is cut, Slice 03b: an old save's Flag stands as scenery.) On top of that,
// to count now it must stand on land the mask says is the player's (`mask.clear`: the shell hands the rules the
// player's own light, without the boat's lamp or survivor towns' clearings). A thing of the dressing (a prop,
// an actor, a socket) counts only where it can be placed, on the player's land, beside something of the player's.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import type { DressingPlan } from '@/resolve/plan';
import { floorCells, keptCells } from '@/world/standing';
import type { LightMask } from '../../light';
import { ALLY_REACH, MEND_NEAR } from '../tuning';
import { worldsSeq } from '@/world/big/save';

/**
 * (World 06) What says which pieces are the world's own: the empire's `baseSeq` (null: not seen yet, everything
 * counts as hers) and the seq ranges laid by the world since (`laid`, [from, to)). A bare number is a `baseSeq`.
 */
export type Mine = number | { baseSeq: number | null; laid?: readonly (readonly [number, number])[] };

/** (World 06) The piece numbered `seq` is the world's own, never hers: below `baseSeq`, or in a range the world laid. */
export function isWorlds(seq: number, m: Mine): boolean {
  return typeof m === 'number' ? seq < m : worldsSeq(seq, m.baseSeq ?? 0, m.laid);
}

/** Whose is asked for, and the pieces that are not the world's by it. */
let asked: { of: string; cells: (w: World) => readonly CellKey[] } | null = null;
/** (Platform 33) Her own pieces (not `isWorlds`), in the world's order: hundreds among tens of thousands, and kept along the edits (@/world/standing). */
export function hersIn(world: World, mine: Mine): readonly CellKey[] {
  const of = typeof mine === 'number' ? `${mine}` : `${mine.baseSeq ?? 0}|${mine.laid?.join('|') ?? ''}`;
  if (asked?.of !== of) {
    const as: Mine = typeof mine === 'number' ? mine : { baseSeq: mine.baseSeq, laid: mine.laid ? [...mine.laid] : undefined };
    asked = { of, cells: keptCells((b) => !isWorlds(b.seq, as)) };
  }
  return asked.cells(world);
}

export interface Owner {
  /** The land at a cell is the player's (clear in the player's own light). */
  clear(c: CellKey): boolean;
  /** These cells (a structure's) are the player's, wherever they stand. */
  owns(cells: readonly CellKey[]): boolean;
  /** …and stand on the player's land now (judged at the first cell). */
  mine(cells: readonly CellKey[]): boolean;
  /** A place of the dressing counts: on the player's land, within 2 columns of something of the player's. */
  near(c: CellKey): boolean;
  /** (Platform 33) Whether anything within these columns (ends in) could be hers or beside hers: false says none is. */
  about(x0: number, z0: number, x1: number, z1: number): boolean;
}

export function ownerOf(
  world: World,
  mask: LightMask | null,
  mine: Mine,
  mended: readonly { x: number; z: number }[],
  /** Stage 5a: towns that joined the empire, and forts taken (their buildings are the player's); World 08: guarded places taken (../places/taken.ts). */
  joined: readonly { x: number; z: number }[] = [],
  /**
   * (World 13b) Ground that is the world's own whatever light lies on it: a wonder's. Its plazas and paths are no
   * pieces of hers, and nothing of the dressing beside them is hers for them. (A wonder's light, lit, clears the whole
   * wonder: its floors then lay on "her land", every thing of its dressing counted as hers, and lighting the Iron
   * Light paid a burst of Discoveries for buildings she never made.)
   */
  worlds: (c: CellKey) => boolean = () => false,
): Owner {
  const clear = (c: CellKey) => !mask || mask.clear(keyX(c), keyZ(c));
  const within = (c: CellKey, ps: readonly { x: number; z: number }[], r: number) => ps.some((p) => (keyX(c) - p.x) ** 2 + (keyZ(c) - p.z) ** 2 <= r * r);
  const allies = joined;
  const owns = (cells: readonly CellKey[]) => {
    if (cells.length === 0) return false;
    let pieces = false;
    for (const c of cells) {
      const b = world.blocks.get(c);
      if (!b) continue;
      if (!isWorlds(b.seq, mine)) return true;
      pieces = true;
    }
    if (!pieces && !worlds(cells[0]!)) return true; // ground only (a wonder's own ground is never hers)
    return within(cells[0]!, mended, MEND_NEAR) || within(cells[0]!, allies, ALLY_REACH);
  };
  // Columns of the player's own pieces, for the dressing's things.
  const cols = new Set<number>();
  for (const c of hersIn(world, mine)) cols.add(keyX(c) | (keyZ(c) << 10));
  for (const c of floorCells(world)) if (clear(c) && !worlds(c)) cols.add(keyX(c) | (keyZ(c) << 10));
  /** Hers in squares of 16 columns, for `about`. */
  const coarse = new Set<number>();
  for (const c of cols) coarse.add(((c & 1023) >> 4) | ((c >> 14) << 10));
  const off = (p: { x: number; z: number }, x0: number, z0: number, x1: number, z1: number) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));
  const about = (x0: number, z0: number, x1: number, z1: number): boolean => {
    for (let z = Math.max(0, z0 - 2) >> 4; z <= (z1 + 2) >> 4; z++) for (let x = Math.max(0, x0 - 2) >> 4; x <= (x1 + 2) >> 4; x++) if (coarse.has(x | (z << 10))) return true;
    return mended.some((p) => off(p, x0, z0, x1, z1) <= MEND_NEAR) || allies.some((p) => off(p, x0, z0, x1, z1) <= ALLY_REACH);
  };
  const near = (c: CellKey) => {
    if (!clear(c)) return false;
    const x = keyX(c), z = keyZ(c);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (cols.has((x + dx) | ((z + dz) << 10))) return true;
    return within(c, mended, MEND_NEAR) || within(c, allies, ALLY_REACH);
  };
  return { clear, owns, mine: (cells) => cells.length > 0 && clear(cells[0]!) && owns(cells), near, about };
}

/** Where a thing of the dressing stands, or null (a thing with no place never counts). */
export function placeOf(at: { cell: CellKey } | { socket: string } | { from: string; to: string } | null, sockets: ReadonlyMap<string, CellKey>, home?: CellKey | null): CellKey | null {
  if (!at) return home ?? null;
  if ('cell' in at) return at.cell;
  if ('socket' in at) return sockets.get(at.socket) ?? null;
  return sockets.get(at.from) ?? sockets.get(at.to) ?? null;
}

/** Every socket's cell by id (the dressing's and the shape's). */
export function socketCells(dressing: DressingPlan, shapeSockets: readonly { id: string; cell: CellKey }[]): Map<string, CellKey> {
  const out = new Map<string, CellKey>();
  for (const s of shapeSockets) out.set(s.id, s.cell);
  for (const s of dressing.sockets) out.set(s.id, s.cell);
  return out;
}

