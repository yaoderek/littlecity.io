// (Fighting 28) A limb that is alive: a chain of joints with weight. Pure numbers, nothing made a frame.
//
// A pose (./arm.ts) says where a limb wants to be. A chain goes there as a heavy soft thing does: each length of it is
// pulled toward its pose's way by a spring, stiff at the root and loose toward the tip, a little under-damped. So the
// root leads and the tip lags, a blow whips, a stop overshoots and settles, and nothing ever snaps from one pose to
// another. Severed, what was cut off falls loose (`fall`): gravity, the water, and a last writhing.
//
// Its skin (./kraken.show.ts) is laid along the chain in pieces, short where the limb is thin, each as long as it is thick
// (`cuts`), so its suckers are round and its curled tip is smooth.

/** A standing arm: its joints, its length (world units), its radius at its foot and its tip. */
export const LIMB = { joints: 20, length: 6.7, r: 0.6, tip: 0.05, pieces: 40 } as const;

/** Its radius at `u` (0 its foot, 1 its tip), for a foot of 1. */
export const girth = (u: number): number => (1 - LIMB.tip / LIMB.r) * Math.pow(Math.max(0, 1 - u), 0.86) + LIMB.tip / LIMB.r;

/** Where its pieces begin and end (0 to 1), each as long as `k` of its radius: `LIMB.pieces` + 1 of them. */
export const CUTS: Float64Array = (() => {
  const n = LIMB.pieces, out = new Float64Array(n + 1);
  let lo = 0.1, hi = 3;
  for (let q = 0; q < 50; q++) {
    const k = (lo + hi) / 2;
    let u = 0;
    for (let i = 0; i < n; i++) {
      out[i] = Math.min(1, u);
      u += (k * girth(Math.min(1, u)) * LIMB.r) / LIMB.length;
    }
    if (u > 1) hi = k;
    else lo = k;
  }
  out[n] = 1;
  return out;
})();

export interface Chain {
  readonly n: number;
  /** Its joints: n + 1 points. */
  readonly p: Float64Array;
  /** Each length's way (a unit vector) and how fast it turns. */
  readonly d: Float64Array;
  readonly w: Float64Array;
  /** It has been laid once (`settle`). */
  laid: boolean;
}

export const chain = (n: number = LIMB.joints): Chain => ({ n, p: new Float64Array((n + 1) * 3), d: new Float64Array(n * 3), w: new Float64Array(n * 3), laid: false });

/** Lays its joints along its ways from (x, y, z), `len` long. */
export function lay(c: Chain, x: number, y: number, z: number, len: number): void {
  const { n, p, d } = c, l = len / n;
  p[0] = x;
  p[1] = y;
  p[2] = z;
  for (let i = 0; i < n * 3; i++) p[i + 3] = p[i]! + d[i]! * l;
}

/** Takes the pose at once, at rest (as it first shows). */
export function settle(c: Chain, pose: Float64Array, len: number): void {
  const { n, d, w } = c;
  for (let i = 0; i < n; i++) wayOf(pose, i, d);
  w.fill(0);
  c.laid = true;
  lay(c, pose[0]!, pose[1]!, pose[2]!, len);
}

const T = new Float64Array(3);
function wayOf(pose: Float64Array, i: number, out: Float64Array, at = i * 3): void {
  const j = i * 3;
  const x = pose[j + 3]! - pose[j]!, y = pose[j + 4]! - pose[j + 1]!, z = pose[j + 5]! - pose[j + 2]!;
  const l = Math.hypot(x, y, z) || 1e-6;
  out[at] = x / l;
  out[at + 1] = y / l;
  out[at + 2] = z / l;
}

/** How it is pulled: its springs at its root and at its tip (radians a second), and how they are damped (1: no overshoot). */
export interface Pull {
  root: number;
  tip: number;
  damp: number;
}

const STEP = 1 / 90;
/** Goes toward `pose` for `dt` seconds; its foot is the pose's own. */
export function follow(c: Chain, pose: Float64Array, len: number, pull: Readonly<Pull>, dt: number): void {
  if (!c.laid) return settle(c, pose, len);
  const { n, d, w } = c;
  const steps = Math.max(1, Math.min(9, Math.ceil(dt / STEP))), h = Math.min(dt, 0.1) / steps;
  for (let i = 0; i < n; i++) {
    wayOf(pose, i, T, 0);
    const j = i * 3, u = i / (n - 1);
    const om = pull.root + (pull.tip - pull.root) * u, k = om * om, damp = 2 * pull.damp * om;
    let dx = d[j]!, dy = d[j + 1]!, dz = d[j + 2]!, wx = w[j]!, wy = w[j + 1]!, wz = w[j + 2]!;
    for (let q = 0; q < steps; q++) {
      wx += (k * (T[0]! - dx) - damp * wx) * h;
      wy += (k * (T[1]! - dy) - damp * wy) * h;
      wz += (k * (T[2]! - dz) - damp * wz) * h;
      dx += wx * h;
      dy += wy * h;
      dz += wz * h;
    }
    const l = Math.hypot(dx, dy, dz) || 1e-6;
    d[j] = dx / l;
    d[j + 1] = dy / l;
    d[j + 2] = dz / l;
    w[j] = wx;
    w[j + 1] = wy;
    w[j + 2] = wz;
  }
  lay(c, pose[0]!, pose[1]!, pose[2]!, len);
}

/** A blow on it about its joint `at`, from the way (x, y, z): it is knocked away there, and the shock runs along it. */
export function knock(c: Chain, at: number, x: number, y: number, z: number): void {
  const { n, w } = c;
  for (let i = 0; i < n; i++) {
    const k = Math.exp(-(((i - at) / 3.2) ** 2)), s = i < at ? 1 : -0.7, j = i * 3;
    w[j] = w[j]! + x * k * s;
    w[j + 1] = w[j + 1]! + y * k * s;
    w[j + 2] = w[j + 2]! + z * k * s;
  }
}

/** Keeps every joint past the `from`th at `y` or over it, its own thickness reckoned (an arm lying on the water), by `k` (0 to 1). */
export function onWater(c: Chain, y: number, r: number, from: number, k: number): void {
  const { n, p } = c;
  for (let i = from; i <= n; i++) {
    const least = y + r * girth(i / n) * 0.42, j = i * 3 + 1;
    if (p[j]! < least) p[j] = p[j]! + (least - p[j]!) * k;
  }
}

/** Draws its joints toward `pose`'s own places by `k` (a coil round a hull: it must lie on her, not near her). */
export function pin(c: Chain, pose: Float64Array, k: number): void {
  const { p } = c;
  for (let i = 0; i < p.length; i++) p[i] = p[i]! + (pose[i]! - p[i]!) * k;
}

/** What is cut off a limb, loose: its joints and where each was a moment ago. */
export interface Loose {
  readonly p: Float64Array;
  readonly o: Float64Array;
  /** Its first joint (what lies before it is still the limb's). */
  from: number;
}
export const loose = (n: number = LIMB.joints): Loose => ({ p: new Float64Array((n + 1) * 3), o: new Float64Array((n + 1) * 3), from: n });

/** Cut from `c` at joint `at`: it keeps the way it was moving, and is thrown up a little. */
export function cutOff(out: Loose, c: Chain, at: number, up: number, dt = 1 / 60): void {
  out.from = at;
  out.p.set(c.p);
  out.o.set(c.p);
  for (let i = at; i <= c.n; i++) out.o[i * 3 + 1] = out.o[i * 3 + 1]! - up * dt * (0.6 + 0.4 * Math.sin(i * 0.9));
}

/** It falls for `dt`: gravity, the sea at `sea` (it floats on it, `sunk` under it), its lengths kept; it writhes by `alive`. */
export function fall(l: Loose, len: number, sea: number, sunk: number, alive: number, t: number, dt: number): void {
  const n = l.p.length / 3 - 1, seg = len / n, { p, o } = l;
  const steps = Math.max(1, Math.min(6, Math.ceil(dt * 60))), h = Math.min(0.1, dt) / steps;
  for (let q = 0; q < steps; q++) {
    for (let i = l.from; i <= n; i++) {
      const j = i * 3, inSea = p[j + 1]! <= sea - sunk + 0.05;
      const drag = inSea ? 0.9 : 0.995;
      const vx = (p[j]! - o[j]!) * drag, vy = (p[j + 1]! - o[j + 1]!) * drag, vz = (p[j + 2]! - o[j + 2]!) * drag;
      o[j] = p[j]!;
      o[j + 1] = p[j + 1]!;
      o[j + 2] = p[j + 2]!;
      // (Its last writhing: thrown to its sides in a wave that runs along it.)
      const s = Math.sin(t * 11 - i * 0.85) * alive * 46 * h * h, nx = p[Math.min(n, i + 1) * 3]! - p[Math.max(l.from, i - 1) * 3]!, nz = p[Math.min(n, i + 1) * 3 + 2]! - p[Math.max(l.from, i - 1) * 3 + 2]!, nl = Math.hypot(nx, nz) || 1;
      p[j] = p[j]! + vx - (nz / nl) * s;
      p[j + 1] = p[j + 1]! + vy - (inSea ? 0 : 15 * h * h) + Math.max(0, s) * 0.6;
      p[j + 2] = p[j + 2]! + vz + (nx / nl) * s;
      const floor = sea - sunk;
      if (p[j + 1]! < floor) p[j + 1] = p[j + 1]! + (floor - p[j + 1]!) * 0.35;
    }
    // (It is thick: it never folds up on itself.)
    for (let i = l.from; i + 2 <= n; i++) {
      const a = i * 3, b = a + 6, dx = p[b]! - p[a]!, dy = p[b + 1]! - p[a + 1]!, dz = p[b + 2]! - p[a + 2]!, d = Math.hypot(dx, dy, dz) || 1e-6, least = seg * 1.82;
      if (d >= least) continue;
      const m = ((d - least) / d) * 0.25;
      p[a] = p[a]! + dx * m;
      p[a + 1] = p[a + 1]! + dy * m;
      p[a + 2] = p[a + 2]! + dz * m;
      p[b] = p[b]! - dx * m;
      p[b + 1] = p[b + 1]! - dy * m;
      p[b + 2] = p[b + 2]! - dz * m;
    }
    for (let k = 0; k < 5; k++)
      for (let i = l.from; i < n; i++) {
        const a = i * 3, b = a + 3;
        const dx = p[b]! - p[a]!, dy = p[b + 1]! - p[a + 1]!, dz = p[b + 2]! - p[a + 2]!, d = Math.hypot(dx, dy, dz) || 1e-6, m = ((d - seg) / d) * 0.5;
        p[a] = p[a]! + dx * m;
        p[a + 1] = p[a + 1]! + dy * m;
        p[a + 2] = p[a + 2]! + dz * m;
        p[b] = p[b]! - dx * m;
        p[b + 1] = p[b + 1]! - dy * m;
        p[b + 2] = p[b + 2]! - dz * m;
      }
  }
}

/** A point on a smooth curve through `p`'s joints, `s` joints along, into `out` at `at` (Catmull–Rom). */
export function along(p: Float64Array, n: number, s: number, out: Float64Array, at: number, from = 0): void {
  const i = Math.max(from, Math.min(n - 1, Math.floor(s))), f = Math.max(0, Math.min(1, s - i));
  const a = Math.max(from, i - 1) * 3, b = i * 3, c = (i + 1) * 3, d = Math.min(n, i + 2) * 3;
  const f2 = f * f, f3 = f2 * f;
  for (let q = 0; q < 3; q++) {
    const p0 = p[a + q]!, p1 = p[b + q]!, p2 = p[c + q]!, p3 = p[d + q]!;
    out[at + q] = 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (3 * p1 - p0 - 3 * p2 + p3) * f3);
  }
}

/** Skins a curve of points: hands each piece's frame to `put` in turn, turned along the curve without a twist. */
export class Skin {
  /** The curve's points (as many as wanted, three numbers each). */
  readonly q: Float64Array;
  /** Its frame now: the way of its underside. */
  private nx = 0;
  private ny = 0;
  private nz = 1;
  private readonly m = new Array<number>(16).fill(0);
  constructor(most: number) {
    this.q = new Float64Array((most + 1) * 3);
  }
  /** Its underside faces (x, y, z) at its root. */
  face(x: number, y: number, z: number): void {
    this.nx = x;
    this.ny = y;
    this.nz = z;
  }
  /** Piece `i`'s frame: Y along it (its length), Z its underside, X its side, `r` its radius at its foot. The array is written again at each ask. */
  piece(i: number, r: number, wide = 1): number[] {
    const { q, m } = this, j = i * 3;
    const lx = q[j + 3]! - q[j]!, ly = q[j + 4]! - q[j + 1]!, lz = q[j + 5]! - q[j + 2]!, l = Math.hypot(lx, ly, lz) || 1e-5;
    const yx = lx / l, yy = ly / l, yz = lz / l;
    let { nx, ny, nz } = this;
    const dot = nx * yx + ny * yy + nz * yz;
    nx -= dot * yx;
    ny -= dot * yy;
    nz -= dot * yz;
    let nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-3) {
      [nx, ny, nz] = Math.abs(yy) < 0.9 ? [-yy * yx, 1 - yy * yy, -yy * yz] : [1 - yx * yx, -yx * yy, -yx * yz];
      nl = Math.hypot(nx, ny, nz) || 1;
    }
    nx /= nl;
    ny /= nl;
    nz /= nl;
    this.nx = nx;
    this.ny = ny;
    this.nz = nz;
    // (X = Y × Z.)
    const xx = yy * nz - yz * ny, xy = yz * nx - yx * nz, xz = yx * ny - yy * nx, w = r * wide;
    m[0] = xx * w; m[1] = xy * w; m[2] = xz * w; m[3] = 0;
    m[4] = lx; m[5] = ly; m[6] = lz; m[7] = 0;
    m[8] = nx * r; m[9] = ny * r; m[10] = nz * r; m[11] = 0;
    m[12] = q[j]!; m[13] = q[j + 1]!; m[14] = q[j + 2]!; m[15] = 1;
    return m;
  }
}
