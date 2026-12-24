// A film's shots (Slice 06): where the eye stands and what it looks at, told from the place the film is about, so the
// same film plays wherever it happens. Pure. Owner: Slice.
//
// A place has a middle and a way it faces (her ship and her bow, a wonder and her side of it). A point is told from it:
// [across, up, ahead], across to starboard, up over the sea. A shot goes from one eye to another in one slow move that
// is never quite still and never turns round. The next shot is reached by one travelling move (`into`), or is a cut where
// the picture is truly better for it.

import { SEA_Y } from '@/core/grid';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import type { EyePose } from '@/render/api';
import { flight, smooth } from './flight';

export type V3 = readonly [number, number, number];

/** Where a film is told from. `side` −1: seen mirrored, so the eye stands on the other side of her. */
export interface Frame {
  x: number;
  z: number;
  /** The way it faces (degrees, as a boat's heading). */
  heading: number;
  side: 1 | -1;
}

/** An eye: where it stands, what it looks at, its lens (degrees up and down). */
export interface Look {
  eye: V3;
  at: V3;
  fov: number;
}

export interface Shot {
  /** When it is over (seconds into the film). */
  till: number;
  from: Look;
  to: Look;
  /** 'rest': it comes to rest at its end. Left out: an even drift, cut away from as it moves. */
  move?: 'rest';
  /** Seconds the camera takes to travel here from the shot before, as this one begins. Left out: a cut. */
  into?: number;
}

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** The frame's point as the world has it. */
export function pointOf(f: Frame, p: V3): [number, number, number] {
  const [fx, fz] = directionOf(f.heading), a = p[0] * f.side;
  return [f.x - fz * a + fx * p[2], SEA_Y + p[1], f.z + fx * a + fz * p[2]];
}

/** Which shot shows at `t`, and how far through it is (0 to 1). */
export function shotAt(shots: readonly Shot[], t: number): { i: number; u: number } {
  let from = 0;
  for (let i = 0; i < shots.length; i++) {
    const till = shots[i]!.till;
    if (t < till || i === shots.length - 1) return { i, u: Math.max(0, Math.min(1, (t - from) / Math.max(1e-6, till - from))) };
    from = till;
  }
  return { i: 0, u: 0 };
}

/** The narrowest picture (its width to its height) a film is framed for; a narrower one gets a wider lens. */
const NARROW = 1.25;

/** The eye of one shot, `u` through it. Before its start and past its end it drifts on as it does there, so a move to or from it meets it under way. */
function eyeOn(s: Shot, u: number, f: Frame, aspect: number): EyePose {
  const rest = s.move === 'rest';
  const k = u < 0 ? u * (rest ? 2 : 0.65) : u > 1 ? 1 + (rest ? 0 : (u - 1) * 0.65) : rest ? 1 - (1 - u) ** 2 : lerp(u, smooth(u), 0.35);
  const mix = (a: V3, b: V3): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const e = pointOf(f, mix(s.from.eye, s.to.eye)), a = pointOf(f, mix(s.from.at, s.to.at));
  const dx = a[0] - e[0], dy = a[1] - e[1], dz = a[2] - e[2];
  let fov = lerp(s.from.fov, s.to.fov, k);
  if (aspect < NARROW) fov = (Math.atan(Math.tan((fov * Math.PI) / 360) * Math.min(1.8, NARROW / Math.max(0.3, aspect))) * 360) / Math.PI;
  return { eye: e, yaw: headingOf(dx, dz), pitch: (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI, fov };
}

/** The eye at `t` (before 0 and past the end: on its way there and from there), on a picture `aspect` wide for its height. */
export function eyeAt(shots: readonly Shot[], t: number, f: Frame, aspect: number): EyePose {
  const { i } = shotAt(shots, t), s = shots[i]!, from = i > 0 ? shots[i - 1]!.till : 0, into = i > 0 ? (s.into ?? 0) : 0;
  const long = (q: Shot, start: number): number => Math.max(1e-6, q.till - start);
  const eye = eyeOn(s, (t - from - into) / long(s, from + into), f, aspect);
  if (into <= 0 || t >= from + into) return eye;
  const p = shots[i - 1]!, start = (i > 1 ? shots[i - 2]!.till : 0) + (i > 1 ? (p.into ?? 0) : 0);
  return flight(eyeOn(p, (t - start) / long(p, start), f, aspect), eye, smooth((t - from) / into), f);
}
