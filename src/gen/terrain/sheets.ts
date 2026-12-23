// (Platform 33) The flat of the land and the sea laid in as few triangles as it takes. Owner: Platform. The Empire's big
// chart only (./terrain.gen.ts `terrainRows` given `Sheets`; render/index.ts says where): the Free game's land is drawn
// as it was, triangle for triangle.
//
// Every column of open water was a fan of sixteen triangles, near a shore a grid of thirty-two, every column of lawn eight:
// a quarter of all the card drew in a full harbour was level sea in pieces of a twentieth of a column, and an empty chunk of
// sea took 320 KB. What tells one piece of the sheet from the next is only the distance from the shore (or from sand) each
// corner carries. Where that is one plane over a rectangle, the rectangle is two triangles:
//
//   the sea    on quarters of a column. Past SHORE_REACH nothing in the water's drawing reads the distance (its last mark
//              is cut at 3: shaders/surface.ts), so it is all open water there; nearer, a stretch along a straight coast
//              is a plane, and round a corner of the land the quarters stay as they were
//   the lawn   on half columns: the quarters with ground on every side, clear of sand, rock and any outline
//
// Rectangles of different sizes meet with corners in the middle of each other's sides, where rounding can leave a pinhole.
// So each is laid a hair over its neighbours: the same plane, the same colour, the same distance carried on.

import { SEA_Y, SIZE_X, SIZE_Z, CELL_H } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { terraceGrass } from '@/style/terrain';
import { PALETTE } from '@/style/palette';
import { PATTERN, type MeshBuilder } from '../mesh';

/** Nothing in the water's drawing reads a distance from the shore past this (columns). */
export const SHORE_REACH = 3;
/** Pieces of the sea a column's side is cut into. */
const FINE = 4;
/** How far a distance may lie off a rectangle's plane (columns): a fifth of a pixel at the builder's usual zoom. */
const FLAT = 0.005;
/** How far a rectangle is laid over its neighbours (columns). The sea runs on under the land; the lawn has lawn on every side. */
const OVER_SEA = 1 / 64, OVER_LAWN = 1 / 128;

const NONE = 0, OPEN = 1, SHORE = 2;

/** The level sheets of a box of columns: told what lies where, then laid (`lay`). */
export class Sheets {
  private readonly wide: number;
  private readonly deep: number;
  /** Quarters of columns of sea: none, open water, or near a shore with the distance at its corners (four a quarter). */
  private readonly sea: Uint8Array;
  private readonly shore: Float64Array;
  /** Half columns of lawn, by level. */
  private readonly lawns = new Map<number, Uint8Array>();

  constructor(
    private readonly x0: number,
    private readonly z0: number,
    x1: number,
    z1: number,
    /** The open water as FAR has it: the distance it carries. */
    private readonly far: number,
    /** The sea stays cut in quarters (a storm will lift it: shaders/storm.ts). */
    readonly cutSea = false,
  ) {
    this.wide = x1 - x0 + 1;
    this.deep = z1 - z0 + 1;
    const n = this.wide * this.deep * FINE * FINE;
    this.sea = new Uint8Array(cutSea ? 0 : n);
    this.shore = new Float64Array(cutSea ? 0 : n * 4);
  }

  /** A quarter column of lawn at a level: the half column (i, j) of the map (two a column). */
  lawn(level: number, i: number, j: number): void {
    let at = this.lawns.get(level);
    if (!at) this.lawns.set(level, (at = new Uint8Array(this.wide * this.deep * 4)));
    at[i - this.x0 * 2 + (j - this.z0 * 2) * this.wide * 2] = 1;
  }

  /** A column of the sea: `dist` its distances from the shore at (FINE + 1)² corners, row by row; null for open water. */
  water(x: number, z: number, dist: ArrayLike<number> | null): void {
    const W = this.wide * FINE, n = FINE + 1;
    for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) {
      const c = (x - this.x0) * FINE + i + ((z - this.z0) * FINE + j) * W;
      if (!dist) {
        this.sea[c] = OPEN;
        continue;
      }
      let open = true;
      for (let k = 0; k < 4; k++) {
        const d = dist[(j + (k >> 1)) * n + i + (k & 1)]!, out = d >= SHORE_REACH;
        this.shore[c * 4 + k] = out ? this.far : d;
        open &&= out;
      }
      this.sea[c] = open ? OPEN : SHORE;
    }
  }

  /** Draws them. */
  lay(b: MeshBuilder): void {
    if (!this.cutSea) {
      b.setColor(PALETTE.sea).setPattern(PATTERN.water).setInk('sea');
      this.laySea(b);
    }
    for (const [level, at] of this.lawns) {
      b.setColor(terraceGrass(level)).setPattern(PATTERN.grass).setInk(`ground${level}`);
      rects(at, this.wide * 2, this.deep * 2, (i0, j0, i1, j1) => {
        rect(b, level * CELL_H, this.x0 + i0 / 2 - OVER_LAWN, this.z0 + j0 / 2 - OVER_LAWN, this.x0 + i1 / 2 + OVER_LAWN, this.z0 + j1 / 2 + OVER_LAWN, 1, 1, 1, 1);
      });
    }
  }

  private laySea(b: MeshBuilder): void {
    const W = this.wide * FINE, H = this.deep * FINE, { sea, shore, x0, z0 } = this;
    const over = (i0: number, j0: number, i1: number, j1: number): [number, number, number, number] => [
      Math.max(0, x0 + i0 / FINE - OVER_SEA),
      Math.max(0, z0 + j0 / FINE - OVER_SEA),
      Math.min(SIZE_X, x0 + i1 / FINE + OVER_SEA),
      Math.min(SIZE_Z, z0 + j1 / FINE + OVER_SEA),
    ];
    rects(sea, W, H, (i0, j0, i1, j1) => {
      const f = this.far, [ax, az, bx, bz] = over(i0, j0, i1, j1);
      rect(b, SEA_Y, ax, az, bx, bz, f, f, f, f);
    }, OPEN);
    // Near a shore: the plane through a quarter's corners, carried on as far as the next ones lie in it.
    for (let j0 = 0; j0 < H; j0++) for (let i0 = 0; i0 < W; i0++) {
      const c = i0 + j0 * W;
      if (sea[c] !== SHORE) continue;
      const v = shore[c * 4]!, gx = shore[c * 4 + 1]! - v, gz = shore[c * 4 + 2]! - v;
      const flat = (i: number, j: number): boolean => {
        const at = i + j * W;
        if (sea[at] !== SHORE) return false;
        for (let k = 0; k < 4; k++) if (Math.abs(v + gx * (i - i0 + (k & 1)) + gz * (j - j0 + (k >> 1)) - shore[at * 4 + k]!) > FLAT) return false;
        return true;
      };
      let i1 = i0 + 1, j1 = j0 + 1;
      if (flat(i0, j0)) {
        while (i1 < W && flat(i1, j0)) i1++;
        for (let row = true; row && j1 < H; ) {
          for (let i = i0; i < i1 && row; i++) row = flat(i, j1);
          if (row) j1++;
        }
      }
      for (let j = j0; j < j1; j++) sea.fill(NONE, i0 + j * W, i1 + j * W);
      const nw = shore[c * 4]!, ne = shore[(i1 - 1 + j0 * W) * 4 + 1]!, sw = shore[(i0 + (j1 - 1) * W) * 4 + 2]!, se = shore[(i1 - 1 + (j1 - 1) * W) * 4 + 3]!;
      if (i1 - i0 === 1 && j1 - j0 === 1) {
        // (Alone, with the corners its neighbours alone have too, and theirs laid over it.)
        rect(b, SEA_Y, x0 + i0 / FINE, z0 + j0 / FINE, x0 + i1 / FINE, z0 + j1 / FINE, nw, ne, sw, se);
        continue;
      }
      const [ax, az, bx, bz] = over(i0, j0, i1, j1);
      const at = (x: number, z: number, d: number, i: number, j: number): number => Math.max(0, d + gx * ((x - x0) * FINE - i) + gz * ((z - z0) * FINE - j));
      rect(b, SEA_Y, ax, az, bx, bz, at(ax, az, nw, i0, j0), at(bx, az, ne, i1, j0), at(ax, bz, sw, i0, j1), at(bx, bz, se, i1, j1));
    }
  }
}

/** The cells of a table that hold `what`, as rectangles [i0, i1) × [j0, j1), each cell in one (and cleared). */
export function rects(at: Uint8Array, wide: number, deep: number, take: (i0: number, j0: number, i1: number, j1: number) => void, what = 1): void {
  for (let j0 = 0; j0 < deep; j0++) for (let i0 = 0; i0 < wide; i0++) {
    if (at[i0 + j0 * wide] !== what) continue;
    let i1 = i0 + 1, j1 = j0 + 1;
    while (i1 < wide && at[i1 + j0 * wide] === what) i1++;
    for (let row = true; row && j1 < deep; ) {
      for (let i = i0; i < i1 && row; i++) row = at[i + j1 * wide] === what;
      if (row) j1++;
    }
    for (let j = j0; j < j1; j++) at.fill(0, i0 + j * wide, i1 + j * wide);
    take(i0, j0, i1, j1);
  }
}

/** A level rectangle facing up, the distances at its north-west, north-east, south-west and south-east corners. */
function rect(b: MeshBuilder, y: number, ax: number, az: number, bx: number, bz: number, nw: number, ne: number, sw: number, se: number): void {
  const a: Vec3 = [ax, y, az], c: Vec3 = [bx, y, az], d: Vec3 = [bx, y, bz], e: Vec3 = [ax, y, bz];
  // (Cut from the north-west to the south-east, and wound, as the quarters of the sea always were.)
  b.tri(a, d, c, { edge: [nw, se, ne] });
  b.tri(a, e, d, { edge: [nw, sw, se] });
}
