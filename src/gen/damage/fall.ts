// How a broken building comes down (Look 06). Owner: Mischief. Pure: the same ruin falls the same way.
//
// What stood above the break of a tower falls as one body: it leans over its broken foot, slowly and then faster,
// toward the side it was hit on, until it strikes the ground; a break high up, and it goes over the edge and drops.
// Too tall for the open ground there, its foot crumbles under it as it leans. Where it strikes it breaks into its
// blocks, and each hops, rolls and lies down where the heap is baked (settle.ts). A house drops as it stands, storey
// on storey, and breaks from the bottom up as each reaches the heap.

import type { Mat4 } from '@/core/mat4';
import { placed } from './settle';
import { about, multiplyRot, NO_TURN, partTurn, turned, type Rot } from './turn';

/** Gravity of the little world, units a second². */
export const GRAVITY = 9;
const STEP = 1 / 60;
/** The town's crack before it goes: the shudder, seconds. */
export const CRACK = 0.18;

/** The part above the break, as one body on its way down. */
export interface Section {
  /** The way it goes over (level, unit). */
  dir: readonly [number, number];
  /** The edge it leans over. */
  hinge: readonly [number, number, number];
  /** Per step: how far its foot has crumbled away, how far it has leant (radians), and how far it has come off the edge (out, down). */
  slid: Float32Array;
  lean: Float32Array;
  out: Float32Array;
  drop: Float32Array;
  /** When it strikes, seconds. */
  strike: number;
}

export interface SectionInput {
  dir: readonly [number, number];
  /** The tower's middle, the height of the break and of the top of what stood above it. */
  x: number;
  z: number;
  break: number;
  top: number;
  /** How far its foot crumbles before it is over (0: it goes over whole). */
  crumble: number;
  /** It may go over (open ground that way); else it comes straight down. */
  over: boolean;
  /** Bare ground at a distance out from the tower's middle. */
  ground(u: number): number;
}

/** Half the width of the falling body. */
const HALF = 0.4;

export function sectionOf(i: SectionInput): Section {
  const length = i.top - i.break;
  const e = 0.34;
  const high = i.break - i.ground(0.9) > 0.7;
  const slid: number[] = [0], lean: number[] = [0], out: number[] = [0], drop: number[] = [0];
  let c = 0, vc = 0, th = 0, w = 0, u = 0, y = 0, vu = 0, vy = 0;
  let free = false;
  let t = 0;
  // A corner of it, or a point down the side it falls on, at or under the ground.
  const struck = (): boolean => {
    const cos = Math.cos(th), sin = Math.sin(th);
    for (let k = 0; k <= 8; k++) {
      const v = (length * k) / 8 - c;
      if (v < Math.min(0.25, (length - c) * 0.6)) continue;
      for (const a of k === 8 ? [HALF - e, -HALF - e] : [HALF - e]) {
        const px = e + u + a * cos + v * sin;
        const py = i.break + y - a * sin + v * cos;
        if (py <= i.ground(px) + 0.02) return true;
      }
    }
    return false;
  };
  for (let n = 0; n < 360; n++) {
    t += STEP;
    if (t > CRACK) {
      if (i.crumble > 0 && c < i.crumble) {
        vc = Math.min(5, vc + GRAVITY * 0.42 * STEP);
        c = Math.min(i.crumble, c + vc * STEP);
      }
      if (!i.over) {
        // Nowhere to go over: down into its own foot, leaning a little.
        th = Math.min(0.12, th + 0.12 * STEP);
        if (c >= i.crumble) break;
      } else if (!free) {
        if (w === 0) w = 0.38;
        const l = Math.max(1.5, length - c);
        w += ((1.5 * GRAVITY) / l) * Math.sin(th) * STEP;
        th += w * STEP;
        if (high && th > 0.85) {
          free = true;
          // It leaves the edge with the speed its middle had.
          const m = (length - c) / 2;
          vu = Math.max(0.9, w * m * Math.cos(th));
          vy = -w * m * Math.sin(th);
          w = Math.min(w, 2.6);
        }
      } else {
        vy -= GRAVITY * STEP;
        // Turning about its middle: the foot swings back as the top goes on.
        const m = (length - c) / 2;
        const t0 = th;
        th += w * STEP;
        u += vu * STEP + m * (Math.sin(t0) - Math.sin(th));
        y += vy * STEP + m * (Math.cos(t0) - Math.cos(th));
      }
    }
    slid.push(c);
    lean.push(th);
    out.push(u);
    drop.push(y);
    if (i.over && t > CRACK && struck()) break;
  }
  return {
    dir: i.dir,
    hinge: [i.x + i.dir[0] * e, i.break, i.z + i.dir[1] * e],
    slid: Float32Array.from(slid),
    lean: Float32Array.from(lean),
    out: Float32Array.from(out),
    drop: Float32Array.from(drop),
    strike: (slid.length - 1) * STEP,
  };
}

/** The body's turn and where a point of it (as it stood) is, at a time. */
export function sectionAt(s: Section, t: number, p: readonly number[]): { at: [number, number, number]; turn: Rot } {
  const k = Math.max(0, Math.min(s.slid.length - 1, t / STEP));
  const i = Math.floor(k), f = k - i, j = Math.min(s.slid.length - 1, i + 1);
  const mix = (a: Float32Array): number => a[i]! + (a[j]! - a[i]!) * f;
  const [dx, dz] = s.dir;
  // The crack: a shudder before it goes.
  const shake = t < CRACK ? Math.sin(t * 70) * 0.012 * Math.min(1, t / 0.06) : 0;
  const turn = about([dz, 0, -dx], mix(s.lean) + shake);
  const v = turned(turn, [p[0]! - s.hinge[0], p[1]! - mix(s.slid) - s.hinge[1], p[2]! - s.hinge[2]]);
  const o = mix(s.out);
  return { at: [s.hinge[0] + v[0] + dx * o, s.hinge[1] + v[1] + mix(s.drop), s.hinge[2] + v[2] + dz * o], turn };
}

/** When the foot has crumbled up to a height above the break. */
export function crumbledAt(s: Section, h: number): number {
  for (let i = 0; i < s.slid.length; i++) if (s.slid[i]! >= h) return i * STEP;
  return s.strike;
}

/** One piece on its way: with the body until it comes loose, then a flight, a hop, and lying down. */
export interface Path {
  /** When it comes loose, where, and how it was turned. */
  loose: number;
  p0: readonly [number, number, number];
  r0: Rot;
  /** First flight: how long, and its speed up at the start. */
  t1: number;
  up: number;
  /** Where that ends, on the way to its rest. */
  p1: readonly [number, number, number];
  /** The hop: how long and how high. */
  t2: number;
  hop: number;
  to: readonly [number, number, number];
  r1: Rot;
  /** Extra whole turns on the way (a crumb spins). */
  spin: number;
  /** Goes under the water where it lands. */
  sunk: boolean;
  /** Lying there already (rubble of an earlier hit): it waits where it is. */
  held?: boolean;
}

export function pathOf(a: { loose: number; p0: readonly [number, number, number]; r0: Rot; up: number; to: readonly [number, number, number]; r1: Rot; hop: number; spin?: number; sunk?: boolean }): Path {
  const far = Math.hypot(a.to[0] - a.p0[0], a.to[2] - a.p0[2]);
  // It comes down a little short of where it stops, and rolls on.
  const k = far > 0.05 ? Math.max(0.6, 1 - 0.22 / far) : 1;
  const p1: [number, number, number] = [a.p0[0] + (a.to[0] - a.p0[0]) * k, a.to[1] + 0.03, a.p0[2] + (a.to[2] - a.p0[2]) * k];
  let up = a.up;
  const rise = p1[1] - a.p0[1];
  // Enough of a kick to reach a rest higher than where it broke loose.
  if (rise > 0) up = Math.max(up, Math.sqrt(2 * GRAVITY * (rise + 0.05)));
  const t1 = Math.max(0.08, (up + Math.sqrt(Math.max(0, up * up - 2 * GRAVITY * rise))) / GRAVITY);
  return { loose: a.loose, p0: a.p0, r0: a.r0, t1, up, p1, t2: 0.12 + a.hop * 1.6, hop: a.hop, to: a.to, r1: a.r1, spin: a.spin ?? 0, sunk: a.sunk ?? false };
}

/** When a piece has come to rest. */
export const restsAt = (p: Path): number => p.loose + p.t1 + (p.sunk ? 0.7 : p.t2);
/** When it first strikes. */
export const landsAt = (p: Path): number => p.loose + p.t1;

/** A piece's matrix at a time. `from` is its middle as it stood. */
export function pathAt(p: Path, body: Section | null, from: readonly number[], t: number): Mat4 {
  if (t < p.loose) {
    if (p.held) return placed(p.r0, from, p.p0);
    if (!body) return placed(NO_TURN, from, from);
    const b = sectionAt(body, t, from);
    return placed(b.turn, from, b.at);
  }
  const s = t - p.loose;
  const whole = p.t1 + (p.sunk ? 0.7 : p.t2);
  // Most of the turning is in the flight; a long drop starts to turn late (it falls as it stood, and tumbles as it lands).
  const f = Math.min(1, s / p.t1);
  const lead = p.t1 > 0.55 && p.up < 0.3 ? f * f * f : f;
  const k = s >= whole ? 1 : 0.8 * lead + 0.2 * Math.min(1, Math.max(0, (s - p.t1) / p.t2));
  let turn = partTurn(p.r0, p.r1, k);
  if (p.spin !== 0 && k < 1) turn = multiplyRot(about([0.6, 0, 0.8], p.spin * Math.PI * 2 * (1 - k)), turn);
  let at: [number, number, number];
  if (s < p.t1) {
    at = [p.p0[0] + (p.p1[0] - p.p0[0]) * lead, p.p0[1] + p.up * s - 0.5 * GRAVITY * s * s, p.p0[2] + (p.p1[2] - p.p0[2]) * lead];
  } else if (p.sunk) {
    const u = Math.min(1, (s - p.t1) / 0.7);
    at = [p.p1[0] + (p.to[0] - p.p1[0]) * u, p.p1[1] - 1.1 * u * u - 0.2 * u, p.p1[2] + (p.to[2] - p.p1[2]) * u];
  } else {
    const u = Math.min(1, (s - p.t1) / p.t2);
    at = [p.p1[0] + (p.to[0] - p.p1[0]) * u, p.p1[1] + (p.to[1] - p.p1[1]) * u + p.hop * 4 * u * (1 - u), p.p1[2] + (p.to[2] - p.p1[2]) * u];
  }
  return placed(turn, from, at);
}

/**
 * How long a structure's pieces are in the air, at most (seconds): the engine keeps its rubble back that long
 * (Block.ruin `settling`). `above`: how much of it stood above the break, `high`: the break above the ground.
 */
export function fallSeconds(shaft: boolean, above: number, high: number): number {
  const tail = 1.05;
  if (shaft) return CRACK + 0.95 + 0.62 * Math.sqrt(above) + (high > 0.7 ? 0.25 + Math.sqrt((2 * high) / GRAVITY) : 0) + tail;
  return Math.max(1.5, Math.sqrt((2 * (above + 1)) / GRAVITY) + 0.25 + tail * 0.8);
}
