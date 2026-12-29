// A blasted building's pieces (Mischief). Owner: Mischief. Pure.
//
// What a blast tears off a building is cut from the building's own drawn
// geometry into chunks a third of a cell across: real bits of its wall with
// a window frame in them, of its roof in its own tiles, of its door. Each
// chunk has a resting place on the rubble heap (or in the water, for a
// dock), worked out from the structure's seed alone. The generator bakes the
// chunks there; the blast animation flies the very same chunks from where
// they were to where they rest, so when they land they become the heap.

import { CELL_H, columnIndex, DIR4, SEA_Y, type Dir4 } from '@/core/grid';
import { ruinFall } from '@/world/damage';
import { RUBBLE_REACH, rubbleColumns, shaftFall } from '@/world/rubble';
import { liesOn, WHOLE_REACH } from '@/world/stands';
import { hash, rand } from '@/core/rand';
import type { Mat4 } from '@/core/mat4';
import type { Structure } from '@/resolve/plan';
import { isDarkStone } from '@/core/whole';
import { MeshBuilder } from '@/gen/mesh';
import { DAMAGE_COLORS, DARK_DAMAGE, rgb, RUIN } from '@/style/damage';
import { crumbledAt, landsAt, pathAt, pathOf, restsAt, sectionAt, sectionOf, type Path, type Section } from './fall';
import { levelOf, planeAt, STONE_KINDS, TOPPLE_KINDS, type Column, type Plane, type Profile } from './field';
import { breakShaft, crumb, openEdges, type Shaft } from './masonry';
import { area, backOf, bounds, centroid, clip, normalOf, type Poly } from './poly';
import { Ground, middleOf, placed, pointsOf } from './settle';
import { about, between, multiplyRot, NO_TURN, turned, type Rot } from './turn';

export interface Chunk {
  /** The chunk where it was, in world space; both sides drawn. */
  polys: Poly[];
  /** Its centre where it was ... */
  from: [number, number, number];
  /** ... and where it comes to rest. */
  to: [number, number, number];
  /** The resting turn: about a level axis (axisX, 0, axisZ) by `tip`, then about up by `yaw`. */
  axisX: number;
  axisZ: number;
  tip: number;
  yaw: number;
  /** A stable number for the animation's own chance (spin, delay). */
  key: number;
  /** Falls over in one piece about a pivot (a tree, a pillar) instead of flying. */
  topple?: { pivot: [number, number, number]; drop?: number };
  /** How it lies at rest, as a turn about its middle (`from`); a chunk without one uses axis, tip and yaw. */
  lie?: Rot;
  /** Its way down, and the body it falls with until it breaks loose (a tower's top). */
  path?: Path;
  body?: Section | null;
  /** Its size (the longest way across). */
  size?: number;
  /** Thrown out along the ground, away from the foot: the first thing cleared when mending begins. */
  thrown?: boolean;
  /** Not there at rest: ground to dust as it landed, or gone under the water. */
  gone?: 'dust' | 'sunk';
}

/** Rotation about a unit level axis (ax, 0, az) by `a`, then about +y by `yaw`; as a column-major 3×3 in a Mat4. */
export function restRotation(ax: number, az: number, a: number, yaw: number): Mat4 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const t = 1 - c;
  // Rodrigues for axis (ax, 0, az).
  const r = [
    t * ax * ax + c, s * az, t * ax * az,
    -s * az, c, s * ax,
    t * ax * az, -s * ax, t * az * az + c,
  ];
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  // Y rotation (column-major): [cy, 0, -sy | 0, 1, 0 | sy, 0, cy]
  const y = [cy, 0, -sy, 0, 1, 0, sy, 0, cy];
  const m = new Array<number>(16).fill(0);
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 3; row++) {
      let v = 0;
      for (let k = 0; k < 3; k++) v += y[k * 3 + row]! * r[col * 3 + k]!;
      m[col * 4 + row] = v;
    }
  }
  m[15] = 1;
  return m;
}

/** The world matrix that takes a chunk from where it was to `t` of the way to its rest (t = 1: at rest). */
export function chunkMatrix(ch: Chunk, tip: number, yaw: number, at: readonly [number, number, number]): Mat4 {
  const m = restRotation(ch.axisX, ch.axisZ, tip, yaw);
  const [fx, fy, fz] = ch.from;
  if (ch.topple) {
    const [px, py, pz] = ch.topple.pivot;
    // About the pivot: x' = R (x − p) + p.
    m[12] = px - (m[0]! * px + m[4]! * py + m[8]! * pz);
    m[13] = py - (m[1]! * px + m[5]! * py + m[9]! * pz);
    m[14] = pz - (m[2]! * px + m[6]! * py + m[10]! * pz);
    // Into the water as it goes over: sinking by as much as it has turned.
    if (ch.topple.drop && ch.tip !== 0) m[13] -= ch.topple.drop * Math.max(0, Math.min(1.2, tip / ch.tip));
    return m;
  }
  // x' = R (x − from) + at
  m[12] = at[0] - (m[0]! * fx + m[4]! * fy + m[8]! * fz);
  m[13] = at[1] - (m[1]! * fx + m[5]! * fy + m[9]! * fz);
  m[14] = at[2] - (m[2]! * fx + m[6]! * fy + m[10]! * fz);
  return m;
}

export const restMatrix = (ch: Chunk): Mat4 => (ch.lie ? placed(ch.lie, ch.from, ch.to) : chunkMatrix(ch, ch.tip, ch.yaw, ch.to));

/** Where a chunk with a path is, at a time since the blast. */
export const flightMatrix = (ch: Chunk, t: number): Mat4 => pathAt(ch.path!, ch.body ?? null, ch.from, t);
export { landsAt, restsAt };

/**
 * Breaks what a blast took off into whole parts of the building, not crumbs: a slab of each wall face for
 * each storey (with its window frame, sill and door still on it), sometimes two faces together as a
 * corner; each slope of the roof as one piece; whatever stood on top (a chimney, a ridge) as one. A dock
 * (planks) is still broken into small pieces.
 */
function* partsOf(polys: readonly Poly[], prof: Profile): Generator<void, Map<string, Poly[]>> {
  const out = new Map<string, Poly[]>();
  const seed = prof.s.seed;
  const add = (k: string, p: Poly): void => {
    let l = out.get(k);
    if (!l) out.set(k, (l = []));
    l.push(p);
  };
  let n = 0;
  for (const q of polys) for (const p of byStorey(q, prof)) {
    if (++n % FACES_PART === 0) yield;
    const c = centroid(p);
    const col = prof.columnNear(c[0], c[2]);
    if (!col) continue;
    const ck = `${col.x},${col.z}`;
    const [nx, ny, nz] = normalOf(p);
    const ox = c[0] - (col.x + 0.5), oz = c[2] - (col.z + 0.5);
    if (c[1] > col.top - 0.02) {
      if (ny > 0.25 && Math.abs(nx) + Math.abs(nz) > 0.15) {
        // A roof slope: the half it faces.
        const side = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 'e' : 'w') : nz > 0 ? 's' : 'n';
        add(`roof:${ck}:${side}`, p);
      } else add(`top:${ck}`, p);
      continue;
    }
    // A wall slab: the face it is nearest, the storey it is in.
    const face = Math.abs(ox) > Math.abs(oz) ? (ox > 0 ? 1 : 3) : oz > 0 ? 2 : 0;
    const storey = Math.max(0, Math.floor((c[1] - col.base) / 0.8));
    // Now and then a face comes away with the next one round as a corner.
    const corner = rand(seed, 'corner', ck, storey, face) < 0.3 ? face - (face % 2) : face;
    add(`wall:${ck}:${storey}:${corner}`, p);
  }
  return out;
}

/** Faces worked on between two places a frame may end (Platform 33). */
const FACES_PART = 300;

/** A castle's parts are wide: its flat top breaks across both ways, most wall slabs down the middle. What stands on them (a merlon, a sill) goes whole with the side it is on. */
function* broken(parts: Map<string, Poly[]>, prof: Profile): Generator<void, Map<string, Poly[]>> {
  const out = new Map<string, Poly[]>();
  let n = 0;
  for (const [k, polys] of parts) {
    if ((n += polys.length) > FACES_PART / 2) {
      n = 0;
      yield;
    }
    const c = middleOf(polys);
    const col = prof.columnNear(c[0], c[2]);
    const r = (n: string): number => rand(prof.s.seed, 'break', k, n);
    const top = k.startsWith('top');
    if (!col || (!top && r('whole') < 0.3)) {
      out.set(k, polys);
      continue;
    }
    // Two rough lines, not quite square to the walls.
    const lines = [0, 1].map((i) => {
      const a = (i * Math.PI) / 2 + (r(`a${i}`) - 0.5) * 0.5;
      const nx = Math.cos(a), nz = Math.sin(a), off = (r(`o${i}`) - 0.5) * 0.24;
      return [nx, nz, -(nx * (col.x + 0.5) + nz * (col.z + 0.5) + off)] as const;
    });
    const groups = new Map<number, Poly[]>();
    for (const p of polys) {
      const g = groups.get(p.ink);
      if (g) g.push(p);
      else groups.set(p.ink, [p]);
    }
    const add = (at: string, p: Poly): void => {
      const l = out.get(`${k}:${at}`);
      if (l) l.push(p);
      else out.set(`${k}:${at}`, [p]);
    };
    for (const g of groups.values()) {
      const m = middleOf(g);
      if (sizeOf(g) < 0.45) {
        const at = lines.map(([a, b, d]) => (a * m[0] + b * m[2] + d <= 0 ? 0 : 1)).join('');
        for (const p of g) add(at, p);
        continue;
      }
      for (const p of g) for (let i = 0; i < 4; i++) {
        let q: Poly | null = p;
        for (const [j, [a, b, d]] of lines.entries()) if (q) q = (i >> j) & 1 ? clip(q, -a, 0, -b, -d) : clip(q, a, 0, b, d);
        if (q) add(`${i & 1}${i >> 1}`, q);
      }
    }
  }
  return out;
}

/** A wall face taller than a storey, cut at the floors: no piece is taller than the storey it came from. */
function byStorey(p: Poly, prof: Profile): Poly[] {
  const b = bounds(p);
  if (b[4] - b[1] < CELL_H * 1.02) return [p];
  const c = centroid(p);
  const col = prof.columnNear(c[0], c[2]);
  if (!col || b[1] > col.top - 0.02) return [p];
  const out: Poly[] = [];
  const k0 = Math.floor((b[1] - col.base + 1e-6) / CELL_H), k1 = Math.floor((Math.min(b[4], col.top) - col.base - 1e-6) / CELL_H);
  for (let k = k0; k <= k1; k++) {
    let q: Poly | null = p;
    if (k > k0) q = clip(q, 0, -1, 0, col.base + k * CELL_H);
    if (q && k < k1) q = clip(q, 0, 1, 0, -(col.base + (k + 1) * CELL_H));
    if (q) out.push(q);
  }
  return out;
}

/** Round things (a curved wall is many narrow faces): a back gives them depth; edge strips would only fight it. */
const ROUND = new Set<string>(['pillar', 'fountain']);

/** A thin surface made a solid piece: its back face set in by `t`, and every open edge closed by a strip. */
function thicken(polys: readonly Poly[], t: number, dark: readonly number[] | null, strips = true): Poly[] {
  const out: Poly[] = [...polys];
  // Only the piece's main surface (the wall, the roof slope) gets a back and edges; what stands on it
  // (a window frame, a sill) stays as it is.
  let dx = 0, dy = 0, dz = 0;
  for (const p of polys) {
    const a = area(p);
    const [nx, ny, nz] = normalOf(p);
    dx += nx * a;
    dy += ny * a;
    dz += nz * a;
  }
  const dl = Math.hypot(dx, dy, dz) || 1;
  const main = polys.filter((p) => {
    const [nx, ny, nz] = normalOf(p);
    return (nx * dx + ny * dy + nz * dz) / dl > 0.95;
  });
  // Already solid (a roof drawn with its underside): nothing to add.
  const backed = polys.some((p) => {
    const [nx, ny, nz] = normalOf(p);
    return (nx * dx + ny * dy + nz * dz) / dl < -0.9;
  });
  if (backed || main.length === 0) return out;
  // The back and the edges are one surface (one ink): the piece is outlined as a solid, not as strips.
  const inkArea = new Map<number, number>();
  for (const p of main) inkArea.set(p.ink, (inkArea.get(p.ink) ?? 0) + area(p));
  const ink = [...inkArea].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? polys[0]?.ink ?? 1;
  for (const p of main) out.push(backOf(p, t, dark, ink));
  for (const { a, b, poly: p } of strips ? openEdges(main) : []) {
    const [nx, ny, nz] = normalOf(p);
    const a2 = new Float64Array(a), b2 = new Float64Array(b);
    a2[0] = a[0]! - nx * t; a2[1] = a[1]! - ny * t; a2[2] = a[2]! - nz * t;
    b2[0] = b[0]! - nx * t; b2[1] = b[1]! - ny * t; b2[2] = b[2]! - nz * t;
    // The strip faces outward: across the edge, away from the polygon's middle.
    const ex = b[0]! - a[0]!, ey = b[1]! - a[1]!, ez = b[2]! - a[2]!;
    let sx = ey * nz - ez * ny, sy = ez * nx - ex * nz, sz = ex * ny - ey * nx;
    const l = Math.hypot(sx, sy, sz);
    if (l < 1e-6) continue;
    sx /= l; sy /= l; sz /= l;
    const quad = [b, a, a2, b2];
    const verts = quad.map((v) => {
      const q = new Float64Array(v);
      // Set in a hair from the edge, so the strip never lies in the plane of a face beside it.
      q[0] = v[0]! - sx * 0.006;
      q[1] = v[1]! - sy * 0.006;
      q[2] = v[2]! - sz * 0.006;
      q[3] = sx; q[4] = sy; q[5] = sz;
      if (dark) { q[6] = dark[0]!; q[7] = dark[1]!; q[8] = dark[2]!; }
      return q;
    });
    // Wind it so its face normal matches (sx, sy, sz).
    const u = [verts[1]![0]! - verts[0]![0]!, verts[1]![1]! - verts[0]![1]!, verts[1]![2]! - verts[0]![2]!];
    const w = [verts[2]![0]! - verts[0]![0]!, verts[2]![1]! - verts[0]![1]!, verts[2]![2]! - verts[0]![2]!];
    const cx = u[1]! * w[2]! - u[2]! * w[1]!, cy = u[2]! * w[0]! - u[0]! * w[2]!, cz = u[0]! * w[1]! - u[1]! * w[0]!;
    if (cx * sx + cy * sy + cz * sz < 0) verts.reverse();
    out.push({ v: verts, pattern: p.pattern, ink });
  }
  return out;
}

/** Cuts polygons into pieces no bigger than a chunk, on a grid offset by the structure's seed. */
function dice(polys: readonly Poly[], size: number, seed: number): Map<string, Poly[]> {
  const ox = rand(seed, 'dice-x') * size;
  const oy = rand(seed, 'dice-y') * size;
  const oz = rand(seed, 'dice-z') * size;
  const out = new Map<string, Poly[]>();
  const cutAxis = (list: Poly[], axis: 0 | 1 | 2, off: number): { piece: Poly; i: number }[] => {
    const res: { piece: Poly; i: number }[] = [];
    for (const p of list) {
      const b = bounds(p);
      const lo = b[axis]!;
      const hi = b[axis + 3]!;
      let i0 = Math.floor((lo - off + 1e-6) / size);
      const i1 = Math.max(i0, Math.floor((hi - off - 1e-6) / size));
      if (i1 < i0) i0 = i1;
      for (let i = i0; i <= i1; i++) {
        const a = [0, 0, 0];
        a[axis] = 1;
        let q: Poly | null = p;
        if (i1 > i0) {
          // keep off + i·size ≤ coord ≤ off + (i + 1)·size
          q = clip(q, -a[0]!, -a[1]!, -a[2]!, off + i * size);
          if (q) q = clip(q, a[0]!, a[1]!, a[2]!, -(off + (i + 1) * size));
        }
        if (q) res.push({ piece: q, i });
      }
    }
    return res;
  };
  for (const p of polys) {
    for (const { piece: px, i: ix } of cutAxis([p], 0, ox)) {
      for (const { piece: pz, i: iz } of cutAxis([px], 2, oz)) {
        for (const { piece, i: iy } of cutAxis([pz], 1, oy)) {
          const k = `${ix},${iy},${iz}`;
          let list = out.get(k);
          if (!list) out.set(k, (list = []));
          list.push(piece);
        }
      }
    }
  }
  return out;
}

function lowestAfter(polys: readonly Poly[], ch: Chunk): number {
  const m = restRotation(ch.axisX, ch.axisZ, ch.tip, ch.yaw);
  const [fx, fy, fz] = ch.from;
  let lo = Infinity;
  for (const p of polys) {
    for (const v of p.v) {
      const x = v[0]! - fx, y = v[1]! - fy, z = v[2]! - fz;
      const yy = m[1]! * x + m[5]! * y + m[9]! * z;
      if (yy < lo) lo = yy;
    }
  }
  return lo;
}

/** Height of a column's rubble heap above its wreck base, at a point. */
export function heapHeight(col: Column, x: number, z: number): number {
  const r = Math.hypot(x - (col.x + 0.5), z - (col.z + 0.5)) / col.heapR;
  return r >= 1 ? 0 : RUIN.heap * CELL_H * (col.heapR < 0.5 ? 0.4 : 1) * (1 - r * r);
}

/** What debrisOf needs to know of the building beyond its pieces. */
export interface Look {
  /** Ink groups that are its walls. */
  walls: ReadonlySet<number>;
  /** Its walls' own colour. */
  wall: readonly number[];
  /** Where it is broken. */
  field: (ix: number, iz: number) => Plane | null;
  shaft: Shaft | null;
}

/** A pile this high (units over the ground) takes no more: what would lie higher went to dust. */
const PILE = 1.15;

/**
 * The ground round a ruin that its pieces may come to lie on: its own wrecked columns (the heap, and the broken wall
 * round it), and the open ground beside it (for a fallen tower, along the way it fell). `sea` says where that is water.
 */
function groundOf(prof: Profile, look: Look, along: Dir4 | -1): { ground: Ground; sea: (x: number, z: number) => boolean; open: number } {
  const cols = [...prof.columns.values()];
  const r = along >= 0 ? RUBBLE_REACH + 1 : 2;
  const x0 = Math.min(...cols.map((c) => c.x)) - r, x1 = Math.max(...cols.map((c) => c.x)) + r + 1;
  const z0 = Math.min(...cols.map((c) => c.z)) - r, z1 = Math.max(...cols.map((c) => c.z)) + r + 1;
  const ground = new Ground(x0, z0, x1, z1);
  const water = new Set<number>();
  const T = RUIN.tile;
  const beside = (x: number, z: number, level: number): boolean => {
    if (prof.columns.has(prof.colKey(x, z))) return false;
    const g = prof.openGround(x, z, Math.max(level, SEA_Y));
    if (g === null) return false;
    const sea = prof.plan.terrain.height[columnIndex(x, z)] === 0;
    if (sea) water.add(prof.colKey(x, z));
    ground.column(x, z, () => g);
    return true;
  };
  for (const col of cols) {
    // Broken off well above the ground, a tower's top holds none of what fell; a house's floor does.
    const water0 = col.fell && !col.onHeap && col.wreckBase === SEA_Y;
    if (water0) {
      water.add(prof.colKey(col.x, col.z));
      ground.column(col.x, col.z, () => SEA_Y);
    } else if (col.stage >= 3 && !(look.shaft && col.wreckBase > col.base + 0.01)) {
      ground.column(col.x, col.z, (x, z) => {
        const h = col.wreckBase + heapHeight(col, x, z) + (col.onHeap ?? 0);
        const p = look.field(Math.floor(x / T), Math.floor(z / T));
        const edge = look.shaft ? Math.abs(Math.hypot(x - look.shaft.cx, z - look.shaft.cz) - 0.36) < 0.06 : Math.min(x - col.x, col.x + 1 - x, z - col.z, col.z + 1 - z) < 0.1 && DIR4.some(([dx, dz]) => !prof.columns.has(prof.colKey(col.x + dx, col.z + dz)));
        return p && edge ? Math.max(h, planeAt(p, x, z)) : h;
      });
    }
    if (col.stage >= 2) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (dx !== 0 || dz !== 0) beside(col.x + dx, col.z + dz, levelOf(col));
  }
  let open = 0;
  if (along >= 0) {
    const foot = cols[0]!;
    const [dx, dz] = DIR4[along]!;
    // Out along the way it fell, as far as nothing stands in the way.
    let clear = true;
    const wide = rubbleColumns(prof.s.cells[0]!, along as Dir4);
    for (let i = 1; i <= RUBBLE_REACH && clear; i++) {
      clear = beside(foot.x + dx * i, foot.z + dz * i, levelOf(foot));
      if (!clear) break;
      open = i;
      for (const [x, z] of wide) if ((x - foot.x) * dx + (z - foot.z) * dz === i && Math.abs((x - foot.x) * dz) + Math.abs((z - foot.z) * dx) === 1) beside(x, z, levelOf(foot));
    }
  }
  return { ground, sea: (x, z) => water.has(prof.colKey(Math.floor(x), Math.floor(z))), open };
}

/** The way a flat piece comes to lie from how it was turned: the shorter way over onto a face. */
function lieFlat(r0: Rot, thin: readonly number[], key: number): Rot {
  const n = turned(r0, thin);
  const up = Math.abs(n[1]) < 0.15 ? (rand(key, 'side') < 0.6 ? 1 : -1) : Math.sign(n[1]);
  const flat = multiplyRot(between(n, [0, up, 0]), r0);
  return multiplyRot(about([0, 1, 0], (rand(key, 'yaw') - 0.5) * 1.3), flat);
}

const sizeOf = (polys: readonly Poly[]): number => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of polys) for (const v of p.v) for (let i = 0; i < 3; i++) {
    lo[i] = Math.min(lo[i]!, v[i]!);
    hi[i] = Math.max(hi[i]!, v[i]!);
  }
  return Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!);
};

const NO_CHUNK = { axisX: 1, axisZ: 0, tip: 0, yaw: 0 } as const;

/** Lays a piece down and gives it its way there. */
function settleChunk(ch: Chunk, ground: Ground, sea: (x: number, z: number) => boolean, lie: Rot, places: [number, number][], way: { loose: number; p0: readonly [number, number, number]; r0: Rot; up: number; hop: number; spin?: number }, tall = PILE): void {
  const laid = ground.lay(pointsOf(ch.polys, ch.from), lie, places, tall);
  if (!laid) {
    // No room: it goes to dust where it comes down.
    const [x, z] = places.find(([a, b]) => !Number.isNaN(ground.bareAt(a, b))) ?? [way.p0[0], way.p0[2]];
    const g = ground.bareAt(x, z);
    ch.gone = 'dust';
    ch.lie = lie;
    ch.to = [x, Number.isNaN(g) ? way.p0[1] : g + 0.1, z];
  } else {
    ch.lie = laid.turn;
    ch.to = laid.at;
    if (sea(laid.at[0], laid.at[2])) ch.gone = 'sunk';
  }
  ch.path = pathOf({ ...way, to: ch.to, r1: ch.lie, sunk: ch.gone === 'sunk' });
}

/**
 * The chunks a blast makes of what it took off a structure (`removed`, from
 * the structure's own intact geometry), with their ways down and their resting places.
 */
export function debrisOf(removed: readonly Poly[], prof: Profile, look: Look): Chunk[] {
  const g = debrisSteps(removed, prof, look);
  for (;;) {
    const n = g.next();
    if (n.done) return n.value;
  }
}

/** debrisOf a little at a time: a yield wherever a frame may end (every few pieces). */
export function* debrisSteps(removed: readonly Poly[], prof: Profile, look: Look): Generator<void, Chunk[]> {
  const seed = prof.s.seed;
  if (removed.length === 0) return [];
  // A tree or a pillar blown down falls over in one piece, toward open ground.
  if (TOPPLE_KINDS.has(prof.s.kind)) {
    const col = [...prof.columns.values()][0]!;
    if (col.stage === 3) return [toppleOf(removed, col, prof)];
  }
  if (prof.s.kind === 'dock') return planksOf(removed, prof);
  if (look.shaft && look.shaft.col.stage === 3) return yield* shaftDebris(removed, prof, look, look.shaft);
  const out: Chunk[] = [];
  const { ground, sea } = groundOf(prof, look, -1);
  yield;
  const pieces: { k: string; polys: Poly[]; thin: readonly number[] }[] = [];
  if (look.shaft) for (const p of yield* breakShaft(removed, prof, look.shaft, look.walls, shaftColors(look.wall, prof.s), inkOf(prof))) pieces.push({ k: p.id, polys: p.polys, thin: p.thin });
  else {
    const parts = yield* partsOf(removed, prof);
    let n = 0;
    for (const [k, polys] of prof.s.kind === 'marble' ? yield* broken(parts, prof) : parts) {
      if ((n += polys.length) > FACES_PART / 2) {
        n = 0;
        yield;
      }
      const dark = [polys[0]!.v[0]![6]! * 0.8, polys[0]!.v[0]![7]! * 0.8, polys[0]!.v[0]![8]! * 0.8];
      // A real piece has depth: a wall slab its thickness, a roof its boards.
      pieces.push({ k, polys: thicken(polys, k.startsWith('roof') ? 0.05 : prof.s.kind === 'marble' ? 0.16 : STONE_KINDS.has(prof.s.kind) ? 0.12 : 0.08, dark, !ROUND.has(prof.s.kind)), thin: thinOf(polys) });
    }
    yield;
  }
  const made: { ch: Chunk; thin: readonly number[]; col: Column | null }[] = [];
  let faces = 0;
  for (const { k, polys, thin } of pieces) {
    const from = middleOf(polys);
    made.push({ ch: { ...NO_CHUNK, polys, from, to: from, key: hash(seed, 'chunk', k), size: sizeOf(polys) } as Chunk, thin, col: prof.columnNear(from[0], from[2]) });
    if ((faces += polys.length) <= FACES_PART / 2) continue;
    faces = 0;
    yield;
  }
  // From the bottom up, as they come down.
  made.sort((a, b) => a.ch.from[1] - b.ch.from[1] || a.ch.key - b.ch.key);
  yield;
  for (const [i, { ch, thin, col }] of made.entries()) {
    if (i % 4 === 3) yield;
    if (!col) continue;
    const r = (n: string): number => rand(ch.key, n);
    const tri = (a: string): number => (r(a) + r(`${a}2`)) / 2;
    const places: [number, number][] = [];
    const bite = col.stage < 3;
    const dx = ch.from[0] - (col.x + 0.5), dz = ch.from[2] - (col.z + 0.5);
    if (bite) {
      // A bite off the top falls to the foot of the wall on its own side.
      let side = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1];
      // (Off a castle's wall outward, not along it onto the edge of the breach.)
      if (prof.s.kind === 'marble' && prof.columns.has(prof.colKey(col.x + side[0]!, col.z + side[1]!))) {
        const out = DIR4.filter(([ox, oz]) => !Number.isNaN(ground.bareAt(col.x + 0.5 + ox, col.z + 0.5 + oz)) && !prof.columns.has(prof.colKey(col.x + ox, col.z + oz)));
        side = [...(out.sort((a, b) => b[0] * dx + b[1] * dz - a[0] * dx - a[1] * dz)[0] ?? side)];
      }
      for (let i = 0; i < 4; i++) {
        const far = 0.66 + r(`far${i}`) * 0.5, over = (r(`tx${i}`) - 0.5) * 0.7;
        // (A big one needs the width of the ground there.)
        if (i === 0 && ch.size! > 0.6) places.push([col.x + 0.5 + side[0]!, col.z + 0.5 + side[1]!]);
        places.push([col.x + 0.5 + side[0]! * far + (side[0] === 0 ? over : 0), col.z + 0.5 + side[1]! * far + (side[1] === 0 ? over : 0)]);
      }
    } else {
      // Onto the heap, spilling onto open ground beside it.
      const s = RUIN.spill;
      for (let i = 0; i < 8; i++) places.push([col.x - s + (1 + 2 * s) * tri(`tx${i}`), col.z - s + (1 + 2 * s) * tri(`tz${i}`)]);
      // A big one slides off, out on its own side, and lies against it.
      const a0 = Math.atan2(dz, dx);
      // High up, over the edge on an open side and down to the foot of the wall.
      const high = DIR4.filter(([ox, oz]) => col.wreckBase - ground.bareAt(col.x + 0.5 + ox, col.z + 0.5 + oz) > 0.7);
      high.sort((a, b) => b[0] * dx + b[1] * dz - a[0] * dx - a[1] * dz);
      // (What stays up there lies well in from the edge.)
      const room = Math.max(0, 0.42 - ch.size! / 2);
      if (high.length > 0) for (const p of places) {
        p[0] = Math.max(col.x + 0.5 - room, Math.min(col.x + 0.5 + room, p[0]));
        p[1] = Math.max(col.z + 0.5 - room, Math.min(col.z + 0.5 + room, p[1]));
      }
      if (high.length > 0 && (ch.size! > 0.45 || r('over') < 0.4)) {
        places.length = 0;
        for (let i = 0; i < 8; i++) {
          const [ox, oz] = high[i < 6 ? 0 : high.length > 1 ? 1 : 0]!;
          const far = 0.5 + Math.min(0.62, ch.size! * 0.5 + 0.05 + r(`hd${i}`) * 0.4), over = (r(`ht${i}`) - 0.5) * (1.1 + i * 0.15);
          places.push([col.x + 0.5 + ox * far + (ox === 0 ? over : 0), col.z + 0.5 + oz * far + (oz === 0 ? over : 0)]);
        }
      }
      if (high.length === 0 && ch.size! > 0.45) for (let i = 0; i < 9; i++) {
        const a = a0 + (r(`oa${i}`) - 0.5) * (0.8 + i * 0.7), d = 0.62 + r(`od${i}`) * 0.4;
        places.push([col.x + 0.5 + Math.cos(a) * d, col.z + 0.5 + Math.sin(a) * d]);
      }
    }
    // What is near the break is thrown; what stood on it only drops.
    const above = ch.from[1] - (bite ? col.top - CELL_H : col.wreckBase);
    const thrown = bite || above < CELL_H;
    settleChunk(ch, ground, sea, lieFlat(NO_TURN, thin, ch.key), places, { loose: 0.03 + r('delay') * 0.05, p0: ch.from, r0: NO_TURN, up: thrown ? 1.2 + r('up') * 1.8 : 0, hop: 0.03 + r('hop') * 0.05 });
    // Nothing to land on beside it: it fell inside.
    if (ch.gone === 'dust' && bite) ch.to = ch.path!.to as [number, number, number];
    out.push(ch);
  }
  out.sort((a, b) => a.key - b.key);
  return out;
}

export const shaftColors = (wall: readonly number[], s: Structure): { broken: readonly number[]; inside: readonly number[] } => {
  const mix = (a: readonly number[], b: readonly number[], t: number): number[] => a.map((v, i) => v + (b[i]! - v) * t);
  const c = isDarkStone(s) ? DARK_DAMAGE : DAMAGE_COLORS;
  return { broken: mix(wall, rgb(c.broken), 0.75), inside: mix(wall, rgb(c.inside), 0.6) };
};

const inkOf = (prof: Profile): ((name: string) => number) => {
  const b = new MeshBuilder({ ink: prof.s.id });
  return (name) => b.inkOf(name);
};

/** The thin way through a flat piece: its faces' mean normal, by area. */
function thinOf(polys: readonly Poly[]): [number, number, number] {
  let x = 0, y = 0, z = 0;
  for (const p of polys) {
    const a = area(p), n = normalOf(p);
    x += n[0] * a;
    y += n[1] * a;
    z += n[2] * a;
  }
  const l = Math.hypot(x, y, z);
  return l < 1e-4 ? [0, 1, 0] : [x / l, y / l, z / l];
}

/** How far up from the break the blocks belong to the foot: they lie round it whichever way the rest went. */
const FOOT = 0.9;

/** A tower brought down: its top goes over as one, and breaks along the ground. */
function* shaftDebris(removed: readonly Poly[], prof: Profile, look: Look, sh: Shaft): Generator<void, Chunk[]> {
  const seed = prof.s.seed;
  const col = sh.col;
  let dir = shaftFall(prof.s, prof.plan.world) as number;
  const said = dir >= 0;
  if (!said) {
    // Not said (an old save's, the mallet's): the first open side from a seeded one, and no further than beside it.
    const start = Math.floor(rand(seed, 'topple') * 4);
    for (let i = 0; i < 4 && dir < 0; i++) {
      const [dx, dz] = DIR4[(start + i) % 4]!;
      if (prof.openGround(col.x + dx, col.z + dz, levelOf(col)) !== null) dir = ((start + i) % 4) as Dir4;
    }
  }
  const { ground, sea, open } = groundOf(prof, look, said ? (dir as Dir4) : -1);
  const [dx, dz] = dir >= 0 ? DIR4[dir as Dir4]! : [1, 0];
  const reach = said ? open : dir >= 0 ? 1 : 0;
  let top = -Infinity;
  for (const p of removed) for (const v of p.v) top = Math.max(top, v[1]!);
  const brk = col.wreckBase + CELL_H * 0.2;
  const low = col.wreckBase < col.base + 0.7;
  const length = top - brk;
  const body = sectionOf({
    dir: [dx, dz],
    x: sh.cx,
    z: sh.cz,
    break: brk,
    top,
    over: reach > 0,
    crumble: reach === 0 ? length : low ? Math.max(0, length - reach * 1.15) : 0,
    ground: (u) => {
      const g = ground.bareAt(sh.cx + dx * u, sh.cz + dz * u);
      if (!Number.isNaN(g) && u > 0.55) return g;
      const n = ground.bareAt(sh.cx + dx * 0.9, sh.cz + dz * 0.9);
      return Number.isNaN(n) ? levelOf(col) : n;
    },
  });
  const colors = shaftColors(look.wall, prof.s);
  const ink = inkOf(prof);
  yield;
  const pieces = yield* breakShaft(removed, prof, sh, look.walls, colors, ink);
  // And the small stuff between them.
  const crumbs = Math.min(16, 6 + Math.round(length * 1.5));
  for (let i = 0; i < crumbs; i++) {
    const k = hash(seed, 'crumb', i);
    const a = rand(k, 'a') * Math.PI * 2, y = brk + 0.1 + rand(k, 'y') * Math.max(0.1, Math.min(length, sh.capY - brk) - 0.2);
    pieces.push({ id: `crumb:${i}`, kind: 'crumb', thin: [0, 1, 0], polys: crumb(k, [sh.cx + Math.cos(a) * 0.32, y, sh.cz + Math.sin(a) * 0.32], 0.09 + rand(k, 'size') * 0.1, rand(k, 'c') < 0.5 ? look.wall : colors.broken, ink(`crumb:${i}`)) });
  }
  const made = pieces.map((p) => {
    const from = middleOf(p.polys);
    const h = from[1] - brk;
    return { p, h, foot: low && h < FOOT && p.kind !== 'cap', ch: { ...NO_CHUNK, polys: p.polys, from, to: from, key: hash(seed, 'block', p.id), size: sizeOf(p.polys), body } as Chunk };
  });
  // The foot's own blocks lie down first (they lie the same whichever way the rest went, so they stay put when
  // mending begins and the way is no longer kept), then the big ones, then what fell on them.
  made.sort((a, b) => Number(b.foot) - Number(a.foot) || Number(b.p.kind === 'cap') - Number(a.p.kind === 'cap') || (a.foot ? a.h - b.h : b.ch.size! - a.ch.size!) || a.ch.key - b.ch.key);
  const out: Chunk[] = [];
  yield;
  for (const [i, { p, h, foot, ch }] of made.entries()) {
    if (i % 4 === 3) yield;
    const r = (n: string): number => rand(ch.key, n);
    const loose = body.slid[body.slid.length - 1]! > 0 && h < body.slid[body.slid.length - 1]! ? crumbledAt(body, Math.max(0, h)) : body.strike;
    const at = sectionAt(body, loose, ch.from);
    const places: [number, number][] = [];
    if (foot) {
      // Out from the foot on the side it stood.
      const a0 = Math.atan2(ch.from[2] - sh.cz, ch.from[0] - sh.cx);
      for (let i = 0; i < 6; i++) {
        const a = a0 + (r(`a${i}`) - 0.5) * (0.6 + i * 0.35), d = 0.42 + r(`d${i}`) * 0.5;
        places.push([sh.cx + Math.cos(a) * d, sh.cz + Math.sin(a) * d]);
      }
    } else {
      const u0 = (at.at[0] - sh.cx) * dx + (at.at[2] - sh.cz) * dz, w0 = (at.at[0] - sh.cx) * -dz + (at.at[2] - sh.cz) * dx;
      const roll = p.kind === 'cap' ? 0.25 : p.kind === 'crumb' ? r('roll') * 0.9 : r('roll') * 0.3;
      for (let i = 0; i < 6; i++) {
        const j = 0.12 + i * 0.12;
        const u = Math.max(0.2, Math.min(reach + 0.35, u0 + roll + (r(`u${i}`) - 0.5) * 2 * j));
        const w = Math.max(-1.2, Math.min(1.2, w0 * 1.5 + (r(`w${i}`) - 0.5) * 2 * (j + (p.kind === 'crumb' ? 0.35 : 0.1))));
        places.push([sh.cx + dx * u - dz * w, sh.cz + dz * u + dx * w]);
      }
    }
    let lie: Rot;
    if (p.kind === 'cap') {
      // On its side, its point a little down.
      const axis = turned(at.turn, [0, 1, 0]);
      const l = Math.hypot(axis[0], axis[2]);
      const side = l > 0.2 ? [axis[0] / l, axis[2] / l] : [dx, dz];
      const flat = Math.hypot(1, 0.3);
      lie = multiplyRot(between(axis, [side[0]! / flat, -0.3 / flat, side[1]! / flat]), at.turn);
    } else if (p.kind === 'crumb') lie = multiplyRot(about([0, 1, 0], r('yaw') * 6), at.turn);
    else lie = lieFlat(foot ? NO_TURN : at.turn, p.thin, ch.key);
    settleChunk(ch, ground, sea, lie, places, {
      loose,
      p0: at.at,
      r0: at.turn,
      up: p.kind === 'crumb' ? 1.2 + r('up') * 1.6 : p.kind === 'cap' ? 0.5 : 0.35 + r('up') * 0.9,
      hop: (p.kind === 'cap' ? 0.05 : 0.03) + r('hop') * 0.05,
      spin: p.kind === 'crumb' ? (r('spin') < 0.5 ? -1 : 1) : 0,
    }, p.kind === 'cap' ? Infinity : PILE);
    ch.thrown = !foot;
    out.push(ch);
  }
  return out;
}

/**
 * (Fighting 39) A flag on its pole, a tree, a gun, when what it stood on goes: over it goes in one piece, the way the
 * blast blew, off the edge and down, and lies on whatever is there. `flat`: the thin way through it (a banner), to lie on.
 */
export function wholeFall(polys: Poly[], prof: Profile, flat: readonly number[] | null): Chunk {
  const { s, plan } = prof;
  const col = [...prof.columns.values()][0]!;
  const cell = s.cells[0]!;
  const from = middleOf(polys);
  const cx = col.x + 0.5, cz = col.z + 0.5, k = hash(s.seed, 'whole');
  const r = WHOLE_REACH, level = Math.round(col.base / CELL_H);
  const ground = new Ground(col.x - r, col.z - r, col.x + r + 1, col.z + r + 1);
  const water = new Set<number>();
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const on = liesOn(plan.world, plan.terrain, col.x + dx, col.z + dz, level);
    if (!on) continue;
    if (on.sea) water.add(prof.colKey(col.x + dx, col.z + dz));
    ground.column(col.x + dx, col.z + dz, () => on.y);
  }
  let top = -Infinity;
  for (const p of polys) for (const v of p.v) top = Math.max(top, v[1]!);
  const tall = top - col.base;
  const said = ruinFall(plan.world.blocks.get(cell)?.ruin);
  const first = said >= 0 ? said : Math.floor(rand(k, 'dir') * 4);
  const pts = pointsOf(polys, from);
  const over = (d: number): { dir: readonly [number, number]; lie: Rot } => {
    const [x, z] = DIR4[d]!;
    const a = Math.atan2(z, x) + (rand(k, 'way', d) - 0.5) * 0.7;
    const dir = [Math.cos(a), Math.sin(a)] as const;
    let lie = about([dir[1], 0, -dir[0]], Math.PI / 2);
    // The banner spread out on what it lies on.
    if (flat) {
      const n = turned(lie, flat);
      lie = multiplyRot(between(n, [0, n[1] < 0 ? -1 : 1, 0]), lie);
    }
    return { dir, lie };
  };
  let way = over(first), laid: ReturnType<Ground['lay']> = null;
  for (let i = 0; i < 4 && !laid; i++) {
    const w = over((first + [0, 1, 3, 2][i]!) % 4), [dx, dz] = w.dir;
    const places: [number, number][] = [];
    for (let j = 0; j < 5; j++) {
      const u = Math.max(0.35, tall * (0.75 - j * 0.12)), v = (rand(k, 'side', j) - 0.5) * 0.5;
      places.push([cx + dx * u - dz * v, cz + dz * u + dx * v]);
    }
    laid = ground.lay(pts, w.lie, places, Infinity);
    if (laid) way = w;
  }
  const ch: Chunk = { ...NO_CHUNK, polys, from, to: from, key: k, size: Math.max(tall, 0.5) };
  const [dx, dz] = way.dir;
  if (laid) {
    ch.lie = laid.turn;
    ch.to = laid.at;
    if (water.has(prof.colKey(Math.floor(laid.at[0]), Math.floor(laid.at[2])))) ch.gone = 'sunk';
  } else {
    // Walled in all round: it leans in the hole on the heap.
    const lean = about([dz, 0, -dx], 0.9);
    const up = turned(lean, [0, from[1] - col.base, 0]);
    ch.lie = lean;
    ch.to = [cx - dx * 0.3 + up[0], levelOf(col) + 0.1 + up[1], cz - dz * 0.3 + up[2]];
  }
  ch.body = sectionOf({
    dir: way.dir,
    x: cx,
    z: cz,
    break: col.base,
    top,
    crumble: 0,
    over: true,
    ground: (u) => {
      const g = ground.bareAt(cx + dx * u, cz + dz * u);
      return Number.isNaN(g) ? levelOf(col) : g;
    },
  });
  const loose = ch.body.strike, at = sectionAt(ch.body, loose, from);
  ch.path = pathOf({ loose, p0: at.at, r0: at.turn, up: 0.3, to: ch.to, r1: ch.lie, hop: 0.03, sunk: ch.gone === 'sunk' });
  return ch;
}

/** A dock's planks and slabs, dropping into the water and floating there. */
function planksOf(removed: readonly Poly[], prof: Profile): Chunk[] {
  const seed = prof.s.seed;
  const out: Chunk[] = [];
  for (const [k, polys] of dice(removed, RUIN.chunk, seed)) {
    const from = centroid({ v: polys.flatMap((p) => p.v), pattern: 0, ink: 0 });
    const col = prof.columnNear(from[0], from[2]);
    if (!col) continue;
    const key = hash(seed, 'chunk', k);
    const r = (n: string): number => rand(key, n);
    const phi = r('axis') * Math.PI * 2;
    const ch: Chunk = { polys: [], from, to: from, axisX: Math.cos(phi), axisZ: Math.sin(phi), tip: (r('tip') - 0.5) * 0.4, yaw: (r('yaw') - 0.5) * Math.PI * 1.6, key };
    const dark = polys.length ? [polys[0]!.v[0]![6]! * 0.8, polys[0]!.v[0]![7]! * 0.8, polys[0]!.v[0]![8]! * 0.8] : null;
    ch.polys = [...polys, ...polys.map((p) => backOf(p, 0.018, dark))];
    const lo = lowestAfter(ch.polys, ch);
    // A hair of height by the piece, so no two pieces ever lie in one plane.
    ch.to = [col.x + 0.5 + (r('tx') - 0.5) * 1.5, SEA_Y - 0.03 - lo - 0.025 + rand(key, 'lift') * 0.02, col.z + 0.5 + (r('tz') - 0.5) * 1.5];
    out.push(ch);
  }
  out.sort((a, b) => a.key - b.key);
  return out;
}

function toppleOf(removed: readonly Poly[], col: Column, prof: Profile): Chunk {
  const seed = prof.s.seed;
  const sides = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  const start = Math.floor(rand(seed, 'topple') * 4);
  let dir: readonly [number, number] = sides[start]!;
  // (Fighting 39) What it stood on is gone too: right over, any way, and down to where it lies.
  const any = rand(seed, 'topple') * Math.PI * 2;
  // Blown over by a blast: away from it (the ruin keeps the way). Otherwise toward open ground.
  const fell = ruinFall(prof.plan.world.blocks.get(prof.s.cells[0]!)?.ruin);
  if (col.fell) dir = [Math.cos(any), Math.sin(any)];
  else if (fell >= 0) dir = DIR4[fell]!;
  else {
    for (let i = 0; i < 4; i++) {
      const d = sides[(start + i) % 4]!;
      if (prof.openGround(col.x + d[0], col.z + d[1], col.wreckBase) !== null) {
        dir = d;
        break;
      }
    }
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of removed) for (const v of p.v) {
    lo = Math.min(lo, v[1]!);
    hi = Math.max(hi, v[1]!);
  }
  const pivot: [number, number, number] = [col.x + 0.5 + dir[0] * 0.12, lo, col.z + 0.5 + dir[1] * 0.12];
  // Tip over about the level axis across the fall, until it lies on the ground.
  const ax = -dir[1];
  const az = dir[0];
  const height = Math.max(0.2, hi - lo);
  const drop = col.fell ? Math.max(0, lo - col.wreckBase - (col.onHeap ?? 0)) : 0;
  const above = col.fell ? 0 : Math.max(0, lo - col.wreckBase);
  const tip = -(Math.PI / 2 - Math.atan2(above, height * 0.7)) * 0.97;
  const dark = removed.length ? [removed[0]!.v[0]![6]! * 0.8, removed[0]!.v[0]![7]! * 0.8, removed[0]!.v[0]![8]! * 0.8] : null;
  return {
    polys: [...removed, ...removed.map((p) => backOf(p, 0.012, dark))],
    from: pivot,
    to: pivot,
    axisX: ax,
    axisZ: az,
    tip,
    yaw: 0,
    key: hash(seed, 'topple'),
    topple: drop > 0 ? { pivot, drop } : { pivot },
  };
}

/**
 * A building on stilts (on a dock or a pier), or a pier's deck itself, knocked over by a blast (the owner:
 * "if a house is on stilts it should be able to maybe knock it over. The whole structure could fall
 * over"): the whole of it in one piece, over its foot on the side away from the blast (the way the ruin
 * keeps), into the water, where it comes to rest half sunk. `tip` how far it goes over (radians), `drop`
 * how far it sinks as it does.
 */
export function afloatTopple(polys: readonly Poly[], prof: Profile, tip: number, drop: number): Chunk {
  const seed = prof.s.seed;
  const fell = ruinFall(prof.plan.world.blocks.get(prof.s.cells[0]!)?.ruin);
  const dir = DIR4[fell >= 0 ? fell : Math.floor(rand(seed, 'afloat-fall') * 4)]!;
  let lo = Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of polys) for (const v of p.v) {
    lo = Math.min(lo, v[1]!);
    x0 = Math.min(x0, v[0]!);
    x1 = Math.max(x1, v[0]!);
    z0 = Math.min(z0, v[2]!);
    z1 = Math.max(z1, v[2]!);
  }
  // The edge of its footprint on the falling side, at its foot.
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const pivot: [number, number, number] = [dir[0] > 0 ? x1 : dir[0] < 0 ? x0 : cx, lo, dir[1] > 0 ? z1 : dir[1] < 0 ? z0 : cz];
  const dark = polys.length ? [polys[0]!.v[0]![6]! * 0.8, polys[0]!.v[0]![7]! * 0.8, polys[0]!.v[0]![8]! * 0.8] : null;
  return {
    polys: [...polys, ...polys.map((p) => backOf(p, 0.012, dark))],
    from: pivot,
    to: pivot,
    axisX: -dir[1],
    axisZ: dir[0],
    tip: -tip,
    yaw: 0,
    key: hash(seed, 'afloat-topple'),
    topple: { pivot, drop },
  };
}

/** The water a fallen wreck lies in (for its drop). */
export const WATER_Y = SEA_Y;
