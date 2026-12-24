// (Sea 40) The way off for a hull too long to swing past a ship lying in her way (the ironclad, new from the slip with a
// galleon at anchor off the yard), pure. Owner: Ships.
//
// From where she lies: first straight aside or astern a few columns, her heading kept, then on to her mooring, coming
// round early or late. Every pose along it is judged by her whole rectangle: a hand off every hull and in no solid
// column, or no nearer than she lies already. The shortest that is clear; null: none. Looked for once, when she is held.

import { hullGap, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import type { Lane } from '@/empire/voyage/keepoff';
import { headingOf } from './harbour';

export interface WayOff {
  lane: Lane;
  length: number;
}

type Pose = { x: number; z: number; yaw: number };

/** Columns aside (either way) and along her (+ ahead) tried first; the room kept off a hull; between two looks. */
const ASIDE = [0, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14] as const, ALONG = [0, -2, 2, -4, 4, -6] as const, ROOM = 0.3, LOOK = 0.4;
/** Which part of the second leg she comes round over. */
const ROUND = [[0, 0.8], [0.3, 1], [0, 0.4], [0.6, 1]] as const;

const angleTo = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function wayOff(from: Pose, to: Pose, [long, beam]: readonly [number, number], hulls: readonly HullBox[], solid: Solid | null): WayOff | null {
  const near = hulls.filter((h) => Math.hypot(h.x - from.x, h.z - from.z) < 45);
  // (New from the slip her bow may still be over its end and a trader close beside her: she goes no nearer than she lies.)
  const now: HullBox = { x: from.x, z: from.z, heading: headingOf(from.yaw), long, beam };
  const deep = Math.max(SOLID_TOL, solid ? depthIn(solid, now) : 0) + 1e-6;
  const rooms = near.map((h) => Math.min(ROOM, hullGap(now, h) - 0.02));
  const clear = (p: { x: number; z: number; heading: number }): boolean => {
    const box: HullBox = { ...p, long, beam };
    return !(solid && depthIn(solid, box) > deep) && !near.some((h, i) => hullGap(box, h) < rooms[i]!);
  };
  const sx = Math.cos(from.yaw), sz = -Math.sin(from.yaw), fx = Math.sin(from.yaw), fz = Math.cos(from.yaw);
  const turn = angleTo(from.yaw, to.yaw);
  const tries: { x: number; z: number; one: number; two: number }[] = [];
  for (const a of ASIDE) for (const side of a ? [1, -1] : [1]) for (const u of ALONG) {
    const x = from.x + sx * a * side + fx * u, z = from.z + sz * a * side + fz * u;
    tries.push({ x, z, one: Math.hypot(a, u), two: Math.hypot(to.x - x, to.z - z) });
  }
  tries.sort((p, q) => p.one + p.two - q.one - q.two);
  for (const v of tries) {
    const length = v.one + v.two;
    if (length < 1e-3) continue;
    for (const [r0, r1] of ROUND) {
      const lane: Lane = (s) => {
        const d = Math.max(0, Math.min(length, s));
        if (d < v.one) return { x: from.x + ((v.x - from.x) * d) / v.one, z: from.z + ((v.z - from.z) * d) / v.one, heading: headingOf(from.yaw) };
        const k = v.two > 1e-6 ? (d - v.one) / v.two : 1, e = Math.max(0, Math.min(1, (k - r0) / (r1 - r0)));
        return { x: v.x + (to.x - v.x) * k, z: v.z + (to.z - v.z) * k, heading: headingOf(from.yaw + turn * e * e * (3 - 2 * e)) };
      };
      let ok = clear(lane(length));
      for (let s = LOOK; ok && s < length; s += LOOK) ok = clear(lane(s));
      if (ok) return { lane, length };
    }
  }
  return null;
}
