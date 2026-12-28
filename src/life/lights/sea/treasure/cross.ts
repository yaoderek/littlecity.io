// The X where a treasure lies, as she nears it (Sea 42; World 25: no way is drawn to it, so it is worth seeing by itself).
// Owner: Sea.
//
// The red X on the sand or the water; a shaft of gold light standing over it, seen from far off, breathing and turning slowly;
// a glint climbing in it now and then, and on the water a ring going out from it. Drawn only within FAR columns of her.

import type { InstanceHandle, LifeStage } from '@/life/api';
import type { Fx } from '@/life/lights/sea/acts/gun.show';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { facingCamera } from '@/life/lights/view';
import { arc, clamp01, easeOut, pop } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { glintMesh } from './glint';
import type { P } from './maps';
import { crossMesh, shaftMesh } from './meshes';

export const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Columns off at which it is no longer drawn; the shaft's height and width there; how near she is as it begins to sink away, and is gone. */
const FAR = 120, SHAFT = { tall: 14, wide: 2.8, thick: 0.75 } as const, NEAR = [16, 6] as const;
const M = new Array<number>(16).fill(0);

export class Cross {
  private cross: InstanceHandle | null = null;
  private shaft: InstanceHandle | null = null;
  private shown = false;
  private glint = 0;
  constructor(private stage: LifeStage, private fx: Fx) {}

  /** The X where it lies (null: none), `grown` 0 to 1 as it is drawn or rubbed out. */
  step(at: (P & { land: boolean }) | null, y: number, grown: number, her: P, yaw: number, dt: number, s: number): void {
    const d = at ? Math.hypot(at.x - her.x, at.z - her.z) : Infinity;
    if (!at || grown <= 0 || d > FAR) {
      if (this.shown) {
        this.cross?.setMatrix(HIDDEN);
        this.shaft?.setMatrix(HIDDEN);
        this.shown = false;
      }
      return;
    }
    if (!this.cross || !this.shaft) {
      this.cross = this.stage.spawnMesh(crossMesh(), HIDDEN);
      this.shaft = this.stage.spawnMesh(shaftMesh(), HIDDEN);
      // (Its own light, and never under the mist.)
      this.cross.setParams(1, 0, 0, 2);
      // (-2: seen over the mist it stands in, which is where an X lies.)
      this.shaft.setParams(SHAFT.thick, 0, -2);
    }
    this.shown = true;
    const k = grown < 1 ? pop(easeOut(grown)) : 1;
    this.cross.setMatrix(place(at.x, y, at.z, yaw, k, 1, k, M));
    // (Beside it she looks at the X itself.)
    const up = k * (0.35 + 0.65 * clamp01((d - NEAR[1]) / (NEAR[0] - NEAR[1]))) * (1 + 0.05 * Math.sin(s * 1.3));
    this.shaft.setMatrix(place(at.x, y + 0.05, at.z, s * 0.12, SHAFT.wide, SHAFT.tall * up, SHAFT.wide, M));
    if ((this.glint -= dt) > 0) return;
    this.glint = 0.7;
    const a = s * 2.4, gx = at.x + Math.cos(a) * 0.9, gz = at.z + Math.sin(a) * 0.9, high = SHAFT.tall * up * 0.7;
    this.fx.play('treasure-glint', glintMesh, 2.1, (t, m) => void facingCamera(gx, y + 0.4 + high * t, gz, Math.max(0.001, 0.75 * arc(t)), m));
    if (!at.land) wakeRing(this.stage, at.x, at.z, 1.6, 2.6, 2.4);
  }

  release(): void {
    this.cross?.release();
    this.shaft?.release();
  }
}
