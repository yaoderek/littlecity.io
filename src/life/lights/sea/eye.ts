// Seeing through the helm's eye (a perspective EyePose, src/render/api.ts): the ray through a point of the
// canvas, and where a world point falls on it. Owner: Voyage. The view's own screenToRay and worldToScreen keep
// to the builder's orbit camera; at the helm what the player sees is this eye, so clicks and the pills over
// things are worked out here. Pure.

import type { EyePose } from '@/render/api';

type V3 = [number, number, number];

/** The eye's own axes (forward, right, up) and the tangents of half its field across and up. */
export function basis(eye: EyePose, aspect: number): { f: V3; r: V3; u: V3; th: number; tv: number } {
  const y = (eye.yaw * Math.PI) / 180, p = (eye.pitch * Math.PI) / 180;
  const f: V3 = [-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];
  const r: V3 = [Math.cos(y), 0, -Math.sin(y)];
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const tv = Math.tan((eye.fov * Math.PI) / 360);
  return { f, r, u, tv, th: tv * aspect };
}

/** The ray from the eye through (x, y) CSS pixels of a w × h canvas: origin and unit direction. */
export function eyeRay(eye: EyePose, x: number, y: number, w: number, h: number): { origin: V3; dir: V3 } {
  const b = basis(eye, w / Math.max(1, h));
  const nx = (2 * x) / Math.max(1, w) - 1, ny = 1 - (2 * y) / Math.max(1, h);
  const d: V3 = [0, 1, 2].map((i) => b.f[i]! + b.r[i]! * nx * b.th + b.u[i]! * ny * b.tv) as V3;
  const l = Math.hypot(d[0], d[1], d[2]);
  return { origin: [eye.eye[0], eye.eye[1], eye.eye[2]], dir: [d[0] / l, d[1] / l, d[2] / l] };
}

/** Where a world point falls on a w × h canvas seen through the eye (CSS pixels), or null behind it. */
export function eyeToScreen(eye: EyePose, p: readonly [number, number, number], w: number, h: number): [number, number] | null {
  const b = basis(eye, w / Math.max(1, h));
  const d = [p[0] - eye.eye[0], p[1] - eye.eye[1], p[2] - eye.eye[2]];
  const z = d[0]! * b.f[0] + d[1]! * b.f[1] + d[2]! * b.f[2];
  if (z <= 0.1) return null;
  const x = (d[0]! * b.r[0] + d[1]! * b.r[1] + d[2]! * b.r[2]) / (z * b.th);
  const y = (d[0]! * b.u[0] + d[1]! * b.u[1] + d[2]! * b.u[2]) / (z * b.tv);
  return [((x + 1) / 2) * w, ((1 - y) / 2) * h];
}

/**
 * Where a world point is on the screen as the player sees it now: through the helm's eye while it draws,
 * else the view's own (the builder's camera). Behind the eye: far off the screen.
 */
export function seenOnScreen(view: { worldToScreen(p: [number, number, number]): readonly [number, number] | [number, number]; getEyeCamera?(): EyePose | null; readonly canvas?: HTMLCanvasElement }, p: [number, number, number]): readonly [number, number] {
  const eye = view.getEyeCamera?.() ?? null;
  if (!eye || !view.canvas) return view.worldToScreen(p);
  return eyeToScreen(eye, p, view.canvas.clientWidth, view.canvas.clientHeight) ?? [-10000, -10000];
}

/**
 * (Fighting 10b) The cursor leads the view at a helm: `still` of the half-screen's width round the middle turns
 * nothing (the dead middle); beyond it the turn grows smoothly to the full speed at `edge` (1: the screen's very
 * edge); the speed itself eases over `ease` seconds, so a look never starts or stops with a jolt. (Fighting 10c: not
 * `as const`, so the playtest panel, src/ui/lights/debug.ts, may set it while playing; kept in bounds here.)
 */
export const CURSOR = { still: 0.5, edge: 0.96, ease: 0.3 };

/** The part of the full turn (−1 … 1, + to the right) for the cursor at `x` CSS pixels across a `w`-wide screen. */
export function cursorTurn(x: number, w: number): number {
  const u = (2 * x) / Math.max(1, w) - 1;
  const still = Math.max(0, Math.min(0.9, CURSOR.still)), edge = Math.max(still + 0.05, Math.min(1, CURSOR.edge));
  const a = Math.max(0, Math.min(1, (Math.abs(u) - still) / (edge - still)));
  return Math.sign(u) * a * a * (3 - 2 * a);
}

/** The eye turned `deg` degrees about the upright line through (x, z): the same view of her from another side (+: the view turns left). */
export function turnEye(eye: EyePose, x: number, z: number, deg: number): EyePose {
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const dx = eye.eye[0] - x, dz = eye.eye[2] - z;
  return { ...eye, eye: [x + dx * c + dz * s, eye.eye[1], z + dz * c - dx * s], yaw: eye.yaw + deg };
}
