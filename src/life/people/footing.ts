// Where a person may be drawn over stepped ground (both modes: the residents of people.system and the
// town's own walkers of src/life/lights/walker.ts). Pure but for the per-stage books at the end.
//
// THE INVARIANT (footing): wherever a person is drawn, their feet are on or above the ground of the land
// column they are over, and their body is never inside a higher neighbouring column. Every drawer passes
// its figure's place through `footing` just before it makes the matrices, so a new mover cannot get it
// wrong. Water is not ground (a wader sinks into it on purpose).
//
// HOW A STEP IS CROSSED (the walking graph's 'hop' and 'ladder' links, src/resolve/nav.ts):
//   one level      a hop: a short jump arc over the last HOP_RUN of the lower cell (`jumpY`), feet off the
//                  low ground, landing on the high top (and the same backwards going down). About a third
//                  of a second; a squash on landing (`squashOf`).
//   two or more    a ladder against the face, in the middle of the side: the foot LADDER_FOOT out from the
//                  face, the top at its lip. Climbed facing it, up and down, at CLIMB_RATE levels a second.
// walk.ts builds these for routes along the graph; `stepLine` builds the same for a plain line of points
// (the lights walkers' straight walks), so every walker crosses a step the same way.

import { CELL_H, columnIndex, inColumnBounds, type Dir4 } from '@/core/grid';
import type { LifeStage } from '@/life/api';

/** How far from the face a hop takes off (or lands, going down): a third of a cell. */
export const HOP_RUN = 0.34;
/** How high the jump rises above the straight line from take-off to landing (world units). */
export const HOP_ARC = 0.16;
/** Walking pace share across a hop: it takes about a third of a second at a stroll. */
export const HOP_PACE = 1.7;
/** A ladder's foot, out from the face, and where the climber is at its top (on the lip). */
export const LADDER_FOOT = 0.27;
export const LADDER_TOP = 0.08;
/** Climbing speed, as a share of walking pace over the climb's height. */
export const CLIMB_PACE = 0.75;
/** The body's half width: nobody is drawn closer than this to a face that rises above them. */
export const FACE_CLEAR = 0.075;
/** A face this much above the feet counts (lower than this is the lip of a step under the toes). */
const FACE_RISE = 0.25;

/** The height along a jump at k (0 take-off, 1 landing) from h0 to h1: up fast, over the lip, down onto it. */
export function jumpY(k: number, h0: number, h1: number): number {
  const t = k < 0 ? 0 : k > 1 ? 1 : k;
  const s = t * t * (3 - 2 * t);
  return h0 + (h1 - h0) * s + HOP_ARC * Math.sin(t * Math.PI);
}

/** The ground (world y) of the column at (x, z), or -1 over water or off the map. */
export function landY(height: ArrayLike<number>, x: number, z: number): number {
  const cx = Math.floor(x), cz = Math.floor(z);
  if (!inColumnBounds(cx, cz)) return -1;
  const h = height[columnIndex(cx, cz)] ?? 0;
  return h > 0 ? h * CELL_H : -1;
}

export interface Foot {
  x: number;
  y: number;
  z: number;
}

/**
 * THE INVARIANT. Moves (x, y, z) out of any higher neighbouring column it is inside (by FACE_CLEAR, the
 * body's half width) and up onto the ground of the land column it is then over. Writes `out`; returns
 * true if anything moved. A few lookups: the column itself, and only those neighbours it is near.
 */
export function footing(height: ArrayLike<number>, x: number, y: number, z: number, out: Foot): boolean {
  out.x = x;
  out.y = y;
  out.z = z;
  const cx = Math.floor(x), cz = Math.floor(z);
  if (!inColumnBounds(cx, cz)) return false;
  const fx = x - cx, fz = z - cz;
  const top = (dx: number, dz: number): number => {
    const nx = cx + dx, nz = cz + dz;
    if (!inColumnBounds(nx, nz)) return -1;
    const h = height[columnIndex(nx, nz)] ?? 0;
    return h > 0 ? h * CELL_H : -1;
  };
  let moved = false;
  const sx = fx < FACE_CLEAR ? -1 : fx > 1 - FACE_CLEAR ? 1 : 0;
  const sz = fz < FACE_CLEAR ? -1 : fz > 1 - FACE_CLEAR ? 1 : 0;
  if (sx !== 0 && top(sx, 0) > y + FACE_RISE) {
    out.x = cx + (sx < 0 ? FACE_CLEAR : 1 - FACE_CLEAR);
    moved = true;
  }
  if (sz !== 0 && top(0, sz) > y + FACE_RISE) {
    out.z = cz + (sz < 0 ? FACE_CLEAR : 1 - FACE_CLEAR);
    moved = true;
  }
  // A corner: inside the column across it, though clear of both sides' own columns.
  if (!moved && sx !== 0 && sz !== 0 && top(sx, sz) > y + FACE_RISE) {
    if (Math.min(fx, 1 - fx) < Math.min(fz, 1 - fz)) out.x = cx + (sx < 0 ? FACE_CLEAR : 1 - FACE_CLEAR);
    else out.z = cz + (sz < 0 ? FACE_CLEAR : 1 - FACE_CLEAR);
    moved = true;
  }
  const ground = top(0, 0);
  if (ground >= 0 && out.y < ground - 1e-4) {
    out.y = ground;
    moved = true;
  }
  return moved;
}

/** How a walker goes from a to b on a line: as b is tagged, or a climb where the way is near upright. */
export function stepAct(a: LinePt, b: LinePt): StepKind | null {
  if (b.act) return b.act;
  const dy = b.y - a.y;
  if (Math.abs(dy) > 0.05 && Math.abs(dy) > Math.hypot(b.x - a.x, b.z - a.z) * 2.5) return dy > 0 ? 'climb' : 'down';
  return null;
}

/** The squash of a landing (scale of height; the width keeps bulk): `since` seconds after the feet came down. */
export function squashOf(since: number): number {
  if (since < 0 || since > 0.2) return 1;
  return 1 - 0.16 * Math.sin((since / 0.2) * Math.PI);
}

// ── a plain line over stepped ground ──────────────────────────────────────

export interface LinePt {
  x: number;
  y: number;
  z: number;
  /** How the way to this point is gone over, if not walked: a hop, or up or down a ladder. */
  act?: StepKind;
}

export type StepKind = 'hop' | 'climb' | 'down';

/** A ladder against a face: the middle of the face's foot (on the boundary), which way the face looks into the low cell, and its height. */
export interface Ladder {
  /** The middle of the side between the two cells, at the low ground. */
  x: number;
  z: number;
  /** From the low cell toward the high one. */
  dir: Dir4;
  y0: number;
  y1: number;
}

const DIRS: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
function dirOf(dx: number, dz: number): Dir4 {
  return (dx > 0 ? 1 : dx < 0 ? 3 : dz > 0 ? 2 : 0) as Dir4;
}

/** The ladder a climb from (x0, z0) to (x1, z1) uses, between heights y0 < y1 (the face is ahead of the low end, toward the high end). */
export function ladderOf(xLow: number, zLow: number, xHigh: number, zHigh: number, y0: number, y1: number): Ladder {
  const dx = xHigh - xLow, dz = zHigh - zLow;
  const alongX = Math.abs(dx) >= Math.abs(dz);
  const s = alongX ? Math.sign(dx) || 1 : Math.sign(dz) || 1;
  const cx = Math.floor(xLow), cz = Math.floor(zLow);
  const dir = dirOf(alongX ? s : 0, alongX ? 0 : s);
  return {
    x: alongX ? cx + (s > 0 ? 1 : 0) : cx + 0.5,
    z: alongX ? cz + 0.5 : cz + (s > 0 ? 1 : 0),
    dir,
    y0,
    y1,
  };
}

/**
 * A line of points (from `start`) made to cross every step in the land the way people do: wherever it
 * passes from one land column to another of a different height with its height changing across the
 * side, a hop (one level) or a ladder (more) is put in, and the points about it are put on the ground.
 * Lines that already cross steps properly (along the walking graph) are left as they are.
 */
export function stepLine(height: ArrayLike<number> | null, start: LinePt, points: readonly LinePt[]): LinePt[] {
  if (!height) return points.slice();
  const out: LinePt[] = [];
  let a: LinePt = start;
  for (const b of points) {
    crossings(height, a, b, out);
    out.push(b);
    a = b;
  }
  return out;
}

/** The column sides a segment crosses, in order, with the steps put in (b itself is not pushed). */
function crossings(height: ArrayLike<number>, a: LinePt, b: LinePt, out: LinePt[]): void {
  let cx = Math.floor(a.x), cz = Math.floor(a.z);
  const ex = Math.floor(b.x), ez = Math.floor(b.z);
  const dx = b.x - a.x, dz = b.z - a.z;
  const stepX = dx > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity, tdz = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let tx = dx !== 0 ? (dx > 0 ? cx + 1 - a.x : a.x - cx) * tdx : Infinity;
  let tz = dz !== 0 ? (dz > 0 ? cz + 1 - a.z : a.z - cz) * tdz : Infinity;
  for (let guard = 0; guard < 64 && (cx !== ex || cz !== ez); guard++) {
    const t = Math.min(tx, tz);
    if (t > 1) break;
    const acrossX = tx <= tz;
    const nx = acrossX ? cx + stepX : cx, nz = acrossX ? cz : cz + stepZ;
    const px = a.x + dx * t, pz = a.z + dz * t, py = a.y + (b.y - a.y) * t;
    const g0 = landAt(height, cx, cz), g1 = landAt(height, nx, nz);
    if (g0 >= 0 && g1 >= 0 && Math.abs(g1 - g0) > 1e-3) {
      // Already over the step properly (a walk along the graph hops or climbs inside the low cell and
      // crosses the side level with the high top): left as it is.
      const over = py >= Math.max(g0, g1) - 1e-3;
      if (!over) putStep(out, acrossX ? stepX : 0, acrossX ? 0 : stepZ, px, pz, cx, cz, g0, g1);
    }
    if (acrossX) {
      cx = nx;
      tx += tdx;
    } else {
      cz = nz;
      tz += tdz;
    }
  }
}

function landAt(height: ArrayLike<number>, x: number, z: number): number {
  if (!inColumnBounds(x, z)) return -1;
  const h = height[columnIndex(x, z)] ?? 0;
  return h > 0 ? h * CELL_H : -1;
}

/**
 * Puts in the points of one step at the side crossed at (px, pz), going (sx, sz) from column (cx, cz)
 * at ground g0 into the next at g1. Points already pushed that lie inside the run up to the face are
 * taken back (nobody walks back to take off).
 */
function putStep(out: LinePt[], sx: number, sz: number, px: number, pz: number, cx: number, cz: number, g0: number, g1: number): void {
  const up = g1 > g0;
  const levels = Math.round(Math.abs(g1 - g0) / CELL_H);
  const ladder = levels >= 2;
  // A ladder stands in the middle of the side; a hop is where the line meets it.
  const lat = ladder ? (sx !== 0 ? cz + 0.5 : cx + 0.5) : sx !== 0 ? pz : px;
  const edge = sx !== 0 ? (sx > 0 ? cx + 1 : cx) : sz > 0 ? cz + 1 : cz;
  const at = (d: number, y: number): LinePt => (sx !== 0 ? { x: edge + sx * d, y, z: lat } : { x: lat, y, z: edge + sz * d });
  const run = ladder ? LADDER_FOOT : HOP_RUN;
  // Take back points in the lower-side run (going up) that would put the take-off behind them.
  const inRun = (p: LinePt): boolean => {
    if (Math.floor(p.x) !== cx || Math.floor(p.z) !== cz) return false;
    const d = sx !== 0 ? (edge - p.x) * sx : (edge - p.z) * sz;
    return d >= 0 && d < run + 0.02;
  };
  while (out.length > 0 && inRun(out[out.length - 1]!)) out.pop();
  if (!ladder) {
    // The jump: from HOP_RUN before the side (going up), or from the side out to HOP_RUN past it (going down).
    const n = 6;
    const hop = (d: number, y: number): LinePt => ({ ...at(d, y), act: 'hop' });
    if (up) {
      out.push(at(-HOP_RUN, g0));
      for (let i = 1; i <= n; i++) out.push(hop(-HOP_RUN + (HOP_RUN * i) / n, jumpY(i / n, g0, g1)));
    } else {
      out.push(at(0, g0));
      for (let i = 1; i <= n; i++) out.push(hop((HOP_RUN * i) / n, jumpY(i / n, g0, g1)));
    }
    return;
  }
  if (up) {
    out.push(at(-LADDER_FOOT, g0), { ...at(-LADDER_TOP, g1), act: 'climb' }, at(0, g1));
  } else {
    out.push(at(0, g0), at(LADDER_TOP, g0), { ...at(LADDER_FOOT, g1), act: 'down' });
  }
}

// ── the books: the ground each stage stands on, and the ladders its people have put up ──

const grounds = new WeakMap<LifeStage, ArrayLike<number>>();

/** The people system says what ground the town stands on (its terrain's column heights). */
export function setGround(stage: LifeStage, height: ArrayLike<number> | null): void {
  if (height) grounds.set(stage, height);
  else grounds.delete(stage);
}

/** The ground a stage's town stands on, or null (none known yet: no clamp, no steps). */
export function groundOf(stage: LifeStage): ArrayLike<number> | null {
  return grounds.get(stage) ?? null;
}

export interface LadderBook {
  /** Ladders up now, by the face they stand against. */
  readonly list: ReadonlyMap<string, Ladder>;
  /** Changes whenever a ladder goes up or comes down. */
  readonly version: number;
  /** A route uses this face: its ladder goes up (once; it stays while the step is there). */
  note(l: Ladder): void;
  /** The land changed: ladders whose step is gone come down. */
  prune(height: ArrayLike<number>): void;
}

const books = new WeakMap<LifeStage, LadderBook>();

export function ladderKey(l: Ladder): string {
  return `${Math.round(l.x * 2)},${Math.round(l.z * 2)}`;
}

/** The ladders put up on a stage. */
export function laddersOf(stage: LifeStage): LadderBook {
  let b = books.get(stage);
  if (!b) {
    const list = new Map<string, Ladder>();
    const book = {
      list,
      version: 0,
      note(l: Ladder) {
        const k = ladderKey(l);
        const was = list.get(k);
        if (was && Math.abs(was.y0 - l.y0) < 1e-3 && Math.abs(was.y1 - l.y1) < 1e-3) return;
        list.set(k, { ...l });
        book.version++;
      },
      prune(height: ArrayLike<number>) {
        for (const [k, l] of list) {
          const [dx, dz] = DIRS[l.dir]!;
          // The low cell is behind the face, the high one ahead of it.
          const lx = Math.floor(l.x - (dx > 0 ? 0.5 : dx < 0 ? -0.5 : 0)), lz = Math.floor(l.z - (dz > 0 ? 0.5 : dz < 0 ? -0.5 : 0));
          const lo = landAt(height, lx, lz), hi = landAt(height, lx + dx, lz + dz);
          if (Math.abs(lo - l.y0) > 0.1 || Math.abs(hi - l.y1) > 0.1) {
            list.delete(k);
            book.version++;
          }
        }
      },
    };
    b = book;
    books.set(stage, b);
  }
  return b;
}
