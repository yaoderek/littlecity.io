// The terrain layer (Look, Stage 1): the floating slab, the sea and the
// island, one mesh per 16 × 16 chunk (design section 6, "Look").
//
// The island is stepped terraces, one per height level, and their outlines
// are ROUNDED, not stair-stepped squares. How:
//
//   Level L's terrace is the set of columns with height >= L. Its outline
//   runs along cell borders, so rounding it only changes the picture near
//   grid vertices. Each cell is therefore cut into four quarter tiles (one
//   per corner), and a quarter's shape depends only on which of the four
//   cells around its grid vertex are in the terrace:
//
//     one cell in, alone      a convex corner: the cell's corner is rounded off
//     three in, one out       a concave corner: a fillet grows into the empty cell
//     anything else           the plain square (or nothing)
//
//   That is all there is to it, it is local (a chunk needs only its cells
//   and a one-cell border), and tiles meet without T-junctions. Outline
//   points then wander a little (seeded, smooth) so no edge is ruler-straight.
//
// A corner radius of 0.5 turns a one-cell stair into an S-curve. Where a
// block or floor stands on a corner cell the corner is squared (a small
// radius), so nothing overhangs a rounded edge: the ground follows the town.
//
// Sides: a bank one level high is earth with a grass lip; a drop of two or
// more is rock; sand slopes into the water as a beach. Tops: grass and sand
// share one surface (the shader draws the wobbly border between them from
// the `edge` attribute, see PATTERN.grass), so beaches have no grid in them.
//
// The sea is one flat sheet at SEA_Y whose `edge` attribute is the distance
// to the shore: the water pattern draws shallows and foam rings from it.

import { CELL_H, columnIndex, inColumnBounds, key, SEA_Y, SIZE_X, SIZE_Z, type Chunk } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { hashCombine, rand } from '@/core/rand';
import { styleVersion } from '@/core/style';
import { MAT, type Terrain, type World } from '@/core/world';
import type { ShapePlan } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';
import { terraceGrass, TERRAIN } from '@/style/terrain';
import { steepRock } from '@/terrain/steep';
import { MAT_RIVER } from '@/terrain/terrain2';
import { defineLayer } from '../api';
import { movedColumns } from '@/terrain/moved';
import { Crag, cragHash, standsIn, TOWN_REACH } from './crag';
import { Sheets } from './sheets';
import { EDGE_FAR, mergeMeshes, MeshBuilder, parseColor, PATTERN, type MeshData } from '../mesh';

/** Segments in a quarter-circle of outline. */
const ARC = 6;
/** Sea vertices per cell side near the shore. */
const SEA_GRID = 4;
/** `edge` on open water: far beyond the reach of the shore marks. */
const SEA_FAR = 4;
/**
 * Terrain never rises above this level (design section 6: 6 on generator 1, 10 on a steep island of generator 2;
 * World 10b: 16 on the Empire's chart, whose mountains were drawn cut flat at 10 with what stood on them afloat;
 * World 17: 24, its summits, src/world/big/geography/ridges.ts RIDGE_TOP).
 * A Free island never passes 10, so its mesh is the same.
 */
const MAX_LEVEL = 24;
/** The shore's foot ends this far under the surface. */
const UNDER_SEA = 0.12;

type Pt = readonly [number, number];
type Shore = 'rock' | 'earth' | 'sand';
/** What a stretch of bank is like. The numbers blend from one stretch to the next round a corner. */
interface BankMix {
  /** How far the foot of the bank stands out from its top. */
  run: number;
  /** 0 earth to 1 rock. The shader draws the wandering border between them (PATTERN.rock reads `edge`). */
  rock: number;
  /** 0 to 1: a grass lip caps it. */
  lip: number;
  /** 0 to 1: a ledge may jut out at the top of this level (a tall face carries one or two). */
  shelf: number;
}
interface EdgeKind extends BankMix {
  shore: Shore;
}
const HARDNESS: Record<Shore, number> = { sand: 0, earth: 1, rock: 2 };
const blend = (a: BankMix, b: BankMix, t: number): BankMix => ({
  run: a.run + (b.run - a.run) * t,
  rock: a.rock + (b.rock - a.rock) * t,
  lip: a.lip + (b.lip - a.lip) * t,
  shelf: a.shelf + (b.shelf - a.shelf) * t,
});

/**
 * What the ground asked about the town while a column was drawn, each question with its answer (one
 * number): the column looks the same for as long as every one of them still has that answer.
 */
interface Asked {
  /** Where the questions of the column being drawn go. */
  list: Set<number> | null;
}
/**
 * A question with its answer as one number: a corner's (is it squared?) is 0 or more; a column's (does something stand in
 * it, from level lo up to below hi, each under 32?) is under 0. (World 17: they were told apart by size, which the wide
 * chart's corners outgrew, and lo and hi were kept to 16.) Every one fits an Int32Array on a chart of 1024.
 */
const builtQ = (col: number, lo: number, hi: number, yes: boolean): number => -1 - (((col * 32 + lo) * 32 + hi) * 2 + (yes ? 1 : 0));

interface Ground {
  seed: number;
  h(x: number, z: number): number;
  mat(x: number, z: number): number;
  /** Corner radius of the level-L outline at grid vertex (vx, vz). */
  radius(vx: number, vz: number, level: number): number;
  /**
   * 0 to 1: how far the corner at grid vertex (vx, vz) is cut straight instead of rounded. A corner
   * of a diagonal staircase along a river (generator 2) is cut on the chord between the two edge
   * midpoints, so the steps chain into one straight bank instead of a row of scallops.
   */
  straight(vx: number, vz: number, level: number): number;
  /** Moves an outline point off the grid a little. */
  warp(x: number, z: number): Pt;
  /** True if a block or floor stands in column (x, z) anywhere from level `lo` up to below `hi`. */
  built(x: number, z: number, lo: number, hi: number): boolean;
  /** How far a ledge juts out at the top of a level at an outline point, where one is allowed (0 to 1). */
  shelf(x: number, z: number, level: number): number;
  /** True if a question noted in `Asked` still has the answer noted with it. */
  holds(question: number): boolean;
}

/** Smooth seeded noise in [0, 1]. */
function vnoise(seed: number, x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = rand(seed, ix, iz), b = rand(seed, ix + 1, iz), c = rand(seed, ix, iz + 1), d = rand(seed, ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/** True if something rests on, or stands in the way of, this cell's corner at a level. */
function mustSquare(t: Terrain, w: World, x: number, z: number, level: number): boolean {
  if (!inColumnBounds(x, z)) return false;
  const here = t.height[columnIndex(x, z)]!;
  if (here === level) return w.blocks.has(key(x, level, z)) || w.floors.has(key(x, level, z));
  if (here < level) {
    // A lower cell: a fillet of the higher terrace would grow into it.
    for (let y = here; y < level; y++) if (w.blocks.has(key(x, y, z))) return true;
  }
  return false;
}

function groundOf(plan: ShapePlan, asked?: Asked): Ground {
  const t = plan.terrain;
  const w = plan.world;
  const seed = t.seed;
  const h = (x: number, z: number): number => (inColumnBounds(x, z) ? t.height[columnIndex(x, z)]! : 0);
  const river = (x: number, z: number): boolean => inColumnBounds(x, z) && t.material[columnIndex(x, z)] === MAT_RIVER;
  /** A corner of a one-step diagonal staircase whose open side is a river (see Ground.straight). */
  const straightAt = (vx: number, vz: number, level: number): number => {
    const inn = (x: number, z: number): boolean => h(x, z) >= level;
    const cells: [number, number][] = [[vx - 1, vz - 1], [vx, vz - 1], [vx - 1, vz], [vx, vz]];
    let count = 0, wet = false;
    for (const [x, z] of cells) {
      if (inn(x, z)) count++;
      else if (river(x, z)) wet = true;
    }
    if (!wet || (count !== 1 && count !== 3)) return 0;
    const convex = count === 1;
    const [ox, oz] = cells.find(([x, z]) => inn(x, z) === convex)!;
    const sx = ox === vx - 1 ? 1 : -1, sz = oz === vz - 1 ? 1 : -1;
    // The corners at the far ends of the two edges from here must be the other kind: the stair goes on.
    const same = (x: number, z: number): boolean => inn(x, z) === convex;
    const a = same(ox, oz - sz) && same(ox + sx, oz - sz);
    const b = same(ox - sx, oz) && same(ox - sx, oz + sz);
    return a && b ? 1 : a || b ? 0.6 : 0;
  };
  // Everything the ground reads of the town (the rest is the island's own) is one of two questions: is
  // this corner squared, and does something stand in this column. Both are noted (see Asked).
  // (Platform 18) Noted a page of 4096 corners at a time, a page made when first asked: on the big world's 1024
  // chart the whole table was 11.5 MB, made again for every few rows of a chunk streamed in (gigabytes a minute).
  const corners: (Uint8Array | undefined)[] = [];
  const cornersN = (SIZE_X + 1) * (SIZE_Z + 1) * (MAX_LEVEL + 1);
  const squaredAt = (q: number): boolean => {
    if (!(q >= 0 && q < cornersN)) return false; // off the table: never squared, as the whole table read it
    const page = (corners[q >> 12] ??= new Uint8Array(4096));
    let a = page[q & 4095]!;
    if (a === 0) {
      const vx = q % (SIZE_X + 1), vz = Math.floor(q / (SIZE_X + 1)) % (SIZE_Z + 1), level = Math.floor(q / ((SIZE_X + 1) * (SIZE_Z + 1)));
      const yes = mustSquare(t, w, vx - 1, vz - 1, level) || mustSquare(t, w, vx, vz - 1, level) || mustSquare(t, w, vx - 1, vz, level) || mustSquare(t, w, vx, vz, level);
      page[q & 4095] = a = yes ? 2 : 1;
    }
    return a === 2;
  };
  /** True if the corner of the level-L outline at a grid vertex is squared for what stands there. */
  const squared = (vx: number, vz: number, level: number): boolean => {
    const q = vx + (SIZE_X + 1) * (vz + (SIZE_Z + 1) * level);
    const yes = squaredAt(q);
    asked?.list?.add(q * 2 + (yes ? 1 : 0));
    return yes;
  };
  const builtIn = (x: number, z: number, lo: number, hi: number): boolean => {
    if (w.floors.has(key(x, lo, z))) return true;
    for (let y = lo; y < hi; y++) if (w.blocks.has(key(x, y, z))) return true;
    return false;
  };
  return {
    seed,
    h,
    mat: (x, z) => (inColumnBounds(x, z) ? t.material[columnIndex(x, z)]! : MAT.water),
    radius(vx, vz, level) {
      if (squared(vx, vz, level)) return Math.min(TERRAIN.radiusBuilt, TERRAIN.radius);
      const r = Math.max(0.05, TERRAIN.radius - TERRAIN.radiusVary * rand(seed, 'r', vx, vz));
      const st = straightAt(vx, vz, level);
      return st > 0 ? r + (0.5 - r) * st : r;
    },
    straight(vx, vz, level) {
      return squared(vx, vz, level) ? 0 : straightAt(vx, vz, level);
    },
    warp(x, z) {
      const a = TERRAIN.wobble * 2;
      return [x + (vnoise(seed ^ 0x51, x * 0.83, z * 0.83) - 0.5) * a, z + (vnoise(seed ^ 0xa7, x * 0.83, z * 0.83) - 0.5) * a];
    },
    built(x, z, lo, hi) {
      if (!inColumnBounds(x, z)) return false;
      const yes = builtIn(x, z, lo, hi);
      asked?.list?.add(builtQ(columnIndex(x, z), lo, hi, yes));
      return yes;
    },
    shelf(x, z, level) {
      // Ledges come and go along a face: a slow noise, cut so that about a third of a face has one.
      const n = vnoise(seed ^ (0x1ed + level * 977), x * 0.5, z * 0.5);
      const t = Math.min(1, Math.max(0, (n - 0.5) / 0.2));
      return t * t * (3 - 2 * t);
    },
    holds(question) {
      if (question >= 0) return squaredAt(question >> 1) === ((question & 1) === 1);
      const v = -1 - question, q = v >>> 1, col = q >>> 10;
      return builtIn(col % SIZE_X, (col / SIZE_X) | 0, (q >>> 5) & 31, q & 31) === ((v & 1) === 1);
    },
  };
}

/** What the bank between a higher cell and a lower one is made of, at one level. */
function edgeKind(g: Ground, hx: number, hz: number, lx: number, lz: number, level: number): EdgeKind {
  const hi = g.h(hx, hz), lo = g.h(lx, lz);
  const m = g.mat(hx, hz);
  const shore: Shore = hi - lo >= 2 || m === MAT.rock ? 'rock' : m === MAT.sand ? 'sand' : 'earth';
  const atWater = level === 1 && lo === 0;
  // A grass bank one level above the water (a river bank; generator 1 always puts sand there) slopes in gently.
  const grassBank = atWater && hi === 1 && m === MAT.grass;
  const run = shore === 'sand' ? TERRAIN.beachRun : grassBank ? TERRAIN.bankRun : atWater ? TERRAIN.shoreRun : shore === 'earth' ? TERRAIN.earthRun : TERRAIN.rockRun;
  // A ledge partway up: only where the face carries on above this level, never at the waterline, and
  // never where something is built against the foot of the face.
  // A tall face carries one ledge, partway up, not one at every level: it reads as one cliff, not a stack.
  const ledgeLevel = lo + Math.max(1, Math.floor((hi - lo) / 2));
  const shelf = hi > level && level === ledgeLevel && !atWater && !g.built(lx, lz, lo, hi) ? 1 : 0;
  return { shore, run, rock: shore === 'rock' ? 1 : 0, lip: shore !== 'sand' && m === MAT.grass && hi === level ? 1 : 0, shelf };
}
const harder = (a: EdgeKind, b: EdgeKind): Shore => (HARDNESS[b.shore] > HARDNESS[a.shore] ? b.shore : a.shore);

// ───────────────────────────────────────────────────────────── emitters ──

/** A triangle that faces up, whatever order its corners come in. */
function upTri(b: MeshBuilder, p0: Vec3, p1: Vec3, p2: Vec3, e0: number, e1: number, e2: number): void {
  const cross = (p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2]);
  if (cross >= 0) b.tri(p0, p1, p2, { edge: [e0, e1, e2] });
  else b.tri(p0, p2, p1, { edge: [e0, e2, e1] });
}

/** A point of a terrace top: where it is, its "distance from sand" (the grass pattern's `edge`), and how rocky the ground is there. */
interface TopVert {
  p: Vec3;
  e: number;
  r: number;
}
const mixRgb = (a: readonly number[], c: readonly number[], t: number): [number, number, number] => [
  Math.round(a[0]! + (c[0]! - a[0]!) * t),
  Math.round(a[1]! + (c[1]! - a[1]!) * t),
  Math.round(a[2]! + (c[2]! - a[2]!) * t),
];
const lerpTop = (a: TopVert, c: TopVert, t: number): TopVert => ({
  p: [a.p[0] + (c.p[0] - a.p[0]) * t, a.p[1], a.p[2] + (c.p[2] - a.p[2]) * t],
  e: a.e + (c.e - a.e) * t,
  r: a.r + (c.r - a.r) * t,
});
/** Deepest split of a top triangle on its way to the rock border (0.5 / 2^n of a cell). */
const ROCK_DEPTH = 3;

/**
 * Rock or grass at a point of a terrace top: the rock field from the columns (0 to 1, smooth across
 * cells) moved by a wandering noise, less where a tuft of grass holds on. Rock where this is 0.5 or more.
 */
function rockiness(g: Ground, v: TopVert): number {
  const [x, , z] = v.p;
  const wander = (vnoise(g.seed ^ 0x3c1, x * 1.6, z * 1.6) - 0.5) + (vnoise(g.seed ^ 0x77d, x * 4.3, z * 4.3) - 0.5) * 0.35;
  const t = vnoise(g.seed ^ 0x5a9, x * 2.9, z * 2.9);
  const tuft = t > 0.74 ? (t - 0.74) * 4 * TERRAIN.rockTufts * 4 : 0;
  return v.r + wander * TERRAIN.rockWander - tuft;
}

/**
 * One triangle of a terrace top where rock meets grass: split finer near the border (only there),
 * then cut along it. Rock and grass are one ink group, so no line is drawn round a rock patch: the
 * border is a change of surface, rock going mossy and grass going dry toward it.
 */
function splitTop(b: MeshBuilder, g: Ground, level: number, a: TopVert, c: TopVert, d: TopVert, depth: number): void {
  const ra = rockiness(g, a), rc = rockiness(g, c), rd = rockiness(g, d);
  const lo = Math.min(ra, rc, rd), hi = Math.max(ra, rc, rd);
  // How much the noise can move inside a triangle this size.
  const margin = 1.1 * TERRAIN.rockWander * (0.5 / (1 << depth)) + 0.03;
  if (depth < ROCK_DEPTH && lo < 0.5 + margin && hi > 0.5 - margin) {
    const ac = lerpTop(a, c, 0.5), cd = lerpTop(c, d, 0.5), da = lerpTop(d, a, 0.5);
    splitTop(b, g, level, a, ac, da, depth + 1);
    splitTop(b, g, level, ac, c, cd, depth + 1);
    splitTop(b, g, level, da, cd, d, depth + 1);
    splitTop(b, g, level, ac, cd, da, depth + 1);
    return;
  }
  const vs = [a, c, d], rs = [ra, rc, rd];
  const rockPoly: [TopVert, number][] = [], grassPoly: [TopVert, number][] = [];
  for (let i = 0; i < 3; i++) {
    const p = vs[i]!, q = vs[(i + 1) % 3]!, rp = rs[i]!, rq = rs[(i + 1) % 3]!;
    (rp >= 0.5 ? rockPoly : grassPoly).push([p, rp]);
    if (rp >= 0.5 !== rq >= 0.5) {
      const cut = lerpTop(p, q, (0.5 - rp) / (rq - rp));
      rockPoly.push([cut, 0.5]);
      grassPoly.push([cut, 0.5]);
    }
  }
  const grass = terraceGrass(level), dry = parseColor(TERRAIN.grassDry), stone = parseColor(TERRAIN.rockTop), moss = parseColor(TERRAIN.rockMoss);
  const fan = (poly: [TopVert, number][], rock: boolean): void => {
    if (poly.length < 3) return;
    if (rock) b.setPattern(PATTERN.rock).setInk(`ground${level}`);
    else b.setPattern(PATTERN.grass).setInk(`ground${level}`);
    const col = ([v, r]: [TopVert, number]): [number, number, number] =>
      rock ? mixRgb(stone, moss, Math.min(1, Math.max(0, (0.78 - r) / 0.28)) * 0.55) : mixRgb(grass, dry, Math.min(1, Math.max(0, (r - 0.12) / 0.38)) * 0.8 * Math.min(1, v.e));
    for (let i = 1; i + 1 < poly.length; i++) {
      const p0 = poly[0]!, p1 = poly[i]!, p2 = poly[i + 1]!;
      const e = rock ? [EDGE_FAR, EDGE_FAR, EDGE_FAR] : [p0[0].e, p1[0].e, p2[0].e];
      const cross = (p1[0].p[2] - p0[0].p[2]) * (p2[0].p[0] - p0[0].p[0]) - (p1[0].p[0] - p0[0].p[0]) * (p2[0].p[2] - p0[0].p[2]);
      if (cross >= 0) b.tri(p0[0].p, p1[0].p, p2[0].p, { edge: e, colors: [col(p0), col(p1), col(p2)] });
      else b.tri(p0[0].p, p2[0].p, p1[0].p, { edge: [e[0]!, e[2]!, e[1]!], colors: [col(p0), col(p2), col(p1)] });
    }
  };
  fan(rockPoly, true);
  fan(grassPoly, false);
}

/** True where the quarter's outline turns a corner (a convex corner of this cell or a fillet in it). */
function convexOrFillet(inA: boolean, inB: boolean, inC: boolean, inD: boolean): boolean {
  return (inA && !inB && !inC) || (!inA && inB && inC && inD);
}

/** A wall strip between two outline points, facing along the given normals. */
function wallQuad(b: MeshBuilder, lo0: Vec3, lo1: Vec3, hi1: Vec3, hi0: Vec3, n0lo: Vec3, n1lo: Vec3, n1hi: Vec3, n0hi: Vec3, e0 = EDGE_FAR, e1 = EDGE_FAR): void {
  const ux = lo1[0] - lo0[0], uy = lo1[1] - lo0[1], uz = lo1[2] - lo0[2];
  const vx = hi0[0] - lo0[0], vy = hi0[1] - lo0[1], vz = hi0[2] - lo0[2];
  const facing = (uy * vz - uz * vy) * n0lo[0] + (uz * vx - ux * vz) * n0lo[1] + (ux * vy - uy * vx) * n0lo[2];
  // `edge` carries a per-point value up the wall (the bank's rockiness): e0 at the first point, e1 at the second.
  if (facing >= 0) b.quad(lo0, lo1, hi1, hi0, { normals: [n0lo, n1lo, n1hi, n0hi], edge: [e0, e1, e1, e0] });
  else b.quad(lo1, lo0, hi0, hi1, { normals: [n1lo, n0lo, n0hi, n1hi], edge: [e1, e0, e0, e1] });
}

interface WallPoint extends BankMix {
  /** The outline point (already warped), world x and z. */
  x: number;
  z: number;
  /** Outward unit normal in the ground plane. */
  nx: number;
  nz: number;
  /** How far a ledge juts out at the top of this level here (world units). */
  out: number;
}

/**
 * One stretch of bank: the strip from the foot up to the outline, its grass lip, and, on a tall
 * face, a ledge. Earth and rock are one surface (one ink group): each point says how rocky it is and
 * the rock pattern draws the border between them, so they interleave instead of meeting on a line.
 */
function emitBank(b: MeshBuilder, pts: readonly WallPoint[], shore: Shore, yb: number, yt: number, level: number): void {
  if (pts.length < 2) return;
  const sand = shore === 'sand';
  const lipOf = (w: WallPoint): number => {
    if (sand) return 0;
    const ledge = Math.min(1, w.out / 0.05);
    return Math.min(TERRAIN.turf * (1 - 0.4 * w.rock), (yt - yb) * 0.4) * Math.max(w.lip, ledge);
  };
  if (sand) b.setColor(PALETTE.sand).setPattern(PATTERN.sand).setInk(`ground${level}`);
  else b.setColor(PALETTE.rock).setPattern(PATTERN.rock).setInk('bank');
  const top = (w: WallPoint, y: number, extra = 0): Vec3 => [w.x + w.nx * (w.out + extra), y, w.z + w.nz * (w.out + extra)];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i]!, q = pts[i + 1]!;
    const slope = (w: WallPoint): Vec3 => {
      const rise = yt - lipOf(w) - yb;
      const len = Math.hypot(rise, w.run) || 1;
      return [(w.nx * rise) / len, w.run / len, (w.nz * rise) / len];
    };
    // A beach meets its top softly: the normal eases to "up" there, so no crease is inked.
    const crown = (w: WallPoint): Vec3 => (sand ? norm([w.nx * 0.5, 1, w.nz * 0.5]) : slope(w));
    wallQuad(b, top(p, yb, p.run), top(q, yb, q.run), top(q, yt - lipOf(q)), top(p, yt - lipOf(p)), slope(p), slope(q), crown(q), crown(p), sand ? EDGE_FAR : p.rock, sand ? EDGE_FAR : q.rock);
  }
  if (sand) return;
  b.setColor(PALETTE.grassSide).setPattern(PATTERN.none).setInk('turf');
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i]!, q = pts[i + 1]!;
    const lp = lipOf(p), lq = lipOf(q);
    if (lp < 0.004 && lq < 0.004) continue;
    const np: Vec3 = [p.nx, 0, p.nz], nq: Vec3 = [q.nx, 0, q.nz];
    const over = (l: number): number => TERRAIN.turfOut * Math.min(1, l / 0.03);
    wallQuad(b, top(p, yt - lp, over(lp)), top(q, yt - lq, over(lq)), top(q, yt), top(p, yt), np, nq, nq, np);
  }
  // The ledge's own top: a strip of grass between the face above and the lip.
  b.setColor(terraceGrass(level)).setPattern(PATTERN.grass).setInk(`ground${level}`);
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i]!, q = pts[i + 1]!;
    if (p.out < 0.004 && q.out < 0.004) continue;
    const p0: Vec3 = [p.x, yt, p.z], q0: Vec3 = [q.x, yt, q.z];
    upTri(b, p0, q0, top(q, yt), EDGE_FAR, EDGE_FAR, EDGE_FAR);
    upTri(b, p0, top(q, yt), top(p, yt), EDGE_FAR, EDGE_FAR, EDGE_FAR);
  }
}

function norm(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

/**
 * One quarter of one cell at one level: its piece of the terrace top and the
 * banks along its piece of the outline. (sx, sz) picks the corner: +1 is the
 * east or south one. Local coordinates (u, v) run 0–0.5 from the corner's
 * grid vertex into the cell.
 */
function emitQuarter(b: MeshBuilder, g: Ground, x: number, z: number, sx: number, sz: number, level: number, sheets: Sheets | null = null, crag: Crag | null = null): void {
  const hA = g.h(x, z), hB = g.h(x + sx, z), hC = g.h(x, z + sz), hD = g.h(x + sx, z + sz);
  const inA = hA >= level, inB = hB >= level, inC = hC >= level, inD = hD >= level;
  const fillet = !inA && inB && inC && inD;
  if (!inA && !fillet) return;
  if (hA > level && hB > level && hC > level && hD > level) return; // buried under the next terrace
  const vx = x + (sx > 0 ? 1 : 0), vz = z + (sz > 0 ? 1 : 0);
  const r = Math.min(0.5, g.radius(vx, vz, level));
  const yt = level * CELL_H;
  const world = (u: number, v: number, onOutline: boolean): Pt => {
    const px = vx - sx * u, pz = vz - sz * v;
    return onOutline ? g.warp(px, pz) : [px, pz];
  };

  // ── the top ────────────────────────────────────────────────────────────
  // "Distance from sand" at the quarter's four corners, for the grass pattern: 0 on sand, 1 on grass.
  const val = (hh: number, m: number): number | null => (hh < level ? null : hh === level && m === MAT.sand ? 0 : 1);
  const vA = val(hA, g.mat(x, z)), vB = val(hB, g.mat(x + sx, z)), vC = val(hC, g.mat(x, z + sz)), vD = val(hD, g.mat(x + sx, z + sz));
  const avg = (...vs: (number | null)[]): number => {
    let sum = 0, n = 0;
    for (const v of vs) if (v !== null) { sum += v; n++; }
    return n ? sum / n : 1;
  };
  const f00 = avg(vA, vB, vC, vD);
  const f11 = vA ?? f00, f10 = vA === null ? f00 : avg(vA, vC), f01 = vA === null ? f00 : avg(vA, vB);
  const field = (u: number, v: number): number => {
    const s = u * 2, t = v * 2;
    return f00 * (1 - s) * (1 - t) + f10 * s * (1 - t) + f01 * (1 - s) * t + f11 * s * t;
  };
  // Rock on this terrace top: 1 on a rock column, 0 on grass or sand, null where the column's top is elsewhere.
  // (Look 09: rock drawn square, ./crag.ts, has its own edge: the grass beside it stays grass, or half a border was drawn and cut off along it.)
  const rk = (hh: number, cx: number, cz: number): number | null => (hh === level ? (g.mat(cx, cz) === MAT.rock && !crag?.is(cx, cz) ? 1 : 0) : null);
  const rA = rk(hA, x, z), rB = rk(hB, x + sx, z), rC = rk(hC, x, z + sz), rD = rk(hD, x + sx, z + sz);
  const rocky = rA === 1 || rB === 1 || rC === 1 || rD === 1;
  const r00 = avg(rA, rB, rC, rD);
  const r11 = rA ?? r00, r10 = rA === null ? r00 : avg(rA, rC), r01 = rA === null ? r00 : avg(rA, rB);
  const rockField = (u: number, v: number): number => {
    const s = u * 2, t = v * 2;
    return r00 * (1 - s) * (1 - t) + r10 * s * (1 - t) + r01 * (1 - s) * t + r11 * s * t;
  };
  // (Platform 33) Lawn with ground on both sides of the corner: no outline, no bank, a square of one plane.
  if (sheets && inA && inB && inC && !rocky && f00 === 1 && f10 === 1 && f01 === 1 && f11 === 1) {
    sheets.lawn(level, vx * 2 - (sx > 0 ? 1 : 0), vz * 2 - (sz > 0 ? 1 : 0));
    return;
  }
  b.setColor(terraceGrass(level)).setPattern(PATTERN.grass).setInk(`ground${level}`);
  // A quarter circle, or (on a river's diagonal staircase) partway to the straight chord between the
  // same two end points; `bend` gives the matching outward normal.
  const st = convexOrFillet(inA, inB, inC, inD) ? g.straight(vx, vz, level) : 0;
  const arc = (i: number): [number, number] => {
    const phi = (i / ARC) * (Math.PI / 2);
    const t = i / ARC;
    return [r - r * Math.sin(phi) + (r * (1 - t) - (r - r * Math.sin(phi))) * st, r - r * Math.cos(phi) + (r * t - (r - r * Math.cos(phi))) * st];
  };
  const bend = (i: number): [number, number] => {
    const phi = (i / ARC) * (Math.PI / 2);
    const nu = Math.sin(phi) + (Math.SQRT1_2 - Math.sin(phi)) * st, nv = Math.cos(phi) + (Math.SQRT1_2 - Math.cos(phi)) * st;
    const len = Math.hypot(nu, nv) || 1;
    return [nu / len, nv / len];
  };
  // The polygon, as a fan: [u, v, on the outline?]. `hub` is a point every corner can see.
  let hub: [number, number] = [0.5, 0.5];
  const poly: [number, number, boolean][] = [];
  const convex = inA && !inB && !inC;
  if (fillet) {
    hub = [0, 0];
    for (let i = 0; i <= ARC; i++) poly.push([...arc(i), true]);
  } else if (convex) {
    for (let i = 0; i <= ARC; i++) poly.push([...arc(i), true]); // (r, 0) round to (0, r)
    if (r < 0.5) poly.push([0, 0.5, true]);
    poly.push([0.5, 0.5, false]);
    if (r < 0.5) poly.push([0.5, 0, true]);
  } else {
    // A straight outline, or none. A neighbouring fillet joins this square part-way along an edge.
    const filletInB = !inB && inC && inD, filletInC = inB && !inC && inD;
    poly.push([0, 0, !(inB && inC) && !filletInB && !filletInC]);
    if (filletInC) poly.push([r, 0, true]);
    poly.push([0.5, 0, !inC]);
    poly.push([0.5, 0.5, false]);
    poly.push([0, 0.5, !inB]);
    if (filletInB) poly.push([0, r, true]);
  }
  const at = (p: readonly [number, number, boolean]): Vec3 => {
    const [px, pz] = world(p[0], p[1], p[2]);
    return [px, yt, pz];
  };
  const hubAt: Vec3 = [vx - sx * hub[0], yt, vz - sz * hub[1]];
  const hubField = field(hub[0], hub[1]);
  const isHub = (p: readonly [number, number, boolean]): boolean => p[0] === hub[0] && p[1] === hub[1];
  const topV = (p: readonly [number, number, boolean] | readonly [number, number]): TopVert => {
    const onOutline = p.length === 3 && p[2];
    const [px, pz] = world(p[0], p[1], onOutline);
    return { p: [px, yt, pz], e: field(p[0], p[1]), r: rockField(p[0], p[1]) };
  };
  const hubV: TopVert = { p: hubAt, e: hubField, r: rockField(hub[0], hub[1]) };
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    if (isHub(p) || isHub(q)) continue;
    if (fillet && i === poly.length - 1) continue; // the fan closes on the hub itself
    if (rocky) splitTop(b, g, level, hubV, topV(p), topV(q), 0);
    else upTri(b, hubAt, at(p), at(q), hubField, field(p[0], p[1]), field(q[0], q[1]));
  }
  if (rocky) b.setColor(terraceGrass(level)).setPattern(PATTERN.grass).setInk(`ground${level}`);

  // ── the banks ──────────────────────────────────────────────────────────
  const yb = level === 1 ? SEA_Y - UNDER_SEA : (level - 1) * CELL_H;
  const point = (u: number, v: number, nu: number, nv: number, k: BankMix, cap = Infinity): WallPoint => {
    const [px, pz] = world(u, v, true);
    const run = Math.min(cap, k.run);
    const out = Math.min(Math.max(0, cap - run), k.shelf * TERRAIN.ledge * g.shelf(px, pz, level));
    return { ...k, run, x: px, z: pz, nx: -sx * nu, nz: -sz * nv, out };
  };
  if (fillet) {
    const kB = edgeKind(g, x + sx, z, x, z, level), kC = edgeKind(g, x, z + sz, x, z, level);
    const pts: WallPoint[] = [];
    for (let i = 0; i <= ARC; i++) {
      const [u, v] = arc(i);
      const [nu, nv] = bend(i);
      // The foot and any ledge stay inside the fillet's own curve.
      pts.push(point(u, v, nu, nv, blend(kC, kB, i / ARC), r * 0.8));
    }
    emitBank(b, pts, harder(kB, kC), yb, yt, level);
    return;
  }
  const kB = !inB ? edgeKind(g, x, z, x + sx, z, level) : null;
  const kC = !inC ? edgeKind(g, x, z, x, z + sz, level) : null;
  if (kB && kC) {
    const pts: WallPoint[] = [];
    for (let i = 0; i <= ARC; i++) {
      const [u, v] = arc(i);
      const [nu, nv] = bend(i);
      pts.push(point(u, v, -nu, -nv, blend(kC, kB, i / ARC)));
    }
    emitBank(b, pts, harder(kB, kC), yb, yt, level);
  }
  if (kB) {
    // Along u = 0, from where the corner ends to the middle of the cell's edge. Where the outline
    // runs straight on into the next cell, the two cells' banks meet half-way between their kinds.
    const straightOn = inC && !inD;
    const t = straightOn ? 0 : r;
    if (t < 0.5) {
      const atCorner = straightOn ? blend(kB, edgeKind(g, x, z + sz, x + sx, z + sz, level), 0.5) : kB;
      emitBank(b, [point(0, t, -1, 0, atCorner), point(0, 0.5, -1, 0, kB)], kB.shore, yb, yt, level);
    }
  }
  if (kC) {
    const straightOn = inB && !inD;
    const t = straightOn ? 0 : r;
    if (t < 0.5) {
      const atCorner = straightOn ? blend(kC, edgeKind(g, x + sx, z, x + sx, z + sz, level), 0.5) : kC;
      emitBank(b, [point(t, 0, 0, -1, atCorner), point(0.5, 0, 0, -1, kC)], kC.shore, yb, yt, level);
    }
  }
}

// ──────────────────────────────────────────────────────────── the scree ──

/**
 * Stones fallen from a tall rock face, lying on the ground at its foot: a few per side of column
 * (x, z) where a neighbour stands TERRAIN.screeDrop or more above it with a rock top. Not where
 * anything is built at the foot. Each stone is a low, lumpy, faceted heap with its own outline.
 */
function emitScree(b: MeshBuilder, g: Ground, x: number, z: number): void {
  const lo = g.h(x, z);
  if (lo < 1 || g.built(x, z, lo, lo + 1)) return;
  const sides: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let d = 0; d < 4; d++) {
    const [dx, dz] = sides[d]!;
    const hi = g.h(x + dx, z + dz);
    if (hi - lo < TERRAIN.screeDrop || g.mat(x + dx, z + dz) !== MAT.rock) continue;
    const n = 1 + Math.floor(rand(g.seed, 'scree', x, z, d) * Math.min(4, hi - lo));
    for (let k = 0; k < n; k++) {
      const along = 0.12 + 0.76 * rand(g.seed, 'screeA', x, z, d, k);
      const out = 0.1 + 0.32 * rand(g.seed, 'screeO', x, z, d, k) ** 1.5;
      // The face is the side of this column toward the neighbour; the stone lies inside this column.
      const cx = x + 0.5 + dx * (0.5 - out) + (dz !== 0 ? along - 0.5 : 0);
      const cz = z + 0.5 + dz * (0.5 - out) + (dx !== 0 ? along - 0.5 : 0);
      const r = 0.05 + 0.08 * rand(g.seed, 'screeR', x, z, d, k) * (1.2 - out);
      const tone = 0.9 + 0.14 * rand(g.seed, 'screeT', x, z, d, k);
      const base = parseColor(PALETTE.rock);
      b.setColor([Math.round(base[0] * tone), Math.round(base[1] * tone), Math.round(base[2] * tone)]).setPattern(PATTERN.rock).setEdge(EDGE_FAR).setInk(`scree${x},${z},${d},${k}`);
      b.push();
      b.translate(cx, lo * CELL_H - 0.01, cz);
      b.rotateY(rand(g.seed, 'screeY', x, z, d, k) * Math.PI * 2);
      b.scale(1, 1, 0.7 + 0.5 * rand(g.seed, 'screeS', x, z, d, k));
      b.lathe([[r, 0], [r * 0.85, r * 0.55], [r * 0.4, r * 0.95], [0, r * 1.05]], { segments: 5, smooth: false });
      b.pop();
    }
  }
}

// ────────────────────────────────────────────────────────────── the sea ──

/** Pulls a point inside the slab's rounded outline (identity away from the four corners). */
function intoSlab(x: number, z: number): Pt {
  const R = TERRAIN.slabRadius;
  const cx = x < R ? R : x > SIZE_X - R ? SIZE_X - R : x;
  const cz = z < R ? R : z > SIZE_Z - R ? SIZE_Z - R : z;
  const dx = x - cx, dz = z - cz;
  const d = Math.hypot(dx, dz);
  return d <= R || d === 0 ? [x, z] : [cx + (dx / d) * R, cz + (dz / d) * R];
}

/** Distance from a point on the water to the waterline (0 on or under land). */
function shoreDistance(g: Ground, px: number, pz: number): number {
  const bx = Math.floor(px), bz = Math.floor(pz);
  let best = SEA_FAR;
  const wet = (CELL_H - SEA_Y) / (CELL_H - SEA_Y + UNDER_SEA); // how much of a bank's run is above water
  for (let cz = bz - 2; cz <= bz + 2; cz++) {
    for (let cx = bx - 2; cx <= bx + 2; cx++) {
      if (g.h(cx, cz) < 1) continue;
      const qx = px - (cx + 0.5), qz = pz - (cz + 0.5);
      const ex = qx >= 0 ? 1 : -1, ez = qz >= 0 ? 1 : -1;
      // This cell's corner on the point's side is rounded only if it is a convex corner of the island.
      const cvx = cx + (ex > 0 ? 1 : 0), cvz = cz + (ez > 0 ? 1 : 0);
      const convex = g.h(cx + ex, cz) < 1 && g.h(cx, cz + ez) < 1;
      const round = convex ? Math.min(0.5, g.radius(cvx, cvz, 1)) : 0;
      const ax = Math.abs(qx) - 0.5 + round, az = Math.abs(qz) - 0.5 + round;
      let d = Math.hypot(Math.max(ax, 0), Math.max(az, 0)) + Math.min(Math.max(ax, az), 0) - round;
      const st = convex ? g.straight(cvx, cvz, 1) : 0;
      if (st > 0) {
        // A corner cut straight (a river's diagonal bank): the square with its corner chamfered.
        const bx0 = Math.abs(qx) - 0.5, bz0 = Math.abs(qz) - 0.5;
        const box = Math.hypot(Math.max(bx0, 0), Math.max(bz0, 0)) + Math.min(Math.max(bx0, bz0), 0);
        d += (Math.max(box, (bx0 + bz0 + round) / Math.SQRT2) - d) * st;
      }
      const low = g.h(cx, cz) === 1;
      const run = (low && g.mat(cx, cz) === MAT.sand ? TERRAIN.beachRun : low && g.mat(cx, cz) === MAT.grass ? TERRAIN.bankRun : TERRAIN.shoreRun) * wet;
      if (d - run < best) best = d - run;
    }
  }
  // In a river, the fillets that grow into the water at its inside corners are shore too.
  for (let cz = bz - 1; cz <= bz + 1; cz++) {
    for (let cx = bx - 1; cx <= bx + 1; cx++) {
      if (g.h(cx, cz) !== 0 || g.mat(cx, cz) !== MAT_RIVER) continue;
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        if (g.h(cx + sx, cz) < 1 || g.h(cx, cz + sz) < 1 || g.h(cx + sx, cz + sz) < 1) continue;
        const vx = cx + (sx > 0 ? 1 : 0), vz = cz + (sz > 0 ? 1 : 0);
        const r = Math.min(0.5, g.radius(vx, vz, 1)), st = g.straight(vx, vz, 1);
        // Into the water cell from its corner.
        const u = (vx - px) * sx, v = (vz - pz) * sz;
        if (u < -0.05 || v < -0.05 || u > 1.5 || v > 1.5) continue;
        const arc = u < r && v < r ? r - Math.hypot(u - r, v - r) : Math.min(Math.hypot(u - r, v), Math.hypot(u, v - r));
        const chord = (u + v - r) / Math.SQRT2;
        const d = arc + (chord - arc) * st - TERRAIN.bankRun * wet * 0.8;
        if (d < best) best = d;
      }
    }
  }
  return Math.max(0, best);
}

// ──────────────────────────────────────────────────────────── the river ──

/** Pattern id of river water: the water pattern, with riverness and the way the river flows in the vertex colour. */
export const PATTERN_RIVER = 40;

interface RiverField {
  /** Per column: 1 on a river, ramping to 0 over the sea off its mouth (the fan of shallows); land takes its water's. */
  riv: Float32Array;
  /** Per column: unit direction the water flows (downstream, and out to sea off the mouth). */
  fx: Float32Array;
  fz: Float32Array;
}
const riverFields = new WeakMap<Terrain, RiverField | null>();

/** (Platform 19) The last island a field was worked out for, its field, and how many river columns it has. */
let lastRivers: { t: Terrain; f: RiverField | null; rivers: number } | null = null;
/** (Platform 19) Water this far (columns, either way) from every river cannot move the river's field. */
const RIVER_CLEAR = 8;
/** (Platform 19b) More columns changed than this since the last island: the field is worked out whole. */
const RIVER_NEAR_MAX = 4096;

const riverCount = (t: Terrain): number => {
  let k = 0;
  for (let i = 0; i < t.material.length; i++) if (t.material[i] === MAT_RIVER) k++;
  return k;
};

/**
 * (Platform 19b) The columns where `b` is water and `a` is not (or the other way), or one is river and the other not:
 * all the field reads. Four columns at a time where the tables allow. Null when more than RIVER_NEAR_MAX.
 */
function riverChanges(a: Terrain, b: Terrain): number[] | null {
  const moved = movedColumns(a, b);
  if (moved) return moved.filter((i) => (a.height[i] === 0) !== (b.height[i] === 0) || (a.material[i] === MAT_RIVER) !== (b.material[i] === MAT_RIVER));
  const ah = a.height, bh = b.height, am = a.material, bm = b.material;
  const out: number[] = [];
  const at = (i: number): boolean => {
    if ((ah[i] === 0) === (bh[i] === 0) && (am[i] === MAT_RIVER) === (bm[i] === MAT_RIVER)) return true;
    out.push(i);
    return out.length <= RIVER_NEAR_MAX;
  };
  const n = ah.length;
  const words = [ah, bh, am, bm].every((v) => v.byteOffset % 4 === 0) ? n >> 2 : 0;
  if (words) {
    const ah4 = new Uint32Array(ah.buffer, ah.byteOffset, words), bh4 = new Uint32Array(bh.buffer, bh.byteOffset, words);
    const am4 = new Uint32Array(am.buffer, am.byteOffset, words), bm4 = new Uint32Array(bm.buffer, bm.byteOffset, words);
    for (let w = 0; w < words; w++) {
      if (ah4[w] === bh4[w] && am4[w] === bm4[w]) continue;
      for (let i = w * 4; i < w * 4 + 4; i++) if (!at(i)) return null;
    }
  }
  for (let i = words * 4; i < n; i++) if (!at(i)) return null;
  return out;
}

/**
 * Where the rivers are and which way they flow, for the whole island (null if it has no river). (Platform 22) On a big
 * map the field is filled in where it is asked for: give the box of columns (x0, z0, x1, z1) whose values are read, and
 * those are as the whole island's; without a box, every column is.
 */
function riverField(t: Terrain, box?: readonly [number, number, number, number]): RiverField | null {
  const f = riverFieldOf(t);
  if (f) fillRivers(f, box);
  return f;
}
/** The columns where the rivers of two islands flow another way, as the land's hash reads them (landHash). */
export function riverMoves(a: Terrain, b: Terrain): number[] {
  const fa = riverFieldOf(a), fb = riverFieldOf(b), out: number[] = [];
  if (fa === fb) return out;
  // (Seldom: water dug or filled beside a river.)
  if (fa) fillRivers(fa);
  if (fb) fillRivers(fb);
  for (let i = 0; i < a.height.length; i++) {
    const r = fa ? fa.riv[i]! : 0, s = fb ? fb.riv[i]! : 0;
    if (r !== s || (r !== 0 && (fa!.fx[i] !== fb!.fx[i] || fa!.fz[i] !== fb!.fz[i]))) out.push(i);
  }
  return out;
}
function riverFieldOf(t: Terrain): RiverField | null {
  if (riverFields.has(t)) return riverFields.get(t)!;
  const last = lastRivers;
  if (last && last.t !== t && last.t.height.length === t.height.length) {
    // (Platform 22) A change is worked out from the last field whole.
    if (last.f) fillRivers(last.f);
    const changes = riverChanges(last.t, t);
    const near = changes && riverFieldNear(last, t, changes);
    if (near) {
      if (near.f !== last.f) riverWays.near++;
      riverFields.set(t, near.f);
      lastRivers = { t, f: near.f, rivers: near.rivers };
      return near.f;
    }
  }
  const f = workRiverField(t);
  riverWays.whole++;
  lastRivers = { t, f, rivers: f ? riverCount(t) : 0 };
  return f;
}

/**
 * (Platform 19b) The field of `t` from the last island's, given the columns where water or river differ (`changes`),
 * exactly as worked out whole; null when it is not worked out here (no field before, or too much to look at).
 *
 * The field reads, round a column: the flow's potential four steps off (the gradient, and three smoothing passes), one
 * more for land under a bank. The potential is the distance out to sea from a river, which matters only up to six (the
 * shallows reach four, a step of the gradient is at most three), and up a river from its mouth, which reads the whole
 * river. So a change can move the field within twelve of it, and within six of every river it touches (a river joined
 * to the changed columns, or beside them): those columns are worked out in a window round them, wide enough (twelve
 * more, and every river near them whole) that the window's values are the whole island's; the rest is the last field.
 */
function riverFieldNear(last: { t: Terrain; f: RiverField | null; rivers: number }, t: Terrain, changes: readonly number[]): { f: RiverField | null; rivers: number } | null {
  const f0 = last.f;
  if (!f0) return null;
  if (changes.length === 0) return { f: f0, rivers: last.rivers };
  const m = t.material, om = last.t.material;
  let rivers = last.rivers;
  for (const i of changes) rivers += (m[i] === MAT_RIVER ? 1 : 0) - (om[i] === MAT_RIVER ? 1 : 0);
  if (rivers <= 0) return { f: null, rivers: 0 };
  const isRiver = (i: number): boolean => m[i] === MAT_RIVER;
  const box = (i: number, r: number, f: (j: number) => void): void => {
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    for (let zz = Math.max(0, z - r); zz <= Math.min(SIZE_Z - 1, z + r); zz++) for (let xx = Math.max(0, x - r); xx <= Math.min(SIZE_X - 1, x + r); xx++) f(xx + zz * SIZE_X);
  };
  // (Platform 19) Water that changed far from every river, no river changed: the same field.
  if (changes.every((i) => (om[i] === MAT_RIVER) === isRiver(i))) {
    let near = false;
    for (const i of changes) {
      box(i, RIVER_CLEAR, (j) => {
        if (isRiver(j)) near = true;
      });
      if (near) break;
    }
    if (!near) return { f: f0, rivers };
  }
  // The rivers the change touches, whole.
  const inRiver = new Set<number>();
  const riverBox = [SIZE_X, SIZE_Z, -1, -1];
  const walkRiver = (from: number): boolean => {
    if (inRiver.has(from)) return true;
    const run = [from];
    inRiver.add(from);
    for (let k = 0; k < run.length; k++) {
      const i = run[k]!, x = i % SIZE_X, z = (i / SIZE_X) | 0;
      riverBox[0] = Math.min(riverBox[0]!, x);
      riverBox[1] = Math.min(riverBox[1]!, z);
      riverBox[2] = Math.max(riverBox[2]!, x);
      riverBox[3] = Math.max(riverBox[3]!, z);
      for (const j of [x + 1 < SIZE_X ? i + 1 : -1, x > 0 ? i - 1 : -1, z + 1 < SIZE_Z ? i + SIZE_X : -1, z > 0 ? i - SIZE_X : -1]) {
        if (j >= 0 && !inRiver.has(j) && isRiver(j)) {
          inRiver.add(j);
          run.push(j);
        }
      }
      if (inRiver.size > RIVER_NEAR_MAX * 16) return false;
    }
    return true;
  };
  for (const c of changes) {
    let ok = true;
    box(c, 2, (j) => {
      if (ok && isRiver(j)) ok = walkRiver(j);
    });
    if (!ok) return null;
  }
  const touched = [...inRiver];
  // The columns worked out again (R): twelve round a change, six round a river it touches.
  const R = [SIZE_X, SIZE_Z, -1, -1];
  const grow = (b: number[], x0: number, z0: number, x1: number, z1: number): void => {
    b[0] = Math.min(b[0]!, x0);
    b[1] = Math.min(b[1]!, z0);
    b[2] = Math.max(b[2]!, x1);
    b[3] = Math.max(b[3]!, z1);
  };
  for (const c of changes) {
    const x = c % SIZE_X, z = (c / SIZE_X) | 0;
    grow(R, x - 12, z - 12, x + 12, z + 12);
  }
  if (touched.length) grow(R, riverBox[0]! - 6, riverBox[1]! - 6, riverBox[2]! + 6, riverBox[3]! + 6);
  // The window: twelve more, and whole every river within five of R (its distance up from the mouth).
  const W = [R[0]! - 12, R[1]! - 12, R[2]! + 12, R[3]! + 12];
  for (let z = Math.max(0, R[1]! - 5); z <= Math.min(SIZE_Z - 1, R[3]! + 5); z++) {
    for (let x = Math.max(0, R[0]! - 5); x <= Math.min(SIZE_X - 1, R[2]! + 5); x++) {
      const i = x + z * SIZE_X;
      if (!isRiver(i) || inRiver.has(i)) continue;
      if (!walkRiver(i)) return null;
    }
  }
  if (inRiver.size) grow(W, riverBox[0]! - 1, riverBox[1]! - 1, riverBox[2]! + 1, riverBox[3]! + 1);
  const x0 = Math.max(0, W[0]!), z0 = Math.max(0, W[1]!), x1 = Math.min(SIZE_X - 1, W[2]!), z1 = Math.min(SIZE_Z - 1, W[3]!);
  if ((x1 - x0 + 1) * (z1 - z0 + 1) > Math.max(1 << 14, (SIZE_X * SIZE_Z) / 4)) return null;
  const fw = fieldIn(t, x0, z0, x1, z1);
  const riv = f0.riv.slice(), fx = f0.fx.slice(), fz = f0.fz.slice();
  const ww = x1 - x0 + 1;
  // Each changed column's twelve round, each touched river's six round (as boxes: a few more columns, all exact).
  const write = (rx0: number, rz0: number, rx1: number, rz1: number): void => {
    for (let z = Math.max(z0, rz0); z <= Math.min(z1, rz1); z++) {
      for (let x = Math.max(x0, rx0); x <= Math.min(x1, rx1); x++) {
        const i = x + z * SIZE_X, l = x - x0 + (z - z0) * ww;
        riv[i] = fw.riv[l]!;
        fx[i] = fw.fx[l]!;
        fz[i] = fw.fz[l]!;
      }
    }
  };
  for (const c of changes) {
    const x = c % SIZE_X, z = (c / SIZE_X) | 0;
    write(x - 12, z - 12, x + 12, z + 12);
  }
  for (const i of touched) {
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    write(x - 6, z - 6, x + 6, z + 6);
  }
  return { f: { riv, fx, fz }, rivers };
}

/** (Platform 19b) Fields worked out round a change, and whole (terrain-rivers.test.ts). */
export const riverWays = { near: 0, whole: 0 };

/** (Platform 19) For terrain-rivers.test.ts: the field as riverField gives it (over `box`, Platform 22), and as worked out whole. */
export const riverFieldForTest = (t: Terrain, whole = false, box?: readonly [number, number, number, number]): RiverField | null =>
  // (Platform 22) Whole: over the whole map in one window, never filled in by groups.
  whole ? (t.material.some((m) => m === MAT_RIVER) ? fieldIn(t, 0, 0, SIZE_X - 1, SIZE_Z - 1) : null) : riverField(t, box);

function workRiverField(t: Terrain): RiverField | null {
  const n = SIZE_X * SIZE_Z;
  let any = false;
  for (let i = 0; i < n && !any; i++) any = t.material[i] === MAT_RIVER;
  if (!any) {
    riverFields.set(t, null);
    return null;
  }
  const f = SIZE_X > 64 || SIZE_Z > 64 ? lazyRiverField(t) : fieldIn(t, 0, 0, SIZE_X - 1, SIZE_Z - 1);
  riverFields.set(t, f);
  return f;
}

/**
 * (Platform 22) The river field of a big map, filled in a group of rivers at a time as the chunks round them ask
 * (riverField's box), not over the whole chart at once with the first chunk (60 to 80 ms of the start, the chart's
 * rivers far from her included).
 *
 * Why a group's window gives the whole island's values (the reasoning of riverFieldNear): the field is not 0 only
 * within six of a river (the shallows reach four out to sea, a step of the gradient is at most three, the land under a
 * bank takes the water's beside it); its potential reads the river whole up from the sea, and the distance out to sea
 * from the nearest river. Rivers whose boxes come within 2 × RIVER_WINDOW of each other are one group, and a group is
 * worked out (fieldIn) over its rivers' box and RIVER_WINDOW more: every river that reaches a column the group's
 * field is not 0 on is in it, whole, with the sea round it; the windows of two groups never meet, and outside every
 * window the field is 0.
 */
const RIVER_WINDOW = 12;
interface RiverGroup {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  done: boolean;
}
const riverGroups = new WeakMap<RiverField, { t: Terrain; groups: RiverGroup[]; left: number }>();
function lazyRiverField(t: Terrain): RiverField {
  const n = SIZE_X * SIZE_Z, m = t.material;
  // Each river (four-way joined runs of river columns) as a box.
  const seen = new Uint8Array(n);
  const q = new Int32Array(n);
  let groups: RiverGroup[] = [];
  for (let s0 = 0; s0 < n; s0++) {
    if (seen[s0] || m[s0] !== MAT_RIVER) continue;
    const g: RiverGroup = { x0: SIZE_X, z0: SIZE_Z, x1: -1, z1: -1, done: false };
    let tail = 0;
    q[tail++] = s0;
    seen[s0] = 1;
    for (let k = 0; k < tail; k++) {
      const i = q[k]!, x = i % SIZE_X, z = (i / SIZE_X) | 0;
      if (x < g.x0) g.x0 = x;
      if (x > g.x1) g.x1 = x;
      if (z < g.z0) g.z0 = z;
      if (z > g.z1) g.z1 = z;
      const visit = (j: number): void => {
        if (!seen[j] && m[j] === MAT_RIVER) {
          seen[j] = 1;
          q[tail++] = j;
        }
      };
      if (x + 1 < SIZE_X) visit(i + 1);
      if (x > 0) visit(i - 1);
      if (z + 1 < SIZE_Z) visit(i + SIZE_X);
      if (z > 0) visit(i - SIZE_X);
    }
    groups.push(g);
  }
  // Rivers near one another (their windows would meet) are one group, until no two groups' windows meet.
  const near = (a: RiverGroup, b: RiverGroup): boolean =>
    a.x0 - b.x1 <= 2 * RIVER_WINDOW && b.x0 - a.x1 <= 2 * RIVER_WINDOW && a.z0 - b.z1 <= 2 * RIVER_WINDOW && b.z0 - a.z1 <= 2 * RIVER_WINDOW;
  for (let merged = true; merged; ) {
    merged = false;
    const out: RiverGroup[] = [];
    for (const g of groups) {
      const h = out.find((o) => near(o, g));
      if (!h) {
        out.push(g);
        continue;
      }
      h.x0 = Math.min(h.x0, g.x0);
      h.z0 = Math.min(h.z0, g.z0);
      h.x1 = Math.max(h.x1, g.x1);
      h.z1 = Math.max(h.z1, g.z1);
      merged = true;
    }
    groups = out;
  }
  for (const g of groups) {
    g.x0 = Math.max(0, g.x0 - RIVER_WINDOW);
    g.z0 = Math.max(0, g.z0 - RIVER_WINDOW);
    g.x1 = Math.min(SIZE_X - 1, g.x1 + RIVER_WINDOW);
    g.z1 = Math.min(SIZE_Z - 1, g.z1 + RIVER_WINDOW);
  }
  const f: RiverField = { riv: new Float32Array(n), fx: new Float32Array(n), fz: new Float32Array(n) };
  riverGroups.set(f, { t, groups, left: groups.length });
  return f;
}

/** (Platform 22) Fills in the groups of rivers whose windows meet the box (every group left, without a box). */
function fillRivers(f: RiverField, box?: readonly [number, number, number, number], most = Infinity): void {
  const lazy = riverGroups.get(f);
  if (!lazy) return;
  let filled = 0;
  for (const g of lazy.groups) {
    if (g.done || filled >= most) continue;
    if (box && (g.x1 < box[0] || g.x0 > box[2] || g.z1 < box[1] || g.z0 > box[3])) continue;
    const w = fieldIn(lazy.t, g.x0, g.z0, g.x1, g.z1);
    const W = g.x1 - g.x0 + 1;
    for (let z = g.z0; z <= g.z1; z++) {
      const from = (z - g.z0) * W, to = g.x0 + z * SIZE_X;
      f.riv.set(w.riv.subarray(from, from + W), to);
      f.fx.set(w.fx.subarray(from, from + W), to);
      f.fz.set(w.fz.subarray(from, from + W), to);
    }
    g.done = true;
    filled++;
    lazy.left--;
  }
  if (lazy.left === 0) riverGroups.delete(f);
}

/** (Platform 22) Rivers of a big map not filled in yet (0 when the field is whole). For tests and the idle warming. */
export const riversLeft = (t: Terrain): number => {
  const f = riverFields.get(t);
  return f ? (riverGroups.get(f)?.left ?? 0) : 0;
};

/**
 * The river field worked out over the columns x0–x1, z0–z1 of the island as if there were nothing outside them (the
 * whole island's field when they are the whole island). Indexed by the window's own columns.
 */
function fieldIn(t: Terrain, x0: number, z0: number, x1: number, z1: number): RiverField {
  const W = x1 - x0 + 1, H = z1 - z0 + 1;
  const n = W * H;
  // Per column: 1 water, 2 river (as the island's tables say; a river is a river wherever its material says so).
  const kind = new Uint8Array(n);
  for (let z = 0; z < H; z++) {
    const row = x0 + (z0 + z) * SIZE_X;
    for (let x = 0; x < W; x++) kind[x + z * W] = (t.height[row + x] === 0 ? 1 : 0) | (t.material[row + x] === MAT_RIVER ? 2 : 0);
  }
  const isRiver = (i: number): boolean => (kind[i]! & 2) !== 0;
  const water = (i: number): boolean => (kind[i]! & 1) !== 0;
  const inBounds = (x: number, z: number): boolean => x >= 0 && x < W && z >= 0 && z < H;
  // (Platform 17) A typed queue and the four neighbours written out: the same distances, a third of the time on a
  // big world's million columns (a whole map's river field is made with its first chunk).
  const q = new Int32Array(n);
  const bfs = (from: (i: number) => boolean, through: (i: number) => boolean): Int32Array => {
    const d = new Int32Array(n).fill(-1);
    let tail = 0;
    for (let i = 0; i < n; i++) if (from(i)) { d[i] = 0; q[tail++] = i; }
    const visit = (j: number, dj: number): void => {
      if (d[j] === -1 && through(j)) { d[j] = dj; q[tail++] = j; }
    };
    for (let k = 0; k < tail; k++) {
      const i = q[k]!, x = i % W, z = (i / W) | 0, dj = d[i]! + 1;
      if (x + 1 < W) visit(i + 1, dj);
      if (x > 0) visit(i - 1, dj);
      if (z + 1 < H) visit(i + W, dj);
      if (z > 0) visit(i - W, dj);
    }
    return d;
  };
  // Up the river from the sea, and out to sea from the river.
  const up = bfs((i) => water(i) && !isRiver(i), isRiver);
  const out = bfs(isRiver, (i) => water(i) && !isRiver(i));
  const pot = new Float32Array(n);
  const riv = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (!water(i)) continue;
    if (isRiver(i)) {
      pot[i] = -Math.max(1, up[i]! < 0 ? 1 : up[i]!);
      riv[i] = 1;
    } else {
      pot[i] = out[i]! < 0 ? 99 : out[i]!;
      riv[i] = out[i]! < 0 ? 0 : Math.max(0, 1 - out[i]! / 4);
    }
  }
  let fx = new Float32Array(n), fz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (!water(i) || riv[i] === 0) continue;
    const x = i % W, z = (i / W) | 0;
    let gx = 0, gz = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!inBounds(x + dx, z + dz)) continue;
      const j = x + dx + (z + dz) * W;
      if (!water(j)) continue;
      const dp = Math.min(3, pot[j]! - pot[i]!);
      gx += dx * dp;
      gz += dz * dp;
    }
    fx[i] = gx;
    fz[i] = gz;
  }
  // Smooth the flow, so it turns with the bends instead of cell by cell.
  for (let pass = 0; pass < 3; pass++) {
    const nx = fx.slice(), nz = fz.slice();
    for (let i = 0; i < n; i++) {
      if (!water(i) || riv[i] === 0) continue;
      const x = i % W, z = (i / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (!inBounds(x + dx, z + dz)) continue;
        const j = x + dx + (z + dz) * W;
        if (!water(j) || riv[j] === 0) continue;
        nx[i] += fx[j]! * 0.5;
        nz[i] += fz[j]! * 0.5;
      }
    }
    fx = nx;
    fz = nz;
  }
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(fx[i]!, fz[i]!);
    if (l > 1e-6) { fx[i] = fx[i]! / l; fz[i] = fz[i]! / l; }
  }
  // Land under the rounded banks takes the water's values beside it.
  const lr = riv.slice(), lx = fx.slice(), lz = fz.slice();
  for (let i = 0; i < n; i++) {
    if (water(i)) continue;
    const x = i % W, z = (i / W) | 0;
    let sr = 0, sx = 0, sz = 0, k = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!inBounds(x + dx, z + dz)) continue;
      const j = x + dx + (z + dz) * W;
      if (!water(j)) continue;
      sr += riv[j]!; sx += fx[j]!; sz += fz[j]!; k++;
    }
    if (k) { lr[i] = sr / k; lx[i] = sx / k; lz[i] = sz / k; }
  }
  return { riv: lr, fx: lx, fz: lz };
}

/** Bilinear read of a per-column field at a point (between column centres). */
function sampleField(a: Float32Array, px: number, pz: number): number {
  const fx = px - 0.5, fz = pz - 0.5;
  const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const v = (x: number, z: number): number => a[columnIndex(Math.min(SIZE_X - 1, Math.max(0, x)), Math.min(SIZE_Z - 1, Math.max(0, z)))]!;
  return (v(ix, iz) * (1 - tx) + v(ix + 1, iz) * tx) * (1 - tz) + (v(ix, iz + 1) * (1 - tx) + v(ix + 1, iz + 1) * tx) * tz;
}

/** Whether a column lies within the slab's corner radius of a side of the map. */
const bent = (x: number, size: number): boolean => x < TERRAIN.slabRadius || x + 1 > size - TERRAIN.slabRadius;
/** One column's distances from the shore (`emitSea`). */
const corners = new Float64Array((SEA_GRID + 1) * (SEA_GRID + 1));

function emitSea(b: MeshBuilder, g: Ground, x: number, z: number, rf: RiverField | null = null, sheets: Sheets | null = null): void {
  // Water shows wherever this cell or a neighbour is water (rounded corners uncover a little of it).
  let open = false, near = false;
  for (let dz = -2; dz <= 2; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      const land = g.h(x + dx, z + dz) > 0;
      if (land) near = true;
      else if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) open = true;
    }
  }
  if (!open) return;
  const y = SEA_Y;
  const vert = (px: number, pz: number): { p: Vec3; e: number } => {
    const [sx, sz] = intoSlab(px, pz);
    return { p: [sx, y, sz], e: near ? shoreDistance(g, sx, sz) : SEA_FAR };
  };
  let rivered = false;
  if (rf) for (let dz = -1; dz <= 1 && !rivered; dz++) for (let dx = -1; dx <= 1; dx++) if (inColumnBounds(x + dx, z + dz) && rf.riv[columnIndex(x + dx, z + dz)]! > 0) rivered = true;
  if (rf && rivered) {
    // River water: the same sheet, with how much river it is and which way it flows in the colour.
    b.setPattern(PATTERN_RIVER);
    const n = SEA_GRID;
    const grid: { p: Vec3; e: number; c: [number, number, number] }[] = [];
    for (let j = 0; j <= n; j++) {
      for (let i = 0; i <= n; i++) {
        const v = vert(x + i / n, z + j / n);
        const px = x + i / n, pz = z + j / n;
        const r = Math.min(1, Math.max(0, sampleField(rf.riv, px, pz)));
        let fx = sampleField(rf.fx, px, pz), fz = sampleField(rf.fz, px, pz);
        const l = Math.hypot(fx, fz) || 1;
        fx /= l;
        fz /= l;
        grid.push({ ...v, c: [Math.round(r * 255), Math.round(127.5 + 127 * fx), Math.round(127.5 + 127 * fz)] });
      }
    }
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const a = grid[j * (n + 1) + i]!, c = grid[j * (n + 1) + i + 1]!, d = grid[(j + 1) * (n + 1) + i + 1]!, e = grid[(j + 1) * (n + 1) + i]!;
        b.tri(a.p, d.p, c.p, { edge: [a.e, d.e, c.e], colors: [a.c, d.c, c.c] });
        b.tri(a.p, e.p, d.p, { edge: [a.e, e.e, d.e], colors: [a.c, e.c, d.c] });
      }
    }
    b.setPattern(PATTERN.water);
    return;
  }
  // (Platform 33) Where the map's rounded corners do not bend it, the sheet is laid with its neighbours' (./sheets.ts).
  if (sheets && !sheets.cutSea && !(bent(x, SIZE_X) && bent(z, SIZE_Z))) {
    const n = SEA_GRID;
    if (near) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) corners[j * (n + 1) + i] = shoreDistance(g, x + i / n, z + j / n);
    sheets.water(x, z, near ? corners : null);
    return;
  }
  if (near) {
    const n = SEA_GRID;
    const grid: { p: Vec3; e: number }[] = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) grid.push(vert(x + i / n, z + j / n));
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const a = grid[j * (n + 1) + i]!, c = grid[j * (n + 1) + i + 1]!, d = grid[(j + 1) * (n + 1) + i + 1]!, e = grid[(j + 1) * (n + 1) + i]!;
        upTri(b, a.p, c.p, d.p, a.e, c.e, d.e);
        upTri(b, a.p, d.p, e.p, a.e, d.e, e.e);
      }
    }
    return;
  }
  // Open water: a fan with the same edge vertices as a gridded neighbour, so the sheet has no pinholes.
  const n = SEA_GRID;
  const hub = vert(x + 0.5, z + 0.5);
  const rim: { p: Vec3; e: number }[] = [];
  for (let i = 0; i < n; i++) rim.push(vert(x + i / n, z));
  for (let i = 0; i < n; i++) rim.push(vert(x + 1, z + i / n));
  for (let i = 0; i < n; i++) rim.push(vert(x + 1 - i / n, z + 1));
  for (let i = 0; i < n; i++) rim.push(vert(x, z + 1 - i / n));
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i]!, c = rim[(i + 1) % rim.length]!;
    upTri(b, hub.p, a.p, c.p, hub.e, a.e, c.e);
  }
}

// ───────────────────────────────────────────────────────────── the slab ──

/** The slab's outline, clockwise from the north-west corner: points one column apart, corners as arcs. */
function slabOutline(): { x: number; z: number; nx: number; nz: number }[] {
  const R = TERRAIN.slabRadius;
  const out: { x: number; z: number; nx: number; nz: number }[] = [];
  const side = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number): void => {
    const len = Math.round(Math.hypot(x1 - x0, z1 - z0));
    for (let i = 0; i < len; i++) out.push({ x: x0 + ((x1 - x0) * i) / len, z: z0 + ((z1 - z0) * i) / len, nx, nz });
  };
  const corner = (cx: number, cz: number, from: number): void => {
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const a = from + (i / steps) * (Math.PI / 2);
      out.push({ x: cx + Math.cos(a) * R, z: cz + Math.sin(a) * R, nx: Math.cos(a), nz: Math.sin(a) });
    }
  };
  side(R, 0, SIZE_X - R, 0, 0, -1);
  corner(SIZE_X - R, R, -Math.PI / 2);
  side(SIZE_X, R, SIZE_X, SIZE_Z - R, 1, 0);
  corner(SIZE_X - R, SIZE_Z - R, 0);
  side(SIZE_X - R, SIZE_Z, R, SIZE_Z, 0, 1);
  corner(R, SIZE_Z - R, Math.PI / 2);
  side(0, SIZE_Z - R, 0, R, -1, 0);
  corner(R, R, Math.PI);
  return out;
}

/** (Platform 17) The last outline made, for its map size and radius: one big world's 4096 chunks made it 4096 times. */
let lastOutline: { w: number; d: number; r: number; out: { x: number; z: number; nx: number; nz: number }[] } | null = null;

/** The world's edge where it passes through a chunk (exported for the far silhouette, render/stream.ts). */
export function emitSlab(b: MeshBuilder, chunk: Chunk): void {
  const R = TERRAIN.slabRadius;
  // (Platform 17) Every stretch of the edge lies on the map's border or in a corner's R square: a chunk clear of
  // that band has none (a big world's inner chunks were half the far silhouettes' cost).
  if (chunk.x0 > R + 1 && chunk.z0 > R + 1 && chunk.x1 < SIZE_X - R - 2 && chunk.z1 < SIZE_Z - R - 2) return;
  if (!lastOutline || lastOutline.w !== SIZE_X || lastOutline.d !== SIZE_Z || lastOutline.r !== R) lastOutline = { w: SIZE_X, d: SIZE_Z, r: R, out: slabOutline() };
  const outline = lastOutline.out;
  const y0 = SEA_Y, y1 = SEA_Y - TERRAIN.seaDepth, y2 = y1 - TERRAIN.earthDepth * 0.72, y3 = y1 - TERRAIN.earthDepth;
  const bands: [number, number, string, number, string][] = [
    [y1, y0, PALETTE.seaSide, PATTERN.none, 'seaside'],
    [y2, y1, PALETTE.dirt, PATTERN.earth, 'slab'],
    [y3, y2, PALETTE.dirtDark, PATTERN.earth, 'slabfoot'],
  ];
  for (let i = 0; i < outline.length; i++) {
    const p = outline[i]!, q = outline[(i + 1) % outline.length]!;
    // Each stretch belongs to the chunk under its middle.
    const mx = Math.min(SIZE_X - 1, Math.max(0, Math.floor((p.x + q.x) / 2)));
    const mz = Math.min(SIZE_Z - 1, Math.max(0, Math.floor((p.z + q.z) / 2)));
    if (mx < chunk.x0 || mx > chunk.x1 || mz < chunk.z0 || mz > chunk.z1) continue;
    const np: Vec3 = [p.nx, 0, p.nz], nq: Vec3 = [q.nx, 0, q.nz];
    for (const [lo, hi, color, pattern, ink] of bands) {
      b.setColor(color).setPattern(pattern).setInk(ink);
      wallQuad(b, [p.x, lo, p.z], [q.x, lo, q.z], [q.x, hi, q.z], [p.x, hi, p.z], np, nq, nq, np);
    }
  }
}

// ──────────────────────────────────────────────────────────── the layer ──

/** Everything the terrain draws in one column: its terraces and banks, the stones at its foot, the sea. */
function emitColumn(b: MeshBuilder, g: Ground, x: number, z: number, rivers: RiverField | null, sheets: Sheets | null = null, crag: Crag | null = null): void {
  let top = 0;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) top = Math.max(top, g.h(x + dx, z + dz));
  // (World 17b, 19) A column drawn as rock has no terraces of its own: only the fillets of the ground beside it.
  const rock = crag !== null && crag.is(x, z);
  for (let level = rock ? g.h(x, z) + 1 : 1; level <= Math.min(top, MAX_LEVEL); level++) {
    for (let q = 0; q < 4; q++) {
      const sx = q & 1 ? 1 : -1, sz = q & 2 ? 1 : -1;
      // The rock is square: no fillet between two sides of it.
      if (crag && level > g.h(x, z) && crag.is(x + sx, z) && crag.is(x, z + sz)) continue;
      emitQuarter(b, g, x, z, sx, sz, level, sheets, crag);
    }
  }
  if (!rock) emitScree(b, g, x, z);
  b.setColor(PALETTE.sea).setPattern(PATTERN.water).setInk('sea');
  emitSea(b, g, x, z, rivers, sheets);
}

/** The terrain mesh for one chunk, from nothing. Exported for tests. */
/** (Platform 22) The columns a chunk's drawing reads the river field over: its own and three round. */
const riverBox = (c: Chunk): [number, number, number, number] => [c.x0 - 3, c.z0 - 3, c.x1 + 3, c.z1 + 3];

export function buildTerrainChunk(chunk: Chunk, plan: ShapePlan): MeshBuilder {
  const g = groundOf(plan);
  const rivers = riverField(plan.terrain, riverBox(chunk));
  // One ink namespace for the whole island: a lawn that crosses a chunk border is still one surface.
  const b = new MeshBuilder({ ink: 'terrain' });
  for (let z = chunk.z0; z <= chunk.z1; z++) for (let x = chunk.x0; x <= chunk.x1; x++) emitColumn(b, g, x, z, rivers);
  emitSlab(b, chunk);
  return b;
}

/** (Platform 33) What of the land is laid in large pieces (./sheets.ts): its level sea and lawn, or the lawn alone (a storm will lift the sea). */
export type FlatLand = 'all' | 'lawn';

/**
 * Rows z0–z1 of a chunk's terrain, column for column as buildTerrainChunk draws them (the world's edge with
 * the last rows). A big world builds a chunk coming into view a few rows a frame (render/stream.ts).
 * (Platform 33) `flat`: its level sea and lawn laid in as few triangles as they take (./sheets.ts), or the lawn alone.
 */
export function terrainRows(chunk: Chunk, plan: ShapePlan, z0: number, z1: number, flat: FlatLand | false = false): MeshData {
  const g = groundOf(plan);
  const rivers = riverField(plan.terrain, riverBox(chunk));
  const b = new MeshBuilder({ ink: 'terrain' });
  const sheets = flat ? new Sheets(chunk.x0, z0, chunk.x1, z1, SEA_FAR, flat === 'lawn') : null;
  const crag = Crag.of(plan.terrain, chunk.x0, z0, chunk.x1, z1, standsIn(plan.terrain, plan.world));
  for (let z = z0; z <= z1; z++) for (let x = chunk.x0; x <= chunk.x1; x++) emitColumn(b, g, x, z, rivers, sheets, crag);
  sheets?.lay(b);
  crag?.lay(b, true);
  if (z1 >= chunk.z1) emitSlab(b, chunk);
  return b.build();
}

/**
 * A chunk as it was last built. A piece put down at a step in the ground (by the shore, on a terrace)
 * squares a corner or two of the land: of the chunk's 256 columns only the few that asked about those
 * corners are drawn again, and the rest is copied. (Drawn whole, the sea and the land of the chunk were
 * nearly half of what a town costs to grow.)
 */
interface Kept {
  terrain: Terrain;
  style: number;
  mesh: MeshData;
  /** First vertex of each column, then of the slab, then the end. */
  starts: Uint32Array;
  /** What each column asked (Asked). */
  asked: Int32Array[];
}
/** One of each chunk: the island on screen. */
const keptChunks = new Map<string, Kept>();
const NOTHING_ASKED = new Int32Array(0);

/** Forgets a chunk's kept mesh (a big world's chunk gone back to its silhouette: its memory is freed). */
export function forgetTerrainChunk(chunk: Chunk): void {
  keptChunks.delete(`${chunk.cx}:${chunk.cz}`);
}

const cut = (m: MeshData, from: number, to: number): MeshData => ({
  position: m.position.subarray(from * 3, to * 3),
  normal: m.normal.subarray(from * 3, to * 3),
  color: m.color.subarray(from * 3, to * 3),
  pattern: m.pattern.subarray(from, to),
  inkId: m.inkId.subarray(from, to),
  edge: m.edge.subarray(from, to),
  sway: m.sway.subarray(from, to),
});

/**
 * The same mesh as buildTerrainChunk, vertex for vertex, drawing only what changed since it was last asked for.
 * (Platform 19b) `keep` false: drawn whole, nothing kept or read (warmTerrainChunk).
 */
export function terrainChunkMesh(chunk: Chunk, plan: ShapePlan, keep = true): MeshData {
  const id = `${chunk.cx}:${chunk.cz}`;
  const style = styleVersion();
  const last = keep ? keptChunks.get(id) : undefined;
  const old = last && last.terrain === plan.terrain && last.style === style ? last : null;
  const asking: Asked = { list: null };
  const g = groundOf(plan, asking);
  const rivers = riverField(plan.terrain, riverBox(chunk));
  const b = new MeshBuilder({ ink: 'terrain' });
  const cells = (chunk.x1 - chunk.x0 + 1) * (chunk.z1 - chunk.z0 + 1);
  const starts = new Uint32Array(cells + 2);
  const asked: Int32Array[] = [];
  /** The mesh in order: runs of columns copied from the old one, and drawn anew. */
  const runs: { copy: boolean; from: number; to: number }[] = [];
  let at = 0;
  const add = (copy: boolean, from: number, to: number): void => {
    at += to - from;
    const run = runs[runs.length - 1];
    if (run && run.copy === copy && run.to === from) run.to = to;
    else if (to > from) runs.push({ copy, from, to });
  };
  for (let i = 0, z = chunk.z0; z <= chunk.z1; z++) {
    for (let x = chunk.x0; x <= chunk.x1; x++, i++) {
      starts[i] = at;
      if (old && old.asked[i]!.every(g.holds)) {
        add(true, old.starts[i]!, old.starts[i + 1]!);
        asked.push(old.asked[i]!);
        continue;
      }
      const from = b.vertexCount;
      const list = (asking.list = new Set<number>());
      emitColumn(b, g, x, z, rivers);
      asking.list = null;
      add(false, from, b.vertexCount);
      asked.push(list.size > 0 ? Int32Array.from(list) : NOTHING_ASKED);
    }
  }
  starts[cells] = at;
  if (old) add(true, old.starts[cells]!, old.starts[cells + 1]!);
  else {
    const from = b.vertexCount;
    emitSlab(b, chunk);
    add(false, from, b.vertexCount);
  }
  starts[cells + 1] = at;
  const drawn = b.build();
  const mesh = old ? mergeMeshes(runs.map((r) => cut(r.copy ? old.mesh : drawn, r.from, r.to))) : drawn;
  if (keep) keptChunks.set(id, { terrain: plan.terrain, style, mesh, starts, asked });
  return mesh;
}

/**
 * (Platform 19b) A chunk's land and sea drawn once and let go, while the page is idle: a big world's chunks come in a
 * few rows at a time (terrainRows), so the first edit of the land drew a whole chunk for the first time, the code's
 * first run (a tenth of a second in a frame). Nothing is kept: what is drawn after is as it was.
 */
export function warmTerrainChunk(chunk: Chunk, plan: ShapePlan): void {
  // (Platform 33) A strip of it, as an edit of the big world draws it.
  terrainRows(chunk, plan, chunk.z0, Math.min(chunk.z1, chunk.z0 + 3), 'all');
  // (Platform 22) And one more group of the chart's rivers filled in, at an idle moment: the field is whole well
  // before anyone digs (a dab works out the next field from the last one whole).
  const f = riverFields.get(plan.terrain);
  if (f) fillRivers(f, undefined, 1);
}

/**
 * The ground of a few columns on their own (shaping the land): their terrace tops and banks, no sea and
 * no slab, as the chunk draws them. The view moves this for the bounce of a raised or dug column and
 * draws it for the ghost. Columns are column indices (x + z * 48).
 */
export function buildTerrainColumns(cols: Iterable<number>, plan: ShapePlan, ink = 'terrain'): MeshBuilder {
  const g = groundOf(plan);
  const b = new MeshBuilder({ ink });
  for (const i of cols) {
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    const top = Math.min(g.h(x, z), MAX_LEVEL);
    for (let level = 1; level <= top; level++) {
      emitQuarter(b, g, x, z, -1, -1, level);
      emitQuarter(b, g, x, z, 1, -1, level);
      emitQuarter(b, g, x, z, -1, 1, level);
      emitQuarter(b, g, x, z, 1, 1, level);
    }
  }
  return b;
}

/**
 * The top of the ground under some columns, as the island draws it: each column's own terrace top (its
 * rounded corners and wandering outline) and the fillets that level grows into the lower cells beside
 * it. For things laid on the ground that must follow its shape (a scorch), not sit on it as squares.
 * Triangles, wound facing up; `col` is the column the piece belongs to (column index, x + z * 48).
 */
export type TerraceTops = { col: number; tri: [Vec3, Vec3, Vec3] }[];
export function terraceTops(cols: Iterable<number>, plan: ShapePlan): TerraceTops {
  const steps = terraceTopsSteps(cols, plan);
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}
/** (Platform 35) terraceTops, a column at a time. */
export function* terraceTopsSteps(cols: Iterable<number>, plan: ShapePlan): Generator<void, TerraceTops> {
  const g = groundOf(plan);
  const out: { col: number; tri: [Vec3, Vec3, Vec3] }[] = [];
  const done = new Set<string>();
  const take = (col: number, x: number, z: number, level: number): void => {
    const id = `${x},${z},${level}`;
    if (done.has(id)) return;
    done.add(id);
    const b = new MeshBuilder({ ink: 'top' });
    emitQuarter(b, g, x, z, -1, -1, level);
    emitQuarter(b, g, x, z, 1, -1, level);
    emitQuarter(b, g, x, z, -1, 1, level);
    emitQuarter(b, g, x, z, 1, 1, level);
    const m = b.build();
    const yt = level * CELL_H;
    const P = m.position, N = m.normal;
    for (let i = 0; i + 8 < P.length; i += 9) {
      // The top's triangles only: flat at the terrace's height and facing up (the banks are neither).
      if (Math.abs(P[i + 1]! - yt) > 1e-4 || Math.abs(P[i + 4]! - yt) > 1e-4 || Math.abs(P[i + 7]! - yt) > 1e-4) continue;
      if (N[i + 1]! < 0.9) continue;
      out.push({ col, tri: [[P[i]!, yt, P[i + 2]!], [P[i + 3]!, yt, P[i + 5]!], [P[i + 6]!, yt, P[i + 8]!]] });
    }
  };
  for (const i of cols) {
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    const level = Math.min(g.h(x, z), MAX_LEVEL);
    if (level < 1) continue;
    take(i, x, z, level);
    // The fillets of this level in the lower cells round it.
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dz) && g.h(x + dx, z + dz) < level) take(i, x + dx, z + dz, level);
      }
    }
    yield;
  }
  return out;
}

/** The island's own part of a chunk's hash, and the columns at a step in the ground: x, z, height and the highest round it. */
interface LandHash {
  terrain: Terrain;
  land: number;
  steps: Int16Array;
  /** A strip's own part of it, by its first row and its last (rowsHash). */
  rows: Map<number, number>;
}
/** Worked out once for an island, not on every edit (one of each chunk: the island on screen). */
const landHashes = new Map<string, LandHash>();

function landHash(chunk: Chunk, t: Terrain): LandHash {
  const id = `${chunk.cx}:${chunk.cz}`;
  const last = landHashes.get(id);
  if (last?.terrain === t) return last;
  let hsh = hashCombine(t.seed, chunk.cx, chunk.cz);
  // Heights and materials: the shore marks on the sea reach three columns.
  for (let z = chunk.z0 - 3; z <= chunk.z1 + 3; z++) {
    for (let x = chunk.x0 - 3; x <= chunk.x1 + 3; x++) {
      if (!inColumnBounds(x, z)) continue;
      const i = columnIndex(x, z);
      hsh = hashCombine(hsh, t.height[i]!, t.material[i]!);
    }
  }
  // The river's flow is worked out over the whole island (riverField): a channel dug far away can turn
  // the current here, so the flow in and around the chunk is part of its key (shaping the land).
  const rf = riverField(t, riverBox(chunk));
  if (rf) {
    for (let z = chunk.z0 - 1; z <= chunk.z1 + 1; z++) {
      for (let x = chunk.x0 - 1; x <= chunk.x1 + 1; x++) {
        if (!inColumnBounds(x, z)) continue;
        const i = columnIndex(x, z);
        if (rf.riv[i] === 0) continue;
        hsh = hashCombine(hsh, i, Math.round(rf.riv[i]! * 64), Math.round(rf.fx[i]! * 64), Math.round(rf.fz[i]! * 64));
      }
    }
  }
  // (World 17b) Rock reads the levels further out.
  const crag = cragHash(t, chunk);
  if (crag) hsh = hashCombine(hsh, crag);
  const steps: number[] = [];
  const h = (x: number, z: number): number => (inColumnBounds(x, z) ? t.height[columnIndex(x, z)]! : 0);
  // (World 19) A block of rock is as high as what stands on any column of it: further round, where there is rock.
  const far = crag ? TOWN_REACH : 2;
  for (let z = chunk.z0 - far; z <= chunk.z1 + far; z++) {
    for (let x = chunk.x0 - far; x <= chunk.x1 + far; x++) {
      if (!inColumnBounds(x, z)) continue;
      const here = h(x, z);
      let step = 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) step = Math.max(step, Math.abs(h(x + dx, z + dz) - here), h(x + dx, z + dz) - here);
      if (step === 0 && !steepRock(t, x, z)) continue;
      let top = here;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) top = Math.max(top, h(x + dx, z + dz));
      steps.push(x, z, here, top);
    }
  }
  const out = { terrain: t, land: hsh, steps: Int16Array.from(steps), rows: new Map<number, number>() };
  landHashes.set(id, out);
  return out;
}

/** What stands on the steps of the ground in rows z0 to z1, into a hash (mustSquare). */
function steppedOn(hsh: number, steps: Int16Array, w: World, z0 = -Infinity, z1 = Infinity): number {
  for (let i = 0; i < steps.length; i += 4) {
    const x = steps[i]!, z = steps[i + 1]!, here = steps[i + 2]!, top = steps[i + 3]!;
    if (z < z0 || z > z1) continue;
    let mask = w.floors.has(key(x, here, z)) ? 1 : 0;
    for (let y = here; y <= top; y++) if (w.blocks.has(key(x, y, z))) mask |= 2 << (y - here);
    if (mask) hsh = hashCombine(hsh, x, z, mask);
  }
  return hsh;
}

/**
 * The island's own part of a strip's hash: what its rows read of the land, and no more, so a dab of Dig draws the strip or
 * two beside it and not its whole chunk. A terrace reads two columns round; where there is water to lay, its distance from
 * the shore reads four; rock reads CRAG_REACH; the river's flow as in landHash, a little further.
 */
function rowsHash(chunk: Chunk, t: Terrain, z0: number, z1: number, rows: Map<number, number>): number {
  const id = z0 * 64 + (z1 - z0), had = rows.get(id);
  if (had !== undefined) return had;
  const { x0, x1 } = chunk, { height, material } = t;
  let hsh = hashCombine(t.seed, x0, z0, z1), wet = false;
  const land = (r: number): void => {
    for (let z = Math.max(0, z0 - r); z <= Math.min(SIZE_Z - 1, z1 + r); z++) for (let x = Math.max(0, x0 - r); x <= Math.min(SIZE_X - 1, x1 + r); x++) {
      const i = x + z * SIZE_X;
      hsh = hashCombine(hsh, height[i]!, material[i]!);
      if (height[i] === 0) wet = true;
    }
  };
  land(2);
  if (wet) land(4);
  const rf = riverField(t, riverBox(chunk));
  if (rf) {
    for (let z = Math.max(0, z0 - 3); z <= Math.min(SIZE_Z - 1, z1 + 3); z++) for (let x = Math.max(0, x0 - 3); x <= Math.min(SIZE_X - 1, x1 + 3); x++) {
      const i = x + z * SIZE_X;
      if (rf.riv[i] !== 0) hsh = hashCombine(hsh, i, Math.round(rf.riv[i]! * 64), Math.round(rf.fx[i]! * 64), Math.round(rf.fz[i]! * 64));
    }
  }
  hsh = hashCombine(hsh, cragHash(t, { x0, z0, x1, z1 }));
  rows.set(id, hsh);
  return hsh;
}

/** (Platform 33) The content hash of `terrainRows` of rows z0 to z1: the land they read, and what stands on the steps they ask about. */
export function terrainRowsHash(chunk: Chunk, plan: ShapePlan, z0: number, z1: number): number {
  const { rows, steps } = landHash(chunk, plan.terrain), land = rowsHash(chunk, plan.terrain, z0, z1, rows);
  return steppedOn(land, steps, plan.world, z0 - TOWN_REACH, z1 + TOWN_REACH);
}

export const terrainLayer = defineLayer({
  layer: 'terrain',

  build(chunk, plan) {
    return { mesh: terrainChunkMesh(chunk, plan), anchors: {} };
  },

  hash(chunk, plan) {
    const { land, steps } = landHash(chunk, plan.terrain);
    // What stands at a step in the ground squares its corner (mustSquare). Flat ground does not care.
    return steppedOn(land, steps, plan.world);
  },
});
