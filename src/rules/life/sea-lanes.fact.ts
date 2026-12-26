// The sea lane (L19): the way round the island that sailboats follow.
// Worked out from the terrain and what stands in the sea, and from nothing
// else, so the rule that counts the boats and the behaviour that sails them
// agree by construction.
//
// HOW. Everything that is not open sea is an obstacle: land, docks, anything
// built in or over the water. A lane point must be at least BOATS.laneClear
// (3) columns from every obstacle and BOATS.laneEdge from the edge of the map.
//
//   1. A distance field on a half-column grid: how far each point is from the
//      nearest obstacle column (exact at the samples, read between them with
//      a margin).
//   2. For 96 bearings round the island's middle, the stretch of each ray
//      that is clear, measured in from the map's edge.
//   3. A radius on each bearing, a little outside the inner end of that
//      stretch, smoothed round the circle without leaving it.
//
// If every bearing has a clear stretch the lane is a LOOP round the island.
// If land or a dock reaches the edge of the map somewhere, the longest clear
// arc is sailed there and back: out along its outer side, round, and home
// along its inner side (a SHUTTLE). Too short an arc, and there is no lane.
//
// A lane is a closed line either way; boats all sail it the same way round.

import { columnIndex, keyX, keyZ, SIZE_X, SIZE_Z, type CellKey, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import type { Kind } from '@/core/kinds';
import type { Terrain } from '@/core/world';
import { defineFact } from '@/resolve/facts/api';
import { eachColumn } from '@/resolve/layers';
import { BOATS } from '@/style/boats';
import { maskHash, sameBytes } from './ship-routes';

export interface LanePoint {
  x: number;
  z: number;
  /** Unit tangent: the way a boat heads here. */
  dx: number;
  dz: number;
}

export interface SeaLane {
  kind: 'loop' | 'shuttle' | 'none';
  /** The closed line, as points [x, z] in sailing order. Empty when there is no lane. */
  points: readonly (readonly [number, number])[];
  /** Its length in columns (0 when there is none). */
  length: number;
  /** How far apart the two sides of a shuttle are at their narrowest (Infinity for a loop). */
  width: number;
  /** Where a boat is after `s` columns along the lane (wraps round), and which way it heads. */
  at(s: number): LanePoint;
  /** The distance along the lane of the point nearest (x, z). */
  nearest(x: number, z: number): number;
}

const BEARINGS = 96;
/** Samples per column of the distance field. */
const FINE = 2;
/** The fine grid's size, for the map open now (set by fine()). */
let NX = 0,
  NZ = 0;
const fine = (): void => {
  NX = SIZE_X * FINE + 1;
  NZ = SIZE_Z * FINE + 1;
};
/** Reading the field between samples can be this far out: the lane keeps that much extra room. */
const MARGIN = 0.16;

/**
 * A distance field over the fine grid, kept only where it can differ from `reach`: round the scan box's obstacles
 * as far as `reach` goes. (Platform 18: on the big world's 1024 chart the whole grid was 16 MB, filled, for every
 * district's lane.) Everywhere else it reads `reach`, as the whole grid held there.
 */
export interface Field {
  i0: number;
  j0: number;
  w: number;
  h: number;
  reach: number;
  /** The value at a grid point inside the box (box coordinates). */
  at(a: number, b: number): number;
}
const fieldAt = (f: Field, i: number, j: number): number => {
  const a = i - f.i0, b = j - f.j0;
  return a < 0 || b < 0 || a >= f.w || b >= f.h ? f.reach : f.at(a, b);
};
/** A field held whole (distanceFieldWhole). */
const wholeField = (box: Omit<Field, 'at'>, data: Float32Array): Field => ({ ...box, at: (a, b) => data[a + b * box.w]! });

/** Columns x0, z0, x1, z1, the end exclusive. */
type Box = readonly [number, number, number, number];
/** Columns a side of the squares lazyField notes obstacles in. */
const BLOCK = 8;
/**
 * (Platform 24) The distance field worked out only at the grid points the lane reads, each once, and the same there,
 * number for number, as distanceFieldWhole's. On the big world's 1024 chart the whole field was 116 ms (a sailboat
 * asking for the lane every ten seconds as districts stream in), and the lane reads a few rays in from the map's edge
 * and the line it chose.
 *
 * Why the same: the whole field starts at float32(reach) and, obstacle column by column in row order, sets the
 * samples inside a column with no sea beside it to 0 and lowers each sample in an edge column's stamp to float32(d)
 * when d is below what it holds: in the end, float32 of the least d. Here a point looks for the least among the
 * obstacle columns whose stamp or square can cover it. A point with no obstacle in its square of BLOCK columns nor in
 * the squares beside it is passed over at once.
 * `obstacle` is a table of the whole map, or of the columns of `box` (x0, z0, x1, z1, the end exclusive) alone; what lies outside is sea.
 */
export function lazyField(obstacle: Uint8Array, reach: number, shore?: Shore, box: Box = [0, 0, SIZE_X, SIZE_Z]): Field {
  fine();
  const [ox0, oz0, ox1, oz1] = box, wide = ox1 - ox0, col = (x: number, z: number): number => x - ox0 + (z - oz0) * wide;
  const fi0 = Math.max(0, Math.floor((SCAN_X0 - reach) * FINE)), fi1 = Math.min(NX - 1, Math.ceil((SCAN_X1 + reach) * FINE));
  const fj0 = Math.max(0, Math.floor((SCAN_Z0 - reach) * FINE)), fj1 = Math.min(NZ - 1, Math.ceil((SCAN_Z1 + reach) * FINE));
  const fw = Math.max(0, fi1 - fi0 + 1), fh = Math.max(0, fj1 - fj0 + 1);
  const is = (x: number, z: number): boolean => x >= ox0 && z >= oz0 && x < ox1 && z < oz1 && obstacle[col(x, z)] === 1;
  // Which squares of the scan box hold an obstacle column.
  const bw = Math.max(0, Math.ceil((SCAN_X1 - SCAN_X0) / BLOCK)), bh = Math.max(0, Math.ceil((SCAN_Z1 - SCAN_Z0) / BLOCK));
  const blocks = shore ? shore.blocks.slice() : new Uint8Array(bw * bh);
  // (Platform 33) What was worked out for the land alone holds wherever nothing stands on the water near by: `wet` rows
  // of columns have such a thing in them or beside them, `damp` squares in or beside them.
  const wet = new Uint8Array(shore ? SCAN_Z1 - SCAN_Z0 : 0), damp = new Uint8Array(shore ? bw * bh : 0);
  if (shore)
    for (const i of shore.over) {
      const x = i % SIZE_X, z = (i - x) / SIZE_X;
      if (x < SCAN_X0 - 1 || z < SCAN_Z0 - 1 || x > SCAN_X1 || z > SCAN_Z1) continue;
      for (let r = Math.max(SCAN_Z0, z - 1); r <= Math.min(SCAN_Z1 - 1, z + 1); r++) wet[r - SCAN_Z0] = 1;
      const bx = Math.floor((x - SCAN_X0) / BLOCK), bz = Math.floor((z - SCAN_Z0) / BLOCK);
      if (x >= SCAN_X0 && z >= SCAN_Z0 && x < SCAN_X1 && z < SCAN_Z1) blocks[bx + bz * bw] = 1;
      for (let r = Math.max(0, bz - 1); r <= Math.min(bh - 1, bz + 1); r++) for (let q = Math.max(0, bx - 1); q <= Math.min(bw - 1, bx + 1); q++) damp[q + r * bw] = 1;
    }
  else
    for (let z = SCAN_Z0; z < SCAN_Z1; z++) {
      const row = Math.floor((z - SCAN_Z0) / BLOCK) * bw;
      for (let x = SCAN_X0; x < SCAN_X1; x++) if (obstacle[col(x, z)] === 1) blocks[row + Math.floor((x - SCAN_X0) / BLOCK)] = 1;
    }
  // ... and which have one in themselves or a square beside them (no point reads further off: reach is under a square).
  const near = new Uint8Array(bw * bh);
  for (let bz = 0; bz < bh; bz++)
    for (let bx = 0; bx < bw; bx++)
      if (blocks[bx + bz * bw] === 1)
        for (let z = Math.max(0, bz - 1); z <= Math.min(bh - 1, bz + 1); z++) for (let x = Math.max(0, bx - 1); x <= Math.min(bw - 1, bx + 1); x++) near[x + z * bw] = 1;
  /** An obstacle column has sea beside it. */
  const edgeAt = (x: number, z: number): boolean => {
    for (let az = Math.max(0, z - 1); az <= Math.min(SIZE_Z - 1, z + 1); az++) for (let ax = Math.max(0, x - 1); ax <= Math.min(SIZE_X - 1, x + 1); ax++) if (!is(ax, az)) return true;
    return false;
  };
  const sx0 = SCAN_X0, sz0 = SCAN_Z0, sx1 = SCAN_X1, sz1 = SCAN_Z1;
  // A row of columns, once asked: from each grid point across it, how many half columns to its nearest edge column (NONE:
  // further than any point reads).
  const NONE = 255, own: (Uint8Array | undefined)[] = [];
  const rowOf = (z: number): Uint8Array => {
    const rows = shore && wet[z - sz0] === 0 ? shore.rows : own;
    const had = rows[z - sz0];
    if (had) return had;
    const row = new Uint8Array(fw).fill(NONE);
    for (let x = sx0; x < sx1; x++) if (obstacle[col(x, z)] === 1 && edgeAt(x, z)) for (let i = Math.max(fi0, x * FINE); i <= Math.min(fi1, (x + 1) * FINE); i++) row[i - fi0] = 0;
    for (let i = 1; i < fw; i++) if (row[i]! > row[i - 1]! + 1) row[i] = row[i - 1]! + 1;
    for (let i = fw - 2; i >= 0; i--) if (row[i]! > row[i + 1]! + 1) row[i] = row[i + 1]! + 1;
    rows[z - sz0] = row;
    return row;
  };
  const far = Math.fround(reach);
  // The points read, a square of columns at a time (those past the scan box's edge are not kept: few are read twice).
  const side = BLOCK * FINE, squares: (Float32Array | undefined)[] = [];
  const at = (a: number, b: number): number => {
    const px = (a + fi0) / FINE, pz = (b + fj0) / FINE;
    const cx = Math.min(sx1 - 1, Math.max(sx0, Math.floor(px))), cz = Math.min(sz1 - 1, Math.max(sz0, Math.floor(pz)));
    if (bw * bh === 0) return far;
    const bx = Math.floor((cx - sx0) / BLOCK), bz = Math.floor((cz - sz0) / BLOCK), square = bx + bz * bw;
    if (near[square] !== 1) return far;
    const kept = shore && damp[square] === 0 ? shore.squares : squares;
    const known = (kept[square] ??= new Float32Array(side * side).fill(-1));
    const u = a + fi0 - (sx0 + bx * BLOCK) * FINE, w = b + fj0 - (sz0 + bz * BLOCK) * FINE;
    const slot = u >= 0 && w >= 0 && u < side && w < side ? u + w * side : -1;
    if (slot >= 0 && known[slot]! >= 0) return known[slot]!;
    let v = far;
    // On an obstacle column's own square, edge or not: nothing sails here.
    for (let z = Math.max(sz0, Math.ceil(pz) - 1); z <= Math.min(sz1 - 1, Math.floor(pz)); z++) for (let x = Math.max(sx0, Math.ceil(px) - 1); x <= Math.min(sx1 - 1, Math.floor(px)); x++) if (obstacle[col(x, z)] === 1) v = 0;
    if (v > 0) {
      // The nearest edge column, by the square of its distance in half columns (whole numbers, so told apart exactly).
      let best = Infinity, ex = 0, ez = 0;
      for (let z = Math.max(sz0, Math.ceil(pz - reach) - 1); z <= Math.min(sz1 - 1, Math.floor(pz + reach)); z++) {
        const e = rowOf(z)[a]!;
        if (e === NONE) continue;
        const dz = FINE * (pz < z ? z - pz : pz > z + 1 ? pz - z - 1 : 0);
        const d = e * e + dz * dz;
        if (d < best) {
          best = d;
          ex = e;
          ez = dz;
        }
      }
      if (best < Infinity) {
        const d = Math.hypot(ex / FINE, ez / FINE);
        if (d < v) v = Math.fround(d);
      }
    }
    if (slot >= 0) known[slot] = v;
    return v;
  };
  return { i0: fi0, j0: fj0, w: fw, h: fh, reach, at };
}

/**
 * (Platform 33) What the lane reads of a map's land in a scan box, kept while the map is the same: on the big chart the
 * land is a million columns, and what stands on the water, all that an edit can change of the lane, a few hundred.
 */
interface Shore {
  readonly box: string;
  readonly cx: number;
  readonly cz: number;
  readonly land: number;
  /** The land in the lane's window (the scan box and the columns round it). */
  readonly window: Uint8Array;
  /** Its squares of BLOCK columns with land in them. */
  readonly blocks: Uint8Array;
  /** The field's rows and points of the land alone (lazyField), as they are asked for. */
  readonly rows: (Uint8Array | undefined)[];
  readonly squares: (Float32Array | undefined)[];
  /** The columns of this ask that hold a block and are not land of the box. */
  over: readonly number[];
}
const shores = new WeakMap<Terrain, Shore>();
function shoreOf(terrain: Terrain, keep: boolean): Shore {
  const box = `${SIZE_X},${SIZE_Z}|${SCAN_X0},${SCAN_Z0},${SCAN_X1},${SCAN_Z1}`;
  const had = keep ? shores.get(terrain) : undefined;
  if (had?.box === box) return had;
  const { height } = terrain;
  const bw = Math.max(0, Math.ceil((SCAN_X1 - SCAN_X0) / BLOCK)), blocks = new Uint8Array(bw * Math.max(0, Math.ceil((SCAN_Z1 - SCAN_Z0) / BLOCK)));
  let cx = 0, cz = 0, land = 0;
  for (let z = SCAN_Z0; z < SCAN_Z1; z++) {
    const row = Math.floor((z - SCAN_Z0) / BLOCK) * bw;
    for (let x = SCAN_X0; x < SCAN_X1; x++) {
      if (!(height[columnIndex(x, z)]! > 0)) continue;
      cx += x + 0.5;
      cz += z + 0.5;
      land++;
      blocks[row + Math.floor((x - SCAN_X0) / BLOCK)] = 1;
    }
  }
  const [wx0, wz0, wx1, wz1] = windowBox(), ww = Math.max(0, wx1 - wx0);
  const window = new Uint8Array(ww * Math.max(0, wz1 - wz0));
  for (let z = wz0; z < wz1; z++) for (let x = wx0; x < wx1; x++) if (height[columnIndex(x, z)]! > 0) window[x - wx0 + (z - wz0) * ww] = 1;
  const made: Shore = { box, cx, cz, land, window, blocks, rows: [], squares: [], over: [] };
  if (keep) shores.set(terrain, made);
  return made;
}
const inScanBox = (x: number, z: number): boolean => x >= SCAN_X0 && x < SCAN_X1 && z >= SCAN_Z0 && z < SCAN_Z1;
/** The scan box and the columns round it: whether an obstacle in the box is at the water's edge reads those. */
const windowBox = (): Box => [Math.max(0, SCAN_X0 - 1), Math.max(0, SCAN_Z0 - 1), Math.min(SIZE_X, SCAN_X1 + 1), Math.min(SIZE_Z, SCAN_Z1 + 1)];

/** How far every half-column grid point is from the nearest obstacle column (capped a little beyond what a lane needs). */
export function distanceFieldWhole(obstacle: Uint8Array, reach: number): Field {
  fine();
  // Every grid point an obstacle of the box can lower (the bounds below, for the box's first and last columns).
  const fi0 = Math.max(0, Math.floor((SCAN_X0 - reach) * FINE)), fi1 = Math.min(NX - 1, Math.ceil((SCAN_X1 + reach) * FINE));
  const fj0 = Math.max(0, Math.floor((SCAN_Z0 - reach) * FINE)), fj1 = Math.min(NZ - 1, Math.ceil((SCAN_Z1 + reach) * FINE));
  const fw = Math.max(0, fi1 - fi0 + 1), fh = Math.max(0, fj1 - fj0 + 1);
  const field = new Float32Array(fw * fh).fill(reach);
  const box = wholeField({ i0: fi0, j0: fj0, w: fw, h: fh, reach }, field);
  const is = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z && obstacle[columnIndex(x, z)] === 1;
  for (let z = SCAN_Z0; z < SCAN_Z1; z++) {
    for (let x = SCAN_X0; x < SCAN_X1; x++) {
      if (!is(x, z)) continue;
      // Only an obstacle with sea beside it can be the nearest one to a point at sea. A column whose
      // eight neighbours are all obstacles (or off the map on that side with obstacles round it) is not.
      let edge = false;
      for (let dz = -1; dz <= 1 && !edge; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ax = x + dx, az = z + dz;
          if (ax < 0 || az < 0 || ax >= SIZE_X || az >= SIZE_Z) continue;
          if (!is(ax, az)) {
            edge = true;
            break;
          }
        }
      }
      if (!edge) {
        // Inside the land: nothing sails here; mark its own samples and move on.
        for (let j = z * FINE; j <= (z + 1) * FINE; j++) for (let i = x * FINE; i <= (x + 1) * FINE; i++) field[i - fi0 + (j - fj0) * fw] = 0;
        continue;
      }
      const i0 = Math.max(0, Math.floor((x - reach) * FINE)), i1 = Math.min(fi0 + fw - 1, Math.ceil((x + 1 + reach) * FINE));
      const j0 = Math.max(0, Math.floor((z - reach) * FINE)), j1 = Math.min(fj0 + fh - 1, Math.ceil((z + 1 + reach) * FINE));
      for (let j = j0; j <= j1; j++) {
        const pz = j / FINE;
        const ez = pz < z ? z - pz : pz > z + 1 ? pz - z - 1 : 0;
        for (let i = i0; i <= i1; i++) {
          const px = i / FINE;
          const ex = px < x ? x - px : px > x + 1 ? px - x - 1 : 0;
          const d = Math.hypot(ex, ez);
          const at = i - fi0 + (j - fj0) * fw;
          if (d < field[at]!) field[at] = d;
        }
      }
    }
  }
  return box;
}

function sample(field: Field, x: number, z: number): number {
  fine();
  const fx = Math.min(NX - 1.001, Math.max(0, x * FINE)), fz = Math.min(NZ - 1.001, Math.max(0, z * FINE));
  const i = Math.floor(fx), j = Math.floor(fz);
  const tx = fx - i, tz = fz - j;
  const a = fieldAt(field, i, j), b = fieldAt(field, i + 1, j), c = fieldAt(field, i, j + 1), d = fieldAt(field, i + 1, j + 1);
  return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
}

const NO_LANE: SeaLane = {
  kind: 'none',
  points: [],
  length: 0,
  width: 0,
  at: () => ({ x: SIZE_X / 2, z: SIZE_Z / 2, dx: 1, dz: 0 }),
  nearest: () => 0,
};

function laneFrom(kind: 'loop' | 'shuttle', points: [number, number][], width: number, reverse: boolean): SeaLane {
  if (reverse) points.reverse();
  const n = points.length;
  const cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const p = points[i]!, q = points[(i + 1) % n]!;
    cum[i + 1] = cum[i]! + Math.hypot(q[0] - p[0], q[1] - p[1]);
  }
  const length = cum[n]!;
  const where = (s: number): [number, number] => {
    let d = s % length;
    if (d < 0) d += length;
    // Segments are of similar length: start the search near the answer.
    let i = Math.min(n - 1, Math.floor((d / length) * n));
    while (i > 0 && cum[i]! > d) i--;
    while (i < n - 1 && cum[i + 1]! <= d) i++;
    const p = points[i]!, q = points[(i + 1) % n]!;
    const seg = cum[i + 1]! - cum[i]!;
    const t = seg > 0 ? (d - cum[i]!) / seg : 0;
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  };
  /** The heading is taken across a stretch of the lane, so it swings round a corner instead of snapping. */
  const look = Math.min(0.6, length / 8);
  return {
    kind,
    points,
    length,
    width,
    at(s) {
      const [x, z] = where(s);
      const a = where(s - look), b = where(s + look);
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz) || 1;
      return { x, z, dx: dx / len, dz: dz / len };
    },
    nearest(x, z) {
      let best = 0, bestD = Infinity;
      for (let i = 0; i < n; i++) {
        const p = points[i]!, q = points[(i + 1) % n]!;
        const ex = q[0] - p[0], ez = q[1] - p[1];
        const l2 = ex * ex + ez * ez;
        const t = l2 > 0 ? Math.min(1, Math.max(0, ((x - p[0]) * ex + (z - p[1]) * ez) / l2)) : 0;
        const d = Math.hypot(p[0] + ex * t - x, p[1] + ez * t - z);
        if (d < bestD) {
          bestD = d;
          best = cum[i]! + (cum[i + 1]! - cum[i]!) * t;
        }
      }
      return best;
    },
  };
}

/**
 * The lane for a terrain and the blocks standing on it. Pure.
 */
export function computeLane(terrain: Terrain, kinds: ReadonlyMap<CellKey, Kind>, keep = true): SeaLane {
  const steps = laneSteps(terrain, kinds, keep);
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}

/** (Platform 33) `computeLane` a millisecond or so at a time: on the big chart it is 12 ms and more, in the frame after a house by the water. */
export function* laneSteps(terrain: Terrain, kinds: ReadonlyMap<CellKey, Kind>, keep = true): Generator<void, SeaLane> {
  const shore = shoreOf(terrain, keep);
  let { cx, cz } = shore;
  if (shore.land === 0) {
    cx = (SCAN_X0 + SCAN_X1) / 2;
    cz = (SCAN_Z0 + SCAN_Z1) / 2;
  } else {
    cx /= shore.land;
    cz /= shore.land;
  }
  // Which way round the boats go is the island's own: half of all islands are sailed each way.
  const reverse = (terrain.seed & 1) === 1;
  // (Perf, Lights: the lane is a function of the obstacles and these; a house placed ashore changes none of
  // them, and the district it stands in is dressed again on every edit. The last few lanes are kept.)
  // (Platform 19b) Of the obstacles, the lane reads those in the scan box and the columns round it (whether one in the
  // box is at the water's edge): the key is that window, not the whole map's million columns, and a lane is kept for
  // each of the big chart's districts (each asks in a box of its own).
  const [wx0, wz0, wx1, wz1] = windowBox(), ww = Math.max(0, wx1 - wx0);
  const window = shore.window.slice(), over: number[] = [];
  eachColumn(kinds, (i) => {
    const x = i % SIZE_X, z = (i - x) / SIZE_X;
    const inside = x >= wx0 && x < wx1 && z >= wz0 && z < wz1, at = x - wx0 + (z - wz0) * ww;
    if (!inScanBox(x, z) || shore.window[at] !== 1) over.push(i);
    if (inside) window[at] = 1;
  });
  yield;
  const salt = `${reverse}|${cx}|${cz}|${SIZE_X},${SIZE_Z}|${SCAN_X0},${SCAN_Z0},${SCAN_X1},${SCAN_Z1}|${BOATS.laneClear}|${BOATS.laneEdge}|${BOATS.laneMin}`;
  const hash = maskHash(window);
  const hit = keep ? lanes.findIndex((l) => l.hash === hash && l.salt === salt && sameBytes(l.obstacle, window)) : -1;
  if (hit >= 0) {
    laneWays.kept++;
    const [l] = lanes.splice(hit, 1);
    lanes.unshift(l!);
    return l!.lane;
  }
  yield;
  // (Platform 35: the land of the scan box and what stands on the water, in the window alone, all the lane reads. Every
  // district kept a table of the whole map for it, 1 MB each on the big chart.)
  const obstacle = shore.window.slice();
  for (let z = wz0; z < wz1; z++) for (let x = wx0; x < wx1; x++) if (!inScanBox(x, z)) obstacle[x - wx0 + (z - wz0) * ww] = 0;
  for (const i of over) {
    const x = i % SIZE_X, z = (i - x) / SIZE_X;
    if (x >= wx0 && x < wx1 && z >= wz0 && z < wz1) obstacle[x - wx0 + (z - wz0) * ww] = 1;
  }
  shore.over = over;
  const lane = yield* laneOf(obstacle, cx, cz, reverse, shore);
  if (!keep) return lane;
  lanes.unshift({ hash, salt, obstacle: window, lane });
  if (lanes.length > LANES_KEPT) lanes.pop();
  return lane;
}

/** Lanes worked out lately, newest first (read only); `obstacle` is the window of them the lane reads. */
const lanes: { hash: number; salt: string; obstacle: Uint8Array; lane: SeaLane }[] = [];
const LANES_KEPT = 64;

/** (Platform 19b) Lanes kept (sea-lanes-kept.test.ts). */
export const laneWays = { kept: 0 };

function* laneOf(obstacle: Uint8Array, cx: number, cz: number, reverse: boolean, shore: Shore): Generator<void, SeaLane> {
  const need = BOATS.laneClear + MARGIN;
  const field = lazyField(obstacle, need + 1, shore, windowBox());
  yield;
  const edge = BOATS.laneEdge;
  // (Platform 33: outside the field's box it reads `reach`, which is clear: most of a ray in from the big chart's edge.)
  const bx0 = (field.i0 - 1) / FINE, bz0 = (field.j0 - 1) / FINE, bx1 = (field.i0 + field.w) / FINE, bz1 = (field.j0 + field.h) / FINE;
  const ex1 = SIZE_X - edge, ez1 = SIZE_Z - edge;
  const clearAt = (x: number, z: number): boolean =>
    x >= edge && z >= edge && x <= ex1 && z <= ez1 && (x < bx0 || z < bz0 || x > bx1 || z > bz1 || sample(field, x, z) >= need);

  // ── each bearing: the clear stretch [lo, hi] of its ray, measured from the middle ──
  const cos: number[] = [], sin: number[] = [], lo: number[] = [], hi: number[] = [];
  for (let k = 0; k < BEARINGS; k++) {
    const a = (k / BEARINGS) * Math.PI * 2;
    const ux = Math.cos(a), uz = Math.sin(a);
    cos.push(ux);
    sin.push(uz);
    // Where the ray leaves the map (less the edge margin).
    const tx = ux > 1e-9 ? (SIZE_X - edge - cx) / ux : ux < -1e-9 ? (edge - cx) / ux : Infinity;
    const tz = uz > 1e-9 ? (SIZE_Z - edge - cz) / uz : uz < -1e-9 ? (edge - cz) / uz : Infinity;
    const out = Math.min(tx, tz) - 1e-6;
    if (!(out > 0) || !clearAt(cx + ux * out, cz + uz * out)) {
      lo.push(1);
      hi.push(0);
      continue;
    }
    let r = out;
    while (r - 0.2 > 0 && clearAt(cx + ux * (r - 0.2), cz + uz * (r - 0.2))) r -= 0.2;
    lo.push(r);
    hi.push(out);
    if (k % 8 === 7) yield;
  }
  const open = (k: number): boolean => lo[k]! <= hi[k]!;

  /** A radius for each bearing in `ks` (consecutive bearings), smoothed along the run and kept inside each stretch. */
  const radii = (ks: number[], wrap: boolean): number[] => {
    const r = ks.map((k) => {
      const band = hi[k]! - lo[k]!;
      // A little off the inner limit; out at sea if the island is tiny or there is none.
      return Math.min(hi[k]!, Math.max(lo[k]! + Math.min(1.1, band * 0.5), Math.min(10, hi[k]! * 0.6)));
    });
    const m = r.length;
    for (let pass = 0; pass < 40; pass++) {
      for (let i = 0; i < m; i++) {
        const a = wrap ? r[(i + m - 1) % m]! : r[Math.max(0, i - 1)]!, c = wrap ? r[(i + 1) % m]! : r[Math.min(m - 1, i + 1)]!;
        const k = ks[i]!;
        r[i] = Math.min(hi[k]!, Math.max(lo[k]!, 0.25 * a + 0.5 * r[i]! + 0.25 * c));
      }
    }
    return r;
  };
  /** True if the whole closed line is clear, checked every quarter column. */
  const sound = (pts: [number, number][]): boolean => {
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]!, q = pts[(i + 1) % pts.length]!;
      const steps = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.25));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
        if (x < edge - 1e-6 || z < edge - 1e-6 || x > SIZE_X - edge + 1e-6 || z > SIZE_Z - edge + 1e-6) return false;
        if (sample(field, x, z) < BOATS.laneClear + MARGIN * 0.5) return false;
      }
    }
    return true;
  };

  const all = Array.from({ length: BEARINGS }, (_, k) => k);
  if (all.every(open)) {
    const r = radii(all, true);
    const pts = all.map((k): [number, number] => [cx + cos[k]! * r[k]!, cz + sin[k]! * r[k]!]);
    if (sound(pts)) return laneFrom('loop', pts, Infinity, reverse);
    // A chord cut a corner somewhere: close the bearings beside it and fall through to a shuttle.
    for (let k = 0; k < BEARINGS; k++) {
      const p = pts[k]!, q = pts[(k + 1) % BEARINGS]!;
      if (!sound([p, q])) {
        hi[k] = 0;
        hi[(k + 1) % BEARINGS] = 0;
      }
    }
  }

  // ── a shuttle: the longest run of open bearings, sailed out along its outer side and back along its inner ──
  let bestStart = -1, bestLen = 0;
  for (let k = 0; k < BEARINGS; k++) {
    if (!open(k) || open((k + BEARINGS - 1) % BEARINGS)) continue;
    let len = 0;
    while (len < BEARINGS && open((k + len) % BEARINGS)) len++;
    if (len > bestLen) {
      bestLen = len;
      bestStart = k;
    }
  }
  if (bestLen < 5) return NO_LANE;
  const run = Array.from({ length: bestLen }, (_, i) => (bestStart + i) % BEARINGS);
  const mid = radii(run, false);
  // Half the gap between the two sides: as wide as the clear stretch allows, and no wider than a boat needs.
  const half = run.map((k, i) => Math.max(0, Math.min(0.7, hi[k]! - mid[i]!, mid[i]! - lo[k]!)));
  for (let pass = 0; pass < 20; pass++) {
    for (let i = 0; i < half.length; i++) half[i] = Math.min(half[i]!, 0.5 * (half[Math.max(0, i - 1)]! + half[Math.min(half.length - 1, i + 1)]!) + 0.02);
  }
  // The two ends are where the boat turns round: the sides start one bearing in, and meet at the end's middle.
  const pts: [number, number][] = [];
  const at = (i: number, r: number): [number, number] => [cx + cos[run[i]!]! * r, cz + sin[run[i]!]! * r];
  pts.push(at(0, mid[0]!));
  for (let i = 1; i < bestLen - 1; i++) pts.push(at(i, mid[i]! + half[i]!));
  pts.push(at(bestLen - 1, mid[bestLen - 1]!));
  for (let i = bestLen - 2; i >= 1; i--) pts.push(at(i, mid[i]! - half[i]!));
  let reach = 0;
  for (let i = 0; i + 1 < bestLen; i++) reach += Math.hypot(at(i + 1, mid[i + 1]!)[0] - at(i, mid[i]!)[0], at(i + 1, mid[i + 1]!)[1] - at(i, mid[i]!)[1]);
  if (reach < BOATS.laneMin || !sound(pts)) return NO_LANE;
  let width = Infinity;
  for (let i = 1; i < bestLen - 1; i++) width = Math.min(width, half[i]! * 2);
  return laneFrom('shuttle', pts, width, reverse);
}

/** How far (x, z) is from the nearest obstacle column: land, or any column with a block in it. Exact; for tests. */
export function obstacleDistance(terrain: Terrain, kinds: ReadonlyMap<CellKey, Kind>, x: number, z: number): number {
  const blocked = new Set<number>();
  for (const cell of kinds.keys()) blocked.add(columnIndex(keyX(cell), keyZ(cell)));
  let best = Infinity;
  for (let cz = SCAN_Z0; cz < SCAN_Z1; cz++) {
    for (let cx = SCAN_X0; cx < SCAN_X1; cx++) {
      if (terrain.height[columnIndex(cx, cz)] === 0 && !blocked.has(columnIndex(cx, cz))) continue;
      const ex = x < cx ? cx - x : x > cx + 1 ? x - cx - 1 : 0;
      const ez = z < cz ? cz - z : z > cz + 1 ? z - cz - 1 : 0;
      best = Math.min(best, Math.hypot(ex, ez));
    }
  }
  return best;
}

export const seaLane = defineFact<SeaLane>('seaLane', (f) => computeLane(f.terrain, f.kinds));
