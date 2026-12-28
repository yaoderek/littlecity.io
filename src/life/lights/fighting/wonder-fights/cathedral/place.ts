// Where the Drowned Cathedral's fight is fought (Wonders 01; Fighting 25). Pure: from its recipe's own map (../../../wonders/cathedral.ts).
//
//   the bell   one great bell, hung out from the crossing's spire on the open sea's side, high over the walls: her guns reach it
//              from the water outside, on every side but the west front's
//   the choir  rises out of the apse under the bell, and faces her
//   the nave   open water between its two walls: she may sail in, and need not

import { slotBox, slotOf } from '@/world/big/chart';

export const [X0, Z0, X1, Z1] = slotBox(slotOf('cathedral')!);
export const MIDDLE = { x: (X0 + X1) / 2, z: (Z0 + Z1) / 2 } as const;
/** The nave's water: its box, its middle line. */
export const NAVE = { x0: X0 + 16, x1: X0 + 36.5, z0: Z0 + 26, z1: Z0 + 38, z: Z0 + 32 } as const;
/** The way in: where the pillars fell. */
export const DOOR = { x: X0 + 54, z: Z0 + 32 } as const;

/** How many times its mesh (../cathedral/choir.meshes.ts `choirBellMesh`, 1.75 high) the great bell is. */
const SIZE = 3.6;
/** The great bell: where it hangs from (`top`, world units), its middle, and how far round it is (columns). The spire's face is 5.5 west of it. */
export const BELL = { x: X0 + 45.5, z: Z0 + 31.5, top: 17.2, y: 17.2 - 1.02 * SIZE, size: SIZE, r: 3.4, arm: 5.5 } as const;

/** The drowned singers: a bow in the apse under the bell, the tallest in the middle; `CHOIR` the middle of it. */
export const CHOIR = { x: X0 + 49.5, z: Z0 + 31.5 } as const;
export const SINGERS: readonly { i: number; x: number; z: number; tall: number }[] = [0, 1, 2, 3, 4].map((i) => {
  const off = i - 2;
  return { i, x: CHOIR.x - 0.35 * off * off, z: CHOIR.z + off * 2.2, tall: 1.15 - 0.08 * Math.abs(off) };
});
/** Where the ghost boats come up: between the pillars of the apse, and off the transepts' ends. */
export const RISES: readonly { x: number; z: number }[] = [[53, 29], [53, 34], [50, 21], [50, 43], [40, 15], [40, 48]].map(([x, z]) => ({ x: X0 + x!, z: Z0 + z! }));
