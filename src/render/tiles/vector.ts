// (Tiles 3) A vector tile (docs/performance/05-quadtree-tiles.md §4.1 levels 3–4, §4.9): the land of a square of the
// chart as terrace plates cut from its contours, simplified with RDP to the level's tolerance and ear-clipped, with
// cliffs along them; the pieces standing on it as boxes on a grid; the sea as one sheet; the world's edge as it is.
// All of it one buffer, one draw.
//
// - Plates are stacked: the plate of level ℓ is all the land at least ℓ high, drawn at ℓ's height, and the plates
//   above cover it. A plate then has no hole for the land above it, so the outlines of two levels never have to agree
//   with each other once simplified (they may cross: each is only checked against its own level's).
// - A cliff runs down to the sea floor from each outline (as the far land's sides do), so an outline simplified a
//   little outside the one below leaves no gap under it.
// - On the tile's border the outline's corners are kept (./rdp.ts), and the cliffs there are drawn column by column
//   where the land beyond is lower, as the far land draws them: two tiles side by side meet with no crack.
//
// The error measured is the largest distance of any corner dropped from the outline kept (horizontal: the plates' tops
// are at their exact heights), and the pieces' grid's ((step − 1)·√2) when there are pieces.

import { Earcut } from 'three/src/extras/Earcut.js';
import { CELL_H, columnIndex, SEA_Y, SIZE_X, SIZE_Z, type Chunk } from '@/core/grid';
import type { Terrain } from '@/core/world';
import { EDGE_FAR, MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { emitSlab } from '@/gen/terrain/terrain.gen';
import type { Structure } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';
import { terraceGrass } from '@/style/terrain';
import { pieceBoxes, type Whole } from './coarse';
import { groundOf, ringArea2, traceSquare } from './contours';
import { simplifyLevel } from './rdp';

/** How far below the sea the cliffs reach (as ../stream.ts). */
const FOOT = SEA_Y - 0.3;

export interface VectorLand {
  mesh: MeshData;
  /** The largest distance of a dropped corner from the outline kept (columns). */
  error: number;
  /** Outlines simplified again because they crossed (the stats). */
  retried: number;
}

/** (Tiles 5) The vector tiles' builders, reset for each (MeshBuilder.reset: their arrays grow once). */
const LAND_BUILDER = new MeshBuilder({ ink: 'terrain' }), PIECES_BUILDER = new MeshBuilder({ ink: 'far' });

/** The land and the sea of the square [x0, x0 + side) × [z0, z0 + side) (clipped to the chart), its outlines simplified to `tol` columns. */
export function vectorLand(x0: number, z0: number, side: number, tol: number, terrain: Terrain): VectorLand {
  const b = LAND_BUILDER.reset();
  const xEnd = Math.min(SIZE_X, x0 + side), zEnd = Math.min(SIZE_Z, z0 + side);
  const onBorder = (x: number, z: number): boolean => x === x0 || x === xEnd || z === z0 || z === zEnd;
  // Both ends on one border line: the border's own cliffs are drawn below, column by column.
  const alongBorder = (ax: number, az: number, bx: number, bz: number): boolean =>
    (ax === bx && (ax === x0 || ax === xEnd)) || (az === bz && (az === z0 || az === zEnd));
  let error = 0, retried = 0;
  const flat: number[] = [], holes: number[] = [];
  for (const lv of traceSquare(terrain, x0, z0, xEnd, zEnd)) {
    const y = lv.level * CELL_H;
    const s = simplifyLevel(lv.rings, tol, onBorder);
    error = Math.max(error, s.dev);
    retried += s.retried;
    // Each piece: its outer outline and its holes.
    const outer = new Map<number, number>(), inner = new Map<number, number[]>();
    s.rings.forEach((r, i) => {
      if (r.length < 6) return;
      const p = lv.piece[i]!;
      if (ringArea2(lv.rings[i]!) > 0) outer.set(p, i);
      else {
        let list = inner.get(p);
        if (!list) inner.set(p, (list = []));
        list.push(i);
      }
    });
    for (const [p, oi] of outer) {
      const g = lv.ground[p]!;
      if (g === 0) continue;
      if (g === 1) b.setColor(PALETTE.sand).setPattern(PATTERN.sand);
      else if (g === 2) b.setColor(PALETTE.rock).setPattern(PATTERN.rock);
      else b.setColor(terraceGrass(lv.level)).setPattern(PATTERN.grass);
      b.setEdge(EDGE_FAR).setInk(`ground${lv.level}`);
      flat.length = 0;
      holes.length = 0;
      for (const v of s.rings[oi]!) flat.push(v);
      for (const hi of inner.get(p) ?? []) {
        holes.push(flat.length >> 1);
        for (const v of s.rings[hi]!) flat.push(v);
      }
      const tris = Earcut.triangulate(flat, holes.length > 0 ? holes : undefined, 2);
      for (let t = 0; t < tris.length; t += 3) {
        const a = tris[t]! * 2, c = tris[t + 1]! * 2, d = tris[t + 2]! * 2;
        const ax = flat[a]!, az = flat[a + 1]!, bx = flat[c]!, bz = flat[c + 1]!, cx = flat[d]!, cz = flat[d + 1]!;
        const cr = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
        if (Math.abs(cr) < 1e-9) continue;
        // Facing up: wound as the top of a box (negative in x, z).
        if (cr < 0) b.tri([ax, y, az], [bx, y, bz], [cx, y, cz]);
        else b.tri([ax, y, az], [cx, y, cz], [bx, y, bz]);
      }
    }
    // The cliffs along each outline drawn (land on its right going round, so the cliff faces left), down to the sea floor.
    s.rings.forEach((r, i) => {
      const p = lv.piece[i]!;
      if (r.length < 6 || lv.ground[p] === 0) return;
      // (A hole whose piece's outer outline was dropped goes with it.)
      if (!outer.has(p)) return;
      const rock = lv.rock[i]!;
      b.setColor(rock ? PALETTE.rock : PALETTE.dirt).setPattern(rock ? PATTERN.rock : PATTERN.earth).setEdge(EDGE_FAR).setInk(`ground${lv.level}`);
      const n = r.length >> 1;
      for (let k = 0; k < n; k++) {
        const px = r[2 * k]!, pz = r[2 * k + 1]!, q = (k + 1) % n, qx = r[2 * q]!, qz = r[2 * q + 1]!;
        if (alongBorder(px, pz, qx, qz)) continue;
        b.quad([qx, FOOT, qz], [px, FOOT, pz], [px, y, pz], [qx, y, qz]);
      }
    });
  }
  borderCliffs(b, x0, z0, xEnd, zEnd, terrain);
  // The sea: one sheet, a hair over the square (as the far land's), and the world's edge where it is.
  const o = 0.02;
  b.setColor(PALETTE.sea).setPattern(PATTERN.water).setEdge(4).setInk('sea');
  b.box([x0 - o, SEA_Y, z0 - o], [xEnd + o, SEA_Y, zEnd + o], { only: ['top'] });
  const square: Chunk = { cx: Math.floor(x0 / 16), cz: Math.floor(z0 / 16), x0, z0, x1: xEnd - 1, z1: zEnd - 1 };
  emitSlab(b, square);
  return { mesh: b.build(), error, retried };
}

/** The cliffs on the square's border where the land beyond is lower, joined while the level and the ground stay the same (as farTerrain). */
function borderCliffs(b: MeshBuilder, x0: number, z0: number, xEnd: number, zEnd: number, terrain: Terrain): void {
  const h = (x: number, z: number): number => (x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z ? terrain.height[columnIndex(x, z)]! : 0);
  // A side as one number: level × 2 + 1 for rock, 0 for none.
  const side = (x: number, z: number, nx: number, nz: number): number => {
    const level = h(x, z);
    if (level <= 0 || h(x + nx, z + nz) >= level) return 0;
    return level * 2 + (groundOf(terrain.material[columnIndex(x, z)]!) === 2 ? 1 : 0);
  };
  const wall = (k: number, min: [number, number, number], max: [number, number, number], face: 'n' | 's' | 'e' | 'w'): void => {
    const level = k >> 1, rock = (k & 1) === 1;
    b.setColor(rock ? PALETTE.rock : PALETTE.dirt).setPattern(rock ? PATTERN.rock : PATTERN.earth);
    b.setEdge(EDGE_FAR).setInk(`ground${level}`);
    b.box(min, max, { only: [face] });
  };
  for (const [z, nz, face] of [[z0, -1, 'n'], [zEnd - 1, 1, 's']] as const) {
    for (let x = x0; x < xEnd; ) {
      const k = side(x, z, 0, nz);
      if (k === 0) {
        x++;
        continue;
      }
      let x1 = x;
      while (x1 + 1 < xEnd && side(x1 + 1, z, 0, nz) === k) x1++;
      wall(k, [x, FOOT, z], [x1 + 1, (k >> 1) * CELL_H, z + 1], face);
      x = x1 + 1;
    }
  }
  for (const [x, nx, face] of [[xEnd - 1, 1, 'e'], [x0, -1, 'w']] as const) {
    for (let z = z0; z < zEnd; ) {
      const k = side(x, z, nx, 0);
      if (k === 0) {
        z++;
        continue;
      }
      let z1 = z;
      while (z1 + 1 < zEnd && side(x, z1 + 1, nx, 0) === k) z1++;
      wall(k, [x, FOOT, z], [x + 1, (k >> 1) * CELL_H, z1 + 1], face);
      z = z1 + 1;
    }
  }
}

/** The pieces of the square on a grid of `step` columns, standing on the highest land of each cell; null when none. */
export function vectorPieces(x0: number, z0: number, side: number, step: number, terrain: Terrain, structures: readonly Structure[], whole: Whole = []): { mesh: MeshData | null; error: number } {
  if (structures.length === 0) return { mesh: null, error: 0 };
  const xEnd = Math.min(SIZE_X, x0 + side), zEnd = Math.min(SIZE_Z, z0 + side);
  const W = Math.ceil((xEnd - x0) / step), D = Math.ceil((zEnd - z0) / step);
  const top = new Float32Array(W * D);
  for (let z = z0; z < zEnd; z++)
    for (let x = x0; x < xEnd; x++) {
      const i = Math.floor((x - x0) / step) + Math.floor((z - z0) / step) * W;
      const y = terrain.height[columnIndex(x, z)]! * CELL_H;
      if (y > top[i]!) top[i] = y;
    }
  const b = PIECES_BUILDER.reset();
  const any = pieceBoxes(b, x0, z0, xEnd, zEnd, step, terrain, structures, whole, (i) => top[i]!);
  const mesh = b.build();
  return { mesh: mesh.position.length > 0 ? mesh : null, error: any ? (step - 1) * Math.SQRT2 : 0 };
}

/** A whole vector tile: its land (simplified to `tol`) and its pieces (on a grid of `step`), and the error of the two. */
export function vectorTile(x0: number, z0: number, side: number, tol: number, step: number, terrain: Terrain, structures: readonly Structure[], whole: Whole = []): { land: VectorLand; pieces: MeshData | null; error: number } {
  const land = vectorLand(x0, z0, side, tol, terrain);
  const p = vectorPieces(x0, z0, side, step, terrain, structures, whole);
  return { land, pieces: p.mesh, error: Math.max(land.error, p.error) };
}
