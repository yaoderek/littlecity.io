// Render space moving under a flight (Empire, design 9.5). Pure.
//
// Render space is the focus region's: its corner is the origin. When the focus changes, by whoever's
// hand (the flying eye crossing a channel, the session, "Go there", a ship), everything in render space
// moves by minus the difference between the two corners, in the same frame. Fly mode holds positions
// of its own (the eye, its box, the builder's camera it took off from, the way out): they all move with
// it, or the eye would jump a region away from the world it was looking at.

import type { FlightState } from './flight';
import type { Vec3 } from './glide';

/** How far the focus corner moved since `last` (sea columns), or null if it did not (or nothing was known). */
export function cornerMoved(last: readonly [number, number] | null, now: readonly [number, number]): [number, number] | null {
  if (!last) return null;
  const dx = now[0] - last[0], dz = now[1] - last[1];
  return dx === 0 && dz === 0 ? null : [dx, dz];
}

/** Moves a flight's eye and box by (−dx, −dz): the focus corner moved by (dx, dz). */
export function shiftFlight(f: FlightState, dx: number, dz: number): void {
  f.eye[0] -= dx;
  f.eye[2] -= dz;
  for (const b of [f.box.lo, f.box.hi]) {
    b[0] -= dx;
    b[2] -= dz;
  }
}

/** A point, or a path of them, moved by (−dx, −dz). */
export const shiftPoint = (p: Vec3, dx: number, dz: number): Vec3 => [p[0] - dx, p[1], p[2] - dz];
export const shiftPath = (path: readonly Vec3[], dx: number, dz: number): Vec3[] => path.map((p) => shiftPoint(p, dx, dz));
