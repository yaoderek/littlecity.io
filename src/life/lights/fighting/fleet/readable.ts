// (Fighting 06c) Smoke and fall of shot that read at the fleet's zoom. Sea's gun (sea/acts/gun.show.ts, order 10)
// drew its puffs, splashes and splinters for a close view of one gun; a fight of four ships and five longships is
// watched from further out, where they shrank to specks. `ZoomedFx` plays them the same, each grown about where it
// starts by `readScale()`: 1 at READ.zoom and nearer, more as the camera draws out, never past READ.most.
import { LAID } from '../blast/stone';
import type { MeshData } from '@/gen/mesh';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { appView } from '@/life/lights/view';

export const READ = {
  /** The camera's zoom (its pixels per column over 15) at and nearer which shots are drawn at Sea's size. */
  zoom: 3.6,
  /** The most they are grown. */
  most: 2.2,
} as const;

/** How many times Sea's size shots are drawn at the camera's zoom now (1 with no camera). */
export function readScale(zoom = appView()?.getCamera?.()?.zoom): number {
  if (!zoom || !Number.isFinite(zoom) || zoom <= 0) return 1;
  return Math.min(READ.most, Math.max(1, READ.zoom / zoom));
}

/** An Fx whose shots and falls, played through `grown`, are grown by the camera's `readScale()`; the rest as Sea's. */
export class ZoomedFx extends Fx {
  private k = 1;
  private at = { x: 0, y: 0, z: 0 };

  /** Plays what `play` plays grown by the camera's `readScale()` about (x, y, z). */
  grown(x: number, y: number, z: number, play: () => void): void {
    this.k = readScale();
    this.at = { x, y, z };
    try {
      play();
    } finally {
      this.k = 1;
    }
  }

  override play(key: string, mesh: () => MeshData, life: number, pose: (t: number, m: number[]) => void, delay = 0): void {
    const k = this.k, c = this.at;
    if (k === 1 || key === LAID) return super.play(key, mesh, life, pose, delay);
    super.play(key, mesh, life, (t, m) => {
      pose(t, m);
      for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) m[i] = m[i]! * k;
      m[12] = c.x + (m[12]! - c.x) * k;
      m[13] = c.y + (m[13]! - c.y) * k;
      m[14] = c.z + (m[14]! - c.z) * k;
    }, delay);
  }
}
