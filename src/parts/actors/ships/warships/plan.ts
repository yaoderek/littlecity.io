// (Look 10) The enemy's warships by number: how big each is, where its guns turn, what can be shot off it and where a ball
// must land for that. No drawing here: the rules (src/life/lights/fighting) and the drawing (./iron.ts, ./red.ts, ./small.ts,
// src/life/lights/fighting/warships/warship.draw.ts) read the same numbers, so what is hit is what is seen.
//
// Frame: +Z the bow, +X her PORT side, +Y up, y = 0 the waterline; the origin is the middle of her hull. World columns.
// Angles about +Y from the bow toward port (a world yaw less the ship's own yaw, `Math.atan2(dx, dz)`).

import type { Vec3 } from '@/core/mat4';

export type WarshipKind = 'dart' | 'gunboat' | 'cruiser' | 'battleship' | 'firstrate';
/** Whose paint she wears. Cruiser and battleship are the Iron Fleet's, the firstrate the Red Sails'. */
export type WarshipSide = 'iron' | 'red';

export interface WarGun {
  /** Its name in `gone` when it can be shot away. */
  part: string;
  /** Where it turns: its axis, at the height of its barrels' hinge. */
  at: Vec3;
  /** Where it rests: 0 over the bow, PI over the stern, PI/2 to port. */
  faces: number;
  /** How far it turns to either side of that (radians; 0: it does not turn). */
  arc: number;
  /** How fast (radians a second): the rules turn it, the drawing shows it where they say. */
  turns: number;
  /** How low and how high its barrels go (radians). */
  raise: readonly [number, number];
  barrels: number;
  /** Between one barrel and the next. */
  gap: number;
  /** From the axis to the barrels' hinge, and from the hinge to the muzzle. */
  hinge: number;
  tube: number;
  /** From the axis to the muzzle, level. */
  long: number;
}

export interface WarHit {
  part: string;
  at: Vec3;
  r: number;
}

export interface WarshipPlan {
  kind: WarshipKind;
  long: number;
  beam: number;
  /** Her deck amidships, and the top of all of her, over the water. */
  deck: number;
  top: number;
  guns: readonly WarGun[];
  /** What can be hit, the parts that go first, then her hull's bow, middle and stern (never gone). */
  hits: readonly WarHit[];
  /** Where her smoke leaves her funnels. */
  smokes: readonly { part: string; at: Vec3; r: number }[];
  /** Seconds she takes to go under. */
  down: number;
}

const PI = Math.PI;

const gun = (part: string, at: Vec3, faces: number, arc: number, turns: number, raise: readonly [number, number], barrels: number, gap: number, hinge: number, tube: number): WarGun =>
  ({ part, at, faces, arc, turns, raise, barrels, gap, hinge, tube, long: hinge + tube });

/** Her hull's own hit places, from her length and beam. */
const hull = (long: number, beam: number, y: number): WarHit[] => [
  { part: 'bow', at: [0, y, long * 0.33], r: beam * 0.5 },
  { part: 'middle', at: [0, y, 0], r: beam * 0.62 },
  { part: 'stern', at: [0, y, -long * 0.33], r: beam * 0.55 },
];

const GREAT = [-0.03, 0.6] as const;
const great = (part: string, y: number, z: number, faces: number): WarGun => gun(part, [0, y, z], faces, 2.4, 0.6, GREAT, 3, 0.56, 0.85, 3);
const small = (part: string, x: number, z: number): WarGun => gun(part, [x, 1.86, z], (Math.sign(x) * PI) / 2, 1.2, 1.6, [0, 0], 2, 0.2, 0.28, 0.9);
const mid = (part: string, y: number, z: number, faces: number): WarGun => gun(part, [0, y, z], faces, 2.4, 0.9, [-0.03, 0.7], 2, 0.42, 0.5, 1.75);

export const WARSHIPS: Record<WarshipKind, WarshipPlan> = {
  dart: {
    kind: 'dart', long: 1.9, beam: 0.7, deck: 0.24, top: 0.95, down: 3,
    guns: [gun('gun', [0, 0.4, 0.42], 0, 0, 0, [0, 0], 1, 0, 0.04, 0.42)],
    hits: [{ part: 'middle', at: [0, 0.28, 0], r: 0.6 }],
    smokes: [{ part: 'middle', at: [0, 0.92, -0.42], r: 0.07 }],
  },
  gunboat: {
    kind: 'gunboat', long: 4.4, beam: 1.1, deck: 0.42, top: 1.9, down: 5,
    guns: [gun('gun', [0, 0.78, 1.05], 0, 2.3, 2.6, [-0.1, 0.5], 1, 0, 0.12, 0.92)],
    hits: [{ part: 'gun', at: [0, 0.75, 1.05], r: 0.42 }, ...hull(4.4, 1.1, 0.4)],
    smokes: [{ part: 'middle', at: [0, 1.62, -0.78], r: 0.15 }],
  },
  cruiser: {
    kind: 'cruiser', long: 14.5, beam: 2.7, deck: 0.95, top: 5.6, down: 8,
    guns: [mid('turret-a', 1.42, 4.15, 0), mid('turret-b', 2, 2.45, 0), mid('turret-y', 1.36, -4.75, PI)],
    hits: [
      { part: 'turret-a', at: [0, 1.4, 4.15], r: 0.85 },
      { part: 'turret-b', at: [0, 1.98, 2.45], r: 0.85 },
      { part: 'turret-y', at: [0, 1.34, -4.75], r: 0.85 },
      { part: 'bridge', at: [0, 3.1, 0.75], r: 0.95 },
      { part: 'funnel-1', at: [0, 3, -0.85], r: 0.75 },
      { part: 'funnel-2', at: [0, 2.8, -2.25], r: 0.75 },
      ...hull(14.5, 2.7, 0.6),
    ],
    smokes: [{ part: 'funnel-1', at: [0, 4, -1.12], r: 0.36 }, { part: 'funnel-2', at: [0, 3.75, -2.5], r: 0.36 }],
  },
  battleship: {
    kind: 'battleship', long: 23, beam: 4.3, deck: 1.3, top: 8.4, down: 11,
    guns: [
      great('turret-a', 1.98, 6.55, 0),
      great('turret-b', 2.98, 3.85, 0),
      great('turret-y', 1.9, -7.35, PI),
      small('turret-p1', 1.62, 0.9),
      small('turret-p2', 1.62, -3.3),
      small('turret-s1', -1.62, 0.9),
      small('turret-s2', -1.62, -3.3),
    ],
    hits: [
      { part: 'turret-a', at: [0, 1.95, 6.55], r: 1.35 },
      { part: 'turret-b', at: [0, 2.95, 3.85], r: 1.35 },
      { part: 'turret-y', at: [0, 1.87, -7.35], r: 1.35 },
      { part: 'turret-p1', at: [1.62, 1.8, 0.9], r: 0.55 },
      { part: 'turret-p2', at: [1.62, 1.8, -3.3], r: 0.55 },
      { part: 'turret-s1', at: [-1.62, 1.8, 0.9], r: 0.55 },
      { part: 'turret-s2', at: [-1.62, 1.8, -3.3], r: 0.55 },
      { part: 'bridge', at: [0, 4.9, 1.25], r: 1.5 },
      { part: 'funnel-1', at: [0, 4.5, -1.35], r: 1.15 },
      { part: 'funnel-2', at: [0, 4.2, -3.7], r: 1.1 },
      ...hull(23, 4.3, 0.8),
    ],
    smokes: [{ part: 'funnel-1', at: [0, 6.1, -1.8], r: 0.62 }, { part: 'funnel-2', at: [0, 5.6, -4.1], r: 0.56 }],
  },
  firstrate: {
    kind: 'firstrate', long: 12, beam: 3, deck: 1.62, top: 10.4, down: 9,
    guns: [
      gun('port', [1.2, 1, 0], PI / 2, 0, 0, [0, 0], 9, 0.86, 0, 0.6),
      gun('starboard', [-1.2, 1, 0], -PI / 2, 0, 0, [0, 0], 9, 0.86, 0, 0.6),
    ],
    hits: [
      { part: 'mast-1', at: [0, 4.6, 3.75], r: 1 },
      { part: 'mast-2', at: [0, 5, 1], r: 1.1 },
      { part: 'mast-3', at: [0, 4.6, -1.8], r: 1 },
      { part: 'mast-4', at: [0, 4.4, -4.2], r: 0.85 },
      ...hull(12, 3, 0.9),
    ],
    smokes: [],
  },
};

/** Where barrel `b` of a gun ends, in the ship's frame, the gun turned to `yaw` (from the bow) and lifted by `raise`. */
export function muzzleOf(g: WarGun, b: number, yaw: number, raise: number): Vec3 {
  const out = g.hinge + Math.cos(raise) * g.tube, side = (b - (g.barrels - 1) / 2) * g.gap, s = Math.sin(yaw), c = Math.cos(yaw);
  return [g.at[0] + s * out + c * side, g.at[1] + Math.sin(raise) * g.tube, g.at[2] + c * out - s * side];
}
