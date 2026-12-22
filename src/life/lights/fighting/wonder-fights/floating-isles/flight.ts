// How a glider flies (Fighting 25): a smooth way between two poses. Pure.

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Its way (columns a second). */
  vx: number;
  vy: number;
  vz: number;
}
export const pose = (x: number, y: number, z: number, vx: number, vy: number, vz: number): Pose => ({ x, y, z, vx, vy, vz });

/** From `a` to `b` in `T` seconds, `t` of them gone, into `out`. */
export function between(a: Readonly<Pose>, b: Readonly<Pose>, T: number, t: number, out: Pose): Pose {
  const u = Math.max(0, Math.min(1, t / T)), u2 = u * u, u3 = u2 * u;
  const h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = -2 * u3 + 3 * u2, h3 = u3 - u2;
  const d0 = 6 * u2 - 6 * u, d1 = 3 * u2 - 4 * u + 1, d3 = 3 * u2 - 2 * u;
  for (const [p, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']] as const) {
    out[p] = h0 * a[p] + h1 * T * a[v] + h2 * b[p] + h3 * T * b[v];
    out[v] = (d0 * a[p] - d0 * b[p]) / T + d1 * a[v] + d3 * b[v];
  }
  return out;
}

/** Round (x, z) at `r`, `w` radians a second from angle `a` (sin x, cos z), at height `y`. */
export function round(x: number, y: number, z: number, r: number, a: number, w: number, out: Pose): Pose {
  out.x = x + Math.sin(a) * r;
  out.y = y;
  out.z = z + Math.cos(a) * r;
  out.vx = Math.cos(a) * r * w;
  out.vy = 0;
  out.vz = -Math.sin(a) * r * w;
  return out;
}
