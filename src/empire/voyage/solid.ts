// (Sea 19) What is solid on the water, said once, pure. Owner: Voyage.
//
//   built      the columns of the water that something stands in: every block of the world's whose column is water
//              (terrain height 0), at the water's level or above it (a dock, a pier, a quay, a slip, a bridge's
//              span and the footing drawn under it). The voyage's `solidOf` adds land, the world's edge and the
//              wrecks: that mask is the one solid every craft reads (`Voyage.solid`)
//   depthIn    how deep a hull's rectangle lies in the deepest solid column it touches (0: clear). A craft's move
//              is taken only where this is no deeper than where she lies now, so she never enters a pier and is
//              never stuck in one (a ship saved inside a pier only leaves it)
//
//   craftSea   (Sea 19b) the water as a craft that moves by the rules sees it (foes, the duel, fleet command): the
//              rules' `isWater` (terrain), less every column something of the world's stands in. Yard-finding and
//              bridges keep the plain `isWater`
//   hullMay    a craft's move by the rules: her whole rectangle no deeper in the solid than where she lies now
//
// No clock, no chance.

import { hyp } from '@/core/hyp';
import { keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { ruinStage } from '@/world/damage';
import { askAbout, columnIn, overlapOf, type HullBox, type Solid } from './sailing';
import { layered } from '@/world/over';
import { keptCells, keptWhile } from '@/world/standing';

/** Depth a rectangle may lie in a solid column and still count as clear (columns): rounding, never a hull's width. */
export const SOLID_TOL = 0.02;

/**
 * (World 05) A block this many levels up or more stands clear over the water: a hull sails under it (a wonder's
 * span high over a channel, the Colossus astride its harbour mouth, the Sea Wall's lintel over its gate). Her
 * masts are well under it.
 */
export const OVERHEAD = 12;

/** (World 05) A block blasted to rubble bars no water: it has fallen into the sea (the Sea Wall's boom, a pier). */
const fallen = (b: Block | undefined): boolean => !!b && ruinStage(b.ruin) >= 3;

/**
 * The columns (x + z × size) of the water that a block stands in, under OVERHEAD. `height`: the terrain's heights
 * (0 water). A block on land is left out (the land is solid already). `world`: the blocks themselves, if known, so
 * that rubble is left out too.
 */
export function builtOnWater(blocks: Iterable<CellKey>, height: ArrayLike<number>, size: number, world?: ReadonlyMap<CellKey, Block>): number[] {
  const out = new Set<number>();
  for (const c of blocks) {
    const x = keyX(c), z = keyZ(c);
    if (x < 0 || z < 0 || x >= size || z >= size) continue;
    const col = x + z * size;
    if (keyY(c) >= OVERHEAD && height[col] === 0) continue;
    if (world && fallen(world.get(c))) continue;
    if (keyY(c) === 0 || height[col] === 0) out.add(col);
  }
  return [...out];
}

/**
 * (Platform 33) `builtOnWater` of a world, kept along its edits: the very same list for as long as nothing on the
 * water comes, goes or falls. `sound`: rubble left out.
 */
export function seaBuilt(height: ArrayLike<number>, size: number, sound: boolean): (w: World) => readonly number[] {
  // (Its blocks, kept in the world's order as they come, go and fall: what falls is known by the few an edit touches, where
  // a blast among the docks went through every block of the world.)
  const standing = keptCells((b, c) => {
    const x = keyX(c), z = keyZ(c);
    if (x < 0 || z < 0 || x >= size || z >= size || (sound && fallen(b))) return false;
    return height[x + z * size] === 0 ? keyY(c) < OVERHEAD : keyY(c) === 0;
  });
  let last: { cells: readonly CellKey[]; columns: readonly number[] } | null = null;
  return (w) => {
    const cells = standing(w);
    if (last?.cells !== cells) {
      const columns = [...new Set(cells.map((c) => keyX(c) + keyZ(c) * size))];
      // (The very list as before for the same columns: at the first edit the blocks are listed anew, and a new list has the
      // whole sea's solid made again.)
      last = { cells, columns: last && last.columns.length === columns.length && columns.every((c, i) => c === last!.columns[i]) ? last.columns : columns };
    }
    return last.columns;
  };
}

const TURNS = [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 90, 180];
/**
 * The nearest pose to this one where the hull lies clear of every solid column (depth within SOLID_TOL): her own
 * heading first, then turned, rings of a quarter column outward to `reach` columns. Null when there is none.
 */
export function nearestClear(solid: Solid, box: HullBox, reach = 12): { x: number; z: number; heading: number } | null {
  const at: HullBox = { ...box };
  const fits = (x: number, z: number, heading: number): boolean => {
    at.x = x;
    at.z = z;
    at.heading = heading;
    return depthIn(solid, at) <= SOLID_TOL;
  };
  if (fits(box.x, box.z, box.heading)) return { x: box.x, z: box.z, heading: box.heading };
  // (Platform 33) A place too near something solid for her beam alone is too near whichever way she lies: asked once a
  // place, not thirteen times over with her whole hull (20 ms for a ship by a full harbour's piers).
  const cells = (solid as Solid & Partial<Shaped>).cells ?? solid, round = Math.min(box.long, box.beam) / 2 - SOLID_TOL - 1e-6;
  const tooNear = (x: number, z: number): boolean => {
    if (round <= 0) return false;
    for (let cz = Math.floor(z - round); cz <= Math.floor(z + round); cz++)
      for (let cx = Math.floor(x - round); cx <= Math.floor(x + round); cx++) {
        const dx = x < cx ? cx - x : x > cx + 1 ? x - cx - 1 : 0, dz = z < cz ? cz - z : z > cz + 1 ? z - cz - 1 : 0;
        if (dx * dx + dz * dz < round * round && cells(cx + 0.5, cz + 0.5)) return true;
      }
    return false;
  };
  const xs: number[] = [], zs: number[] = [];
  for (let r = 0.25; r <= reach + 1e-9; r += 0.25) {
    const n = Math.max(8, Math.ceil((2 * Math.PI * r) / 0.25));
    xs.length = zs.length = 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI, x = box.x + Math.cos(a) * r, z = box.z + Math.sin(a) * r;
      if (tooNear(x, z)) continue;
      xs.push(x);
      zs.push(z);
    }
    for (const dh of TURNS) {
      const h = (((box.heading + dh) % 360) + 360) % 360;
      for (let i = 0; i < xs.length; i++) if (fits(xs[i]!, zs[i]!, h)) return { x: xs[i]!, z: zs[i]!, heading: h };
    }
  }
  return null;
}

/**
 * (Sea 25) A solid that is whole columns and a few rectangles besides (the voyage's: the wrecks as drawn): `cells` is
 * its columns alone, `boxes` its rectangles, so `depthIn` measures each as it is, not a rectangle as the whole columns
 * it covers. A solid wrapped by another function loses them and is read by whole columns, as before.
 */
export interface Shaped {
  cells: Solid;
  boxes: readonly HullBox[];
}
export function withShapes(solid: Solid, cells: Solid, boxes: readonly HullBox[]): Solid {
  return Object.assign(solid, { cells, boxes } satisfies Shaped);
}

/**
 * (Platform 33) The broad phase of `depthIn`: for a solid that never changes, which squares of 8 × 8 columns hold nothing
 * solid (0 not looked at, 1 nothing, 2 something), each looked at once. A hull's test asked every column of a square
 * round her, some 150 a pose and thousands of poses a way; in open water it now asks one to four of these.
 */
const SQUARE = 3, ACROSS = 1024 >> SQUARE;
const squares = new WeakMap<Solid, Uint8Array>();
/** Says that `solid` answers the same for as long as it is held (a new one is made when anything is built). */
export function lasting(solid: Solid, squaresOf?: Uint8Array): Solid {
  squares.set(solid, squaresOf ?? new Uint8Array(ACROSS * ACROSS));
  return solid;
}
/** `solid` (lasting) with these columns solid besides: what is known of its squares, and theirs marked. */
export function squaresWith(solid: Solid, cols: Iterable<readonly [number, number]>): Uint8Array | null {
  const known = squares.get(solid);
  if (!known) return null;
  const out = known.slice();
  for (const [x, z] of cols) if (x >= 0 && z >= 0 && x < 1024 && z < 1024) out[(x >> SQUARE) + (z >> SQUARE) * ACROSS] = 2;
  return out;
}
/** (Fighting 52) And which columns of a square with something in it are solid, each square looked at once: among ruins and walls every pose asked them all again. */
const filled = new WeakMap<Solid, Map<number, Uint8Array>>();
function columnsOf(solid: Solid, ax: number, az: number): Uint8Array {
  let of = filled.get(solid);
  if (!of) filled.set(solid, (of = new Map()));
  const at = (ax >> SQUARE) + (az >> SQUARE) * ACROSS;
  let cols = of.get(at);
  if (!cols) {
    cols = new Uint8Array(64);
    const x0 = (ax >> SQUARE) << SQUARE, z0 = (az >> SQUARE) << SQUARE;
    for (let z = 0; z < 8; z++) for (let x = 0; x < 8; x++) if (solid(x0 + x + 0.5, z0 + z + 0.5)) cols[x + z * 8] = 1;
    of.set(at, cols);
  }
  return cols;
}
function nothingIn(solid: Solid, known: Uint8Array, bx: number, bz: number): boolean {
  if (bx < 0 || bz < 0 || bx >= ACROSS || bz >= ACROSS) return false;
  const at = bx + bz * ACROSS;
  if (known[at] === 0) {
    let some = 1;
    const x0 = bx << SQUARE, z0 = bz << SQUARE;
    for (let z = z0; z < z0 + 8 && some === 1; z++) for (let x = x0; x < x0 + 8; x++) if (solid(x + 0.5, z + 0.5)) {
      some = 2;
      break;
    }
    known[at] = some;
  }
  return known[at] === 1;
}

/** How deep the rectangle lies in the deepest solid column it touches (columns; 0 when it touches none). */
export function depthIn(solidIn: Solid, box: HullBox): number {
  const shaped = solidIn as Solid & Partial<Shaped>;
  const solid = shaped.cells ?? solidIn;
  const r = hyp(box.long, box.beam) / 2;
  const x0 = Math.floor(box.x - r), x1 = Math.floor(box.x + r);
  const z0 = Math.floor(box.z - r), z1 = Math.floor(box.z + r);
  let deep = 0;
  let asked = false;
  const known = squares.get(solid);
  // (Platform 33: square by square where it is known which are empty; the deepest is the same in any order.)
  for (let az = z0; az <= z1; az = known ? ((az >> SQUARE) + 1) << SQUARE : z1 + 1)
    for (let ax = x0; ax <= x1; ax = known ? ((ax >> SQUARE) + 1) << SQUARE : x1 + 1) {
      if (known && nothingIn(solid, known, ax >> SQUARE, az >> SQUARE)) continue;
      if (!asked) {
        askAbout(box);
        asked = true;
      }
      const cols = known && ax >= 0 && az >= 0 && ax < 1024 && az < 1024 ? columnsOf(solid, ax, az) : null;
      const d = deepestOf(solid, cols, ax, known ? Math.min(x1, ax | 7) : x1, az, known ? Math.min(z1, az | 7) : z1);
      if (d > deep) deep = d;
    }
  for (const b of shaped.boxes ?? NONE) deep = Math.max(deep, overlapOf(box, b));
  return deep;
}
const NONE: readonly HullBox[] = [];
/** How deep the rectangle (`askAbout`) lies in the deepest solid column of these (`cols`: which of their square are solid). */
function deepestOf(solid: Solid, cols: Uint8Array | null, x0: number, x1: number, z0: number, z1: number): number {
  let deep = 0;
  for (let cz = z0; cz <= z1; cz++)
    for (let cx = x0; cx <= x1; cx++) {
      if (cols ? !cols[(cx & 7) + (cz & 7) * 8] : !solid(cx + 0.5, cz + 0.5)) continue;
      const d = columnIn(cx, cz);
      if (d > deep) deep = d;
    }
  return deep;
}

type Sea = (x: number, z: number) => boolean;
const seas = new WeakMap<object, WeakMap<Sea, Sea>>();
const NO_WORLD = {};

/**
 * (Sea 19b) The water a craft may lie in (whole columns): `water` (the rules' `isWater`) and nothing of `world`'s
 * standing in the column at any height (a pier, a quay, a slip, a bridge's span). The same function back while the
 * water and the world are the same (a path cache keyed on it knows when to forget). Null when there is no water.
 */
export function craftSea(water: Sea | null, world: World | null): Sea | null {
  if (!water) return null;
  // (Platform 33: asked a thousand times a frame, by every ship for every step she looks at, nearly always of the same two.)
  if (asked.water === water && asked.world === world && asked.sea && asked.kept === layered()) return asked.sea;
  const sea = seaOf(water, world);
  asked.kept = layered();
  asked.water = water;
  asked.world = world;
  asked.sea = sea;
  return sea;
}
const asked: { water: Sea | null; world: World | null; sea: Sea | null; kept: boolean } = { water: null, world: null, sea: null, kept: false };
function seaOf(water: Sea, world: World | null): Sea {
  const at = world ?? NO_WORLD;
  let byWater = seas.get(at);
  if (!byWater) seas.set(at, (byWater = new WeakMap()));
  const had = byWater.get(water);
  if (had) {
    // (The sea a world was opened with, asked again once edits are kept: else the first house, wherever it stood, made
    // another of it, and every way at sea was laid anew in that frame.)
    if (world && !told.has(had) && layered()) {
      told.add(had);
      asks.get(water)?.(world, had);
    }
    return had;
  }
  // (Platform 33) And the same function while nothing standing in that water changes: a house on land is no new sea.
  let ask = asks.get(water);
  if (!ask) asks.set(water, (ask = keptWhile((w) => seaOver(water, w), (w, c) => keyY(c) < OVERHEAD && w.blocks.has(c) && !fallen(w.blocks.get(c)) && water(keyX(c), keyZ(c)), true)));
  const sea = world ? ask(world) : seaOver(water, null);
  byWater.set(water, sea);
  return sea;
}
const asks = new WeakMap<Sea, (w: World, had?: Sea) => Sea>();
const told = new WeakSet<Sea>();
/** The water with nothing of the world's standing in it. */
function seaOver(water: Sea, world: World | null): Sea {
  const built = new Set<number>();
  world?.blocks.forEach((b, c) => {
    const x = keyX(c), z = keyZ(c);
    if (keyY(c) >= OVERHEAD || fallen(b)) return;
    if (water(x, z)) built.add(x * 65536 + z);
  });
  return built.size === 0 ? (x, z) => water(x, z) : (x, z) => water(x, z) && !built.has(x * 65536 + z);
}

/** The solid of a craft sea, for `depthIn`: any point whose column is not open water. */
export function solidOfSea(sea: Sea): Solid {
  // (A craft sea is one function while the water and the world are the same: `craftSea`.)
  return lasting((x, z) => !sea(Math.floor(x), Math.floor(z)));
}

/** A craft's move by the rules: her rectangle at `next` lies no deeper in the solid than at `now` (clear, or coming out). */
export function hullMay(solid: Solid, next: HullBox, now: HullBox): boolean {
  const d = depthIn(solid, next);
  return d <= SOLID_TOL || d <= depthIn(solid, now) + 1e-9;
}
