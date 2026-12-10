// Where the empire's own ships come to in a town (the gift ship of design 6.4, the tax and raid
// helpers): the pier head or a beach, the water a cog can lie in beside it, and a way in from the edge
// of the map along open water. Pure: shape in, points out.

import { CELL_H, columnIndex, DIR4, key, SIZE_X, SIZE_Z, keyX, keyY, keyZ } from '@/core/grid';
import type { ShapePlan } from '@/resolve/plan';

export interface P2 {
  x: number;
  z: number;
}

/** Where a ship lies and where its goods come ashore. */
export interface Berth {
  /** The cog's middle at the waterline and its heading (place() convention: bow along (sin, cos)). */
  ship: { x: number; z: number; yaw: number };
  /** Alongside a pier (goods are handed down onto it) or anchored off (a rowing boat brings them). */
  alongside: boolean;
  /** Where goods are set ashore: the pier head or the top of the beach (world, standing height). */
  shore: { x: number; y: number; z: number };
  /** The walkable cell at the shore (for routes into the town). */
  shoreCell: number;
  /** Anchored off: where the boat comes in to (the water's edge below the beach). */
  boatTo: P2;
  /** The way in, from beyond the edge of the map to the ship's place (its last point). */
  way: P2[];
  /**
   * How far along `way` its last run begins: from there to the berth it sails straight, already at the
   * heading it lies at, so it never swings beside a pier; leaving, it backs out that run before it turns.
   */
  run: number;
}

/** A column of open water (no land, no block standing in it). */
export function openWater(shape: ShapePlan, x: number, z: number): boolean {
  if (x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z) return true;
  if (shape.terrain.height[columnIndex(x, z)] !== 0) return false;
  return !shape.kinds.has(key(x, 0, z)) && !shape.kinds.has(key(x, 1, z));
}

/** Every column a hull covers at a pose is open water (hull: half its length, half its beam). */
export function hullFits(shape: ShapePlan, x: number, z: number, yaw: number, half: number, beam: number): boolean {
  const sx = Math.sin(yaw), cz = Math.cos(yaw);
  for (let a = -half; a <= half + 1e-6; a += 0.4) {
    for (const w of [-beam, 0, beam]) {
      if (!openWater(shape, Math.floor(x + sx * a + cz * w), Math.floor(z + cz * a - sx * w))) return false;
    }
  }
  return true;
}

/** The middle of the town: the mean of its buildings' cells (the map's middle if none). */
export function townMiddle(shape: ShapePlan): P2 {
  let x = 0, z = 0, n = 0;
  for (const [c] of shape.kinds) {
    x += keyX(c) + 0.5;
    z += keyZ(c) + 0.5;
    n++;
  }
  return n ? { x: x / n, z: z / n } : { x: SIZE_X / 2, z: SIZE_Z / 2 };
}

/** A cog's half length and half beam (the hull as drawn: 3.9 by 1.5), for the fits. */
const HALF = 1.95, BEAM = 0.75;

/**
 * The way to a berth (x, z, lying at yaw): a straight last run of three to nine columns at the heading it
 * will lie at (or the opposite: it may lie either way), from a place with room to turn about, and before
 * that a way in from the edge with room for the hull all along. Every pose along it is checked. Null when
 * no way is clear.
 */
function approach(shape: ShapePlan, x: number, z: number, yaw: number, fits: (x: number, z: number, yaw: number) => boolean): { yaw: number; way: P2[]; run: number } | null {
  for (const flip of [0, Math.PI]) {
    const y = yaw + flip;
    const fx = Math.sin(y), fz = Math.cos(y);
    if (!fits(x, z, y)) continue;
    for (let d = 3; d <= 9; d++) {
      const px = x - fx * d, pz = z - fz * d;
      // Room at its head to turn about (it comes in from any side and leaves the other way).
      if (![0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].every((a) => fits(px, pz, y + a))) continue;
      let straight = true;
      for (let k = 0; k <= d && straight; k += 0.3) straight = fits(px + fx * k, pz + fz * k, y);
      if (!straight) continue;
      const w = wayIn(shape, px, pz);
      if (!w) continue;
      const line = new Line(w);
      let clear = true;
      for (let s = 0; s < line.length - 0.5 && clear; s += 0.3) {
        const q = line.at(s);
        if (q.x < 0 || q.z < 0 || q.x > SIZE_X || q.z > SIZE_Z) continue;
        clear = hullFits(shape, q.x, q.z, q.yaw, HALF * 0.9, BEAM * 0.85);
      }
      if (!clear) continue;
      return { yaw: y, way: [...w, { x, z }], run: line.length };
    }
  }
  return null;
}

/**
 * The berth for a gift ship: alongside the pier nearest the town's middle when a cog fits beside its
 * head, else anchored off the pier's head or the beach nearest the town's middle; only shores `reach`
 * allows (one the town's ways join to the square). Null when the island has no shore a ship can reach.
 */
export function findBerth(shape: ShapePlan, near?: P2, reach: (shoreCell: number) => boolean = () => true, avoid: readonly P2[] = []): Berth | null {
  const mid = near ?? townMiddle(shape);
  // Keeps clear of other ships lying there (a gift ship still at its berth when the next comes).
  const fits = (x: number, z: number, yaw: number): boolean => hullFits(shape, x, z, yaw, HALF, BEAM) && avoid.every((a) => Math.hypot(a.x - x, a.z - z) > 3.6);
  // Piers: dock cells; a head is a dock with open water on three sides or more. Nearest the middle first.
  const heads: { x: number; z: number; dir: number; d: number }[] = [];
  for (const [c, k] of shape.kinds) {
    if (k !== 'dock' || keyY(c) !== 0) continue;
    const x = keyX(c), z = keyZ(c);
    let open = 0, dir = -1;
    for (let d = 0; d < 4; d++) {
      const [dx, dz] = DIR4[d]!;
      if (openWater(shape, x + dx, z + dz)) {
        open++;
        // The way out along the pier: open water straight ahead and dock or land behind.
        const [bx, bz] = DIR4[(d + 2) % 4]!;
        if (!openWater(shape, x + bx, z + bz)) dir = d;
      }
    }
    if (open < 3 || dir < 0 || !reach(key(x, 1, z))) continue;
    heads.push({ x, z, dir, d: Math.hypot(x + 0.5 - mid.x, z + 0.5 - mid.z) });
  }
  heads.sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);
  for (const best of heads.slice(0, 12)) {
    const [dx, dz] = DIR4[best.dir]!;
    const yaw = Math.atan2(dx, dz);
    const hx = best.x + 0.5, hz = best.z + 0.5;
    const shore = { x: hx, y: CELL_H, z: hz };
    const shoreCell = key(best.x, 1, best.z);
    // Alongside: the hull beside the pier's head, bow out to sea, on whichever side has room.
    for (const side of [1, -1]) {
      const px = -dz * side, pz = dx * side;
      const x = hx + px * (0.5 + BEAM + 0.08) - dx * 0.4, z = hz + pz * (0.5 + BEAM + 0.08) - dz * 0.4;
      const a = approach(shape, x, z, yaw, fits);
      if (a) return { ship: { x, z, yaw: a.yaw }, alongside: true, shore, shoreCell, boatTo: { x: hx, z: hz }, way: a.way, run: a.run };
    }
    // Anchored off its head: the boat comes in to the head's side.
    for (let out = 3; out <= 7; out++) {
      const x = hx + dx * out, z = hz + dz * out;
      const a = approach(shape, x, z, yaw + Math.PI / 2, fits);
      if (a) return { ship: { x, z, yaw: a.yaw }, alongside: false, shore, shoreCell, boatTo: { x: hx + dx * 0.75, z: hz + dz * 0.75 }, way: a.way, run: a.run };
    }
  }
  // A beach: the lowest land beside open water, nearest the middle of the town first.
  const beaches: { x: number; z: number; dir: number; d: number }[] = [];
  for (let z = 1; z < SIZE_Z - 1; z++) {
    for (let x = 1; x < SIZE_X - 1; x++) {
      const h = shape.terrain.height[columnIndex(x, z)]!;
      if (h !== 1 || shape.kinds.has(key(x, 1, z)) || !reach(key(x, 1, z))) continue;
      for (let d = 0; d < 4; d++) {
        const [dx, dz] = DIR4[d]!;
        if (!openWater(shape, x + dx, z + dz) || !openWater(shape, x + 2 * dx, z + 2 * dz)) continue;
        beaches.push({ x, z, dir: d, d: Math.hypot(x + 0.5 - mid.x, z + 0.5 - mid.z) });
      }
    }
  }
  beaches.sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z || a.dir - b.dir);
  for (const beach of beaches.slice(0, 40)) {
    const [dx, dz] = DIR4[beach.dir]!;
    const bx = beach.x + 0.5, bz = beach.z + 0.5;
    for (let out = 4; out <= 9; out++) {
      const x = bx + dx * out, z = bz + dz * out;
      const a = approach(shape, x, z, Math.atan2(dx, dz) + Math.PI / 2, fits);
      if (a) return { ship: { x, z, yaw: a.yaw }, alongside: false, shore: { x: bx, y: CELL_H, z: bz }, shoreCell: key(beach.x, 1, beach.z), boatTo: { x: bx + dx * 0.9, z: bz + dz * 0.9 }, way: a.way, run: a.run };
    }
  }
  return null;
}

/**
 * The way in to a place on the water from beyond the edge of the map, through open water with room
 * for a hull (a search over columns: two columns of water all round preferred, one allowed at a cost,
 * a column with land or a dock beside it never, but at the very start). Null when there is none.
 */
export function wayIn(shape: ShapePlan, x: number, z: number): P2[] | null {
  const W = SIZE_X, H = SIZE_Z, n = W * H;
  const room = (cx: number, cz: number, r: number): boolean => {
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (!openWater(shape, cx + a, cz + b)) return false;
    return true;
  };
  const sx = Math.max(0, Math.min(W - 1, Math.floor(x))), sz = Math.max(0, Math.min(H - 1, Math.floor(z)));
  const cost = new Float64Array(n).fill(Infinity);
  const via = new Int32Array(n).fill(-1);
  const start = sx + sz * W;
  cost[start] = 0;
  // A small Dijkstra (48 × 48): a roomy column costs 1, a tight one 4.
  const open: number[] = [start];
  let end = -1;
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (cost[open[i]!]! < cost[open[bi]!]!) bi = i;
    const c = open[bi]!;
    open[bi] = open[open.length - 1]!;
    open.pop();
    const cx = c % W, cz = (c / W) | 0;
    if (cx === 0 || cz === 0 || cx === W - 1 || cz === H - 1) {
      end = c;
      break;
    }
    for (let d = 0; d < 8; d++) {
      const dx = [1, -1, 0, 0, 1, 1, -1, -1][d]!, dz = [0, 0, 1, -1, 1, -1, 1, -1][d]!;
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H || !openWater(shape, nx, nz)) continue;
      if (dx && dz && (!openWater(shape, cx + dx, cz) || !openWater(shape, cx, cz + dz))) continue;
      const k = nx + nz * W;
      // A hull is 1.5 wide and swings at the turns: two columns of water all round, or one at a high cost; never less.
      const wide = room(nx, nz, 2), roomy = wide || room(nx, nz, 1);
      if (!roomy && Math.hypot(nx - sx, nz - sz) > 1.5) continue;
      const step = (dx && dz ? 1.414 : 1) * (wide ? 1 : roomy ? 6 : 12);
      if (cost[c]! + step < cost[k]!) {
        if (cost[k] === Infinity) open.push(k);
        cost[k] = cost[c]! + step;
        via[k] = c;
      }
    }
  }
  if (end < 0) return null;
  const cells: P2[] = [];
  for (let c = end; c >= 0; c = via[c]!) cells.push({ x: (c % W) + 0.5, z: ((c / W) | 0) + 0.5 });
  // From the edge inward; out beyond the edge first, straight on from the edge's side.
  const e = cells[0]!;
  const ox = e.x < 1 ? -1 : e.x > W - 1 ? 1 : 0, oz = e.z < 1 ? -1 : e.z > H - 1 ? 1 : 0;
  const out: P2[] = [{ x: e.x + ox * 10, z: e.z + oz * 10 }];
  // Every other cell, smoothed by averaging with its neighbours: a ship's line, not a staircase.
  for (let i = 0; i < cells.length; i += 2) out.push(cells[i]!);
  out.push({ x, z });
  const smooth: P2[] = [out[0]!];
  for (let i = 1; i < out.length - 1; i++) smooth.push({ x: (out[i - 1]!.x + 2 * out[i]!.x + out[i + 1]!.x) / 4, z: (out[i - 1]!.z + 2 * out[i]!.z + out[i + 1]!.z) / 4 });
  smooth.push(out[out.length - 1]!);
  return smooth;
}

/** A line of points as a path with lengths, and the point and heading at a distance along it. */
export class Line {
  readonly lens: number[] = [0];
  constructor(readonly pts: readonly P2[]) {
    for (let i = 1; i < pts.length; i++) this.lens.push(this.lens[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z));
  }
  get length(): number {
    return this.lens[this.lens.length - 1]!;
  }
  at(s: number): { x: number; z: number; yaw: number } {
    const L = this.length;
    s = Math.max(0, Math.min(L, s));
    let i = 1;
    while (i < this.lens.length - 1 && this.lens[i]! < s) i++;
    const a = this.pts[i - 1]!, b = this.pts[i]!;
    const k = (s - this.lens[i - 1]!) / (this.lens[i]! - this.lens[i - 1]! || 1);
    // Heading from a little behind to a little ahead (smooth through the corners).
    const p = this.pointAt(Math.max(0, s - 0.6)), q = this.pointAt(Math.min(L, s + 0.6));
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(q.x - p.x, q.z - p.z) };
  }
  private pointAt(s: number): P2 {
    let i = 1;
    while (i < this.lens.length - 1 && this.lens[i]! < s) i++;
    const a = this.pts[i - 1]!, b = this.pts[i]!;
    const k = (s - this.lens[i - 1]!) / (this.lens[i]! - this.lens[i - 1]! || 1);
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
  }
}
