// (Look 10) Her aircraft carrier in numbers, for the drawing (./carrier.ts) and for whoever flies from her (Fighting 48).
// Frame: the origin the middle of her hull at the waterline, +Z the bow, +X port; columns. Owner: Look.

import type { Vec3 } from '@/core/mat4';

export const CARRIER = {
  /** Her hull on the deck's line; her deck: its height, its two ends, its half breadth. */
  long: 23,
  beam: 4,
  deck: { y: 2, z0: -11.2, z1: 10.8, half: 2.7 },
  /** What is kept clear from end to end to run up and land on: between these, port and starboard. */
  strip: { x0: -1.05, x1: 2.35, z0: -11, z1: 10.6 },
  /** Where a plane starts from, facing the bow; where three stand parked (their noses `yaw` from the bow toward port). */
  start: [0.65, 2, -2.2] as Vec3,
  parked: [{ at: [-0.95, 2, 7.6], yaw: 0.5 }, { at: [-0.95, 2, 4.9], yaw: 0.5 }, { at: [-0.95, 2, -5.6], yaw: 0.5 }] as readonly { at: Vec3; yaw: number }[],
  /** The cup on her mooring mast that a blimp's nose is held in; the blimp lies aft of it. */
  mooring: [-2.3, 6.1, -8.7] as Vec3,
  /** Three ropes across her deck that stop a landing plane. */
  ropes: [-9.2, -8.1, -7] as readonly number[],
  /** The lift down to her hangar: its middle, half its length and breadth. */
  lift: { at: [0.65, 2, 3.2] as Vec3, l: 1.25, w: 1.45 },
  /** Her light, and the top of her mast. */
  light: [-2.05, 5.9, 0.75] as Vec3,
  top: 8.1,
} as const;
