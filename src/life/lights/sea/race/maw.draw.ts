// The Maw's kraken as it is seen (Sea 44, race 4): its script (./maw.ts) in the kraken's own body, under its own red signs. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { joltShip, splashAt } from '@/life/lights/fighting/blast/hit';
import { Body } from '@/life/lights/fighting/kraken/kraken.body';
import { bubbleMesh, dropMesh } from '@/life/lights/fighting/kraken/kraken.meshes';
import { KrakenSigns } from '@/life/lights/fighting/kraken/kraken.signs';
import type { Fx } from '@/life/lights/sea/acts/gun.show';
import { soundAt } from '@/life/lights/sound/hooks';
import { rough } from '@/life/lights/view';
import { place } from '@/life/motion/pose';
import type { MawRun } from './maw';

export class MawDrawn {
  private readonly body: Body;
  private readonly signs: KrakenSigns;
  private run: MawRun | null = null;
  constructor(stage: LifeStage, fx: Fx) {
    this.signs = new KrakenSigns(stage);
    this.body = new Body(stage, {
      splash: (x, z, size) => splashAt(fx, stage, x, z, size * 0.8),
      ring: (x, z, r, grow, life) => void wakeRing(stage, x, z, r, grow, life),
      spray: (x, y, z, n) => {
        for (let i = 0; i < (rough() ? n >> 1 : n); i++) {
          const a = (i / n) * Math.PI * 2 + x, sp = 0.9 + (i % 3) * 0.5, up = 1.9 + (i % 2) * 1.1, r = 0.08 + (i % 3) * 0.035, ink = i % 2 === 0;
          fx.play(ink ? 'kraken-drop' : 'bubble', ink ? dropMesh : bubbleMesh, 0.95, (t, m) => {
            const s = t * 0.95;
            place(x + Math.cos(a) * sp * s, Math.max(SEA_Y - 0.2, y + up * s - 4.9 * s * s), z + Math.sin(a) * sp * s, 0, r, r, r, m);
          });
        }
      },
      ink: () => {},
      drip: (x, y, z) => fx.play('bubble', bubbleMesh, 0.7, (t, m) => {
        const s = t * 0.7;
        place(x, Math.max(SEA_Y - 0.2, y - 6 * s * s), z, 0, 0.06, 0.1, 0.06, m);
      }),
      blow: (x, z) => {
        soundAt(stage, 'kraken-blow', { x, z });
        joltShip(stage, x, z, 1.2);
      },
      call: (x, z) => soundAt(stage, 'kraken-call', { x, z }),
    });
  }
  draw(run: MawRun | null, her: { x: number; z: number }, t: number, dt: number): void {
    if (run !== this.run) this.body.hide();
    this.run = run;
    this.signs.draw(run?.now ?? null);
    if (run) this.body.step(run.now, her, t, dt);
  }
  release(): void {
    this.body.release();
    this.signs.release();
  }
}
