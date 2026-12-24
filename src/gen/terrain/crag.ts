// (World 17b) Steep bare land drawn as rock, not as steps. Owner: World. The Empire's big charts only: the Free game's
// land is drawn as it was. Only the picture: the levels, what can be built and where ships and shots stop are the
// terrain's, and every column's rock passes within a level of its height.
//
// The rock is one sheet through the middles of its columns, two triangles between four of them, near and far alike
// (./terrain.gen.ts terrainRows, render/stream.ts farTerrain), so nothing changes as she sails in. Its height is the
// smoothest surface that rounds to the columns' own levels: a slope of many low steps is one slanted face, a crest stays
// a crest. Buttresses and gullies run down it: noise drawn out along the fall of the slope.
//
// Which columns: rock ground, steep, nothing standing on it and not dug by her. All others are ground, drawn as ever; along
// one the rock comes down (or up) to that ground's own level, and what is left open at a corner is closed by a wall.

import { CELL_H, columnIndex, inColumnBounds, key, SEA_Y, SIZE_X, SIZE_Z, type Chunk } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { hashCombine, rand } from '@/core/rand';
import type { Terrain, World } from '@/core/world';
import { PALETTE } from '@/style/palette';
import { cragMap, levelAt, steepRock } from '@/terrain/steep';
import { PATTERN, type MeshBuilder } from '../mesh';

/** Rounds of smoothing, and steps the noise is drawn out up and down the fall. */
const SMOOTH = 5, RUN = 3;
/** The rock of a column reads the levels this far from it (columns). */
export const CRAG_REACH = SMOOTH + RUN + 2;
/** How far a column's rock may lie from its level, as the smoothing finds it (levels). */
const SLACK = 0.5;
/** Where the rock meets the water it goes on under it to here. */
const DROWNED = SEA_Y - 0.2;
/** How far the rock's rim is pushed in under the ground it meets (columns). */
const TUCK = 0.08;
/** ... and how far it spills over a corner of lower ground. */
const SPILL = 0.42;

/** What of the town the rock asks: does something stand on a column, or did she dig it. */
export type Stands = (col: number) => boolean;
export const standsIn = (t: Terrain, w: Pick<World, 'blocks' | 'floors' | 'terrainEdits'>): Stands => (col) => {
  if (w.terrainEdits?.has(col)) return true;
  const k = key(col % SIZE_X, t.height[col]!, (col / SIZE_X) | 0);
  return w.blocks.has(k) || w.floors.has(k);
};

/** The rock columns a chunk's drawing asks about (its own and three round), by chunk, for the last land. */
let asks: { t: Terrain; by: Map<string, Int32Array> } | null = null;
/**
 * The columns of a chunk's rock (and three round it) that are ground because of her: built on, or dug. For the far land,
 * whose builders are given the land without the town (sorted, so equal lists hash the same).
 */
export function taken(t: Terrain, w: Pick<World, 'blocks' | 'floors' | 'terrainEdits'>, c: Chunk): Int32Array {
  if (!cragMap()) return NONE;
  if (asks?.t !== t) asks = { t, by: new Map() };
  const id = `${c.cx}:${c.cz}`;
  let mine = asks.by.get(id);
  if (!mine) {
    const list: number[] = [];
    for (let z = c.z0 - 3; z <= c.z1 + 3; z++) for (let x = c.x0 - 3; x <= c.x1 + 3; x++) if (steepRock(t, x, z)) list.push(columnIndex(x, z));
    asks.by.set(id, (mine = list.length ? Int32Array.from(list) : NONE));
  }
  if (mine.length === 0) return NONE;
  const stands = standsIn(t, w), out = mine.filter(stands);
  return out.length ? out : NONE;
}
const NONE = new Int32Array(0);
/** The far land's question answered from such a list. */
export const standsOn = (cols: Int32Array): Stands => (cols.length ? (col) => cols.includes(col) : () => false);

function noise(seed: number, x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = rand(seed, ix, iz), b = rand(seed, ix + 1, iz), c = rand(seed, ix, iz + 1), d = rand(seed, ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/** The rock of a box of columns. */
export class Crag {
  private readonly ox: number;
  private readonly oz: number;
  private readonly wide: number;
  private readonly rock: Uint8Array;
  /** Per column: built on or dug (no rock spills over it). */
  private readonly held: Uint8Array;
  /** Per column of rock: its middle's place, and how hollow it lies there (0 to 1). */
  private readonly at: Float32Array;

  private constructor(private readonly t: Terrain, x0: number, z0: number, x1: number, z1: number, stands: Stands) {
    // One column more on every side: the sheet runs from middle to middle.
    const ox = (this.ox = x0 - 1), oz = (this.oz = z0 - 1), W = (this.wide = x1 - x0 + 3), D = z1 - z0 + 3;
    const rock = (this.rock = new Uint8Array(W * D)), at = (this.at = new Float32Array(W * D * 4));
    let any = false;
    // (Rock a column or two wide is a row of teeth, or a needle against a cliff: a column is rock only in a square of nine of it.)
    const R = W + 4, raw = new Uint8Array(R * (D + 4));
    for (let z = 0; z < D + 4; z++) for (let x = 0; x < R; x++) {
      if (steepRock(t, ox - 2 + x, oz - 2 + z)) raw[x + z * R] = 1;
    }
    for (let z = 0; z < D + 2; z++) for (let x = 0; x < W + 2; x++) {
      let nine = 0;
      for (let dz = 0; dz < 3; dz++) for (let dx = 0; dx < 3; dx++) nine += raw[x + dx + (z + dz) * R]!;
      if (nine < 9) continue;
      for (let cz = Math.max(0, z - 2); cz <= Math.min(D - 1, z); cz++) for (let cx = Math.max(0, x - 2); cx <= Math.min(W - 1, x); cx++) rock[cx + cz * W] = 1;
    }
    const held = (this.held = new Uint8Array(W * D));
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const i = columnIndex(Math.min(SIZE_X - 1, Math.max(0, ox + x)), Math.min(SIZE_Z - 1, Math.max(0, oz + z)));
      if (stands(i)) {
        held[x + z * W] = 1;
        rock[x + z * W] = 0;
      } else if (rock[x + z * W]) any = true;
    }
    if (!any) return;
    // The smoothest surface that rounds to the levels.
    const M = RUN + 1 + SMOOTH, w = W + 2 * M, d = D + 2 * M;
    const h = new Float32Array(w * d);
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) h[x + z * w] = levelAt(t, ox - M + x, oz - M + z);
    let u = h.slice(), v = h.slice();
    for (let n = 0; n < SMOOTH; n++) {
      for (let z = 1; z < d - 1; z++) for (let x = 1; x < w - 1; x++) {
        const i = x + z * w, here = h[i]!;
        if (here === 0) continue;
        const m = (u[i - 1]! + u[i + 1]! + u[i - w]! + u[i + w]!) * 0.15 + (u[i - w - 1]! + u[i - w + 1]! + u[i + w - 1]! + u[i + w + 1]!) * 0.1;
        v[i] = Math.min(here + SLACK, Math.max(here - SLACK, m));
      }
      [u, v] = [v, u];
    }
    const seed = t.seed ^ 0x17b;
    const fall = (x: number, z: number): [number, number, number] => {
      const i = Math.round(x) + Math.round(z) * w;
      const gx = (u[i + 1]! - u[i - 1]!) * 0.5, gz = (u[i + w]! - u[i - w]!) * 0.5, l = Math.hypot(gx, gz);
      return l > 0.05 ? [gx / l, gz / l, l] : [0, 0, l];
    };
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const k = x + z * W;
      if (!rock[k]) continue;
      const lx = x + M, lz = z + M, i = lx + lz * w, X = ox + x, Z = oz + z;
      // The noise, drawn out along the fall: buttresses (sharp) and gullies between.
      let big = 0, small = 0, n = 0;
      for (const s of [1, -1]) {
        let px = lx, pz = lz;
        for (let q = 0; q <= RUN; q++) {
          if (q || s > 0) {
            big += noise(seed, (px + ox) * 0.24, (pz + oz) * 0.24);
            small += noise(seed ^ 0x9d, (px + ox) * 0.55, (pz + oz) * 0.55);
            n++;
          }
          const [fx, fz] = fall(px, pz);
          px += fx * s;
          pz += fz * s;
        }
      }
      const [gx, gz, steep] = fall(lx, lz);
      const spine = (a: number): number => 1 - Math.min(1, Math.abs(a - 0.5) * 6) * 2; // 1 along a buttress, −1 in a gully
      const wide = spine(big / n), r = wide * 0.6 + spine(small / n) * 0.4;
      // On steep ground the rock stands out and in; on gentler ground it rises and sinks.
      const out = r * 0.5 * Math.min(1, steep / 1.2), up = (wide * 0.5 + r * 0.45) * Math.min(1, steep * 1.2) * Math.max(1, Math.min(2, steep * 0.6));
      const jx = (rand(seed, 'x', X, Z) - 0.5) * 0.3, jz = (rand(seed, 'z', X, Z) - 0.5) * 0.3;
      const o = k * 4;
      at[o] = X + 0.5 + Math.max(-0.45, Math.min(0.45, jx - gx * out));
      at[o + 1] = (u[i]! + up) * CELL_H;
      at[o + 2] = Z + 0.5 + Math.max(-0.45, Math.min(0.45, jz - gz * out));
      const bowl = (u[i - 1]! + u[i + 1]! + u[i - w]! + u[i + w]!) / 4 - u[i]!;
      at[o + 3] = Math.min(1, Math.max(0, 0.5 - r * 0.4 + bowl * 0.5));
    }
  }

  static of(t: Terrain, x0: number, z0: number, x1: number, z1: number, stands: Stands): Crag | null {
    if (!cragMap()) return null;
    const c = new Crag(t, x0, z0, x1, z1, stands);
    return c.rock.some((r) => r === 1) ? c : null;
  }

  /** True where the column is drawn as rock (within the box and one round it). */
  is(x: number, z: number): boolean {
    const i = x - this.ox, j = z - this.oz;
    return i >= 0 && j >= 0 && i < this.wide && (i + j * this.wide) < this.rock.length && this.rock[i + j * this.wide] === 1;
  }

  /** The rock whose north-west column is (x, z), and this column's own along ground. */
  emit(b: MeshBuilder, x: number, z: number): void {
    b.setColor(PALETTE.rock).setPattern(PATTERN.crag).setInk('crag');
    this.square(b, x, z);
  }

  private mid(x: number, z: number): [Vec3, number] {
    const o = (x - this.ox + (z - this.oz) * this.wide) * 4, a = this.at;
    return [[a[o]!, a[o + 1]!, a[o + 2]!], a[o + 3]!];
  }

  /** The square between the middles of columns (x, z) and (x + 1, z + 1): whole where all four are rock, else the quarters that are. */
  private square(b: MeshBuilder, x: number, z: number): void {
    const cells = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]] as const;
    const rock = cells.map(([cx, cz]) => this.is(cx, cz));
    const n = rock.filter(Boolean).length;
    if (n === 0) return;
    const m = cells.map(([cx, cz], i) => (rock[i] ? this.mid(cx, cz) : null));
    if (n === 4) {
      // Folded along the pair that makes the rock stand out (a crest, a buttress), not cut across it.
      const [a, c, d, e] = m as [Vec3, number][];
      if (a![0][1] + d![0][1] >= c![0][1] + e![0][1]) {
        up(b, a!, c!, d!);
        up(b, a!, d!, e!);
      } else {
        up(b, a!, c!, e!);
        up(b, c!, d!, e!);
      }
      return;
    }
    const ground = cells.map(([cx, cz], i) => (rock[i] ? 0 : this.ground(cx, cz)));
    let most = -Infinity, mean = 0, gx = 0, gz = 0;
    for (let i = 0; i < 4; i++) {
      if (rock[i]) mean += m[i]![0][1] / n;
      else {
        most = Math.max(most, ground[i]!);
        gx += cells[i]![0] - x - 0.5;
        gz += cells[i]![1] - z - 0.5;
      }
    }
    // A corner of lower ground let into the rock: the rock spills over it, so its foot runs slantwise there, not from square to square.
    const lone = n === 3 ? rock.indexOf(false) : -1;
    const push = lone >= 0 && this.spills(cells[lone]!, mean) ? SPILL : TUCK;
    const corner: [Vec3, number] = [[x + 1 + Math.sign(gx) * push, Math.min(most, mean) + (push === SPILL ? -0.01 : 0), z + 1 + Math.sign(gz) * push], 0.5];
    for (let i = 0; i < 4; i++) {
      if (!rock[i]) continue;
      const next = (i + 1) % 4;
      // (From middle to middle in one side, as the whole square beyond has it: no corner in the middle of a side.)
      if (rock[next]) up(b, m[i]!, m[next]!, corner);
      for (const g of [(i + 3) % 4, next]) {
        if (rock[g]) continue;
        // Down (or up) to the ground beside it, half way along their border.
        const dx = cells[g]![0] - cells[i]![0], dz = cells[g]![1] - cells[i]![1];
        const [rx, rz] = cells[i]!, over = this.spills(cells[g]!, m[i]![0][1]);
        const far = 0.5 + (over ? 0.1 + 0.22 * rand(this.t.seed, 'rim', rx, rz, dx, dz) : TUCK);
        const rim: [Vec3, number] = [[rx + 0.5 + dx * far, ground[g]! + (over ? -0.01 : 0), rz + 0.5 + dz * far], 0.6];
        up(b, m[i]!, rim, corner);
        // What the corner leaves open against that ground: a small wall, facing whichever way it is seen from.
        const gap = corner[0][1] - ground[g]!;
        if (Math.abs(gap) < 0.02) continue;
        const foot: Vec3 = [corner[0][0], ground[g]!, corner[0][2]], dir = gap > 0 ? 1 : -1;
        facing(b, rim[0], corner[0], foot, dx * dir, dz * dir);
      }
    }
  }

  /** Whether rock at `y` spills over the edge of this column of ground: lower, dry, nothing on it. */
  private spills([x, z]: readonly [number, number], y: number): boolean {
    const h = levelAt(this.t, x, z);
    return h > 0 && h * CELL_H < y && this.held[x - this.ox + (z - this.oz) * this.wide] === 0;
  }

  private ground(x: number, z: number): number {
    const h = levelAt(this.t, x, z);
    return h === 0 ? DROWNED : h * CELL_H;
  }
}

/** A triangle of the sheet, facing up. */
function up(b: MeshBuilder, p: [Vec3, number], q: [Vec3, number], r: [Vec3, number]): void {
  const cross = (q[0][2] - p[0][2]) * (r[0][0] - p[0][0]) - (q[0][0] - p[0][0]) * (r[0][2] - p[0][2]);
  if (cross >= 0) b.tri(p[0], q[0], r[0], { edge: [p[1], q[1], r[1]] });
  else b.tri(p[0], r[0], q[0], { edge: [p[1], r[1], q[1]] });
}
/** An upright triangle that faces (nx, nz). */
function facing(b: MeshBuilder, p: Vec3, q: Vec3, r: Vec3, nx: number, nz: number): void {
  const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
  if ((uy * vz - uz * vy) * nx + (ux * vy - uy * vx) * nz >= 0) b.tri(p, q, r, { edge: [0.6, 0.6, 0.6] });
  else b.tri(p, r, q, { edge: [0.6, 0.6, 0.6] });
}

/** Whether any rock is near enough a chunk for the levels round it to matter to its drawing, and those levels, hashed. */
export function cragHash(t: Terrain, c: Chunk): number {
  if (!cragMap()) return 0;
  let any = false;
  for (let z = c.z0 - 1; z <= c.z1 + 1 && !any; z++) for (let x = c.x0 - 1; x <= c.x1 + 1 && !any; x++) any = steepRock(t, x, z);
  if (!any) return 0;
  let h = 0x17b;
  for (let z = c.z0 - CRAG_REACH; z <= c.z1 + CRAG_REACH; z++) for (let x = c.x0 - CRAG_REACH; x <= c.x1 + CRAG_REACH; x++) h = hashCombine(h, levelAt(t, x, z));
  return h;
}
