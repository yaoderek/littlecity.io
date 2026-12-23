// Turns (rotations) as column-major 3 × 3 arrays, for pieces of a ruin. Owner: Mischief. Pure.

export type Rot = readonly number[];

export const NO_TURN: Rot = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** a after b. */
export function multiplyRot(a: Rot, b: Rot): Rot {
  const m = new Array<number>(9);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) m[c * 3 + r] = a[r]! * b[c * 3]! + a[3 + r]! * b[c * 3 + 1]! + a[6 + r]! * b[c * 3 + 2]!;
  return m;
}

export const turned = (m: Rot, v: readonly number[]): [number, number, number] => [
  m[0]! * v[0]! + m[3]! * v[1]! + m[6]! * v[2]!,
  m[1]! * v[0]! + m[4]! * v[1]! + m[7]! * v[2]!,
  m[2]! * v[0]! + m[5]! * v[1]! + m[8]! * v[2]!,
];

/** About a unit axis, by an angle (right-handed). */
export function about(axis: readonly number[], angle: number): Rot {
  const [x, y, z] = axis as [number, number, number];
  const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c];
}

/** The shortest turn that takes one unit direction to another. */
export function between(a: readonly number[], b: readonly number[]): Rot {
  const x = a[1]! * b[2]! - a[2]! * b[1]!, y = a[2]! * b[0]! - a[0]! * b[2]!, z = a[0]! * b[1]! - a[1]! * b[0]!;
  const s = Math.hypot(x, y, z);
  const c = a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  if (s < 1e-6) {
    if (c > 0) return NO_TURN;
    // Straight over: about any axis square to it.
    const o = Math.abs(a[0]!) < 0.9 ? [0, a[2]!, -a[1]!] : [-a[2]!, 0, a[0]!];
    const l = Math.hypot(...o) || 1;
    return about(o.map((v) => v / l), Math.PI);
  }
  return about([x / s, y / s, z / s], Math.atan2(s, c));
}

/** Level ground leant to a surface's normal. */
export const tiltTo = (n: readonly number[]): Rot => between([0, 1, 0], n);

/** `t` of the way from a to b, the short way round. */
export function partTurn(a: Rot, b: Rot, t: number): Rot {
  if (t <= 0) return a;
  if (t >= 1) return b;
  // b · aᵀ is the turn between them: an axis and an angle.
  const at: Rot = [a[0]!, a[3]!, a[6]!, a[1]!, a[4]!, a[7]!, a[2]!, a[5]!, a[8]!];
  const d = multiplyRot(b, at);
  const angle = Math.acos(Math.max(-1, Math.min(1, (d[0]! + d[4]! + d[8]! - 1) / 2)));
  if (angle < 1e-5) return b;
  let axis = [d[5]! - d[7]!, d[6]! - d[2]!, d[1]! - d[3]!];
  let l = Math.hypot(...axis);
  if (l < 1e-4) {
    // Half way round: the axis is the longest column of (d + I).
    const cols = [[d[0]! + 1, d[1]!, d[2]!], [d[3]!, d[4]! + 1, d[5]!], [d[6]!, d[7]!, d[8]! + 1]];
    axis = cols.sort((p, q) => Math.hypot(...q) - Math.hypot(...p))[0]!;
    l = Math.hypot(...axis) || 1;
  }
  return multiplyRot(about(axis.map((v) => v / l), angle * t), a);
}
