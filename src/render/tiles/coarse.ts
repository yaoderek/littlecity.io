// (Tiles 1) A coarse tile: the land, the pieces and the sea of a square of the chart on a grid of `step` columns
// (docs/performance/05-quadtree-tiles.md §4.1, level 2 and the root). Each cell of step × step columns is one
// column: its top is the highest land in it, its ground the one most of that highest land has, and any piece
// standing in it is one box up to the highest piece's top, in that piece's colour and ink. The tops are joined into
// rectangles and the cliffs into runs, as the far land does (../stream.ts farTerrain). The sea is one sheet, and
// the world's edge is drawn as it is.
//
// The error it measures is geometric: taking the highest of a cell moves any surface at most the cell's diagonal less
// one column sideways and never down, so a cell that is not all one is (step − 1)·√2 columns off; a tile whose
// cells are each all one is exact (0).

import { CELL_H, columnIndex, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z, type Chunk } from '@/core/grid';
import { isFloorKind } from '@/core/kinds';
import { MAT, type Terrain } from '@/core/world';
import { EDGE_FAR, MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { emitSlab } from '@/gen/terrain/terrain.gen';
import type { Structure } from '@/resolve/plan';
import { PALETTE, rampColor, RAMPS } from '@/style/palette';
import { terraceGrass } from '@/style/terrain';
import { farRoof, silhouetteInto } from '../stream';

/** How far below the sea the land's blocks reach (as ../stream.ts). */
const FOOT = SEA_Y - 0.3;
/** The silhouettes' ink ids (../stream.ts silhouetteOf builds with `ink: 'far'`). */
const FAR_INK = new MeshBuilder({ ink: 'far' });
/** (Tiles 5) The coarse tiles' builder, reset for each (MeshBuilder.reset: its arrays grow once). */
const COARSE_BUILDER = new MeshBuilder({ ink: 'terrain' });

/**
 * (Platform 38) Squares of columns [x0, x1) × [z0, z1) whose pieces a coarse tile draws in their own shape: the wonders', which are
 * seen from far off. (A box a cell from the ground up made each a solid block till its fine tiles were in.)
 */
export type Whole = readonly (readonly [number, number, number, number])[];
const isWhole = (s: Structure, whole: Whole): boolean => {
  const c = s.cells[0];
  if (c === undefined) return false;
  const x = keyX(c), z = keyZ(c);
  return whole.some((b) => x >= b[0] && z >= b[1] && x < b[2] && z < b[3]);
};

export interface CoarseTile {
  mesh: MeshData;
  /** The geometric error measured (columns). */
  error: number;
}

/**
 * The coarse mesh of the square [x0, x0 + side) × [z0, z0 + side) (clipped to the chart) on a grid of `step`
 * columns. `structures`: those standing in the square (others are ignored).
 */
export function coarseTile(x0: number, z0: number, side: number, step: number, terrain: Terrain, structures: readonly Structure[], whole: Whole = []): CoarseTile {
  // Inks as the far drawing's: the land and the sea in the terrain's, the pieces in the silhouettes' (ids are hashes).
  const b = COARSE_BUILDER.reset();
  const xEnd = Math.min(SIZE_X, x0 + side), zEnd = Math.min(SIZE_Z, z0 + side);
  const W = Math.ceil((xEnd - x0) / step), D = Math.ceil((zEnd - z0) / step);
  let rough = false;
  // A cell's land: level × 4 + ground (1 sand, 2 rock, 3 grass), 0 for none. Global cells, so a neighbour outside
  // the square is worked out the same way (its cliff faces match).
  const cellLand = (gx: number, gz: number, measure: boolean): number => {
    const cx0 = gx * step, cz0 = gz * step;
    if (cx0 < 0 || cz0 < 0 || cx0 >= SIZE_X || cz0 >= SIZE_Z) return 0;
    const cx1 = Math.min(SIZE_X, cx0 + step), cz1 = Math.min(SIZE_Z, cz0 + step);
    let top = 0, sand = 0, rock = 0, grass = 0, first = -1, mixed = false;
    for (let z = cz0; z < cz1; z++) {
      for (let x = cx0; x < cx1; x++) {
        const i = columnIndex(x, z);
        const h = terrain.height[i]!;
        const m = terrain.material[i]!;
        const g = h <= 0 ? 0 : m === MAT.sand ? 1 : m === MAT.rock ? 2 : 3;
        const code = h * 4 + g;
        if (first < 0) first = code;
        else if (code !== first) mixed = true;
        if (h > top) {
          top = h;
          sand = rock = grass = 0;
        }
        if (h === top && h > 0) {
          if (g === 1) sand++;
          else if (g === 2) rock++;
          else grass++;
        }
      }
    }
    if (measure && mixed) rough = true;
    if (top <= 0) return 0;
    const g = grass >= sand && grass >= rock ? 3 : rock >= sand ? 2 : 1;
    return top * 4 + g;
  };
  const gx0 = Math.floor(x0 / step), gz0 = Math.floor(z0 / step);
  const tops = new Int32Array(W * D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) tops[x + z * W] = cellLand(gx0 + x, gz0 + z, true);
  const levelAt = (x: number, z: number): number => {
    if (x >= 0 && z >= 0 && x < W && z < D) return tops[x + z * W]! >> 2;
    return cellLand(gx0 + x, gz0 + z, false) >> 2;
  };
  const look = (k: number): void => {
    const level = k >> 2, g = k & 3;
    if (g === 1) b.setColor(PALETTE.sand).setPattern(PATTERN.sand);
    else if (g === 2) b.setColor(PALETTE.rock).setPattern(PATTERN.rock);
    else b.setColor(terraceGrass(level)).setPattern(PATTERN.grass);
    b.setEdge(EDGE_FAR).setInk(`ground${level}`);
  };
  const X = (x: number): number => Math.min(xEnd, x0 + x * step);
  const Z = (z: number): number => Math.min(zEnd, z0 + z * step);
  // The tops: rectangles of one level and ground.
  const done = new Uint8Array(W * D);
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      const k = tops[x + z * W]!;
      if (k === 0 || done[x + z * W]) continue;
      let x1 = x;
      while (x1 + 1 < W && tops[x1 + 1 + z * W] === k && !done[x1 + 1 + z * W]) x1++;
      let z1 = z;
      for (;;) {
        if (z1 + 1 >= D) break;
        let all = true;
        for (let i = x; i <= x1 && all; i++) all = tops[i + (z1 + 1) * W] === k && !done[i + (z1 + 1) * W];
        if (!all) break;
        z1++;
      }
      for (let j = z; j <= z1; j++) done.fill(1, x + j * W, x1 + 1 + j * W);
      look(k);
      b.box([X(x), FOOT, Z(z)], [X(x1 + 1), (k >> 2) * CELL_H, Z(z1 + 1)], { only: ['top'] });
    }
  }
  // The sides, joined along each cliff while the level and the ground (rock or earth) stay the same.
  const side_ = (x: number, z: number, nx: number, nz: number): number => {
    const k = tops[x + z * W]!;
    if (k === 0) return 0;
    const level = k >> 2;
    return levelAt(x + nx, z + nz) < level ? level * 2 + ((k & 3) === 2 ? 1 : 0) : 0;
  };
  const wall = (k: number, min: [number, number, number], max: [number, number, number], face: 'n' | 's' | 'e' | 'w'): void => {
    const level = k >> 1, rock = (k & 1) === 1;
    b.setColor(rock ? PALETTE.rock : PALETTE.dirt).setPattern(rock ? PATTERN.rock : PATTERN.earth);
    b.setEdge(EDGE_FAR).setInk(`ground${level}`);
    b.box(min, max, { only: [face] });
  };
  for (const [face, nz] of [['n', -1], ['s', 1]] as const) {
    for (let z = 0; z < D; z++) {
      for (let x = 0; x < W; ) {
        const k = side_(x, z, 0, nz);
        if (k === 0) {
          x++;
          continue;
        }
        let x1 = x;
        while (x1 + 1 < W && side_(x1 + 1, z, 0, nz) === k) x1++;
        wall(k, [X(x), FOOT, Z(z)], [X(x1 + 1), (k >> 1) * CELL_H, Z(z + 1)], face);
        x = x1 + 1;
      }
    }
  }
  for (const [face, nx] of [['e', 1], ['w', -1]] as const) {
    for (let x = 0; x < W; x++) {
      for (let z = 0; z < D; ) {
        const k = side_(x, z, nx, 0);
        if (k === 0) {
          z++;
          continue;
        }
        let z1 = z;
        while (z1 + 1 < D && side_(x, z1 + 1, nx, 0) === k) z1++;
        wall(k, [X(x), FOOT, Z(z)], [X(x + 1), (k >> 1) * CELL_H, Z(z1 + 1)], face);
        z = z1 + 1;
      }
    }
  }
  // The pieces: each cell's highest piece as one box from the land up, joined along x while the same.
  if (pieceBoxes(b, x0, z0, xEnd, zEnd, step, terrain, structures, whole, (i) => Math.max(0, tops[i]! >> 2) * CELL_H)) rough = true;
  // The sea: one sheet, a hair over the square (as the far land's), and the world's edge where it is.
  const o = 0.02;
  b.setColor(PALETTE.sea).setPattern(PATTERN.water).setEdge(4).setInk('sea');
  b.box([x0 - o, SEA_Y, z0 - o], [xEnd + o, SEA_Y, zEnd + o], { only: ['top'] });
  const square: Chunk = { cx: Math.floor(x0 / 16), cz: Math.floor(z0 / 16), x0, z0, x1: xEnd - 1, z1: zEnd - 1 };
  emitSlab(b, square);
  return { mesh: b.build(), error: rough ? (step - 1) * Math.SQRT2 : 0 };
}

/**
 * (Tiles 3) The pieces standing in the square [x0, xEnd) × [z0, zEnd) on a grid of `step` columns: each cell's highest
 * piece as one box from `base(cell)` (the land under it) up to its top, in that piece's colour and ink, joined along x
 * while the same. Floors are left out. Those in `whole` are drawn as their silhouettes (../stream.ts). Returns whether any piece was given (the grid then counts as rough).
 */
export function pieceBoxes(b: MeshBuilder, x0: number, z0: number, xEnd: number, zEnd: number, step: number, terrain: Terrain, structures: readonly Structure[], whole: Whole, base: (cell: number) => number): boolean {
  const own = whole.length > 0 ? structures.filter((s) => isWhole(s, whole)) : [];
  const W = Math.ceil((xEnd - x0) / step), D = Math.ceil((zEnd - z0) / step);
  const X = (x: number): number => Math.min(xEnd, x0 + x * step);
  const Z = (z: number): number => Math.min(zEnd, z0 + z * step);
  const sTop = new Float32Array(W * D);
  const sOf = new Int32Array(W * D).fill(-1);
  structures.forEach((s, n) => {
    if (isFloorKind(s.kind) || (own.length > 0 && isWhole(s, whole))) return;
    for (const c of s.cells) {
      const x = keyX(c), z = keyZ(c);
      if (x < x0 || z < z0 || x >= xEnd || z >= zEnd) continue;
      const i = Math.floor((x - x0) / step) + Math.floor((z - z0) / step) * W;
      const y = (keyY(c) + 1) * CELL_H;
      if (y > sTop[i]!) {
        sTop[i] = y;
        sOf[i] = n;
      }
    }
  });
  const looks = new Map<number, [string, number, string]>();
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; ) {
      const i = x + z * W, n = sOf[i]!;
      const lo = base(i);
      if (n < 0 || sTop[i]! <= lo) {
        x++;
        continue;
      }
      let x1 = x;
      while (x1 + 1 < W) {
        const j = x1 + 1 + z * W;
        if (sOf[j] !== n || sTop[j] !== sTop[i] || base(j) !== lo) break;
        x1++;
      }
      // (Each piece's colour and ink worked out once, not once a run.)
      let seen = looks.get(n);
      if (!seen) {
        const s = structures[n]!;
        looks.set(n, (seen = [rampColor(s.kind, s.color), FAR_INK.inkOf(s.id), farRoof(s) ? RAMPS.roof[farRoof(s) - 1]! : '']));
      }
      b.setColor(seen[0]).setPattern(PATTERN.none).setEdge(EDGE_FAR).setInkId(seen[1]);
      b.box([X(x), lo, Z(z)], [X(x1 + 1), sTop[i]!, Z(z + 1)], { skip: seen[2] ? ['bottom', 'top'] : ['bottom'] });
      if (seen[2]) b.setColor(seen[2]).box([X(x), lo, Z(z)], [X(x1 + 1), sTop[i]!, Z(z + 1)], { only: ['top'] });
      x = x1 + 1;
    }
  }
  if (own.length > 0) silhouetteInto(b, own, terrain, true);
  return structures.length > 0;
}
