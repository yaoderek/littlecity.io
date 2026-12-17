// (Fighting 18) A kraken's arm as a chain of joints: where each joint lies now. Pure numbers, nothing made a frame.
//
// A spine is ARM.joints + 1 points (x, y, z) from its foot to its tip, in one Float64Array. Its poses:
//   `writhe`  standing: each piece bends a little more than the one under it (its lean, a bend, the tip's curl), and
//             two waves run up it, one in its own plane and one across, so it never stands still: it coils and
//             uncoils, sways with its length out of step, rises and sinks.
//   `lay`     lying along the water from its foot the way it struck: a hump out of the sea, then flat on it, the tip
//             turned up, still writhing.
//   `wrap`    reaching out over the water to a ship and coiled round it, the last of its length a tightening spiral.
//   `blend`   one pose eased into another.
// The drawing (./kraken.show.ts) lays its pieces between the joints.

/** Joints from foot to tip, a standing arm's length (world units) and the radius at its foot. */
export const ARM = { joints: 16, length: 6.0, r: 0.52, tip: 0.05 } as const;

/** A spine: ARM.joints + 1 points. */
export type Spine = Float64Array;
export const spine = (): Spine => new Float64Array((ARM.joints + 1) * 3);

/** How a standing arm is bent now: all angles in radians (+lean: toward `yaw`, its face). */
export interface Writhe {
  /** Its lean from upright at its foot, its bend along it, its tip's curl (and how sharply it curls at the end). */
  lean: number;
  bend: number;
  curl: number;
  sharp: number;
  /** The wave in its own plane: size, waves along it, how fast, where in its cycle. */
  wave: number;
  waves: number;
  speed: number;
  phase: number;
  /** The wave across it. */
  side: number;
  sides: number;
  sideSpeed: number;
  sidePhase: number;
  /** A lean across, the same all along it; a bow across, growing along it (a sweep's whip). */
  across: number;
  bow: number;
  /** Its bend from upright never past this (radians: lying on the water), before its tip's curl. */
  cap: number;
  /** Seconds (the waves' clock). */
  t: number;
}

export const writheOf = (): Writhe => ({ lean: 0, bend: 0, curl: 0, sharp: 3, wave: 0, waves: 1, speed: 1, phase: 0, side: 0, sides: 1, sideSpeed: 1, sidePhase: 0, across: 0, bow: 0, cap: 9, t: 0 });

/** `out` = `a` eased toward `b` by `k`, every number of it (its waves keep `a`'s clock). */
export function mixWrithe(out: Writhe, a: Readonly<Writhe>, b: Readonly<Writhe>, k: number): Writhe {
  out.lean = a.lean + (b.lean - a.lean) * k;
  out.bend = a.bend + (b.bend - a.bend) * k;
  out.curl = a.curl + (b.curl - a.curl) * k;
  out.sharp = a.sharp + (b.sharp - a.sharp) * k;
  out.wave = a.wave + (b.wave - a.wave) * k;
  out.waves = a.waves + (b.waves - a.waves) * k;
  out.speed = a.speed + (b.speed - a.speed) * k;
  out.phase = a.phase + (b.phase - a.phase) * k;
  out.side = a.side + (b.side - a.side) * k;
  out.sides = a.sides + (b.sides - a.sides) * k;
  out.sideSpeed = a.sideSpeed + (b.sideSpeed - a.sideSpeed) * k;
  out.sidePhase = a.sidePhase + (b.sidePhase - a.sidePhase) * k;
  out.across = a.across + (b.across - a.across) * k;
  out.bow = a.bow + (b.bow - a.bow) * k;
  out.cap = a.cap + (b.cap - a.cap) * k;
  out.t = a.t;
  return out;
}

/** Copies a writhe. */
export function copyWrithe(out: Writhe, a: Readonly<Writhe>): Writhe {
  return mixWrithe(out, a, a, 0);
}

/** Standing from its foot (x, y, z), its face along `yaw` (the way (sin, cos) on the water), `len` long. */
export function writhe(out: Spine, x: number, y: number, z: number, yaw: number, len: number, w: Readonly<Writhe>): void {
  const n = ARM.joints, l = len / n;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  // (Across it: its face turned a quarter to the right.)
  const sx = fz, sz = -fx;
  out[0] = x;
  out[1] = y;
  out[2] = z;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const th =
      Math.min(w.cap, w.lean + w.bend * u + w.wave * (0.25 + u) * Math.sin(Math.PI * 2 * w.waves * u - w.speed * w.t + w.phase)) + w.curl * Math.pow(u, w.sharp);
    const ph = w.across + w.bow * u * u + w.side * u * Math.sin(Math.PI * 2 * w.sides * u - w.sideSpeed * w.t + w.sidePhase);
    const c = Math.cos(ph), sn = Math.sin(ph);
    const dx = c * Math.sin(th) * fx + sn * sx, dy = c * Math.cos(th), dz = c * Math.sin(th) * fz + sn * sz;
    const j = i * 3;
    out[j + 3] = out[j]! + dx * l;
    out[j + 4] = out[j + 1]! + dy * l;
    out[j + 5] = out[j + 2]! + dz * l;
  }
}

/**
 * Lying along the water from its foot (x, z) the way `dir` for `span` of its `len` (the rest coiled up at its tip): a
 * hump `hump` high near its foot, its body `y` over the sea, its tip turned up `tip`; a ripple `ripple` high runs
 * along it at time `t`, and it bows `bow` across (radians: a sweep's whip).
 */
export function lay(out: Spine, x: number, z: number, sea: number, dir: number, span: number, hump: number, y: number, tip: number, ripple: number, t: number, bow = 0): void {
  const n = ARM.joints;
  const fx = Math.sin(dir), fz = Math.cos(dir);
  const sx = fz, sz = -fx;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const h = hump * Math.exp(-(((u - 0.18) / 0.16) ** 2));
    const up = u > 0.78 ? tip * ((u - 0.78) / 0.22) ** 2 : 0;
    const rip = ripple * Math.sin(u * 9 - t * 6) * Math.min(1, u * 3);
    // (Its foot comes up out of the sea, then it lies.)
    const rise = -0.55 * (1 - Math.min(1, u * 6));
    const across = bow * span * u * u * (1 - u) * 1.6;
    const j = i * 3;
    out[j] = x + fx * span * u + sx * across;
    out[j + 1] = sea + y + rise + h + up + rip;
    out[j + 2] = z + fz * span * u + sz * across;
  }
}

/**
 * Reaching from its foot (x, z) over the water to a ship at (sx, sz), her bow `heading` degrees (the boat's: (−sin,
 * −cos)), `long` by `beam`, and wrapped round her: an arch out of the sea and down onto her near rail, then the rest of
 * its length in coils over her deck and down her far side, along her middle, drawn tight by `squeeze` (0 to 1).
 */
export function wrap(out: Spine, x: number, z: number, sea: number, sx: number, sz: number, heading: number, long: number, beam: number, len: number, squeeze: number, t: number): void {
  const n = ARM.joints;
  const r = (heading * Math.PI) / 180;
  const ax = -Math.sin(r), az = -Math.cos(r);
  // (Across her: her bow turned a quarter; the side its foot lies on is its near side.)
  let cx = az, cz = -ax;
  if ((x - sx) * cx + (z - sz) * cz < 0) [cx, cz] = [-cx, -cz];
  const rh = (beam / 2 + 0.22) * (1 - 0.12 * squeeze), rv = 0.75 * (1 - 0.12 * squeeze);
  const deck = sea + 0.35;
  // Where it meets her near rail, and how many joints the arch over the water takes (at least half are left to coil).
  const nx = sx + cx * rh, nz = sz + cz * rh;
  const d = Math.hypot(nx - x, nz - z);
  const reach = Math.min(n - 7, Math.max(4, Math.round((n * (d + 1)) / len)));
  for (let i = 0; i <= n; i++) {
    const j = i * 3;
    if (i <= reach) {
      const u = i / reach;
      const arch = Math.sin(u * Math.PI) * (0.9 + 0.12 * d) + 0.05 * Math.sin(t * 3 + u * 7);
      out[j] = x + (nx - x) * u;
      out[j + 1] = sea - 0.5 * (1 - Math.min(1, u * 4)) + arch + (deck - sea) * u;
      out[j + 2] = z + (nz - z) * u;
    } else {
      // Over her deck and down her far side, again and again, along her middle.
      const v = (i - reach) / (n - reach);
      const ang = v * Math.PI * 2 * 1.75 + 0.08 * Math.sin(t * 2.4);
      const along = (v - 0.5) * long * 0.45;
      const c = Math.cos(ang), sn = Math.sin(ang);
      out[j] = sx + ax * along + cx * rh * c;
      out[j + 1] = deck + rv * sn * (sn > 0 ? 1 : 0.6) + 0.04 * Math.sin(t * 5 + v * 9);
      out[j + 2] = sz + az * along + cz * rh * c;
    }
  }
}

/** Lays every joint past the `from`th that is under `y` on it (an arm lying along the water). */
export function floor(out: Spine, y: number, from = 2): void {
  for (let i = from * 3 + 1; i < out.length; i += 3) if (out[i]! < y) out[i] = y;
}

/** `out` = `a` eased toward `b` by `k` (0: a, 1: b). */
export function blend(out: Spine, a: Spine, b: Spine, k: number): void {
  for (let i = 0; i < out.length; i++) out[i] = a[i]! + (b[i]! - a[i]!) * k;
}

/** Moves a whole spine by (dx, dy, dz). */
export function shift(out: Spine, dx: number, dy: number, dz: number): void {
  for (let i = 0; i < out.length; i += 3) {
    out[i] = out[i]! + dx;
    out[i + 1] = out[i + 1]! + dy;
    out[i + 2] = out[i + 2]! + dz;
  }
}

/**
 * The nearest point where a ray (origin o, direction d) passes within `r(i)` of the spine's piece i (a capsule round
 * the line from joint i to i + 1), from joint `from` to `to`; written into `hit` as its step along the ray. False: it
 * passes none.
 */
export function rayOnSpine(
  s: Spine,
  from: number,
  to: number,
  radius: (i: number) => number,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  far: number,
  hit: { x: number; y: number; z: number; t: number },
): boolean {
  let best = far;
  let found = false;
  const dd = dx * dx + dy * dy + dz * dz;
  for (let i = from; i < to; i++) {
    const j = i * 3;
    const ax = s[j]!, ay = s[j + 1]!, az = s[j + 2]!;
    const ex = s[j + 3]! - ax, ey = s[j + 4]! - ay, ez = s[j + 5]! - az;
    // Closest points of the ray and the piece's segment.
    const wx = ox - ax, wy = oy - ay, wz = oz - az;
    const b = dx * ex + dy * ey + dz * ez, c = ex * ex + ey * ey + ez * ez;
    const dw = dx * wx + dy * wy + dz * wz, ew = ex * wx + ey * wy + ez * wz;
    const den = dd * c - b * b;
    let sc = den > 1e-9 ? (b * ew - c * dw) / den : 0;
    let tc = den > 1e-9 ? (dd * ew - b * dw) / den : c > 0 ? ew / c : 0;
    if (tc < 0) {
      tc = 0;
      sc = -dw / dd;
    } else if (tc > 1) {
      tc = 1;
      sc = (b - dw) / dd;
    }
    if (sc < 0 || sc >= best) continue;
    const px = ox + dx * sc, py = oy + dy * sc, pz = oz + dz * sc;
    const qx = ax + ex * tc, qy = ay + ey * tc, qz = az + ez * tc;
    const rr = radius(i);
    if ((px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2 > rr * rr) continue;
    best = sc;
    found = true;
    // (The point on the arm itself, under the ray: where the circle stands.)
    hit.x = qx;
    hit.y = qy;
    hit.z = qz;
    hit.t = sc;
  }
  return found;
}
