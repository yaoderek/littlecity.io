// Where the Drowned Cathedral's fight is fought (Fighting 25). Pure: from its recipe's own map (../../../wonders/cathedral.ts).
//
//   the nave   open water between its two walls, x 16 to 36 of its own map, z 26 to 37; the crossing's spire stands at its east end
//   the way in from the east, over where three pillars of the apse have fallen, past the spire on either side
//   the bells  one stands in a window's foot, five of them, on either wall in turn; by each, its place on the water
//   the choir  rises before the west front, under the rose window

import { CELL_H } from '@/core/grid';
import { slotBox, slotOf } from '@/world/big/chart';

export const [X0, Z0, X1, Z1] = slotBox(slotOf('cathedral')!);
export const MIDDLE = { x: (X0 + X1) / 2, z: (Z0 + Z1) / 2 } as const;
/** The nave's water: its box, its middle line. */
export const NAVE = { x0: X0 + 16, x1: X0 + 36.5, z0: Z0 + 26, z1: Z0 + 38, z: Z0 + 32 } as const;
/** The way in: where the pillars fell. */
export const DOOR = { x: X0 + 54, z: Z0 + 32 } as const;
/** The crossing's spire, and the light in its top. */
export const SPIRE = { x: X0 + 38.5, z: Z0 + 31.5, top: 46.5 * CELL_H } as const;

export interface BellPlace {
  i: number;
  /** Its place on the water, where she rings it. */
  x: number;
  z: number;
  /** Where it stands: on the drowned rock in the foot of a window, and in which wall (−1 north, 1 south). */
  hx: number;
  hz: number;
  side: -1 | 1;
}
/** From the crossing to the west front. */
export const BELLS: readonly BellPlace[] = [33.5, 29.5, 25.5, 21.5, 17.5].map((x, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  return { i, x: X0 + x + (i === 4 ? 0.8 : 0), z: side < 0 ? Z0 + 27.8 : Z0 + 36.2, hx: X0 + x, hz: side < 0 ? Z0 + 25.5 : Z0 + 38.5, side };
});
/** The drowned singers: a bow before the west front, the tallest in the middle. */
export const SINGERS: readonly { i: number; x: number; z: number; tall: number }[] = [0, 1, 2, 3, 4].map((i) => {
  const off = i - 2;
  return { i, x: X0 + 17.6 + 0.35 * off * off, z: NAVE.z + off * 2.2, tall: 1.15 - 0.08 * Math.abs(off) };
});
/** Windows the ghost boats come in by: no bell stands in them. */
export const WINDOWS: readonly { x: number; z: number; side: -1 | 1 }[] = [
  ...[29.5, 21.5].map((x) => ({ x: X0 + x, z: Z0 + 25.5, side: -1 as const })),
  ...[33.5, 25.5, 17.5].map((x) => ({ x: X0 + x, z: Z0 + 38.5, side: 1 as const })),
];
export const inNave = (x: number, z: number): boolean => x > NAVE.x0 && x < NAVE.x1 && z > NAVE.z0 && z < NAVE.z1;
