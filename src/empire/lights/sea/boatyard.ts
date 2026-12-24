// The Boatyard (Sea 43): a building of its own at the shore, bought from the Buildings tab, that builds the light boats
// (./boats). Owner: Sea. Pure: the blocks standing in, the boatyards out.
//
//   the house   one whole building (@/core/whole.ts 'boatyard'): three squares along the shore, two deep, on level ground a
//               step above the sea, its open front to the water
//   the slip    two columns of Docks straight out from its open doors, SLIP long, laid with it (src/ui/lights/works/stamp.ts)
//   its level   the more Docks are built onto it, the more it is: every Dock that touches the slip, or touches one that
//               does, within REACH of it, counts. LEVELS says how many each level takes. Docks a shipyard of hers stands on
//               are the shipyard's
//
// A Dock of the slip gone: level 0, it builds nothing until it is put back.

import { DIR4, key, keyX, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { wholeCells, wholeFirst } from '@/core/whole';
import type { Block } from '@/core/world';
import { BOAT_KINDS, BOATS, type BoatKind } from './boats';
import type { YardPiece } from './yard';

/** Docks beyond the slip's own for each level, the first level none. */
export const LEVELS = [0, 4, 8, 13, 18] as const;
/** The slip's length, columns; it is two wide. */
export const SLIP = 5;
/** A Dock farther than this from the slip's middle is not the Boatyard's (a long harbour is not all one yard). */
const REACH = 9;
/** The top level any boat needs. */
export const TOP_LEVEL = Math.max(...BOAT_KINDS.map((k) => BOATS[k].level));

export interface SeenBoatyard {
  key: string;
  /** The first cell of its slip's land end. */
  at: CellKey;
  /** The first square of its house. */
  house: CellKey;
  /** The way it runs, from its back to the water. */
  rot: Dir4;
  level: number;
  /** Docks still to build for the next level (null: the top); or, at level 0, missing from its slip. */
  more: number | null;
  /** Its slip as a yard's piece, so the hull on it and the launch are the shipyards' own. */
  pieces: readonly YardPiece[];
  /** The Docks built onto it, and every Dock that is its own (the slip's too). */
  onto: readonly CellKey[];
  docks: readonly CellKey[];
}

type At = { x: number; z: number };
interface Standing {
  get(c: CellKey): Block | undefined;
}

/** The slip's squares of a boatyard whose house stands from `first` running `rot`: pairs, from its doors out. */
export function slipOfHouse(first: CellKey, rot: Dir4): At[] {
  const [ax, az] = DIR4[rot]!, [sx, sz] = DIR4[((rot + 1) & 3) as Dir4]!;
  const out: At[] = [];
  for (let i = 0; i < SLIP; i++) for (let j = 0; j < 2; j++) out.push({ x: keyX(first) + ax * (2 + i) + sx * j, z: keyZ(first) + az * (2 + i) + sz * j });
  return out;
}

/** The same as cells: the Docks that come with the house, at no price of their own (../shared/blocks.ts). */
export const slipCells = (first: CellKey, rot: Dir4): CellKey[] => slipOfHouse(first, rot).map((p) => key(p.x, 0, p.z));

/** The level so many Docks built onto it make, and how many the next one wants (null: the top). */
export function levelOf(onto: number): { level: number; more: number | null } {
  let level = 1;
  while (level < TOP_LEVEL && onto >= LEVELS[level]!) level++;
  return { level, more: level < TOP_LEVEL ? LEVELS[level]! - onto : null };
}

/** The boats a yard of this level builds, and those the next one opens. */
export const boatsAt = (level: number): BoatKind[] => BOAT_KINDS.filter((k) => BOATS[k].level <= level);
export const boatsOpenedAt = (level: number): BoatKind[] => BOAT_KINDS.filter((k) => BOATS[k].level === level);

/**
 * Her boatyards standing: `houses` every cell of the kind, `mine` whether cells are hers, `taken` the Docks that are a
 * shipyard's. In the order of their houses; a Dock between two is the first's.
 */
export function seeBoatyards(houses: readonly CellKey[], blocks: Standing, mine: (cells: readonly CellKey[]) => boolean, taken: ReadonlySet<CellKey>): SeenBoatyard[] {
  const firsts = new Map<CellKey, Dir4>();
  for (const c of houses) {
    const b = blocks.get(c);
    if (b) firsts.set(wholeFirst('boatyard', c, b.color, b.rot as Dir4), b.rot as Dir4);
  }
  const used = new Set<CellKey>();
  const out: SeenBoatyard[] = [];
  for (const [first, rot] of [...firsts].sort((a, b) => a[0] - b[0])) {
    const cells = wholeCells('boatyard', first, rot);
    if (!cells || !mine(cells) || cells.some((c, part) => { const b = blocks.get(c); return b?.kind !== 'boatyard' || b.color !== part || b.rot !== rot || !!b.ruin; })) continue;
    const dock = (x: number, z: number): CellKey | null => {
      const c = key(x, 0, z), b = blocks.get(c);
      return b?.kind === 'dock' && !b.ruin && !taken.has(c) && !used.has(c) && mine([c]) ? c : null;
    };
    const slip = slipOfHouse(first, rot), [dx, dz] = DIR4[rot]!;
    const own = slip.map((p) => dock(p.x, p.z)), missing = own.filter((c) => c === null).length;
    const at = key(slip[0]!.x, 0, slip[0]!.z), yard = { key: `boatyard@${first}`, at, house: first, rot };
    const have = own.filter((c): c is CellKey => c !== null);
    for (const c of have) used.add(c);
    if (missing > 0) {
      out.push({ ...yard, level: 0, more: missing, pieces: [], onto: [], docks: have });
      continue;
    }
    const mid = { x: keyX(at) + dx * (SLIP / 2), z: keyZ(at) + dz * (SLIP / 2) };
    const onto: CellKey[] = [], open = [...have];
    for (let i = 0; i < open.length; i++)
      for (const [ox, oz] of DIR4) {
        const x = keyX(open[i]!) + ox, z = keyZ(open[i]!) + oz;
        if (Math.max(Math.abs(x - mid.x), Math.abs(z - mid.z)) > REACH) continue;
        const c = dock(x, z);
        if (c === null) continue;
        used.add(c);
        onto.push(c);
        open.push(c);
      }
    const piece: YardPiece = { kind: 'slip', cols: slip, y: 0, dx, dz, n: SLIP, x: slip[0]!.x, z: slip[0]!.z };
    out.push({ ...yard, ...levelOf(onto.length), pieces: [piece], onto, docks: [...have, ...onto] });
  }
  return out;
}

/** The ground a boatyard's house wants: this many levels above the sea, so its floor and the Docks' tops are one. */
export const HOUSE_LEVEL = 1;
/** The columns its house stands on. */
export function houseColumns(y: { house: CellKey; rot: Dir4 }): At[] {
  return (wholeCells('boatyard', y.house, y.rot) ?? []).map((c) => ({ x: keyX(c), z: keyZ(c) }));
}
export const isBoatyardKey = (k: string): boolean => k.startsWith('boatyard@');
