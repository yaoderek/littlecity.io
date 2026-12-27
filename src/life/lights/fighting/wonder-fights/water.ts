// What a wonder's blow throws up out of the sea, and its great waves (Fighting 25). Owner: Fighting.

import { SEA_Y } from '@/core/grid';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { place } from '@/life/motion/pose';
import { splashAt, type Fx } from '../../sea/acts/gun.show';
import { dropMesh } from '../serpent/serpent.meshes';
import { ease, type Crest } from './fights';
import { crestMesh } from './iron.meshes';
import { HIDDEN } from './signs';

const TAU = Math.PI * 2;
const hash = (a: number, b: number): number => {
  const x = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return x - Math.floor(x);
};

/** Drops of the sea thrown up and out from (x, z). */
export function spray(fx: Fx, x: number, z: number, n: number, high: number, wide: number, big = 1): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + x * 3 + i, sp = wide * (0.55 + 0.45 * hash(i, x)), up = high * (0.6 + 0.4 * hash(z, i));
    const r = (0.06 + 0.1 * hash(i, 2)) * big, life = Math.max(0.4, (2 * up) / 9.8);
    fx.play('fight-drop', dropMesh, life, (u, m) => {
      const s = u * life;
      place(x + Math.cos(a) * sp * s, Math.max(SEA_Y - 0.2, SEA_Y + up * s - 4.9 * s * s), z + Math.sin(a) * sp * s, 0, r, r * 1.15, r, m);
    });
  }
}

/** Something very heavy into the sea. */
export function plunge(fx: Fx, stage: LifeStage, x: number, z: number, size = 1): void {
  splashAt(fx, stage, x, z, 2.4 * size);
  spray(fx, x, z, 20, 9 * size, 2.6 * size, 1.5);
  wakeRing(stage, x, z, 1.6 * size, 4.2 * size, 2.6);
}

/** A great wave's lengths all round: most of a round, and waves at once. */
const ROUND = 72, WAVES = 2, ENDS = 5;

/** The great waves as they run (./fights.ts `Crest`): lengths of crest laid side by side wherever its water is open. */
export class Waves {
  private readonly list: InstanceHandle[] = [];
  private readonly m = new Array<number>(16).fill(0);
  private readonly on = new Array<number>(ROUND).fill(0);
  private shown = 0;

  constructor(private readonly stage: LifeStage, private readonly reaches: (x: number, z: number) => boolean) {}

  draw(waves: readonly Crest[]): void {
    let n = 0;
    for (const w of waves.slice(0, WAVES)) {
      const step = TAU / ROUND, wide = (w.r + 1.1) * step * 1.02, k = Math.min(1.25, 0.55 + w.high * 0.42);
      for (let i = 0; i < ROUND; i++) this.on[i] = this.reaches(w.x + Math.sin(i * step) * (w.r + 0.6), w.z + Math.cos(i * step) * (w.r + 0.6)) ? 1 : 0;
      for (let i = 0; i < ROUND; i++) {
        if (!this.on[i]) continue;
        // (It dies away against a shore over its last lengths; each slopes to meet the next, so its crest never steps.)
        const to = (side: 1 | -1): number => {
          let q = 0;
          while (q < ENDS && this.on[(i + side * (q + 1) + ROUND) % ROUND]) q++;
          return q;
        };
        const right = to(1), left = to(-1);
        const at = (r: number, l: number): number => w.high * (0.2 + 0.8 * ease(Math.min(r, l) / ENDS));
        const h1 = at(right, left + 1), h0 = at(right + 1, left), h = (h0 + h1) / 2, a = i * step;
        const q = (this.list[n] ??= this.stage.spawnMesh(crestMesh(n % 3), HIDDEN));
        q.setMatrix(place(w.x + Math.sin(a) * w.r, SEA_Y + 0.02, w.z + Math.cos(a) * w.r, a, wide, Math.max(0.01, h), k, this.m));
        if (h1 !== h0) {
          this.m[1] = h1 - h0;
          this.m[13] = SEA_Y + 0.02;
          q.setMatrix(this.m);
        }
        n++;
      }
    }
    for (let i = n; i < this.shown; i++) this.list[i]!.setMatrix(HIDDEN);
    this.shown = n;
  }
  release(): void {
    for (const h of this.list) h.release();
    this.list.length = this.shown = 0;
  }
}
