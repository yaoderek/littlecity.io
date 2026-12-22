// The sea serpent's body (Fighting 24): where every part of it lies now. Pure numbers, nothing made a frame.
//
// One pose, asked by the rules (./serpent.rules.ts: what a ball may strike) and by the drawing (./serpent.show.ts), so
// what is seen is what is hit.
//
//   the way     its head swims; its body follows exactly where its head has been (`Trail`: the head's way, kept a
//               quarter of a column apart), so no part of it ever swings stiffly round another
//   the loops   it arches in and out of the sea. A loop stands nearly still on the water while the body glides through
//               it (its height is told by the way itself, not by the clock), as a snake goes over a log
//   the neck    its head raised over the water (`rise`), the neck curving up to it
//   the coil    laid round a ring (`coil`): its head at one side of the gap, its tail at the other; drawn in, its length
//               stays the same, so the gap closes by itself, and past that it lies in turns one over another
//   the tail    its last length lifted out of the sea and swung (`tail`)
//
// Its joints are BODY.gap apart along its own length however it bends (nothing stretches). Lengths are for a serpent of
// size 1; `size` scales all of it. A direction is (sin a, cos a) on the water; heights are over the sea.

export const BODY = {
  /** Its length, joints and columns between them. */
  long: 36,
  joints: 72,
  gap: 0.5,
  /** From the top of one loop to the next along the water, a loop's height, and how much of it lies under (0: half). */
  wave: 7.4,
  arch: 1.42,
  under: 0.24,
  /** Its thickest (radius), at its neck, and at its tail's end. */
  r: 0.6,
  neckR: 0.44,
  tailR: 0.07,
  /** Columns behind its head where the first loop begins, and where it stands full. */
  first: [2.2, 6.5] as readonly [number, number],
  /** Along the water, the neck's reach under a raised head. */
  neck: 3.2,
  /** How deep it lies once all under. */
  deep: 3.4,
  /** Coming up through one hole in the sea, or going down through one: the columns of it between out and deep. */
  hole: 3.4,
  /** The part of it a tail sweep lifts (columns from its end). */
  tail: 8.4,
  /** Under a keel it lies this deep, all of it within the first of these of her side, none beyond the second. */
  keel: 1.5,
  clear: [0.5, 2.6] as readonly [number, number],
  /** Lying in turns: each this much higher than the one under it. */
  turn: 0.92,
} as const;

const TAU = Math.PI * 2;
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Its radius at `u` along it (0 its head's back, 1 its tail's end), for size 1. */
export function girth(u: number): number {
  if (u < 0.3) return BODY.neckR + (BODY.r - BODY.neckR) * smooth(0, 0.3, u);
  if (u < 0.52) return BODY.r;
  const t = (u - 0.52) / 0.48;
  return BODY.r + (BODY.tailR - BODY.r) * Math.pow(t, 1.25);
}

/** Columns between two points kept of its head's way. */
const STEP = 0.25;
/** How far a kept point may lie off the line between its neighbours (columns): a turn about 1.7 across its middle. */
const BEND = (STEP * STEP) / (2 * 1.7);

/** The way its head has come, newest first. */
export class Trail {
  private readonly n: number;
  private readonly xs: Float64Array;
  private readonly zs: Float64Array;
  /** The newest point kept. */
  private i = 0;
  hx = 0;
  hz = 0;
  /** Columns its head has swum, all told. */
  far = 0;

  constructor(long: number) {
    this.n = Math.ceil(long / STEP) + 8;
    this.xs = new Float64Array(this.n);
    this.zs = new Float64Array(this.n);
  }

  /** Laid out straight behind a head at (x, z) that looks along `yaw`. */
  reset(x: number, z: number, yaw: number): void {
    this.hx = x;
    this.hz = z;
    this.i = 0;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (let k = 0; k < this.n; k++) {
      const at = (this.n - k) % this.n;
      this.xs[at] = x - fx * STEP * k;
      this.zs[at] = z - fz * STEP * k;
    }
  }

  /** Its head swum to (x, z). */
  move(x: number, z: number): void {
    this.far += Math.hypot(x - this.hx, z - this.hz);
    this.hx = x;
    this.hz = z;
    for (let k = 0; k < this.n; k++) {
      const px = this.xs[this.i]!, pz = this.zs[this.i]!;
      const d = Math.hypot(x - px, z - pz);
      if (d < STEP) break;
      this.i = (this.i + 1) % this.n;
      this.xs[this.i] = px + ((x - px) * STEP) / d;
      this.zs[this.i] = pz + ((z - pz) * STEP) / d;
    }
  }

  /**
   * Its way eased: a corner sharper than its body bends is drawn round, a little each time, over its first `back` columns
   * (it swims through a turn; it never folds). What is round enough already is left as it lay, so its loops stand still.
   */
  ease(back: number, k: number): void {
    const n = this.n, m = Math.min(n - 2, Math.ceil(back / STEP));
    let ax = this.hx, az = this.hz;
    for (let q = 0; q < m; q++) {
      const i = (this.i - q + 2 * n) % n, j = (i - 1 + n) % n;
      const bx = this.xs[i]!, bz = this.zs[i]!, cx = this.xs[j]!, cz = this.zs[j]!;
      const off = Math.hypot((ax + cx) / 2 - bx, (az + cz) / 2 - bz);
      ax = bx;
      az = bz;
      if (off < BEND) continue;
      const e = k * (1 - BEND / off), px = q === 0 ? this.hx : this.xs[(i + 1) % n]!, pz = q === 0 ? this.hz : this.zs[(i + 1) % n]!;
      this.xs[i] = bx + ((px + cx) / 2 - bx) * e;
      this.zs[i] = bz + ((pz + cz) / 2 - bz) * e;
      ax = this.xs[i]!;
      az = this.zs[i]!;
    }
  }

  /** The point `s` columns back along the way from its head. */
  at(s: number, out: { x: number; z: number }): void {
    const px = this.xs[this.i]!, pz = this.zs[this.i]!;
    const d0 = Math.hypot(this.hx - px, this.hz - pz);
    if (s <= d0) {
      const t = d0 > 1e-9 ? s / d0 : 0;
      out.x = this.hx + (px - this.hx) * t;
      out.z = this.hz + (pz - this.hz) * t;
      return;
    }
    const f = (s - d0) / STEP;
    const k = Math.min(this.n - 2, Math.floor(f)), t = Math.min(1, f - k);
    const a = (this.i - k + 2 * this.n) % this.n, b = (a - 1 + this.n) % this.n;
    out.x = this.xs[a]! + (this.xs[b]! - this.xs[a]!) * t;
    out.z = this.zs[a]! + (this.zs[b]! - this.zs[a]!) * t;
  }

  /** The way laid anew along points given by `at(s)` (its body lying some other way: a coil let go). */
  relay(at: (s: number, out: { x: number; z: number }) => void): void {
    const p = { x: 0, z: 0 };
    at(0, p);
    this.hx = p.x;
    this.hz = p.z;
    this.i = 0;
    for (let k = 0; k < this.n; k++) {
      at(k * STEP, p);
      const j = (this.n - k) % this.n;
      this.xs[j] = p.x;
      this.zs[j] = p.z;
    }
  }
}

/** Laid round a ring: its middle and radius, the middle of its gap (an angle), the way it was swum (+1, −1). */
export interface Coil {
  x: number;
  z: number;
  r: number;
  gap: number;
  dir: 1 | -1;
}

/** Its tail lifted: the point it swings about, the way it points, how far up it stands (radians), how far it has left the way it lay (0 to 1). */
export interface Tail {
  x: number;
  z: number;
  ang: number;
  up: number;
  k: number;
}

/** A ship's hull over it: its middle, the way of its bow (a unit), half its length and beam. Its body slips down under her keel. */
export interface Keel {
  x: number;
  z: number;
  fx: number;
  fz: number;
  half: number;
  beam: number;
}

/** All that says how it lies now. */
export interface Lie {
  size: number;
  trail: Trail;
  /** Its head's height over the sea (columns, size 1), 0: low in the water. */
  rise: number;
  /** How far under all of it lies (0: swimming, 1: gone). */
  sunk: number;
  /**
   * What of it has come up out of the hole it broke in the sea, and what has gone down after its head again (columns back
   * from its head, size 1): the stretch between `gone` and `out` swims, the rest is deep.
   */
  out: number;
  gone: number;
  /** Its loops' height (0 flat, 1 full). */
  arch: number;
  coil: Coil | null;
  tail: Tail | null;
  /** Ships near it (the first `over` of them), and how far it gives way to them (0: a wall, as it closes its coil). */
  keels: Keel[];
  over: number;
  give: number;
}

/** Half the gap a body `long` columns long leaves round a ring of radius `r` (radians; under 0 it overlaps itself). */
export const halfGap = (long: number, r: number): number => Math.PI - long / (2 * r);

/** Where along the ring it lies `s` columns behind its head. */
export function onCoil(c: Readonly<Coil>, long: number, s: number, out: { x: number; z: number }): number {
  const a = c.gap - c.dir * halfGap(long, c.r) - (c.dir * s) / c.r;
  out.x = c.x + Math.sin(a) * c.r;
  out.z = c.z + Math.cos(a) * c.r;
  return a;
}

/** Its height over the sea `s` columns back along the water (both for its size). */
function heightAt(l: Readonly<Lie>, s: number): number {
  const z = l.size, long = BODY.long * z;
  const u = s / z;
  let y: number;
  if (l.coil) {
    const turns = long / (TAU * l.coil.r), at = s / (TAU * l.coil.r);
    // A low wall in the water; in more than one turn, the head's end lies on top.
    y = 0.02 + 0.09 * Math.sin(u * 1.1) + BODY.turn * Math.max(0, turns - 1) * Math.max(0, 1 - at / Math.max(1e-6, turns)) * 1.25;
  } else {
    const env = smooth(BODY.first[0], BODY.first[1], u) * (1 - 0.62 * smooth(BODY.long * 0.45, BODY.long * 0.8, u));
    const loop = Math.cos((TAU * (l.trail.far - s)) / (BODY.wave * z));
    y = (BODY.arch * (loop - BODY.under) * env - 0.12 * (1 - env)) * l.arch + (0.02 + 0.09 * Math.sin(u * 1.1)) * (1 - l.arch);
  }
  if (l.rise !== 0) {
    const e = clamp01(1 - u / BODY.neck);
    y += l.rise * e * e * (3 - 2 * e);
  }
  let deep = l.sunk;
  if (l.out < BODY.long) deep = Math.max(deep, smooth(l.out - BODY.hole, l.out, u));
  if (l.gone > 0) deep = Math.max(deep, 1 - smooth(l.gone - BODY.hole, l.gone, u));
  return (y - BODY.deep * deep) * z;
}

/** How far down under the keels a point of its body at (x, z) is pressed (0 to 1). */
function under(l: Readonly<Lie>, x: number, z: number): number {
  let k = 0;
  for (let i = 0; i < l.over; i++) {
    const o = l.keels[i]!;
    const a = (x - o.x) * o.fx + (z - o.z) * o.fz, along = Math.max(-o.half, Math.min(o.half, a));
    const d = Math.hypot(x - o.x - o.fx * along, z - o.z - o.fz * along) - o.beam;
    if (d < BODY.clear[1]) k = Math.max(k, 1 - smooth(BODY.clear[0], BODY.clear[1], d));
  }
  return k * l.give;
}

export const JOINTS = BODY.joints + 1;
export const pose = (): Float64Array => new Float64Array(JOINTS * 3);
const P = { x: 0, z: 0 };
/** How far back along the water each joint last laid out lies (read by `loopsOf` at once after). */
const ALONG = new Float64Array(JOINTS);

/** Every joint of it now, head's back to tail's end: x, height over the sea, z, three numbers a joint. */
export function lieOut(l: Readonly<Lie>, out: Float64Array): void {
  const z = l.size, g = BODY.gap * z, long = BODY.long * z;
  let s = 0;
  const tailFrom = BODY.joints - Math.round(BODY.tail / BODY.gap);
  const t = l.tail;
  for (let i = 0; i < JOINTS; i++) {
    if (l.coil) onCoil(l.coil, long, s, P);
    else l.trail.at(s, P);
    const high = heightAt(l, s);
    let y = high;
    if (l.over > 0 && l.give > 0) {
      const k = under(l, P.x, P.z);
      if (k > 0) y += (Math.min(y, -BODY.keel * z) - y) * k;
    }
    const j = i * 3;
    ALONG[i] = s;
    out[j] = P.x;
    out[j + 1] = y;
    out[j + 2] = P.z;
    if (t && t.k > 0 && i >= tailFrom) {
      // Lifted out: it curves up from the water where it swings, whipping behind its own turn toward the end.
      const q = (i - tailFrom) * g, v = (i - tailFrom) / (BODY.joints - tailFrom);
      const el = t.up * (0.55 + 0.45 * v);
      const tx = t.x + Math.sin(t.ang) * q * Math.cos(el), tz = t.z + Math.cos(t.ang) * q * Math.cos(el);
      const ty = 0.1 * z + q * Math.sin(el) - 0.25 * z * (1 - v);
      const k = t.k * smooth(0, 0.35, v);
      out[j] = P.x + (tx - P.x) * k;
      out[j + 1] = y + (ty - y) * k;
      out[j + 2] = P.z + (tz - P.z) * k;
    }
    // (The next joint a set length on, however steeply it climbs there.)
    const slope = (heightAt(l, s + 0.06 * z) - high) / (0.06 * z);
    s += g / Math.sqrt(1 + slope * slope);
  }
}

/** A stretch of it out of the water: which loop (counted along its way: the same loop keeps its number), its joints. */
export interface Loop {
  n: number;
  from: number;
  to: number;
}
/** A joint is out of the water, to be struck, when its back stands this high (columns, size 1). */
export const OUT = 0.3;

/** Its loops out of the water now, from its neck back, into `out`; how many. Asked at once after `lieOut` laid `p`. */
export function loopsOf(l: Readonly<Lie>, p: Float64Array, out: Loop[]): number {
  let n = 0, from = -1;
  const every = 6;
  for (let i = 3; i <= JOINTS; i++) {
    const up = i < JOINTS - 2 && p[i * 3 + 1]! + girth(i / BODY.joints) * l.size > OUT * l.size;
    // (Lying in a ring it is one long wall: struck in lengths.)
    const cut = l.coil !== null && from >= 0 && i - from >= every;
    if (up && from < 0) from = i;
    else if (from >= 0 && (!up || cut)) {
      if (i - from >= 2) {
        const o = (out[n] ??= { n: 0, from: 0, to: 0 });
        o.n = l.coil ? 1000 + n : 500 + Math.round((l.trail.far - ALONG[(from + i) >> 1]!) / (BODY.wave * l.size));
        // (Its neck or its tail standing out beside a loop: never one number twice.)
        if (n > 0 && o.n >= out[n - 1]!.n && !l.coil) {
          if (n === 1) out[0]!.n = o.n + 1;
          else o.n = out[n - 1]!.n - 1;
        }
        o.from = from;
        o.to = i - 1;
        n++;
      }
      from = up ? i : -1;
    }
  }
  return n;
}
