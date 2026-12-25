// Where a bolt or a bomb of hers comes down (Fighting 37): on the raiders' ship under the pointer, as it is seen, and ahead
// of one under way by as long as the bomb falls. The first time she is taught it a pointer a good way off still finds one.

import { SEA_Y } from '@/core/grid';
import type { Foe } from '@/empire/lights/fighting/foes';
import { directionOf } from '@/empire/voyage/sailing';

export type AimTool = 'torch' | 'bomb' | 'nuke';
/** CSS pixels off a hull as seen at which it is still meant; `taught`: while she is being shown. */
export const AIM_PX = { torch: 42, bomb: 30, taught: 150 } as const;
/** Seconds a bomb falls (src/life/mischief/director.ts `dropBomb`). */
export const FALLS = 0.7;

export type Screen = (p: [number, number, number]) => readonly [number, number];
export interface Aimed {
  foe: Foe;
  /** Where it comes down. */
  at: [number, number, number];
}

/** The hull's length in points on the screen, waterline and rail. */
function pixelsOff(f: Foe, screen: Screen, x: number, y: number): number {
  const [ux, uz] = f.heading === null ? [0, 0] : directionOf(f.heading), half = (f.long ?? 3) / 2;
  let best = Infinity;
  for (const up of [0.2, 1.2, 2.2])
    for (let k = -1; k <= 1; k += 0.5) {
      const [sx, sy] = screen([f.x + ux * half * k, SEA_Y + up, f.z + uz * half * k]);
      best = Math.min(best, Math.hypot(sx - x, sy - y));
    }
  return best;
}

export function aimAt(foes: readonly Foe[], screen: Screen, tool: AimTool, x: number, y: number, o: { taught: boolean; way(id: string): readonly [number, number] }): Aimed | null {
  if (tool === 'nuke') return null;
  let foe: Foe | null = null, best: number = o.taught ? AIM_PX.taught : AIM_PX[tool];
  for (const f of foes) {
    const d = pixelsOff(f, screen, x, y);
    if (d < best) [foe, best] = [f, d];
  }
  if (!foe) return null;
  const [vx, vz] = tool === 'bomb' ? o.way(foe.id) : [0, 0];
  return { foe, at: [foe.x + vx * FALLS, tool === 'bomb' ? SEA_Y : SEA_Y + 0.9, foe.z + vz * FALLS] };
}
