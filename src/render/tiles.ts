// (Platform 31) The far world as vector tiles, the way a web map draws a country far out: for each level of detail
// the world's shapes are worked out once, simplified to that level's tolerance and merged a tile into one mesh,
// kept, and drawn only where the eye is far enough for the simplification not to show. Derek, 2026-12-18: "Google
// Maps pre-processes geometries for each zoom level using line-simplification algorithms like Ramer-Douglas-Peucker,
// [and does] client-side vector rendering (WebGL)."
//
// Level 1 is the stream's own silhouettes (./stream.ts: a chunk's land as merged rectangles, its pieces as boxes,
// pooled FAR_TILE chunks a side). The coarser levels here, a quadtree over it (LEVELS: a tile twice and four times as
// wide), are made from the land itself:
//   - the heights decimated: a block of f × f columns is one, as high as its highest, of its highest's ground;
//   - each terrace level's outline traced on that grid (every loop, its holes found by area and containment) and
//     simplified with Ramer-Douglas-Peucker to the level's tolerance: a staircase coast becomes a few straight runs;
//   - the tops triangulated (holes and all), the cliffs one quad a run, the sea one sheet a tile;
//   - every piece one box over its cells (floors, fences and walls left out: at that distance they are no width).
// What is pure lives here (tested); the view (./index.ts) chooses a tile's level by its distance from the eye and
// builds the tiles a little a frame.

import * as THREE from 'three';
import { CELL_H, columnIndex, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z, type Chunk } from '@/core/grid';
import { isFloorKind } from '@/core/kinds';
import { MAT, type Terrain } from '@/core/world';
import type { Vec3 } from '@/core/mat4';
import { EDGE_FAR, MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { emitSlab } from '@/gen/terrain/terrain.gen';
import type { Structure } from '@/resolve/plan';
import { PALETTE, rampColor } from '@/style/palette';
import { terraceGrass } from '@/style/terrain';

export interface TileLevel {
  /** Columns a side. */
  size: number;
  /** Columns a side of one decimated block. */
  f: number;
  /** Ramer-Douglas-Peucker tolerance (columns). */
  eps: number;
  /**
   * The eye this far from the tile's nearest point (columns) or further draws it at this level. Chosen so the
   * simplification is a pixel or two at the eye's lens there (60°, 900 px tall: about 780 px at one column's distance),
   * under the far haze.
   */
  from: number;
}

/** The coarser levels, finest first (level 1 is the stream's silhouettes, 64 columns a side). */
export const LEVELS: readonly TileLevel[] = [
  // (Platform 31, after the survey's pictures: nearer than this the coarse land and pieces showed, a softer coast and
  // flattened towns seen from the survey's height. Out here they are a pixel or two under the far haze.)
  { size: 128, f: 2, eps: 1.2, from: 600 },
  { size: 256, f: 4, eps: 2.5, from: 900 },
];
/** Back to the finer level only this much nearer than `from` (no flicker at the line). */
export const LEVEL_HYSTERESIS = 0.9;

/** How far below the sea the far land's cliffs reach (as the silhouettes': out of sight on the sea floor). */
const FOOT = SEA_Y - 0.3;

export type Pt = [number, number];

/**
 * The outlines of the cells set in a w × h grid, on the cells' edges (a cell (i, j) is the square i..i+1, j..j+1):
 * every loop with the set cells on its left as it goes (so an outer outline turns one way and a hole the other).
 * Where two set cells touch only at a corner they are kept apart (each its own loop).
 */
export function outlines(set: Uint8Array, w: number, h: number): Pt[][] {
  const on = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < w && j < h && set[i + j * w] !== 0;
  // Directed edges keyed by their start vertex (vx + vz * (w + 1)); a vertex starts at most two.
  const W = w + 1;
  const next = new Map<number, number[]>();
  const add = (ax: number, az: number, bx: number, bz: number): void => {
    const k = ax + az * W;
    const e = next.get(k);
    if (e) e.push(bx + bz * W);
    else next.set(k, [bx + bz * W]);
  };
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (!on(i, j)) continue;
      // Set cell on the left of each edge (x right, z down): top edge runs west, right edge north, bottom east,
      // left south.
      if (!on(i, j - 1)) add(i + 1, j, i, j);
      if (!on(i + 1, j)) add(i + 1, j + 1, i + 1, j);
      if (!on(i, j + 1)) add(i, j + 1, i + 1, j + 1);
      if (!on(i - 1, j)) add(i, j, i, j + 1);
    }
  const loops: Pt[][] = [];
  const pt = (v: number): Pt => [v % W, Math.floor(v / W)];
  for (const [start, outs] of next) {
    while (outs.length > 0) {
      const loop: Pt[] = [pt(start)];
      let prev = start;
      let cur = outs.pop()!;
      let guard = 0;
      while (cur !== start && guard++ < 1e6) {
        loop.push(pt(cur));
        const cand = next.get(cur);
        if (!cand || cand.length === 0) break;
        let pick = 0;
        if (cand.length > 1) {
          // At a corner two outlines meet: take the turn that keeps this cell's outline its own (the right turn,
          // with the set cells on the left).
          const [px, pz] = pt(prev), [cx, cz] = pt(cur);
          const dx = cx - px, dz = cz - pz;
          pick = cand.findIndex((n) => {
            const [nx, nz] = pt(n);
            return dx * (nz - cz) - dz * (nx - cx) < 0;
          });
          if (pick < 0) pick = 0;
        }
        prev = cur;
        cur = cand.splice(pick, 1)[0]!;
      }
      // Straight runs joined: only the corners kept.
      loops.push(corners(loop));
    }
  }
  return loops.filter((l) => l.length >= 3);
}

/** A closed loop with its points that lie on a straight run between their neighbours left out. */
function corners(loop: Pt[]): Pt[] {
  const out: Pt[] = [];
  const n = loop.length;
  for (let i = 0; i < n; i++) {
    const a = loop[(i + n - 1) % n]!, b = loop[i]!, c = loop[(i + 1) % n]!;
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) !== 0) out.push(b);
  }
  return out;
}

/** Twice the signed area (x right, z down: positive for a loop with its inside on the left). */
export function area2(loop: readonly Pt[]): number {
  let s = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i]!, b = loop[(i + 1) % loop.length]!;
    s += a[0] * b[1] - b[0] * a[1];
  }
  return -s;
}

/** Ramer-Douglas-Peucker on an open run of points: the ends kept, a point kept when the run strays more than eps. */
export function rdp(pts: readonly Pt[], eps: number): Pt[] {
  if (pts.length <= 2) return pts.slice();
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, az] = pts[a]!, [bx, bz] = pts[b]!;
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    let far = -1, fd = eps;
    for (let i = a + 1; i < b; i++) {
      const [px, pz] = pts[i]!;
      const d = len > 0 ? Math.abs(dx * (az - pz) - dz * (ax - px)) / len : Math.hypot(px - ax, pz - az);
      if (d > fd) [far, fd] = [i, d];
    }
    if (far >= 0) {
      keep[far] = 1;
      stack.push([a, far], [far, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** RDP on a closed loop: split at its first point and the point furthest from it, each half simplified. */
export function rdpLoop(loop: readonly Pt[], eps: number): Pt[] {
  if (loop.length <= 4 || eps <= 0) return loop.slice();
  const [x0, z0] = loop[0]!;
  let far = 1, fd = -1;
  for (let i = 1; i < loop.length; i++) {
    const d = Math.hypot(loop[i]![0] - x0, loop[i]![1] - z0);
    if (d > fd) [far, fd] = [i, d];
  }
  const a = rdp(loop.slice(0, far + 1), eps);
  const b = rdp([...loop.slice(far), loop[0]!], eps);
  const out = [...a.slice(0, -1), ...b.slice(0, -1)];
  return out.length >= 3 ? out : loop.slice();
}

function inside(p: Pt, loop: readonly Pt[]): boolean {
  let r = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [xi, zi] = loop[i]!, [xj, zj] = loop[j]!;
    if (zi > p[1] !== zj > p[1] && p[0] < ((xj - xi) * (p[1] - zi)) / (zj - zi) + xi) r = !r;
  }
  return r;
}

/** Loops grouped as outlines with their holes (by signed area, each hole in the smallest outline holding it). */
export function withHoles(loops: readonly Pt[][]): { outer: Pt[]; holes: Pt[][] }[] {
  const outers = loops.filter((l) => area2(l) > 0).map((outer) => ({ outer, holes: [] as Pt[][], a: area2(outer) }));
  outers.sort((p, q) => p.a - q.a);
  for (const hole of loops.filter((l) => area2(l) < 0)) {
    const p: Pt = [(hole[0]![0] + hole[1]![0]) / 2, (hole[0]![1] + hole[1]![1]) / 2];
    const o = outers.find((x) => inside(p, x.outer)) ?? outers.find((x) => inside(hole[0]!, x.outer));
    o?.holes.push(hole);
  }
  return outers.map(({ outer, holes }) => ({ outer, holes }));
}

/** The land of a tile decimated: each f × f block of columns one, as high as its highest, of that column's ground. */
export function decimate(terrain: Terrain, x0: number, z0: number, size: number, f: number): { w: number; height: Uint8Array; ground: Uint8Array } {
  const w = Math.ceil(size / f);
  const height = new Uint8Array(w * w), ground = new Uint8Array(w * w);
  for (let j = 0; j < w; j++)
    for (let i = 0; i < w; i++) {
      let hi = 0, g = 0;
      for (let dz = 0; dz < f; dz++) {
        const z = z0 + j * f + dz;
        if (z < 0 || z >= SIZE_Z) continue;
        for (let dx = 0; dx < f; dx++) {
          const x = x0 + i * f + dx;
          if (x < 0 || x >= SIZE_X) continue;
          const c = columnIndex(x, z);
          const h = terrain.height[c]!;
          if (h > hi) [hi, g] = [h, terrain.material[c]!];
        }
      }
      height[i + j * w] = hi;
      ground[i + j * w] = g;
    }
  return { w, height, ground };
}

/** Box insets as the silhouettes have them (./stream.ts), so a tree is not a block. */
const INSET: Partial<Record<string, number>> = { tree: 0.25, fountain: 0.15, stall: 0.12, pillar: 0.3, windmill: 0.15, tower: 0.08, lighthouse: 0.12 };

/**
 * One tile at one coarser level: its land (outlines simplified, tops, cliffs), its sea, the world's edge where it
 * runs through it, and its pieces as boxes. `structures`: the pieces with any cell in the tile.
 */
export function tileMesh(terrain: Terrain, x0: number, z0: number, level: TileLevel, structures: readonly Structure[], chunks: readonly Chunk[] = []): { land: MeshData; pieces: MeshData } {
  const { size, f, eps } = level;
  const b = new MeshBuilder({ ink: 'terrain' });
  const { w, height, ground } = decimate(terrain, x0, z0, size, f);
  let top = 0;
  for (let i = 0; i < height.length; i++) if (height[i]! > top) top = height[i]!;
  const set = new Uint8Array(w * w);
  const wx = (p: Pt): number => x0 + p[0] * f, wz = (p: Pt): number => z0 + p[1] * f;
  for (let level = 1; level <= top; level++) {
    // The level's ground: the most of its own blocks' (those as high as it and no higher).
    let sand = 0, rock = 0, grass = 0;
    for (let i = 0; i < height.length; i++) {
      set[i] = height[i]! >= level ? 1 : 0;
      if (height[i] === level) {
        const g = ground[i]!;
        if (g === MAT.sand) sand++;
        else if (g === MAT.rock) rock++;
        else grass++;
      }
    }
    const isRock = rock > sand && rock > grass, isSand = !isRock && sand > grass;
    const y = level * CELL_H;
    const shapes = withHoles(outlines(set, w, w).map((l) => rdpLoop(l, eps / f)).filter((l) => Math.abs(area2(l)) > 0));
    for (const { outer, holes } of shapes) {
      if (isSand) b.setColor(PALETTE.sand).setPattern(PATTERN.sand);
      else if (isRock) b.setColor(PALETTE.rock).setPattern(PATTERN.rock);
      else b.setColor(terraceGrass(level)).setPattern(PATTERN.grass);
      b.setEdge(EDGE_FAR).setInk(`ground${level}`);
      const contour = outer.map((p) => new THREE.Vector2(wx(p), wz(p)));
      const hs = holes.map((h) => h.map((p) => new THREE.Vector2(wx(p), wz(p))));
      const all = [...contour, ...hs.flat()];
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(contour, hs)) {
        const p = all[i]!, q = all[j]!, r = all[k]!;
        const a: Vec3 = [p.x, y, p.y], c: Vec3 = [q.x, y, q.y], d: Vec3 = [r.x, y, r.y];
        // Facing up whatever the triangulation's turn.
        if ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0) b.tri(a, d, c);
        else b.tri(a, c, d);
      }
      // The cliff under each run, facing out (the land is on the loop's left).
      b.setColor(isRock ? PALETTE.rock : PALETTE.dirt).setPattern(isRock ? PATTERN.rock : PATTERN.earth).setEdge(EDGE_FAR).setInk(`ground${level}`);
      const lo = level === 1 ? FOOT : (level - 1) * CELL_H;
      for (const loop of [outer, ...holes])
        for (let i = 0; i < loop.length; i++) {
          const p = loop[i]!, q = loop[(i + 1) % loop.length]!;
          const px = wx(p), pz = wz(p), qx = wx(q), qz = wz(q);
          b.quad([px, lo, pz], [qx, lo, qz], [qx, y, qz], [px, y, pz]);
        }
    }
  }
  // The sea: one sheet, a hair over the tile so it meets a finer neighbour's with no crack.
  const o = 0.02;
  const x1 = Math.min(SIZE_X, x0 + size), z1 = Math.min(SIZE_Z, z0 + size);
  b.setColor(PALETTE.sea).setPattern(PATTERN.water).setEdge(4).setInk('sea');
  b.box([x0 - o, SEA_Y, z0 - o], [x1 + o, SEA_Y, z1 + o], { only: ['top'] });
  for (const c of chunks) emitSlab(b, c);
  // The pieces, decimated as the land is: each f × f block that holds any is one box over as much of the block as its
  // pieces cover (a spire stays thin), as high as the tallest of them, in the tallest piece's colour and
  // lines; full blocks alike along a row are one box.
  const s = new MeshBuilder({ ink: 'far' });
  const colTop = new Map<number, number>(), colBase = new Map<number, number>(), colWho = new Map<number, Structure>();
  for (const st of structures) {
    if (isFloorKind(st.kind)) continue;
    const thin = (INSET[st.kind] ?? 0) > 0.2;
    for (const c of st.cells) {
      const x = keyX(c), z = keyZ(c);
      if (x < x0 || z < z0 || x >= x0 + size || z >= z0 + size) continue;
      const col = x - x0 + (z - z0) * size;
      // A thin piece (a tree, a lamp) stands a little lower than a block, as its silhouette does.
      const y1 = (keyY(c) + 1) * CELL_H * (thin ? 0.85 : 1), y0 = keyY(c) * CELL_H;
      if (y1 > (colTop.get(col) ?? -Infinity)) {
        colTop.set(col, y1);
        colWho.set(col, st);
      }
      if (y0 < (colBase.get(col) ?? Infinity)) colBase.set(col, y0);
    }
  }
  const n = new Float32Array(w * w), sx = new Float32Array(w * w), sz = new Float32Array(w * w), sy = new Float32Array(w * w), tall = new Float32Array(w * w);
  const base = new Float32Array(w * w).fill(Infinity);
  const who: (Structure | null)[] = new Array<Structure | null>(w * w).fill(null);
  for (const [col, y1] of colTop) {
    const cx = col % size, cz = Math.floor(col / size);
    const k = Math.floor(cx / f) + Math.floor(cz / f) * w;
    n[k]!++;
    sx[k]! += cx + 0.5;
    sz[k]! += cz + 0.5;
    sy[k]! += y1;
    if (y1 > tall[k]!) [tall[k], who[k]] = [y1, colWho.get(col)!];
    base[k] = Math.min(base[k]!, colBase.get(col)!);
  }
  for (let j = 0; j < w; j++)
    for (let i = 0; i < w; ) {
      const k = i + j * w, st = who[k];
      if (!st) {
        i++;
        continue;
      }
      s.setColor(rampColor(st.kind, st.color)).setPattern(PATTERN.none).setInk(st.id);
      const top = tall[k]!;
      if (n[k] === f * f) {
        let i1 = i;
        while (i1 + 1 < w && n[k + i1 + 1 - i] === f * f && who[k + i1 + 1 - i] === st && sy[k + i1 + 1 - i] === sy[k] && base[k + i1 + 1 - i] === base[k]) i1++;
        s.box([x0 + i * f, base[k]!, z0 + j * f], [x0 + (i1 + 1) * f, top, z0 + (j + 1) * f], { skip: ['bottom'] });
        i = i1 + 1;
        continue;
      }
      const half = Math.sqrt(n[k]!) / 2;
      const cx = Math.min(Math.max(sx[k]! / n[k]!, i * f + half), (i + 1) * f - half), cz = Math.min(Math.max(sz[k]! / n[k]!, j * f + half), (j + 1) * f - half);
      s.box([x0 + cx - half, base[k]!, z0 + cz - half], [x0 + cx + half, top, z0 + cz + half], { skip: ['bottom'] });
      i++;
    }
  return { land: b.build(), pieces: s.build() };
}
