// Edits: every placement, colour and erase rule in design section 7. Owner: Logic.
//
// canApply never throws; applyEdit returns a new World (the input is never
// touched) and throws only if canApply says no. The helpers below (solidity,
// walkable tops, edge validity) are exported because town logic and the UI
// ask the same questions.

import { phrase, type Vars } from '@/core/phrase';
import { above, below, columnIndex, edgeCells, edgeOf, inBounds, inColumnBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL, type CellKey, type Dir4, type EdgeKey, KEY_LIMIT, SIZE_X, SIZE_Y } from '@/core/grid';
import { NEXT_GUN } from '@/core/guns';
import { AUTO_KINDS, EDGE_KINDS, FLOOR_KINDS, KINDS, PALETTE_SIZE, placedInfo, type EdgeKind, type PlacedKind } from '@/core/kinds';
import { hash } from '@/core/rand';
import { colorsOf, hasFront, isWhole, wholeAt, wholeCells, type WholeKind } from '@/core/whole';
import type { Block, Edit, EditResult, Rot, Terrain, World } from '@/core/world';
import { isHouseStyle } from '@/style/houses';
import { isRuin } from './damage';
import { gather, noteEdit, noteSpan, untouched } from './delta';
import { OverMap } from './over';
import { islandOf } from '@/terrain/land';
import { canShapeLand, shapeLand } from './land';

export type { Block, Edit, EditResult, Rot, World } from '@/core/world';

export function emptyWorld(seed: number, terrainGen: 1 | 2 = 1): World {
  const w: World = { version: 1, seed, nextSeq: 1, blocks: new Map(), floors: new Map(), edges: new Map() };
  // Generator 1 leaves the field out, so its worlds are exactly what they always were.
  return terrainGen === 2 ? { ...w, terrainGen } : w;
}

// ───────────────────────────────────────────────────────── questions ──

/** A valid cell key inside the grid of the map open now (SIZE_X × SIZE_Y × SIZE_Z). */
export function cellInGrid(cell: unknown): cell is CellKey {
  return (
    typeof cell === 'number' &&
    Number.isInteger(cell) &&
    cell >= 0 &&
    cell < KEY_LIMIT &&
    inBounds(keyX(cell), keyY(cell), keyZ(cell))
  );
}

/** Terrain height of a column; 0 (water) outside the map. */
export function groundAt(t: Terrain, x: number, z: number): number {
  return inColumnBounds(x, z) ? t.height[columnIndex(x, z)]! : 0;
}

/** The cell is inside the terrain (y below its column's height). */
export function insideTerrain(t: Terrain, cell: CellKey): boolean {
  return keyY(cell) < t.height[columnIndex(keyX(cell), keyZ(cell))]!;
}

/**
 * Solid (design section 5): terrain, or a block whose kind is solid. An Auto
 * block is always solid. NO_CELL is not solid.
 */
export function isSolid(w: World, t: Terrain, cell: CellKey): boolean {
  if (cell === NO_CELL) return false;
  if (insideTerrain(t, cell)) return true;
  const b = w.blocks.get(cell);
  return b !== undefined && placedInfo(b.kind).solid;
}

/**
 * The cell sits directly on a walkable top: the terrain top of a land
 * column, or the top of a solid block. Open water is not a walkable top.
 */
export function onWalkableTop(w: World, t: Terrain, cell: CellKey): boolean {
  const y = keyY(cell);
  const h = t.height[columnIndex(keyX(cell), keyZ(cell))]!;
  if (y < h) return false;
  if (y === h) return h > 0;
  return isSolid(w, t, below(cell));
}

/** A person could stand in this cell: on a walkable top, and no solid block in it. */
export function isStandable(w: World, t: Terrain, cell: CellKey): boolean {
  if (!onWalkableTop(w, t, cell)) return false;
  const b = w.blocks.get(cell);
  return b === undefined || !placedInfo(b.kind).solid;
}

/** Edge-piece rule: at least one of the two cells is on a walkable top and holds no solid block. */
export function edgeIsValid(w: World, t: Terrain, edge: EdgeKey): boolean {
  const [a, b] = edgeCells(edge);
  if (a === NO_CELL || b === NO_CELL) return false;
  return isStandable(w, t, a) || isStandable(w, t, b);
}

/** A floor may lie in this cell with this block in it (design section 7). */
function blockKeepsFloor(w: World, t: Terrain, cell: CellKey, kind: PlacedKind): boolean {
  if (kind === 'arch') return isSolid(w, t, below(cell));
  return kind !== 'auto' && KINDS[kind].keepsFloor;
}

/**
 * The directions a new stairs block at `cell` could point: towards each
 * neighbouring column whose walkable top is exactly one level higher (the
 * neighbour at this level is solid, the one above it is not). In N, E, S, W
 * order; the UI picks the one nearest the pointer, or away from the camera
 * when the list is empty.
 */
export function stairsUpDirs(w: World, t: Terrain, cell: CellKey): Dir4[] {
  const out: Dir4[] = [];
  for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
    const n = neighbor(cell, d);
    if (n === NO_CELL) continue;
    if (isSolid(w, t, n) && !isSolid(w, t, above(n))) out.push(d);
  }
  return out;
}

/** The colour an 'auto'-coloured block gets on bare ground or water: hashed for Auto, house and tower, 0 otherwise. */
export function bareGroundColor(seed: number, cell: CellKey, kind: PlacedKind): number {
  return placedInfo(kind).variedColor ? hash(seed, cell) % PALETTE_SIZE : 0;
}

function validColor(c: unknown, of = PALETTE_SIZE): c is number {
  return typeof c === 'number' && Number.isInteger(c) && c >= 0 && c < of;
}
function validRot(r: unknown): r is Rot {
  return r === 0 || r === 1 || r === 2 || r === 3;
}
const PLACED_KINDS = new Set<string>(['auto', ...Object.keys(KINDS)]);
export function validPlacedKind(k: unknown): k is PlacedKind {
  return typeof k === 'string' && PLACED_KINDS.has(k);
}
function edgeInGrid(edge: unknown): edge is EdgeKey {
  if (typeof edge !== 'number' || !Number.isInteger(edge) || edge < 0) return false;
  const [a, b] = edgeCells(edge);
  return cellInGrid(a) && b !== NO_CELL;
}

/** The kinds the Change tool steps through (design section 7). */
const CHANGEABLE = new Set<PlacedKind>(['auto', ...AUTO_KINDS]);

// ───────────────────────────────────────────────────────────── verdicts ──

/** Refused, and why: a plain English line (the player reads it in their language through src/i18n `say()`), a piece by `{kind}`. */
const no = (line: string, vars?: Vars): EditResult => ({ ok: false, reason: vars ? phrase(line, vars) : line });

// ───────────────────────────────────────────────────── locked land ──
// One world (docs/empire/requests/oneworld.md): the big map is split into territories, and the player
// may build only on the ones open to them. Set for the world open now, as the map's size is; absent
// (Free build, every island) nothing is locked.

/** Which territory each column belongs to (column index; 0: none, never locked) and which are open. */
export interface LandGate {
  of: Uint8Array;
  open: Set<number>;
}
let gate: LandGate | null = null;
/** Opens a world's territories (null: nothing locked). */
export function setLandGate(g: LandGate | null): void {
  gate = g;
}
export function landGate(): LandGate | null {
  return gate;
}
/**
 * "May the player build here", asked after every other check says yes: set by the Empire shell to the
 * light's gate (src/app/lights.ts); absent in Free build.
 */
let buildGate: ((e: Edit) => EditResult) | null = null;
/** (Home 48) The gate's: a tree she felled at this cell, which the world keeps, unseen, till it grows back. What she lays there takes its place. */
let felledAt: ((cell: CellKey) => boolean) | null = null;
export function setBuildGate(gate: ((e: Edit) => EditResult) | null, felled: ((cell: CellKey) => boolean) | null = null): void {
  buildGate = gate;
  felledAt = gate && felled;
}
/** The felled trees standing unseen where this edit goes. */
function felledIn(w: World, t: Terrain, e: Edit): readonly CellKey[] {
  if (!felledAt || !buildGate) return [];
  const at = (c: CellKey): boolean => c !== NO_CELL && w.blocks.get(c)?.kind === 'tree' && felledAt!(c);
  switch (e?.type) {
    case 'placeBlock':
    case 'placeFloor':
    case 'eraseBlock':
    case 'setKind':
    case 'paint':
      return cellInGrid(e.cell) && at(e.cell) ? [e.cell] : [];
    case 'turnWhole':
      return turnedCells(e).filter(at);
    case 'land':
      return [...e.up, ...e.down].filter((i) => t.height[i] !== undefined && t.height[i]! < SIZE_Y).map((i) => key(i % SIZE_X, t.height[i]!, Math.floor(i / SIZE_X))).filter(at);
    default:
      return [];
  }
}
let cleared: { w: World; e: Edit; next: World } | null = null;
/** The world this edit is made in: its own, without the felled trees in the way. (The last one kept: a dab of land is asked, then made.) */
function clearedFor(w: World, t: Terrain, e: Edit): World {
  const gone = felledIn(w, t, e);
  if (gone.length === 0) return w;
  if (cleared?.w !== w || cleared.e !== e) cleared = { w, e, next: { ...w, blocks: without(w.blocks, gone) } };
  return cleared.next;
}
/** The refusal for a piece on locked land. */
export const LOCKED_LAND = 'that land is not yours yet';
/** The column (x, z) is in a territory not open to the player. */
export function lockedAt(x: number, z: number): boolean {
  if (!gate || !inColumnBounds(x, z)) return false;
  const id = gate.of[columnIndex(x, z)]!;
  return id !== 0 && !gate.open.has(id);
}
const lockedCell = (c: CellKey): boolean => c !== NO_CELL && lockedAt(keyX(c), keyZ(c));
/** The squares a building turned comes to stand on. */
const turnedCells = (e: Edit & { type: 'turnWhole' }): readonly CellKey[] => (isWhole(e.kind) ? (wholeCells(e.kind, e.first, e.rot) ?? []) : []);
/** The player's edit touches locked land (damage and repairs, the town's own doing, never do). */
function touchesLocked(e: Edit): boolean {
  switch (e.type) {
    case 'placeBlock':
    case 'placeFloor':
    case 'eraseBlock':
    case 'eraseFloor':
    case 'setKind':
    case 'setRot':
    case 'turn':
    case 'paint':
      return lockedCell(e.cell);
    case 'turnWhole':
      return lockedCell(e.cell) || turnedCells(e).some(lockedCell);
    case 'placeEdge':
    case 'eraseEdge':
      return edgeCells(e.edge).some(lockedCell);
    case 'land':
      return [...e.up, ...e.down].some((i) => typeof i === 'number' && lockedAt(i % SIZE_X, Math.floor(i / SIZE_X)));
    default:
      return false;
  }
}
const yes: EditResult = { ok: true };

function canPlaceBlockKind(w: World, t: Terrain, cell: CellKey, kind: PlacedKind): EditResult {
  const info = placedInfo(kind);
  const x = keyX(cell);
  const z = keyZ(cell);
  const y = keyY(cell);
  if (info.waterOnly && !(y === 0 && groundAt(t, x, z) === 0)) return no('a dock goes on open water, at sea level');
  const under = below(cell);
  const underBlock = under === NO_CELL ? undefined : w.blocks.get(under);
  const onWindmill = kind === 'windmill' && underBlock?.kind === 'windmill';
  if (underBlock && !placedInfo(underBlock.kind).solid && !onWindmill) {
    return no('nothing can be built on a {kind}', { kind: underBlock.kind });
  }
  if (info.needsWalkableTop && !onWindmill && !onWalkableTop(w, t, cell)) {
    return no('a {kind} needs firm ground or the top of a solid block', { kind });
  }
  return yes;
}

/** The blocks with these cells empty (what stands beside a building being turned). */
const without = (blocks: ReadonlyMap<CellKey, Block>, gone: readonly CellKey[]): ReadonlyMap<CellKey, Block> => {
  const out = OverMap.of(blocks);
  for (const c of gone) out.delete(c);
  return out;
};

/** Would this edit be legal? Never throws; an illegal edit comes back with a plain reason. */
export function canApply(w: World, t: Terrain, e: Edit): EditResult {
  try {
    // The world's own island: the terrain passed may be the generated one, or one from before a land edit.
    const island = islandOf(w, t), v = verdict(clearedFor(w, island, e), island, e);
    // Empire: the game's own yes, then the light's (src/empire/light.ts mayBuild, set by the shell).
    return v.ok && buildGate ? buildGate(e) : v;
  } catch {
    return no('that edit could not be read');
  }
}

/**
 * Runs `fn` with the game's own rules alone, without the Empire's light (setBuildGate): for worlds that are
 * not the one being played, such as a scenario built in the page (the almanac's recipes the Empire prices).
 */
export function withoutBuildGate<T>(fn: () => T): T {
  const was = buildGate;
  buildGate = null;
  try {
    return fn();
  } finally {
    buildGate = was;
  }
}

function verdict(w: World, t: Terrain, e: Edit): EditResult {
  if (!e || typeof e !== 'object') return no('that edit could not be read');
  if (gate && touchesLocked(e)) return no(LOCKED_LAND);
  switch (e.type) {
    case 'placeBlock': {
      if (!cellInGrid(e.cell)) return no('outside the map');
      if (!validPlacedKind(e.kind)) return no('unknown piece');
      if (e.color !== 'auto' && !validColor(e.color, colorsOf(e.kind))) return no('unknown colour');
      if (e.rot !== undefined && !validRot(e.rot)) return no('unknown rotation');
      if (e.style !== undefined && !isHouseStyle(e.style)) return no('unknown house style');
      if (e.front !== undefined && !(Number.isInteger(e.front) && e.front >= 1 && e.front <= 4)) return no('unknown rotation');
      if (insideTerrain(t, e.cell)) return no('inside the ground');
      if (w.blocks.has(e.cell)) return no('something is already there');
      return canPlaceBlockKind(w, t, e.cell, e.kind);
    }
    case 'placeFloor': {
      if (!cellInGrid(e.cell)) return no('outside the map');
      if (!FLOOR_KINDS.includes(e.floor)) return no('unknown floor');
      if (insideTerrain(t, e.cell)) return no('inside the ground');
      if (!onWalkableTop(w, t, e.cell)) {
        const water = keyY(e.cell) === 0 && groundAt(t, keyX(e.cell), keyZ(e.cell)) === 0;
        return water ? no('floors cannot go on water') : no('a floor needs firm ground or the top of a solid block');
      }
      const b = w.blocks.get(e.cell);
      if (b && !blockKeepsFloor(w, t, e.cell, b.kind)) return no('a floor cannot share a cell with a {kind}', { kind: b.kind });
      if (w.floors.get(e.cell) === e.floor) return no('there is already a {kind} there', { kind: e.floor });
      return yes;
    }
    case 'placeEdge': {
      if (!edgeInGrid(e.edge)) return no('outside the map');
      if (!EDGE_KINDS.includes(e.kind)) return no('unknown edge piece');
      if (w.edges.get(e.edge) === e.kind) return no('there is already a {kind} there', { kind: e.kind });
      if (!edgeIsValid(w, t, e.edge)) return no('a {kind} edge needs open, firm ground on at least one side', { kind: e.kind });
      return yes;
    }
    case 'eraseBlock':
      if (!cellInGrid(e.cell)) return no('outside the map');
      return w.blocks.has(e.cell) ? yes : no('nothing there');
    case 'eraseFloor':
      if (!cellInGrid(e.cell)) return no('outside the map');
      return w.floors.has(e.cell) ? yes : no('nothing there');
    case 'eraseEdge':
      if (!edgeInGrid(e.edge)) return no('outside the map');
      return w.edges.has(e.edge) ? yes : no('nothing there');
    case 'setKind': {
      if (!cellInGrid(e.cell)) return no('outside the map');
      const b = w.blocks.get(e.cell);
      if (!b) return no('nothing there');
      if (!validPlacedKind(e.kind)) return no('unknown piece');
      // (Fighting 40) A gun of the town's grows a step (src/core/guns.ts).
      if (NEXT_GUN[b.kind] !== undefined && NEXT_GUN[b.kind] === e.kind) return yes;
      if (!CHANGEABLE.has(b.kind) || !CHANGEABLE.has(e.kind)) return no('a {kind} cannot change into a {into}', { kind: b.kind, into: e.kind });
      if (b.kind === e.kind) return no('it is already a {kind}', { kind: e.kind });
      return canPlaceBlockKind(w, t, e.cell, e.kind);
    }
    case 'setRot': {
      if (!cellInGrid(e.cell)) return no('outside the map');
      const b = w.blocks.get(e.cell);
      if (!b) return no('nothing there');
      if (b.kind !== 'stairs') return no('only stairs turn');
      if (!validRot(e.rot)) return no('unknown rotation');
      return yes;
    }
    case 'turn': {
      const b = cellInGrid(e.cell) ? w.blocks.get(e.cell) : undefined;
      if (!b) return no('nothing there');
      if (!hasFront(b.kind) && b.kind !== 'dock') return no('nothing there');
      return Number.isInteger(e.front) && e.front >= 1 && e.front <= 4 ? yes : no('unknown rotation');
    }
    case 'turnWhole': {
      const b = cellInGrid(e.cell) ? w.blocks.get(e.cell) : undefined;
      if (!b) return no('nothing there');
      if (!isWhole(b.kind) || b.kind !== e.kind) return no('nothing there');
      const was = wholeAt(w.blocks, e.cell), cells = validRot(e.rot) ? wholeCells(b.kind, e.first, e.rot) : null;
      if (!cells || was.length !== cells.length) return no('unknown rotation');
      const bare: World = { ...w, blocks: without(w.blocks, was) };
      for (const c of cells) {
        if (insideTerrain(t, c)) return no('inside the ground');
        if (bare.blocks.has(c)) return no('something is already there');
        const v = canPlaceBlockKind(bare, t, c, b.kind);
        if (!v.ok) return v;
      }
      return yes;
    }
    case 'paint': {
      if (!cellInGrid(e.cell)) return no('outside the map');
      if (!w.blocks.has(e.cell)) return no('nothing there');
      if (!validColor(e.color)) return no('unknown colour');
      // (Home 19) Its colour says which square of the building it is.
      if (isWhole(w.blocks.get(e.cell)!.kind)) return no('it has one colour');
      return yes;
    }
    case 'setRuin': {
      // Mischief (design section 13b): never terrain, only a block that is there.
      if (!cellInGrid(e.cell)) return no('outside the map');
      const b = w.blocks.get(e.cell);
      if (!b) return no('nothing there');
      if (e.ruin !== 0 && !isRuin(e.ruin)) return no('unknown damage');
      if ((b.ruin ?? 0) === e.ruin) return no(e.ruin ? 'it is already like that' : 'it is not damaged');
      return yes;
    }
    case 'repair': {
      if (!cellInGrid(e.cell)) return no('outside the map');
      const b = w.blocks.get(e.cell);
      if (!b) return no('nothing there');
      return b.ruin ? yes : no('it is not damaged');
    }
    case 'land':
      return canShapeLand(w, t, e);
    default:
      return no('unknown edit');
  }
}

// ──────────────────────────────────────────────────────────── applying ──

/** The four edges around a cell at its own level. */
function edgesAround(cell: CellKey): EdgeKey[] {
  const out: EdgeKey[] = [];
  for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
    const e = edgeOf(cell, d);
    if (e !== NO_CELL) out.push(e);
  }
  return out;
}

/**
 * Platform 14: edits applied in place. Inside `withEditsInPlace(fn)` an edit writes into the world's own maps
 * instead of a copy of them (the same edits in the same order, so the same world: only no copy is made). A
 * recipe that places thousands of pieces one by one copied every map at every piece (a wonder took seconds,
 * all at the Empire's start); in place it is one write a piece. Only for a world the caller alone holds (a
 * wonder on its own map): any World taken before an edit inside it sees the edit too.
 */
let inPlace = false;
/** A map to write this edit into: the world's own in place, else one laid over it (./over.ts). */
const owned = <V>(m: ReadonlyMap<number, V>): Map<number, V> => (inPlace ? (m as Map<number, V>) : OverMap.of(m));
export function withEditsInPlace<T>(fn: () => T): T {
  const was = inPlace;
  inPlace = true;
  try {
    return fn();
  } finally {
    inPlace = was;
  }
}

/** Applies a legal edit and returns a new World; the input is untouched. Throws if canApply says no. */
export function applyEdit(w: World, t: Terrain, e: Edit): World {
  const next = applied(w, t, e);
  // (Platform 33) What it touched, for who follows the world edit by edit (./delta.ts). (A dab of land notes its own: ./land.ts.)
  if (!inPlace && e.type !== 'land') {
    const cell = 'cell' in e ? e.cell : -1;
    if (cell < 0) noteEdit(w, next, [], 'edge' in e ? [e.edge] : []);
    else {
      const cells: CellKey[] = [], edges: EdgeKey[] = [];
      // (A building laid whole goes whole.)
      const all = e.type === 'eraseBlock' ? wholeAt(w.blocks, cell) : e.type === 'turnWhole' ? [...wholeAt(w.blocks, cell), ...wholeAt(next.blocks, e.first)] : [cell];
      for (const c of all) {
        for (const q of [c, above(c)]) {
          if (q === NO_CELL) continue;
          cells.push(q);
          edges.push(...edgesAround(q));
        }
      }
      noteEdit(w, next, cells, edges);
    }
  }
  return next;
}

function applied(w: World, t: Terrain, e: Edit): World {
  const v = canApply(w, t, e);
  if (!v.ok) throw new Error(`applyEdit(${e?.type}): ${v.reason}`);
  t = islandOf(w, t);
  w = clearedFor(w, t, e);
  switch (e.type) {
    case 'placeBlock': {
      let color: number;
      if (e.color !== 'auto') color = e.color;
      else if (e.from !== null && e.from !== undefined && w.blocks.has(e.from)) color = w.blocks.get(e.from)!.color;
      else color = bareGroundColor(w.seed, e.cell, e.kind);
      let rot: Rot = 0;
      if (e.kind === 'stairs') rot = e.rot ?? stairsUpDirs(w, t, e.cell)[0] ?? 0;
      else if (isWhole(e.kind)) rot = e.rot ?? 0;
      const blocks = owned(w.blocks);
      // Only a house keeps a style (design section 7: Auto blocks have none); 0 is Random and is not stored.
      const style = e.kind === 'house' && e.style ? e.style : 0;
      const front = e.front && hasFront(e.kind) ? { front: e.front } : null;
      blocks.set(e.cell, style ? { kind: e.kind, color, rot, seq: w.nextSeq, style, ...front } : { kind: e.kind, color, rot, seq: w.nextSeq, ...front });
      const next: World = { ...w, blocks, nextSeq: w.nextSeq + 1 };
      return afterBlockChange(next, t, e.cell);
    }
    case 'placeFloor': {
      const floors = owned(w.floors);
      floors.set(e.cell, e.floor);
      return { ...w, floors };
    }
    case 'placeEdge': {
      const edges = owned(w.edges);
      edges.set(e.edge, e.kind);
      return { ...w, edges };
    }
    case 'eraseBlock': {
      const blocks = owned(w.blocks);
      // (Home 19) A building laid whole goes whole.
      const gone = wholeAt(w.blocks, e.cell);
      for (const c of gone) blocks.delete(c);
      let next: World = { ...w, blocks };
      for (const c of gone) next = afterErase(next, t, c);
      return next;
    }
    case 'eraseFloor': {
      const floors = owned(w.floors);
      floors.delete(e.cell);
      return { ...w, floors };
    }
    case 'eraseEdge': {
      const edges = owned(w.edges);
      edges.delete(e.edge);
      return { ...w, edges };
    }
    case 'setKind': {
      const blocks = owned(w.blocks);
      blocks.set(e.cell, { ...w.blocks.get(e.cell)!, kind: e.kind });
      return afterBlockChange({ ...w, blocks }, t, e.cell);
    }
    case 'setRot': {
      const blocks = owned(w.blocks);
      blocks.set(e.cell, { ...w.blocks.get(e.cell)!, rot: e.rot });
      return { ...w, blocks };
    }
    case 'turn': {
      const blocks = owned(w.blocks);
      blocks.set(e.cell, { ...w.blocks.get(e.cell)!, front: e.front });
      return { ...w, blocks };
    }
    case 'turnWhole': {
      const blocks = owned(w.blocks), was = wholeAt(w.blocks, e.cell), { kind } = w.blocks.get(e.cell)!;
      const parts = new Map(was.map((c) => [w.blocks.get(c)!.color, w.blocks.get(c)!])), cells = wholeCells(kind as WholeKind, e.first, e.rot)!;
      for (const c of was) blocks.delete(c);
      cells.forEach((c, part) => blocks.set(c, { ...parts.get(part)!, rot: e.rot }));
      let next: World = { ...w, blocks };
      for (const c of was) if (!cells.includes(c)) next = afterErase(next, t, c);
      for (const c of cells) next = afterBlockChange(next, t, c);
      return next;
    }
    case 'paint': {
      const blocks = owned(w.blocks);
      blocks.set(e.cell, { ...w.blocks.get(e.cell)!, color: e.color });
      return { ...w, blocks };
    }
    case 'setRuin':
    case 'repair': {
      // The block keeps everything else (kind, colour, style, seq): repairing restores exactly what was built.
      const blocks = owned(w.blocks);
      const { ruin: _old, ...rest } = w.blocks.get(e.cell)!;
      const ruin = e.type === 'setRuin' ? e.ruin : 0;
      blocks.set(e.cell, ruin ? { ...rest, ruin } : rest);
      return { ...w, blocks };
    }
    case 'land': {
      const r = shapeLand(w, t, e);
      return typeof r === 'string' ? w : r.world;
    }
  }
}

/**
 * Applies edits in order, skipping the ones canApply refuses (against the world so far).
 * A run of setRuin/repair edits shares one copy of `blocks`, written in place; the input
 * world is untouched. Any other edit goes through applyEdit. Same result as folding applyEdit.
 */
export function applyEdits(w: World, t: Terrain, edits: readonly Edit[]): { world: World; applied: number } {
  let cur = w;
  let mine: Map<CellKey, Block> | null = null; // our private copy of blocks, once made
  /** (Platform 33) The run under way: the world before it, and the cells written so far (./delta.ts). */
  let before = w, wrote: CellKey[] = [];
  const all = untouched();
  let known = true;
  const noted = (): void => {
    if (wrote.length) {
      noteEdit(before, cur, wrote, []);
      for (const c of wrote) all.cells.add(c);
      all.n++;
    }
    wrote = [];
  };
  let applied = 0;
  for (const e of edits) {
    if (!canApply(cur, t, e).ok) continue;
    if (e.type === 'setRuin' || e.type === 'repair') {
      if (!mine || cur.blocks !== mine) {
        before = cur;
        cur = { ...cur, blocks: (mine = OverMap.of(cur.blocks)) };
      }
      const { ruin: _old, ...rest } = mine.get(e.cell)!;
      const ruin = e.type === 'setRuin' ? e.ruin : 0;
      mine.set(e.cell, ruin ? { ...rest, ruin } : rest);
      wrote.push(e.cell);
    } else {
      noted();
      const was = cur;
      cur = applyEdit(cur, t, e);
      known &&= gather(was, cur, all);
    }
    applied++;
  }
  noted();
  // (Home 43) The whole of it as one step too: the worlds between are gone at the next clean-up of memory.
  if (known && applied > 1) noteSpan(w, cur, all);
  return { world: applied === 0 ? w : cur, applied };
}

/**
 * Side effects of a block appearing (or changing kind) in `cell`: a floor
 * in the cell stays only beside the pieces that keep it; an edge piece goes
 * only when both of its sides are now solid.
 */
function afterBlockChange(next: World, t: Terrain, cell: CellKey): World {
  const block = next.blocks.get(cell)!;
  let floors = next.floors;
  if (floors.has(cell) && !blockKeepsFloor(next, t, cell, block.kind)) {
    const f = owned(floors);
    f.delete(cell);
    floors = f;
  }
  let edges: Map<EdgeKey, EdgeKind> | null = null;
  if (placedInfo(block.kind).solid) {
    for (const e of edgesAround(cell)) {
      if (!next.edges.has(e)) continue;
      const [a, b] = edgeCells(e);
      if (isSolid(next, t, a) && isSolid(next, t, b)) (edges ??= owned(next.edges)).delete(e);
    }
  }
  return floors === next.floors && !edges ? next : { ...next, floors, edges: edges ?? next.edges };
}

/**
 * Side effects of erasing the block in `cell`: blocks above stay (they get
 * generated supports), but a floor lying on its top goes, and so does an
 * edge piece on its top unless the other side still has a walkable top.
 */
function afterErase(next: World, t: Terrain, cell: CellKey): World {
  const up = above(cell);
  if (up === NO_CELL) return next;
  let floors = next.floors;
  if (floors.has(up) && !onWalkableTop(next, t, up)) {
    const f = owned(floors);
    f.delete(up);
    floors = f;
  }
  let edges: Map<EdgeKey, EdgeKind> | null = null;
  for (const e of edgesAround(up)) {
    if (next.edges.has(e) && !edgeIsValid(next, t, e)) (edges ??= owned(next.edges)).delete(e);
  }
  return floors === next.floors && !edges ? next : { ...next, floors, edges: edges ?? next.edges };
}

// ───────────────────────────────────────────────────────── conveniences ──

/** The Change tool's next kind for a block, or null if it does not change (design section 7). */
export function nextChangeKind(w: World, t: Terrain, cell: CellKey): PlacedKind | null {
  const b = w.blocks.get(cell);
  if (!b || !CHANGEABLE.has(b.kind)) return null;
  const cycle: PlacedKind[] = ['auto', ...AUTO_KINDS];
  for (let i = 1; i < cycle.length; i++) {
    const k = cycle[(cycle.indexOf(b.kind) + i) % cycle.length]!;
    if (canApply(w, t, { type: 'setKind', cell, kind: k }).ok) return k;
  }
  return null;
}
