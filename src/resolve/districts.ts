// One world (docs/empire/requests/oneworld.md): a big map resolved as independent DISTRICTS, so an edit
// costs what it costs on an island however much is built elsewhere. Owner: Logic.
//
// A district is a landmass with what is built on and round it: land and built columns closer than
// JOIN columns to each other belong together (a bridge or a pier joins two), and each district owns
// the water nearest to it up to REACH columns out. Each district is resolved on its own, as a town of
// its own: its world holds only its own pieces, its terrain only its own land (the rest is open sea),
// and the rules see a scan box round it (@/core/grid withScanBox) as the map, its edge as where ships
// come from. Ids and seeds come from block seqs and cell keys, which are the same on the big map
// whatever the partition. A district whose pieces and land did not change keeps its plans; the plans
// are then joined into one plan for the whole world (the walking graphs with their indices moved on).
//
// Same interface as the staged resolver (./staged.ts); the game uses this one on maps wider than the
// island (Free build's 48 island never comes here).
//
// (Platform 14.) With a focus handed in (`setDressFocus`: Empire's, where she is), a district is dressed only
// once it lies within DRESS_NEAR of her, or holds what the caller says must always be dressed (the player's
// own pieces, which the rules read the dressing of). The rest of the world stays undressed until she comes
// near it: what the start dresses is what is round her, however big the map. (Without a focus, every district
// is dressed, as before.)
//
// (Platform 14d.) With a focus that asks for it (`DressFocus.lazyShapes`), the game's resolver also works out the
// SHAPE of a district only once it is within SHAPE_NEAR of the focus, or kept: the rest wait, and poll() works
// them out after the first frame, the nearest first, a rule at a time within the slice, and hands them on as a
// new shape of the same world (a few at a time). Every district is there a few seconds after the start; what
// the start works out is what is round her. A district once worked out stays.
//
// (Platform 14e.) A resolver may be handed a focus of its own (`createDistrictResolver(…, focus)`), used instead of
// the page's: the ready scenes' Stage works out and dresses only what is round the fire and what the scene holds,
// and lends its waiting districts (their steps unrun) with the ones it worked out: the game takes them as its own
// waiting ones, so nobody works the far world out before the first frame.
//
// (Platform 33.) With a worker (`DressFocus.worker`), all of that after the first dressing is worked out off the page's
// thread (./district-work.ts): poll() posts the edited districts' dressings first, then the dressings she comes near,
// then the far shapes, and takes a result a poll. An edit's own shape is still worked out at once: it is drawn now.

import { columnIndex, key, keyX, keyZ, SIZE_X, SIZE_Y, SIZE_Z, withScanBox, type CellKey, type EdgeKey } from '@/core/grid';
import { hashCombine } from '@/core/rand';
import type { Block, Terrain, World } from '@/core/world';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import { islandOf, warmIslandSteps } from '@/terrain/land';
import { movedColumns } from '@/terrain/moved';
import type { ResolveOptions } from './engine/api';
import { createFacts, type Fact } from './facts/api';
import { dressingRules, dressingRuleSteps, resolveShape, resolveShapeSteps } from './index';
import type { DressingPlan, NavGraph, NavLink, NavRun, ShapePlan, Slot, Socket, Structure, StructureId } from './plan';
import { withoutRuinedDressing } from './ruins';
import type { StagedResolver } from './staged';
import { joinOf, type AsOne } from './joined';
import { dressedPart, setDressingParts, setPartValues, setShapeParts } from './parts';
import { giveFacts, joinedValue, letFactsGo, nextDistrict, shapeFrom, type DistrictWorker } from './district-work';
import { ownLand, type OwnLand } from './own-land';
import { readyMade } from './ready-made';
import { CellLayers, NameLayers, OwnedLayers, placesOf, type Found } from './layers';
import { shiftDistricts } from './districts-shift';
import { deltaBetween, type WorldDelta } from '@/world/delta';

/** Land or built columns this close (Chebyshev) are one district. */
export const DISTRICT_JOIN = 4;
/**
 * (World 27) Great works that would be one district however long they are (the walled city's wall is seven hundred columns round, and
 * whatever stood within it was dressed, held and worked out again with it at every shot): cut in stretches. Solid columns of unlike
 * number are never joined; 0 everywhere else. Within `box` only (x0 ≤ x < x1, z0 ≤ z < z1), on a map `size` columns a side.
 */
export interface DistrictCuts {
  size: number;
  box: readonly [number, number, number, number];
  at(x: number, z: number): number;
}
let cuts: DistrictCuts | null = null;
export function setDistrictCuts(c: DistrictCuts | null): void {
  cuts = c;
  lastSolid = lastParts = null;
}
const cutAt = (x: number, z: number): number => (cuts && cuts.size === SIZE_X && x >= cuts.box[0] && x < cuts.box[2] && z >= cuts.box[1] && z < cuts.box[3] ? cuts.at(x, z) : 0);
const inCuts = (col: number): boolean => {
  const x = col % SIZE_X, z = (col / SIZE_X) | 0;
  return !!cuts && cuts.size === SIZE_X && x >= cuts.box[0] - DISTRICT_JOIN && x < cuts.box[2] + DISTRICT_JOIN && z >= cuts.box[1] - DISTRICT_JOIN && z < cuts.box[3] + DISTRICT_JOIN;
};

/** Water a district owns round its land and pieces (steps), the nearest district's where two meet. */
export const DISTRICT_REACH = 8;

export interface DistrictSpec {
  /** The scan box: columns x0 ≤ x < x1, z0 ≤ z < z1. */
  box: [number, number, number, number];
  /** The columns it owns (column indices, ascending). */
  own: Int32Array;
}

/**
 * A district this close to the focus (columns, from its box) is dressed: beyond the stream's full chunks (FAR 96),
 * so one dressed a little a frame (DressFocus.slice) is ready before she sees it.
 */
export const DRESS_NEAR = 120;
/** A dressed district this far from the focus lets its dressing go (dressed again when she comes back). */
export const DRESS_DROP = 176;

/** Where she is, and which districts are dressed wherever she is (see the header). */
export interface DressFocus {
  /** The focus now (columns), or null: every district is dressed. */
  at(): { x: number; z: number } | null;
  /**
   * A district that must be dressed wherever she is (the player's pieces, her own lit land: the rules read
   * its dressing). Asked again for a district not kept whenever `keepVersion` changes.
   */
  keep?(world: World, box: readonly [number, number, number, number]): boolean;
  keepVersion?(): number;
  /**
   * (Platform 14b) A district she comes near is dressed a rule at a time, `ms` a poll at most (`now` the clock),
   * nearest first, and handed on once it is all dressed: no frame pays for a whole district. Without it, one
   * whole district a poll.
   */
  slice?: { ms: number; now(): number };
  /**
   * (Platform 14d) The game's resolver (not one that lends: the ready scenes' Stage) works out a district's
   * shape only once it is within SHAPE_NEAR or kept; the others follow after the first frame (see the header).
   */
  lazyShapes?: boolean;
  /**
   * (Platform 14e) Dressed within this of the focus (columns; DRESS_NEAR when not given). The ready scenes' Stage
   * dresses only what it keeps (0): the rules read only the player's own districts' dressing.
   */
  dressNear?: number;
  /** (Platform 41) A dressed district this far off lets its dressing go (columns; DRESS_DROP when not given). */
  dressDrop?: number;
  /** (Platform 14e) With lazyShapes: worked out at once within this of the focus (columns; SHAPE_NEAR when not given). */
  shapeNear?: number;
  /**
   * (Platform 31) While this says so (the builder's view zoomed out to the world's tiles), no dressed district lets
   * its dressing go however far the focus moves: they go once it says no again.
   */
  hold?(): boolean;
  /**
   * (Platform 31) With lazyShapes: a district beyond SHAPE_NEAR has its shape worked out after the start only once
   * this says it can be seen (its land seen or near what is, a wonder that shows through the cloud): what lies under
   * unexplored cloud waits until she comes near it. Asked again for one not yet wanted when `wantedVersion` changes.
   * Without it every district is worked out, as before.
   */
  wanted?(box: readonly [number, number, number, number]): boolean;
  wantedVersion?(): number;
  /** (Platform 33) Works districts out off the page's thread (./district-work.ts), or null: poll() does it itself. */
  worker?(): DistrictWorker | null;
  /** (Lighthouses 10) With lazyShapes: a place about to be shown, far off as it is: its shapes come as if she were there. */
  soon?(): { x: number; z: number } | null;
  /**
   * (Platform 35) On a phone: whether one more far shape may be begun now (the turn is then its own: src/core/rest.ts
   * Turns), or the island warmed. What `keep` says the rules read, and what is near, never waits for it.
   */
  turn?(large: boolean, far: number): boolean;
  /** (Platform 35) With `turn`: how far off (columns) a shape is made at all now; what lies further waits till this says more. */
  farthest?(): number;
  /** (Platform 35) Whether the island may be warmed now (its tables are 20 MB, for the land tools only). */
  warm?(): boolean;
}
let dressFocus: DressFocus | null = null;
/** Hands the resolver a focus to dress by (null: every district, as before). */
export function setDressFocus(f: DressFocus | null): void {
  dressFocus = f;
}
/** (Platform 35) With DressFocus.turn: this near (columns) a shape waits for no turn: she may look there in a moment. */
const TURN_NEAR = 90;
/** (Platform 35) A district the size of a wonder: it has a turn to itself. */
const large = ([x0, z0, x1, z1]: DistrictSpec['box']): boolean => (x1 - x0) * (z1 - z0) > 64 * 64;
/**
 * (Platform 14d) A district this close to the focus (columns, from its box) has its shape worked out at once; one
 * further waits for poll(). Past the stream's silhouettes and DRESS_DROP: what she can see is there.
 */
export const SHAPE_NEAR = 240;
/** (Platform 14d) Districts worked out after the start are handed on together, this many at most a time. */
export const SHAPE_BATCH = 6;
/**
 * (Platform 33) With a worker, what she comes near is handed on at most this often (ms by the slice's clock): every
 * hand-over joins the world's plans and has the rules and the view read them again, some 20 ms whether it brings one
 * district or six, and the worker finishes ten a second. The first after a rest goes at once; an edit never waits.
 */
export const HAND_ON_EVERY = 400;
let shapeCalls = 0;
/** Districts whose shape was worked out so far, in all (districts-far.test.ts). */
export const districtsShaped = (): number => shapeCalls;
let walks = 0;
/** (Platform 33) How often the whole world was gone through to divide it, in all (districts-far.test.ts). */
export const worldsWalked = (): number => walks;
/** Dressings handed on only because districts came near (no new shape): their things were always there. */
const byDistance = new WeakSet<DressingPlan>();
/** This dressing only adds districts she came near, or lets far ones go (nothing was built or changed). */
export const dressedByDistance = (d: DressingPlan): boolean => byDistance.has(d);
let dressCalls = 0;
/** Districts dressed so far, in all (districts-lazy.test.ts: the start's work does not grow with the map). */
export const districtsDressed = (): number => dressCalls;

/** Distance (columns) from (x, z) to a district's box. */
const boxDistance = (b: readonly [number, number, number, number], x: number, z: number): number => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

/** The last partition worked out, kept while the land and built columns are the same. */
let lastSolid: Uint8Array | null = null;
let lastParts: { list: DistrictSpec[]; owner: Int32Array; solid: Uint8Array } | null = null;

/** The districts of a world on its (reshaped) island, which district owns each column (−1: none), and which columns are land or built on. */
export function districtsOf(w: World, t: Terrain): { list: DistrictSpec[]; owner: Int32Array; solid: Uint8Array } {
  const n = SIZE_X * SIZE_Z;
  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (t.height[i]! > 0) solid[i] = 1;
  const mark = (c: CellKey): void => {
    solid[columnIndex(keyX(c), keyZ(c))] = 1;
  };
  for (const c of w.blocks.keys()) mark(c);
  for (const c of w.floors.keys()) mark(c);
  for (const e of w.edges.keys()) mark(e >> 1);
  if (lastSolid && lastParts && lastSolid.length === n) {
    const turned: number[] = [];
    for (let i = 0; i < n && turned.length <= MOST_TURNED; i++) if (lastSolid[i] !== solid[i]) turned.push(i);
    if (turned.length === 0) return lastParts;
    // (Platform 45) A dab of Dig at the shore turns a column or two to water: only the districts round it are divided anew.
    const few = turned.length <= MOST_TURNED && !turned.some(inCuts) ? shiftDistricts(lastParts.list, lastParts.owner, turned, (col) => solid[col] === 1, DISTRICT_JOIN, DISTRICT_REACH) : null;
    if (few) {
      const owner = lastParts.owner.slice();
      few.owner.forEach((p, col) => (owner[col] = p));
      lastSolid = solid;
      return (lastParts = { list: few.list, owner, solid });
    }
  }
  lastSolid = solid;
  return (lastParts = { ...partition(solid), solid });
}

/**
 * (Platform 19) Which district each solid column is in: solid columns within DISTRICT_JOIN (Chebyshev) of each other
 * are one, numbered in the order of their first column. Worked out on the rows' runs of solid columns, not column by
 * column with a 9 × 9 look round each (that was a dig's 40 ms on the big chart): two runs in rows at most JOIN apart
 * are joined when their spans, each widened by JOIN, meet. The same numbers as the look round (districts.test.ts).
 */
export function solidParts(solid: Uint8Array, owner: Int32Array): number {
  const J = DISTRICT_JOIN;
  // The runs, row by row: start x, end x (inclusive), row.
  const rs: number[] = [], re: number[] = [], rz: number[] = [], rc: number[] = [];
  const rowFirst = new Int32Array(SIZE_Z + 1);
  for (let z = 0; z < SIZE_Z; z++) {
    rowFirst[z] = rs.length;
    const row = z * SIZE_X;
    for (let x = 0; x < SIZE_X; x++) {
      if (!solid[row + x]) continue;
      const x0 = x, cut = cutAt(x, z);
      while (x + 1 < SIZE_X && solid[row + x + 1] && cutAt(x + 1, z) === cut) x++;
      rc.push(cut);
      rs.push(x0);
      re.push(x);
      rz.push(z);
    }
  }
  rowFirst[SIZE_Z] = rs.length;
  const runs = rs.length;
  const up = new Int32Array(runs);
  for (let r = 0; r < runs; r++) up[r] = r;
  const find = (r: number): number => {
    while (up[r] !== r) {
      up[r] = up[up[r]!]!;
      r = up[r]!;
    }
    return r;
  };
  const join = (a: number, b: number): void => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) up[Math.max(ra, rb)] = Math.min(ra, rb);
  };
  for (let r = 0; r < runs; r++) {
    const z = rz[r]!, a0 = rs[r]! - J, a1 = re[r]! + J;
    // This row's next run, and the runs of the JOIN rows above whose spans come within JOIN.
    for (let q = r + 1; q < rowFirst[z + 1]! && rs[q]! <= a1; q++) if (rc[q] === rc[r]) join(r, q);
    for (let zz = Math.max(0, z - J); zz < z; zz++) {
      for (let q = rowFirst[zz]!; q < rowFirst[zz + 1]!; q++) {
        if (re[q]! < a0) continue;
        if (rs[q]! > a1) break;
        if (rc[q] === rc[r]) join(r, q);
      }
    }
  }
  // Numbered in the order of their first column (the runs are in column order, so a root's first run is its first).
  const id = new Int32Array(runs).fill(-1);
  let parts = 0;
  for (let r = 0; r < runs; r++) {
    const root = find(r);
    if (id[root] === -1) id[root] = parts++;
    const p = id[root]!, row = rz[r]! * SIZE_X;
    for (let x = rs[r]!; x <= re[r]!; x++) owner[row + x] = p;
  }
  return parts;
}

export function partition(solid: Uint8Array): { list: DistrictSpec[]; owner: Int32Array } {
  const n = SIZE_X * SIZE_Z;
  const owner = new Int32Array(n).fill(-1);
  const queue = new Int32Array(n);
  const parts = solidParts(solid, owner);
  // The water round each, nearest first, REACH steps out.
  const dist = new Uint8Array(n);
  let head = 0, tail = 0;
  for (let i = 0; i < n; i++) if (owner[i] !== -1) queue[tail++] = i;
  while (head < tail) {
    const c = queue[head++]!;
    if (dist[c]! >= DISTRICT_REACH) continue;
    const x = c % SIZE_X, z = (c / SIZE_X) | 0;
    // (Platform 19) The four sides in the same order, without an array a column.
    for (let k = 0; k < 4; k++) {
      const m = k === 0 ? (x > 0 ? c - 1 : -1) : k === 1 ? (x < SIZE_X - 1 ? c + 1 : -1) : k === 2 ? (z > 0 ? c - SIZE_X : -1) : z < SIZE_Z - 1 ? c + SIZE_X : -1;
      if (m < 0 || owner[m] !== -1) continue;
      owner[m] = owner[c]!;
      dist[m] = dist[c]! + 1;
      queue[tail++] = m;
    }
  }
  const counts = new Int32Array(parts);
  const box = Array.from({ length: parts }, () => [Infinity, Infinity, -Infinity, -Infinity]);
  for (let i = 0; i < n; i++) {
    const p = owner[i]!;
    if (p < 0) continue;
    counts[p]!++;
    const x = i % SIZE_X, z = (i / SIZE_X) | 0, b = box[p]!;
    if (x < b[0]!) b[0] = x;
    if (z < b[1]!) b[1] = z;
    if (x + 1 > b[2]!) b[2] = x + 1;
    if (z + 1 > b[3]!) b[3] = z + 1;
  }
  const own = Array.from({ length: parts }, (_, p) => new Int32Array(counts[p]!));
  const fill = new Int32Array(parts);
  for (let i = 0; i < n; i++) {
    const p = owner[i]!;
    if (p >= 0) own[p]![fill[p]!++] = i;
  }
  return { list: own.map((cols, p) => ({ box: box[p] as [number, number, number, number], own: cols })), owner };
}

/** A district resolved: its world and terrain, and its plans once made. */
/** (Platform 14d) A district whose shape waits: its pieces and land, its shape's steps once begun, or its shape when done. */
interface Waiting {
  /** (Platform 33) The district's number (./district-work.ts). */
  no: number;
  key: string;
  spec: DistrictSpec;
  world: World;
  terrain: OwnLand;
  from: Terrain;
  steps: Generator<void, ShapePlan> | null;
  done: Part | null;
  /** Its place in the world's list of districts (the joined shape keeps that order). */
  rank: number;
  /** (Platform 31) Whether DressFocus.wanted said it can be seen, and at which wantedVersion it was asked. */
  wanted?: boolean;
  wantedAt?: number;
  /** (Platform 33) What DressFocus.keep said of it, and at which keepVersion. */
  kept?: boolean;
  keptAt?: number;
}

interface Part {
  no: number;
  key: string;
  /** (Platform 14d) Its place in the world's list of districts when last worked out (see Waiting). */
  rank?: number;
  spec: DistrictSpec;
  world: World;
  terrain: OwnLand;
  /** The island terrain its own land was taken from. */
  from: Terrain;
  shape: ShapePlan;
  /** (Platform 33) Its structures as the world's plan has them: one the same as before is the object it was. */
  stand?: ReadonlyMap<StructureId, Structure>;
  dressing: DressingPlan | null;
  /** Dressed wherever she is (DressFocus.keep), and the keepVersion it was asked at. */
  kept?: boolean;
  keptAt?: number;
  /** (Platform 33) Worked out for an edit and not dressed since: the edit's dressing is handed on once these are in. */
  edited?: boolean;
  /** (Platform 33) Its dressing, come from the worker and not handed on yet. */
  came?: DressingPlan;
  /** (Platform 33) The page itself worked it out: its facts are held until there is nothing else to do (letFactsGo). */
  full?: boolean;
  /** (Platform 33) A preview's, its shape not worked out yet: the steps left. */
  rest?: Generator<void, ShapePlan>;
}
/** (Platform 33) The last job given to a worker, whoever's (a result of another resolver's is nobody's). */
let lastJob = 0;

/**
 * (Platform 14c) The districts a lending resolver (`lends`) over an island last worked out (and dressed), taken
 * once by the next resolver made over the same island with the same options: a prepared scene works its world
 * out, and the game it hands the world to takes those districts as they are instead of working them out again.
 */
const lent = new WeakMap<Terrain, { opts: ResolveOptions; parts: readonly Part[]; waiting: readonly Waiting[] }>();
const sameOptions = (a: ResolveOptions, b: ResolveOptions): boolean =>
  a.rules === b.rules && !!a.skipTownWide === !!b.skipTownWide && (a.maxTier ?? 3) === (b.maxTier ?? 3) && a.clock === b.clock;
/** The districts lent over this island for these options, taken (each its own copy: the lender may go on using its own). */
const borrow = (base: Terrain, opts: ResolveOptions): { parts: Part[]; waiting: Waiting[] } => {
  const l = lent.get(base);
  if (!l || !sameOptions(l.opts, opts)) return { parts: [], waiting: [] };
  lent.delete(base);
  // (Platform 14e) A waiting one's steps begun are the lender's: the borrower begins its own.
  return { parts: l.parts.map((p) => ({ ...p, kept: undefined, keptAt: undefined })), waiting: l.waiting.map((w) => ({ ...w, steps: null, done: w.done && { ...w.done, kept: undefined, keptAt: undefined } })) };
};

const sameCols = (a: Int32Array, b: Int32Array): boolean => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};

/** (Platform 19) Two islands the same on these columns (height and material: what a district's own land keeps). */
function sameLand(a: Terrain, b: Terrain, own: Int32Array): boolean {
  if (a === b) return true;
  const ah = a.height, bh = b.height, am = a.material, bm = b.material;
  for (let k = 0; k < own.length; k++) {
    const i = own[k]!;
    if (ah[i] !== bh[i] || am[i] !== bm[i]) return false;
  }
  return true;
}

/** (Platform 33) The same block, whichever object holds it (the ghost's and the one then placed are two). */
const sameBlock = (a: Block, b: Block | undefined): boolean =>
  a === b || (!!b && a.kind === b.kind && a.color === b.color && a.rot === b.rot && a.seq === b.seq && (a.style ?? 0) === (b.style ?? 0) && (a.ruin ?? 0) === (b.ruin ?? 0) && a.front === b.front);

/** Same pieces (the seq counter aside: it moves with every edit anywhere). */
function samePieces(a: World, b: World): boolean {
  if (a.blocks.size !== b.blocks.size || a.floors.size !== b.floors.size || a.edges.size !== b.edges.size) return false;
  for (const [c, x] of a.blocks) if (!sameBlock(x, b.blocks.get(c))) return false;
  for (const [c, k] of a.floors) if (b.floors.get(c) !== k) return false;
  for (const [e, k] of a.edges) if (b.edges.get(e) !== k) return false;
  return true;
}

/** (Platform 33) What tells a district from the others: its box and how many columns it owns. */
const keys = new WeakMap<DistrictSpec, string>();
export function keyOf(spec: DistrictSpec): string {
  let k = keys.get(spec);
  if (k === undefined) keys.set(spec, (k = `${spec.box.join(',')}:${spec.own.length}`));
  return k;
}

/** Any piece stands in (or on the edge of) a column. */
function builtOn(w: World, x: number, z: number): boolean {
  for (let y = 0; y < SIZE_Y; y++) {
    const c = key(x, y, z);
    if (w.blocks.has(c) || w.floors.has(c) || w.edges.has(c * 2) || w.edges.has(c * 2 + 1)) return true;
  }
  return false;
}

/** The pieces that are not the same in two worlds. */
interface PiecesMoved {
  blocks: CellKey[];
  floors: CellKey[];
  edges: EdgeKey[];
  /**
   * (Home 43) Several floors or edges put down at once, or put back by an undo: where they come among the others is not known. Those of
   * the districts touched are read again from the world, in its order. (A field in hand, a row of Path taken back: every square the
   * pointer crossed went through every block of the world for it.)
   */
  again?: boolean;
  /** A block put back in the middle by an undo (a tree a house stood on): the blocks too. */
  blocksAgain?: boolean;
  /** The ground itself moved in the district. */
  land?: boolean;
}

/**
 * (Platform 33) Of what an edit may have touched, what it did, in the order the world after holds what is new to it: a
 * map keeps its keys in the order they were first set, and so must a district's copy. Where that order is not
 * known (an undo that puts something back in the middle), `again`.
 */
function piecesMoved(was: World, now: World, d: WorldDelta): PiecesMoved {
  const one = d.edits >= 0 && d.edits <= 1;
  const blocks: CellKey[] = [], fresh: CellKey[] = [];
  let blocksAgain = false;
  for (const c of d.cells) {
    const a = was.blocks.get(c), b = now.blocks.get(c);
    if (a === b) continue;
    if (b && (!a || a.seq !== b.seq)) {
      if (d.edits < 0 || (a && one)) blocksAgain = true;
      fresh.push(c);
    } else blocks.push(c);
  }
  fresh.sort((a, b) => now.blocks.get(a)!.seq - now.blocks.get(b)!.seq);
  const floors = d.cells.filter((c) => was.floors.get(c) !== now.floors.get(c));
  const edges = d.edges.filter((e) => was.edges.get(e) !== now.edges.get(e));
  // (What its ground carried keeps its place among the others, under another key: read again from the world.)
  if (d.rode) blocksAgain = true;
  const again = !one && (floors.some((c) => now.floors.has(c)) || edges.some((e) => now.edges.has(e)));
  return { blocks: [...blocks, ...fresh], floors, edges, again: again || blocksAgain, blocksAgain };
}

/** `from` with these keys as they are in `now`: taken out, changed where they are, or (a block laid anew) put last. */
function moved<K, V>(from: ReadonlyMap<K, V>, now: ReadonlyMap<K, V>, keys: readonly K[]): ReadonlyMap<K, V> {
  if (keys.length === 0) return from;
  const out = new Map(from);
  for (const k of keys) {
    const v = now.get(k), had = out.get(k) as { seq?: number } | undefined;
    if (v === undefined || (had && had.seq !== (v as { seq?: number }).seq)) out.delete(k);
    if (v !== undefined) out.set(k, v);
  }
  return out;
}

/** A district whose bounds moved and nothing in it. */
const NOTHING_MOVED: PiecesMoved = { blocks: [], floors: [], edges: [] };
/** So many columns turned from land to water or back by one step, and the chart is divided anew. */
const MOST_TURNED = 8;

/** (Platform 14d) partsFor's far districts: where those that wait go, those that waited, and where she is. */
interface Wait {
  into: Map<string, Waiting>;
  had: Map<string, Waiting>;
  at: { x: number; z: number };
}

/**
 * `lends`: what it works out is lent to the next resolver made over the same island (see `lent`). `own`: (Platform
 * 14e) this resolver's focus, used instead of the page's (`setDressFocus`); with `lazyShapes` it leaves far districts
 * waiting even while it lends (they are lent waiting).
 */
export function createDistrictResolver(base: Terrain, opts: ResolveOptions = {}, lends = false, own: DressFocus | null = null): StagedResolver {
  const focusOf = (): DressFocus | null => own ?? dressFocus;
  /** The resolved districts, by key (box and size). */
  let parts = new Map<string, Part>();
  let shape: ShapePlan | null = null;
  let order: Part[] = [];
  let version = 0;
  let dressed = 0;
  /** Districts resolved for the ghost, kept so placing the previewed piece costs nothing more. */
  let previewParts: Part[] = [];
  /** (Platform 33) And those of a world about to be handed over (a blast's), which a preview made meanwhile leaves alone. */
  let comingParts: Part[] = [];
  /** (Platform 33) Those of the preview being worked out: a click that comes first takes them up where they are. */
  let begun: Part[] = [];
  /** (Platform 14b) The district being dressed a slice a poll, and its steps. */
  let working: { p: Part; steps: Generator<void, DressingPlan> } | null = null;
  /** (Platform 14c) The dressing handed on last, and the districts' dressings it was joined from. */
  let joined: { dressing: DressingPlan; from: readonly DressingPlan[] } | null = null;
  /** (Platform 14d) The districts whose shape waits (lazyShapes), by key. */
  let waiting = new Map<string, Waiting>();
  /** (Platform 14d) Worked out since the last hand-on, not in the shape yet. */
  let grown: Part[] = [];
  /** The districts not in the shape: those still to be worked out, and those that are and wait to be handed on. */
  const waitingNow = (): Map<string, Waiting> => (grown.length ? new Map([...waiting, ...grown.map((p): [string, Waiting] => [p.key, { ...p, steps: null, done: p, rank: p.rank ?? 0 }])]) : waiting);
  /** (Platform 14d) Where to work shapes out round: the focus, when this resolver may leave far ones waiting. */
  const lazyAt = (): { x: number; z: number } | null => {
    const f = focusOf();
    return f?.lazyShapes && (own || !lends) ? (f.at() ?? null) : null;
  };
  /** (Platform 33) Jobs with the worker, by id: the district each is for (dropped if it is gone when the result comes). */
  const sent = new Map<number, Part | Waiting>();
  const isPart = (x: Part | Waiting): x is Part => 'shape' in x;
  const workerNow = (): DistrictWorker | null => {
    const w = own || opts.rules || opts.clock ? null : (focusOf()?.worker?.() ?? null);
    if (!w || w.broken) sent.clear();
    return w && !w.broken ? w : null;
  };
  const send = (w: DistrictWorker, x: Part | Waiting): void => {
    sent.set(++lastJob, x);
    w.post(lastJob, isPart(x), x, opts);
  };
  const isSent = (x: Part | Waiting): boolean => {
    for (const y of sent.values()) if (y === x) return true;
    return false;
  };
  /** (Platform 33) Still wanted: not a district gone or built on since, nor one dressed or worked out meanwhile. */
  const wants = (id: number): boolean => {
    const x = sent.get(id);
    if (!x) return false;
    if (isPart(x) ? parts.get(x.key) === x && !x.dressing : waiting.get(x.key) === x && !x.done) return true;
    sent.delete(id);
    return false;
  };
  /** (Platform 33) The worker's oldest result read on in, for a slice of the frame (reading copies it into the page), and once whole put where it belongs. */
  const takeOne = (w: DistrictWorker): void => {
    const slice = focusOf()?.slice, until = slice ? slice.now() + slice.ms : 0;
    const r = w.take(wants, () => !slice || slice.now() < until);
    const x = r ? sent.get(r.id) : undefined;
    if (!r || !x) return;
    sent.delete(r.id);
    if (isPart(x)) {
      if (!r.dressing) return;
      // (The plan is the same wherever it is made; were it ever not, the page's own is the one to go by.)
      if (r.hash !== x.shape.hash) return w.giveUp(`another shape for ${x.key}`);
      giveFacts(x.shape.facts, r.facts);
      x.came = r.dressing;
      dressCalls++;
    } else if (r.shape) {
      shapeCalls++;
      x.steps = null;
      x.done = { no: x.no, key: x.key, spec: x.spec, world: x.world, terrain: x.terrain, from: x.from, shape: shapeFrom(r.shape, x.world, x.terrain, r.facts), dressing: null, rank: x.rank };
    }
  };
  const keptWorld = (w: World, box: readonly [number, number, number, number]): boolean => focusOf()?.keep?.(w, box) ?? false;
  /** (Platform 33) Of one that waits, asked again only when what is kept may have changed (it was, for each square the pointer crossed). */
  const keptWaiting = (w: Waiting): boolean => {
    const v = focusOf()?.keepVersion?.();
    if (v === undefined) return keptWorld(w.world, w.spec.box);
    if (w.keptAt !== v) [w.kept, w.keptAt] = [keptWorld(w.world, w.spec.box), v];
    return w.kept!;
  };

  /** (Platform 33) How the world of `shape` divides into districts, and the island it stands on. */
  let divided: { world: World; island: Terrain; list: DistrictSpec[]; owner: Int32Array; solid: Uint8Array } | null = null;
  /**
   * (Platform 33) `partsFor` when the world is the shape's own but for the few pieces an edit touched (@/world/delta),
   * and the districts are the same ones (a column newly built on, or no more, may move their bounds: ./districts-shift.ts):
   * only those the pieces are in, or whose bounds moved, are looked at, their pieces copied with the few put in or taken
   * out (in the order the world holds them). Null: not known, or a district that waited is wanted now; the whole world
   * is gone through then.
   */
  const fewParts = (world: World, island: Terrain, keep: Map<string, Part>, extra: readonly Part[], wait?: Wait, later?: Part[]): { parts: Part[]; list: DistrictSpec[]; owner: () => Int32Array; solid: () => Uint8Array } | null => {
    if (!divided) return null;
    // (A dab of Dig or Raise: the districts whose columns it moved are looked at too.)
    const land = movedColumns(divided.island, island);
    if (!land) return null;
    const { world: was, list, owner, solid } = divided;
    const d = deltaBetween(was, world);
    const pieces = d && piecesMoved(was, world, d);
    if (!pieces) return null;
    /** The districts touched, each with the pieces it is given or loses. */
    const touched = new Map<number, PiecesMoved>();
    const touchedCols = new Set([...pieces.blocks, ...pieces.floors, ...pieces.edges.map((e) => e >> 1)].map((c) => columnIndex(keyX(c), keyZ(c))).concat(land));
    // (Only a column touched may be another now: the rest of the water round it is known, not looked through level by level.)
    const turned = [...touchedCols].filter((col) => (solid[col] === 1) !== (island.height[col]! > 0 || builtOn(world, col % SIZE_X, Math.floor(col / SIZE_X))));
    if (turned.length > MOST_TURNED) return null;
    const shift = turned.length && !turned.some(inCuts) ? shiftDistricts(list, owner, turned, (col) => (solid[col] === 1) !== turned.includes(col), DISTRICT_JOIN, DISTRICT_REACH, !!later) : null;
    if (turned.length && !shift) return null;
    /** The district a piece is given to, or taken from (`there`: it stands in the world now). */
    const of = (c: CellKey, there: boolean): PiecesMoved | null => on(columnIndex(keyX(c), keyZ(c)), there);
    const on = (col: number, there: boolean): PiecesMoved | null => {
      const p = (there ? shift?.owner.get(col) : undefined) ?? owner[col]!;
      if (p < 0) return null;
      let t = touched.get(p);
      if (!t) touched.set(p, (t = { blocks: [], floors: [], edges: [] }));
      return t;
    };
    // (Water no district owns is nobody's. Ground that came to another district, or left one, moved its bounds: known below by its spec.)
    for (const col of land) {
      const t = on(col, true);
      if (t) t.land = true;
    }
    for (const c of pieces.blocks) {
      const t = of(c, world.blocks.has(c));
      if (!t) return null;
      t.blocks.push(c);
    }
    for (const c of pieces.floors) {
      const t = of(c, world.floors.has(c));
      if (!t) return null;
      t.floors.push(c);
    }
    for (const e of pieces.edges) {
      const t = of(e >> 1, world.edges.has(e));
      if (!t) return null;
      t.edges.push(e);
    }
    const blocksOf = new Map<number, Map<CellKey, Block>>(), floorsOf = new Map<number, Map<CellKey, FloorKind>>(), edgesOf = new Map<number, Map<EdgeKey, EdgeKind>>();
    if (pieces.again) {
      for (const p of touched.keys()) {
        floorsOf.set(p, new Map());
        if (pieces.blocksAgain) blocksOf.set(p, new Map());
        edgesOf.set(p, new Map());
      }
      const at = (c: CellKey): number => {
        const col = columnIndex(keyX(c), keyZ(c));
        return shift?.owner.get(col) ?? owner[col]!;
      };
      if (pieces.blocksAgain) world.blocks.forEach((b, c) => blocksOf.get(at(c))?.set(c, b));
      world.floors.forEach((f, c) => floorsOf.get(at(c))?.set(c, f));
      world.edges.forEach((k, e) => edgesOf.get(at(e >> 1))?.set(e, k));
    }
    const out: Part[] = [], held: [string, Waiting, number][] = [];
    // (A piece the pointer holds over open water, no shore near: a district of its own, after the others.)
    const apart: Part[] = [];
    for (let p = list.length; p < (shift?.list.length ?? 0); p++) {
      const t = touched.get(p)!, spec = shift!.list[p]!;
      const sub: World = { version: 1, seed: world.seed, nextSeq: world.nextSeq, blocks: blocksOf.get(p) ?? moved(new Map(), world.blocks, t.blocks), floors: floorsOf.get(p) ?? moved(new Map(), world.floors, t.floors), edges: edgesOf.get(p) ?? moved(new Map(), world.edges, t.edges), ...(world.terrainGen ? { terrainGen: world.terrainGen } : {}) };
      apart.push(workedOut(keyOf(spec), spec, sub, ownLand(island, spec.own), island, p, later));
    }
    for (let p = 0; p < list.length; p++) {
      const old = list[p]!, spec = shift ? shift.list[p]! : old, key = keyOf(spec), prior = keep.get(keyOf(old)), t = touched.get(p) ?? (spec === old ? undefined : NOTHING_MOVED);
      if (prior) {
        if (!t) {
          prior.rank = p;
          prior.from = island;
          out.push(prior);
          continue;
        }
        const sub: World = { ...prior.world, nextSeq: world.nextSeq, blocks: blocksOf.get(p) ?? moved(prior.world.blocks, world.blocks, t.blocks), floors: floorsOf.get(p) ?? moved(prior.world.floors, world.floors, t.floors), edges: edgesOf.get(p) ?? moved(prior.world.edges, world.edges, t.edges) };
        // (What the ghost showed, now placed: worked out already.)
        const shown = extra.find((x) => x.key === key && samePieces(x.world, sub) && sameCols(x.spec.own, spec.own) && sameLand(x.from, island, spec.own));
        if (shown) {
          shown.rank = p;
          shown.from = island;
          out.push(shown);
        } else out.push(workedOut(key, spec, sub, spec === old && !t.land ? prior.terrain : ownLand(island, spec.own), island, p, later));
        continue;
      }
      const had = wait?.had.get(key);
      if (!had || t || extra.some((x) => x.key === key)) return null;
      const far = boxDistance(spec.box, wait!.at.x, wait!.at.z) > (focusOf()?.shapeNear ?? SHAPE_NEAR) && !keptWaiting(had);
      if (far) held.push([key, had, p]);
      else if (had.done) out.push(Object.assign(had.done, { rank: p }));
      else return null;
    }
    out.push(...apart);
    for (const [key, had, p] of held) {
      had.rank = p;
      wait!.into.set(key, had);
    }
    const all = (): Int32Array => {
      if (!shift) return owner;
      const next = owner.slice();
      shift.owner.forEach((p, col) => (next[col] = p));
      return next;
    };
    const stood = (): Uint8Array => {
      if (!turned.length) return solid;
      const next = solid.slice();
      for (const col of turned) next[col] = solid[col] ? 0 : 1;
      return next;
    };
    return { parts: out, list: shift ? shift.list : list, owner: all, solid: stood };
  };
  /**
   * The districts of a world, each with its shape (resolved now when it changed). (Platform 14d) With `wait`, a
   * district far from the focus that is not kept and not worked out already goes there instead (its steps kept
   * from the waiting list it had, `had`, when its pieces are the same). `later` (the ghost's): those that changed are put
   * there, their shapes still to be worked out.
   */
  const partsFor = (world: World, keep: Map<string, Part>, extra: readonly Part[], wait?: Wait, later?: Part[]): Part[] => {
    const ghost = !!later;
    const island = islandOf(world, base);
    const few = fewParts(world, island, keep, extra, wait, later);
    if (few) {
      if (!ghost) divided = { world, island, list: few.list, owner: few.owner(), solid: few.solid() };
      return few.parts;
    }
    walks++;
    const { list, owner, solid } = districtsOf(world, island);
    if (!ghost) divided = { world, island, list, owner, solid };
    const blocks = list.map(() => new Map<CellKey, Block>());
    const floors = list.map(() => new Map<CellKey, FloorKind>());
    const edges = list.map(() => new Map<EdgeKey, EdgeKind>());
    const ownerOf = (c: CellKey): number => owner[columnIndex(keyX(c), keyZ(c))]!;
    // (Platform 18) forEach: a for-of made a pair for every piece of the whole world.
    world.blocks.forEach((b, c) => blocks[ownerOf(c)]?.set(c, b));
    world.floors.forEach((f, c) => floors[ownerOf(c)]?.set(c, f));
    world.edges.forEach((k, e) => edges[ownerOf(e >> 1)]?.set(e, k));
    const out: Part[] = [];
    list.forEach((spec, p) => {
      const key = keyOf(spec);
      const sub: World = { version: 1, seed: world.seed, nextSeq: world.nextSeq, blocks: blocks[p]!, floors: floors[p]!, edges: edges[p]!, ...(world.terrainGen ? { terrainGen: world.terrainGen } : {}) };
      // (Platform 19) The same land: its own columns as they were (a district sees only those, ./own-land.ts), so a dab of Dig
      // works out again only the district it falls in, not every district of the world (each island new on a land edit).
      const same = (old: { from: Terrain; spec: DistrictSpec; world: World } | undefined | null): boolean => !!old && sameCols(old.spec.own, spec.own) && sameLand(old.from, island, spec.own) && samePieces(old.world, sub);
      const unchanged = [keep.get(key), ...extra.filter((x) => x.key === key)].find(same);
      const prior = keep.get(key);
      // (Platform 14d) Far, nobody's and not in the shape yet: it waits (one that changed is worked out again now).
      const far = !!wait && !prior && boxDistance(spec.box, wait.at.x, wait.at.z) > (focusOf()?.shapeNear ?? SHAPE_NEAR) && !keptWorld(sub, spec.box);
      if (unchanged) {
        unchanged.rank = p;
        // (Platform 19) Its land is this island's on its columns: the next edit compares with this one at once.
        unchanged.from = island;
        // One worked out already elsewhere (lent by the ready scenes' Stage) waits worked out: it comes in with
        // the first polls, so the first frame does not draw the whole world's far pieces.
        if (far && unchanged !== prior) wait!.into.set(key, { no: unchanged.no, key, spec, world: unchanged.world, terrain: unchanged.terrain, from: island, steps: null, done: unchanged, rank: p });
        else out.push(unchanged);
        return;
      }
      const had = wait?.had.get(key);
      if (far) {
        if (had && same(had)) {
          had.rank = p;
          wait!.into.set(key, had);
        } else wait!.into.set(key, { no: nextDistrict(), key, spec, world: sub, terrain: ownLand(island, spec.own), from: island, steps: null, done: null, rank: p });
        return;
      }
      if (had?.done && same(had)) {
        had.done.rank = p;
        out.push(had.done);
        return;
      }
      const terrain = prior && sameCols(prior.spec.own, spec.own) && sameLand(prior.from, island, spec.own) ? prior.terrain : ownLand(island, spec.own);
      out.push(workedOut(key, spec, sub, terrain, island, p, later));
    });
    return out;
  };
  /** One step more of a preview's district; true: its shape is there. */
  const stepOn = (p: Part): boolean => {
    if (!p.rest) return true;
    const [x0, z0, x1, z1] = p.spec.box, rest = p.rest;
    const r = withScanBox(x0, z0, x1, z1, () => rest.next());
    if (!r.done) return false;
    p.shape = r.value;
    p.rest = undefined;
    shapeCalls++;
    return true;
  };
  /** A district edited: its shape, worked out now, or (`later`) by who takes it from there. */
  const workedOut = (key: string, spec: DistrictSpec, world: World, terrain: OwnLand, from: Terrain, rank: number, later?: Part[]): Part => {
    if (later) {
      const p: Part = { no: nextDistrict(), key, spec, world, terrain, from, shape: null as unknown as ShapePlan, dressing: null, rank, edited: true, full: true, rest: resolveShapeSteps(world, terrain, opts) };
      later.push(p);
      return p;
    }
    const half = begun.find((x) => x.key === key && samePieces(x.world, world) && sameCols(x.spec.own, spec.own) && sameLand(x.from, from, spec.own));
    if (half) {
      while (!stepOn(half));
      return Object.assign(half, { rank, from });
    }
    // (Platform 44) A new Empire's own island, worked out as the page was built (./ready-made.ts).
    const made = readyMade(key, world, terrain, opts);
    if (made?.shape) return { no: nextDistrict(), key, spec, world, terrain, from, shape: shapeFrom(made.shape, world, terrain, made.facts), dressing: null, ...(made.dressing ? { came: made.dressing } : {}), rank, edited: true };
    const [x0, z0, x1, z1] = spec.box;
    const s = withScanBox(x0, z0, x1, z1, () => resolveShape(world, terrain, opts));
    shapeCalls++;
    return { no: nextDistrict(), key, spec, world, terrain, from, shape: s, dressing: null, rank, edited: true, full: true };
  };

  /** (Platform 33) A what-if shape a rule at a time: the pointer crosses a square every few frames, and none pays for a whole one. */
  function* previewSteps(world: World, coming = false): Generator<void, ShapePlan> {
    const at = lazyAt(), later: Part[] = [];
    // (Platform 14d) The far districts still waiting are left out of the ghost's shape too (nothing is placed there).
    // (Those worked out and not yet handed on wait with them, done: given apart, as they were, the quick way through an
    // edit (fewParts) did not know them, and every square the pointer crossed went through the whole world meanwhile.)
    const next = partsFor(world, parts, at ? [] : grown, at ? { into: new Map(), had: waitingNow(), at } : undefined, later);
    begun = later;
    yield;
    for (const p of later) while (!stepOn(p)) yield;
    if (coming) comingParts = later;
    else previewParts = next;
    return joinShapes(world, islandOf(world, base), next.map((p) => p.shape), next.map((p) => p.spec.box));
  }

  const commit = (world: World, next: Part[]): ShapePlan => {
    // A structure unchanged keeps its object (./staged.ts keepUnchanged), so the renderer and life skip it.
    const prev = shape;
    // (Platform 41) One built on, broken or gone lets its tables go too: older worlds are held for a while yet, and three walls that fell held 75 MB so.
    const was = focusOf() ? order.filter((p) => p.full && p !== working?.p) : [];
    order = next;
    parts = new Map(next.map((p) => [p.key, p]));
    for (const p of was) if (parts.get(p.key) !== p) letFactsGo(p.shape);
    for (const p of next) {
      if (p.stand) continue;
      const own = p.shape.structures;
      let stand: Map<StructureId, Structure> | null = null;
      if (prev) {
        own.forEach((s, id) => {
          const old = prev.structures.get(id);
          if (old && old !== s && old.hash === s.hash) (stand ??= new Map(own)).set(id, old);
        });
      }
      p.stand = stand ?? own;
    }
    shape = joinShapes(world, islandOf(world, base), next.map((p) => p.shape), next.map((p) => p.spec.box), next.map((p) => p.stand!));
    version++;
    return shape;
  };

  /**
   * (Platform 14d) Works the waiting districts' shapes out within the slice (or one whole, without a slice), the
   * nearest to the focus first. Hands them on, as a new shape of the same world with the same dressing, once
   * SHAPE_BATCH are done, the last is done, or one done is within SHAPE_NEAR of where she is now.
   */
  /** (Platform 33) When the last shapes or dressings came in by distance (HAND_ON_EVERY). */
  let handedAt = -Infinity;
  const tooSoon = (helper: DistrictWorker | null): boolean => {
    const now = helper && focusOf()?.slice?.now();
    return now != null && now - handedAt < HAND_ON_EVERY;
  };
  const handedOn = (helper: DistrictWorker | null): void => {
    if (helper) handedAt = focusOf()?.slice?.now() ?? -Infinity;
  };
  /** (Platform 31) The last growShapes found no district waiting that can be seen (DressFocus.wanted). */
  let shapesSettled = false;
  const growShapes = (focus: { x: number; z: number } | null, helper: DistrictWorker | null): { shape: ShapePlan; dressing: DressingPlan } | null => {
    if (!shape) return null;
    const slice = focusOf()?.slice;
    const until = slice ? slice.now() + slice.ms : 0;
    let near = false;
    let seenAll = false;
    shapesSettled = false;
    const df = focusOf();
    const wv = df?.wantedVersion?.() ?? 0;
    const soon = df?.soon?.() ?? null;
    /** (Platform 31) A district that can be seen (see DressFocus.wanted), or within SHAPE_NEAR, or begun. */
    const seeable = (x: Waiting, d: number): boolean => {
      if (!df?.wanted || d <= SHAPE_NEAR || x.steps || x.done) return true;
      if (x.wanted) return true;
      if (x.wantedAt !== wv) {
        x.wantedAt = wv;
        x.wanted = df.wanted(x.spec.box);
      }
      return x.wanted === true;
    };
    /** How near a district is to her, or to the place about to be shown (DressFocus.soon). */
    const nearness = (box: DistrictSpec['box']): number => {
      const here = focus ? boxDistance(box, focus.x, focus.z) : 0;
      return soon ? Math.min(here, boxDistance(box, soon.x, soon.z)) : here;
    };
    const kv = df?.keepVersion?.() ?? 0;
    /** The rules read it: it stands on lit land. */
    const lit = (x: Waiting): boolean => {
      if (x.kept || !df?.keep) return x.kept ?? false;
      if (x.keptAt !== kv) {
        x.keptAt = kv;
        x.kept = df.keep(x.world, x.spec.box);
      }
      return x.kept ?? false;
    };
    // (Platform 33) With a worker: those it has done are taken, and it is given the nearest it has not been given.
    if (helper) {
      let next: Waiting | null = null;
      let nextD = Infinity;
      let left = 0;
      const most = df?.farthest?.() ?? Infinity;
      for (const x of waiting.values()) {
        const d = nearness(x.spec.box);
        if (x.done && grown.length < SHAPE_BATCH) {
          waiting.delete(x.key);
          grown.push(x.done);
        } else if (seeable(x, d) && (d <= most || lit(x))) {
          left++;
          // (Platform 35: with turns, what the rules read before all the rest.)
          const by = df?.turn && (lit(x) || d <= TURN_NEAR) ? d - 1e6 : d;
          if (!x.done && by < nextD && !isSent(x)) [next, nextD] = [x, by];
        }
      }
      if (next && helper.free() > 0 && (nextD < 0 || !df?.turn || df.turn(large(next.spec.box), nextD))) send(helper, next);
      seenAll = left === 0;
      shapesSettled = seenAll && grown.length === 0;
      // (One held back for HAND_ON_EVERY is as near as when it was done.)
      near = grown.some((p) => nearness(p.spec.box) <= SHAPE_NEAR);
    }
    while (!helper) {
      let w: Waiting | null = null;
      let wd = Infinity;
      for (const x of waiting.values()) {
        const d = nearness(x.spec.box);
        if (d < wd && seeable(x, d)) [w, wd] = [x, d];
      }
      if (!w) {
        // (Platform 31) None left that can be seen: those done so far go now, as the last would have.
        shapesSettled = grown.length === 0;
        seenAll = true;
        break;
      }
      if (!w.done) {
        const [x0, z0, x1, z1] = w.spec.box;
        w.steps ??= resolveShapeSteps(w.world, w.terrain, opts);
        const steps = w.steps;
        for (;;) {
          const r = withScanBox(x0, z0, x1, z1, () => steps.next());
          if (r.done) {
            shapeCalls++;
            w.done = { no: w.no, key: w.key, spec: w.spec, world: w.world, terrain: w.terrain, from: w.from, shape: r.value, dressing: null, rank: w.rank, full: true };
            break;
          }
          if (slice && slice.now() >= until) break;
        }
      }
      if (!w.done) break;
      waiting.delete(w.key);
      grown.push(w.done);
      if (wd <= SHAPE_NEAR) near = true;
      if (grown.length >= SHAPE_BATCH || !slice || slice.now() >= until) break;
    }
    if (grown.length === 0 || ((!near || tooSoon(helper)) && !seenAll && waiting.size > 0 && grown.length < SHAPE_BATCH && !(df?.turn && sent.size === 0))) return null;
    handedOn(helper);
    const world = shape.world;
    const next = [...order, ...grown].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
    // (One lent dressed brings its dressing; the next polls let it go if it is far.)
    const added = grown.flatMap((p) => (p.dressing ? [p.dressing] : []));
    grown = [];
    commit(world, next);
    // The same dressing (but what came dressed): nothing came near enough to dress (the next polls dress what did, by distance).
    dressed = version;
    const ds: DressingPlan[] = [];
    for (const p of order) if (p.dressing) ds.push(p.dressing);
    // (Platform 33) And the very same object: joined again, everyone who reads it took it for another.
    if (joined && added.length === 0 && ds.length === joined.from.length && ds.every((d, i) => d === joined!.from[i])) {
      byDistance.add(joined.dressing);
      return { shape: shape!, dressing: joined.dressing };
    }
    const dressing = joinDressings(ds);
    setDressingParts(dressing, order.flatMap((p) => (p.dressing ? [dressedPart(p.dressing, p.shape)] : [])));
    byDistance.add(dressing);
    joined = { dressing, from: ds };
    return { shape: shape!, dressing };
  };

  /** (Platform 14e) The keepVersion the waiting list was made at (an own focus's keep may take some in since). */
  let waitedAt: number | null = null;
  /**
   * (Platform 19b) Once the world is settled, in a poll with nothing else to do: the island's next derivation made
   * ready (warmIsland), so the land tools' first dab is worked out round the moved columns, not over the whole chart.
   */
  let warmed = lends;
  /** (Platform 22) The warming under way, a part a poll. */
  let warming: Generator<void, void> | null = null;
  return {
    update(world) {
      if (shape && shape.world === world && (!own || waiting.size === 0 || (own.keepVersion?.() ?? 0) === waitedAt)) return shape;
      waitedAt = own?.keepVersion?.() ?? null;
      const at = lazyAt();
      // (Platform 14e) The first update takes what a ready scene's Stage lent: worked out, and waiting.
      const took = shape || lends ? null : borrow(base, opts);
      // (Platform 14d) Those worked out but not yet handed on are as good as the shape's own.
      const had = new Map([...(took?.waiting ?? []).map((w): [string, Waiting] => [w.key, w]), ...waitingNow()]);
      const into = new Map<string, Waiting>();
      const next = partsFor(world, parts, [...previewParts, ...comingParts, ...(took?.parts ?? [])], at ? { into, had, at } : undefined);
      waiting = into;
      grown = [];
      previewParts = [];
      comingParts = [];
      if (lends) lent.set(base, { opts, parts: next, waiting: [...waiting.values()] });
      // (Platform 14e) Asked again only for the keep: nothing new was taken in.
      if (shape && shape.world === world && next.length === order.length && next.every((p, i) => p === order[i])) return shape;
      return commit(world, next);
    },
    poll() {
      if (!shape) return null;
      const df = focusOf();
      const focus = df?.at() ?? null;
      const kv = df?.keepVersion?.() ?? 0;
      const kept = (p: Part): boolean => {
        if (p.kept || !df?.keep) return p.kept ?? false;
        if (p.keptAt !== kv) {
          p.keptAt = kv;
          p.kept = df.keep(p.world, p.spec.box);
        }
        return p.kept ?? false;
      };
      // A new shape dresses all it wants at once (the rules read it); a district she comes near, one a call, or
      // a slice of one a call (DressFocus.slice), the nearest first.
      const fresh = dressed !== version;
      const holding = df?.hold?.() ?? false;
      // (Platform 33) The first dressing of all is worked out here and now, as the start waits for it.
      const helper = joined ? workerNow() : null;
      if (helper) takeOne(helper);
      let next: Part | null = null;
      let nextD = Infinity;
      let awaited = false;
      let changed = false;
      let near: Part | null = null;
      let nearD = Infinity;
      const hold = !fresh && tooSoon(helper);
      for (const p of order) {
        const d = focus ? boxDistance(p.spec.box, focus.x, focus.z) : 0;
        if (p.dressing) {
          if (!hold && d > (df?.dressDrop ?? DRESS_DROP) && !holding && !kept(p)) {
            p.dressing = null;
            changed = true;
          }
          continue;
        }
        if (d > (df?.dressNear ?? DRESS_NEAR) && !kept(p)) continue;
        if (p.came) {
          if (hold && !p.edited) continue;
          p.dressing = p.came;
          p.came = p.edited = undefined;
          changed = true;
          continue;
        }
        if (helper) {
          // (An edit's own district before those she only comes near.)
          const far = p.edited ? d - 1e6 : d;
          if (p.edited) awaited = true;
          if (far < nextD && !isSent(p)) [next, nextD] = [p, far];
          continue;
        }
        if (!fresh) {
          if (d < nearD) {
            near = p;
            nearD = d;
          }
          continue;
        }
        const [x0, z0, x1, z1] = p.spec.box;
        p.dressing = withScanBox(x0, z0, x1, z1, () => withoutRuinedDressing(p.shape, dressingRules(p.shape, opts)));
        dressCalls++;
        p.edited = undefined;
        p.full = true;
        changed = true;
      }
      if (helper && next && helper.free() > 0) send(helper, next);
      // (Platform 33) The edit's dressing is still with the worker: what stands stays dressed as it was until it is here.
      if (fresh && awaited) return null;
      // (A district being dressed that is gone, dressed already or no longer wanted is dropped.)
      if (working && (fresh || working.p.dressing || parts.get(working.p.key) !== working.p || (working.p !== near && !near))) working = null;
      if (!fresh && near) {
        const p = working?.p ?? near;
        const [x0, z0, x1, z1] = p.spec.box;
        const slice = df?.slice;
        if (!slice) {
          p.dressing = withScanBox(x0, z0, x1, z1, () => withoutRuinedDressing(p.shape, dressingRules(p.shape, opts)));
          dressCalls++;
          p.full = changed = true;
        } else {
          working ??= { p, steps: dressingRuleSteps(p.shape, opts) };
          const until = slice.now() + slice.ms;
          const steps = working.steps;
          for (;;) {
            const r = withScanBox(x0, z0, x1, z1, () => steps.next());
            if (r.done) {
              p.dressing = withScanBox(x0, z0, x1, z1, () => withoutRuinedDressing(p.shape, r.value));
              dressCalls++;
              p.full = changed = true;
              working = null;
              break;
            }
            if (slice.now() >= until) break;
          }
        }
      }
      if (!fresh && !changed && !near && !next && !working && (waiting.size > 0 || grown.length > 0)) {
        // (Platform 14d) Nothing to dress: the far districts' shapes, the nearest first, a rule at a time.
        const grew = growShapes(focus, helper);
        if (grew) return grew;
      }
      if (!fresh && !changed) {
        // (Platform 33) What a district's rules worked out is let go once they have run, a district a poll.
        const spent = near || next || working ? undefined : order.find((p) => p.full);
        if (spent) {
          letFactsGo(spent.shape);
          spent.full = undefined;
        }
        if (!warmed && focus && !near && !working && (waiting.size === 0 || shapesSettled) && grown.length === 0) {
          if (!warming && (df?.warm?.() === false || (df?.turn && !df.turn(true, 0)))) return null;
          warming ??= warmIslandSteps(shape.world, base);
          if (warming.next().done) {
            warmed = true;
            warming = null;
          }
        }
        return null;
      }
      dressed = version;
      const ds: DressingPlan[] = [];
      for (const p of order) if (p.dressing) ds.push(p.dressing);
      const dressing = joinDressings(ds);
      setDressingParts(dressing, order.flatMap((p) => (p.dressing ? [dressedPart(p.dressing, p.shape)] : [])));
      if (!fresh) {
        handedOn(helper);
        byDistance.add(dressing);
      }
      joined = { dressing, from: ds };
      return { shape, dressing };
    },
    preview(world) {
      const steps = previewSteps(world);
      for (;;) {
        const r = steps.next();
        if (r.done) return r.value;
      }
    },
    previewSteps,
    get shape() {
      return shape;
    },
    districtOf(id) {
      for (const p of order) if (p.shape.structures.has(id)) return p;
      return null;
    },
  };
}

function unionInto<K, V>(into: Map<K, V>, from: ReadonlyMap<K, V>): void {
  // (Platform 19b) forEach: a for-of made a pair for every entry of every district (the same entries, in the same
  // order; a third less of the join's time on the big chart).
  from.forEach((v, k) => into.set(k, v));
}

/** (Platform 33) Where a structure, and a feature with sockets, was found last (./layers.ts NameLayers). */
const homeOf: Found<StructureId> = new Map(), socketHome: Found<string> = new Map();
/** Past this many names the guesses begin again. */
const MOST_FOUND = 200_000;

/** What is worked out the first time it is read. */
const once = <T>(make: () => T): (() => T) => {
  let made: { v: T } | null = null;
  return () => (made ??= { v: make() }).v;
};

/**
 * One plan for the whole world from its districts' plans. With the districts' scan boxes, a fact that joins
 * (./joined.ts) is the join of the districts' own values, each asked in its box, not worked out again over
 * the whole world. (Platform 33) Its maps are the districts' own, read as one (./layers.ts): nothing is copied, and
 * its lists are put together the first time they are read. `stand`: each district's structures, where some are the
 * objects they were in the plan before (createDistrictResolver's commit).
 */
export function joinShapes(world: World, terrain: Terrain, shapes: readonly ShapePlan[], boxes?: readonly (readonly [number, number, number, number])[], stand?: readonly ReadonlyMap<StructureId, Structure>[]): ShapePlan {
  if (shapes.length === 1 && shapes[0]!.world === world) return shapes[0]!;
  if (homeOf.size > MOST_FOUND) homeOf.clear();
  if (socketHome.size > MOST_FOUND) socketHome.clear();
  const places = placesOf(boxes && boxes.length === shapes.length ? boxes : shapes.map(() => [0, 0, SIZE_X, SIZE_Z] as const));
  const byCell = <V>(of: (s: ShapePlan) => ReadonlyMap<CellKey, V>, edges = false): ReadonlyMap<CellKey, V> => new CellLayers(shapes.map(of), places, edges);
  const homes = stand ?? shapes.map((s) => s.structures);
  const byOwner = <V>(of: (s: ShapePlan) => ReadonlyMap<StructureId, V>): ReadonlyMap<StructureId, V> => new OwnedLayers(shapes.map(of), homes, homeOf);
  const supports = once(() => shapes.flatMap((s) => s.supports)), features = once(() => shapes.flatMap((s) => s.features));
  const sockets = once(() => shapes.flatMap((s) => s.sockets)), trace = once(() => shapes.flatMap((s) => s.trace));
  const claims = once(() => {
    const all: Map<Slot, string> = new Map();
    for (const s of shapes) unionInto(all, s.claims);
    return all;
  });
  let hash = 0x6a09e667;
  for (const s of shapes) hash = hashCombine(hash, s.hash);
  const maps = {
    world, terrain, hash,
    kinds: byCell((s) => s.kinds),
    structures: new NameLayers(homes, homeOf) as ReadonlyMap<StructureId, Structure>,
    structureAt: byCell((s) => s.structureAt),
    floorAt: byCell((s) => s.floorAt),
    edgeAt: byCell((s) => s.edgeAt, true),
    roles: byOwner((s) => s.roles),
    tags: byOwner((s) => s.tags),
    featuresByStructure: byOwner((s) => s.featuresByStructure),
    socketsByOwner: new NameLayers(shapes.map((s) => s.socketsByOwner), socketHome) as ReadonlyMap<string, readonly Socket[]>,
    get supports() { return supports(); },
    get features() { return features(); },
    get sockets() { return sockets(); },
    get trace() { return trace(); },
    get claims() { return claims(); },
  };
  const facts = createFacts(maps);
  let each: ((fact: Fact<unknown>) => readonly unknown[]) | null = null;
  if (boxes && boxes.length === shapes.length) {
    const whole = facts.get.bind(facts);
    const joined = new Map<Fact<unknown>, unknown>();
    const one: AsOne = { cells: (all) => new CellLayers(all, places), names: (all) => new OwnedLayers(all, homes, homeOf) };
    each = (fact) => shapes.map((s, i) => withScanBox(boxes[i]![0], boxes[i]![1], boxes[i]![2], boxes[i]![3], () => joinedValue(s, fact)));
    facts.get = <T>(fact: Fact<T>): T => {
      const join = joinOf(fact as Fact<unknown>);
      if (!join) return whole(fact);
      if (!joined.has(fact as Fact<unknown>)) joined.set(fact as Fact<unknown>, join(each!(fact as Fact<unknown>), one));
      return joined.get(fact as Fact<unknown>) as T;
    };
  }
  const plan: ShapePlan = Object.assign(maps, { facts });
  facts.attachShape(plan);
  setShapeParts(plan, [...shapes]);
  if (each) setPartValues(plan, each);
  return plan;
}

/**
 * One dressing for the whole world: the districts' props, actors and walking graphs side by side. (Platform 33) Each is
 * put together the first time it is read, and the walking graph by nobody in play: life reads the districts' own
 * (./walks.ts), and whoever can read a dressing by its districts (./parts.ts) makes no list of the whole world's.
 */
export function joinDressings(ds: readonly DressingPlan[]): DressingPlan {
  if (ds.length === 1) return ds[0]!;
  const props = once(() => ds.flatMap((d) => d.props)), actors = once(() => ds.flatMap((d) => d.actors));
  const sockets = once(() => ds.flatMap((d) => d.sockets)), trace = once(() => ds.flatMap((d) => d.trace));
  const claims = once(() => {
    const all: Map<Slot, string> = new Map();
    for (const d of ds) unionInto(all, d.claims);
    return all;
  });
  const nav = once(() => joinNavs(ds.map((d) => d.nav)));
  let hash = 0x3c6ef372;
  for (const d of ds) hash = hashCombine(hash, d.hash);
  return {
    hash,
    get props() { return props(); },
    get actors() { return actors(); },
    get sockets() { return sockets(); },
    get trace() { return trace(); },
    get claims() { return claims(); },
    get nav() { return nav(); },
  };
}

/**
 * (Platform 21) A district's links as moved to where a join put them, kept for the next join: a district's graph
 * lands at the same offsets join after join (one coming near or going adds or drops another), and then its moved
 * links are the same objects as last time, not a copy of each made again. The world's joined graph was the biggest
 * thing in the page's heap on a real world's big landmasses, and every dressing handed on made one more of it.
 * Links are never changed once made, so sharing them is safe; a graph not moved at all is used as it is.
 */
const movedLinks = new WeakMap<NavGraph, { on: number; od: number; links: readonly NavLink[] }>();
function linksAt(g: NavGraph, on: number, od: number): readonly NavLink[] {
  if (on === 0 && od === 0) return g.links;
  const kept = movedLinks.get(g);
  if (kept && kept.on === on && kept.od === od) return kept.links;
  const links: NavLink[] = [];
  for (const l of g.links) {
    const m: NavLink = { ...l, a: l.a + on, b: l.b + on };
    if (l.doorA !== undefined) m.doorA = l.doorA + od;
    if (l.doorB !== undefined) m.doorB = l.doorB + od;
    links.push(m);
  }
  movedLinks.set(g, { on, od, links });
  return links;
}

/** Walking graphs side by side: every index of the second moved past the first's. */
export function joinNavs(gs: readonly NavGraph[]): NavGraph {
  let nNodes = 0, nLinks = 0, nAdj = 0, nParts = 0;
  for (const g of gs) {
    nNodes += g.nodes.length;
    nLinks += g.links.length;
    nAdj += g.linkOf.length;
    nParts += g.partFloors.length;
  }
  const nodes = [], links: NavLink[] = [], doors = [], runs: NavRun[] = [];
  const nodeAt = new Map<CellKey, number>();
  const doorsOf = new Map<StructureId, readonly number[]>();
  const linkStart = new Int32Array(nNodes + 1), linkOf = new Int32Array(nAdj), part = new Int32Array(nNodes), partFloors = new Int32Array(nParts), runOf = new Int32Array(nLinks);
  let on = 0, ol = 0, od = 0, or = 0, oa = 0, op = 0;
  for (const g of gs) {
    nodes.push(...g.nodes);
    for (const m of linksAt(g, on, od)) links.push(m);
    for (const [c, i] of g.nodeAt) nodeAt.set(c, i + on);
    for (let i = 0; i < g.nodes.length; i++) {
      linkStart[on + i] = g.linkStart[i]! + oa;
      part[on + i] = g.part[i]! + op;
    }
    for (let i = 0; i < g.linkOf.length; i++) linkOf[oa + i] = g.linkOf[i]! + ol;
    for (const d of g.doors) doors.push(d.node >= 0 ? { ...d, node: d.node + on } : d);
    for (const [s, list] of g.doorsOf) doorsOf.set(s, list.map((i) => i + od));
    partFloors.set(g.partFloors, op);
    for (const r of g.runs) runs.push({ id: r.id + or, links: r.links.map((i) => i + ol), ends: r.ends.map((i) => i + on) });
    for (let i = 0; i < g.runOf.length; i++) runOf[ol + i] = g.runOf[i]! < 0 ? -1 : g.runOf[i]! + or;
    on += g.nodes.length;
    ol += g.links.length;
    od += g.doors.length;
    or += g.runs.length;
    oa += g.linkOf.length;
    op += g.partFloors.length;
  }
  linkStart[nNodes] = nAdj;
  return { nodes, links, nodeAt, linkStart, linkOf, doors, doorsOf, part, partFloors, runs, runOf };
}
