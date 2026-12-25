// The ink kit's sums (Slice 07): a lens, a curve through points, eases, and chance that is the same every time. Pure. Owner: Slice.

export type V3 = readonly [number, number, number];
export type M4 = Float32Array;

export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const mix3 = (a: V3, b: V3, k: number): [number, number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const smooth = (a: number, b: number, x: number): number => {
  const u = clamp((x - a) / (b - a || 1e-6));
  return u * u * (3 - 2 * u);
};
export const easeIn = (k: number, p = 2): number => clamp(k) ** p;
export const easeOut = (k: number, p = 2): number => 1 - (1 - clamp(k)) ** p;
/** A sure hash of one or two numbers, 0 to 1. */
export const hash = (a: number, b = 0): number => {
  const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Smooth chance along a line, −1 to 1. */
export const wander = (x: number, seed = 0): number => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i, seed), hash(i + 1, seed), u) * 2 - 1;
};

export const sub = (a: V3, b: V3): [number, number, number] => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3, k = 1): [number, number, number] => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): [number, number, number] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): [number, number, number] => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Where a film's eye stands, what it looks at, its lens (degrees up and down) and how far it leans over (degrees). */
export interface Eye {
  eye: V3;
  at: V3;
  fov: number;
  roll?: number;
  near?: number;
  far?: number;
}

export interface Lens {
  eye: V3;
  right: V3;
  up: V3;
  fwd: V3;
  tanX: number;
  tanY: number;
  near: number;
  far: number;
  vp: M4;
}

export function mul(a: ArrayLike<number>, b: ArrayLike<number>, out: M4 = new Float32Array(16)): M4 {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r]! * b[c * 4]! + a[4 + r]! * b[c * 4 + 1]! + a[8 + r]! * b[c * 4 + 2]! + a[12 + r]! * b[c * 4 + 3]!;
  return out;
}

/** The eye's lens on a picture `aspect` wide for its height. Narrower than `NARROW` (a phone held upright) it opens, so what matters stays in. */
const NARROW = 1.15;
export function lensOf(e: Eye, aspect: number): Lens {
  const fwd = unit(sub(e.at, e.eye));
  let right = unit(cross(fwd, Math.abs(fwd[1]) > 0.999 ? [0, 0, -1] : [0, 1, 0]));
  let up = cross(right, fwd);
  const a = ((e.roll ?? 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  [right, up] = [add([right[0] * c, right[1] * c, right[2] * c], up, s), add([up[0] * c, up[1] * c, up[2] * c], right, -s)];
  let tanY = Math.tan((e.fov * Math.PI) / 360);
  if (aspect < NARROW) tanY *= Math.min(1.7, Math.sqrt(NARROW / aspect) * 1.06);
  const tanX = tanY * aspect, near = e.near ?? 0.3, far = e.far ?? 5000;
  const view = new Float32Array([right[0], up[0], -fwd[0], 0, right[1], up[1], -fwd[1], 0, right[2], up[2], -fwd[2], 0, -dot(right, e.eye), -dot(up, e.eye), dot(fwd, e.eye), 1]);
  const proj = new Float32Array([1 / tanX, 0, 0, 0, 0, 1 / tanY, 0, 0, 0, 0, -(far + near) / (far - near), -1, 0, 0, (-2 * far * near) / (far - near), 0]);
  return { eye: e.eye, right, up, fwd, tanX, tanY, near, far, vp: mul(proj, view) };
}

/** A key of a flight: when, and the eye then. */
export interface Key extends Eye {
  t: number;
}
/** One unbroken curve through the keys (Catmull–Rom by time, so the pace is the keys' own), the eye and what it looks at alike. */
export function fly(keys: readonly Key[], t: number): Eye {
  const n = keys.length;
  let i = 0;
  while (i < n - 2 && t >= keys[i + 1]!.t) i++;
  const a = keys[i]!, b = keys[i + 1]!, p = keys[i - 1] ?? a, q = keys[i + 2] ?? b;
  const h = b.t - a.t, u = clamp((t - a.t) / h), u2 = u * u, u3 = u2 * u;
  const run = (f: (k: Key) => number): number => {
    const va = p === a ? (f(b) - f(a)) / h : (f(b) - f(p)) / (b.t - p.t), vb = q === b ? (f(b) - f(a)) / h : (f(q) - f(a)) / (q.t - a.t);
    return (2 * u3 - 3 * u2 + 1) * f(a) + (u3 - 2 * u2 + u) * h * va + (3 * u2 - 2 * u3) * f(b) + (u3 - u2) * h * vb;
  };
  return {
    eye: [run((k) => k.eye[0]), run((k) => k.eye[1]), run((k) => k.eye[2])],
    at: [run((k) => k.at[0]), run((k) => k.at[1]), run((k) => k.at[2])],
    fov: run((k) => k.fov),
    roll: run((k) => k.roll ?? 0),
    near: Math.min(a.near ?? 0.3, b.near ?? 0.3),
    far: 6000,
  };
}

/** A standing matrix: turned by yaw about y, then pitch, then roll; one size, or one each way. */
export function pose(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0, size: number | V3 = 1): M4 {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
  const [a, b, c] = typeof size === 'number' ? [size, size, size] : size;
  return new Float32Array([
    (cy * cz + sy * sx * sz) * a, cx * sz * a, (-sy * cz + cy * sx * sz) * a, 0,
    (-cy * sz + sy * sx * cz) * b, cx * cz * b, (sy * sz + cy * sx * cz) * b, 0,
    sy * cx * c, -sx * c, cy * cx * c, 0,
    x, y, z, 1,
  ]);
}

/** '#rrggbb' as 0 to 1 each. */
export const hue = (h: string): [number, number, number] => {
  const n = Number.parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const mixHue = (a: string, b: string, k: number): [number, number, number] => mix3(hue(a), hue(b), k);
