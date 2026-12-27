// The moment the Colossus gives its fist (Fighting 31), looking for no click of hers: tossed high, turning over and over, down on to her
// bow, with a clang that rocks the water. (An item comes out of its wonder and floats till she sails through it: ./adrift.draw.ts.)
import { SEA_Y } from '@/core/grid';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { splashAt } from '@/life/lights/fighting/blast/hit';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01 } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { goldMesh } from '../wonder-fights/cathedral/choir.meshes';
import { spray } from '../wonder-fights/water';
import { FIST_SIZE, fistAt } from './colossus/fist.draw';
import { fistMesh } from './colossus/fist.meshes';
import { hullBy, out, type Kit, type P3 } from './draw';
import type { Giving } from './gift';

export class GivingDraw {
  private of: Readonly<Giving> | null = null;
  /** Seconds of the giving already played (each thing in it happens once). */
  private done = -1;
  private readonly p: P3 = [0, 0, 0];

  release(): void {
    this.of = null;
  }

  draw(k: Kit, helm: number | null): void {
    const g = k.api.giving;
    if (this.of !== g) {
      this.release();
      this.of = g;
      this.done = -1;
    }
    if (!g) return;
    const s = k.api.now - g.at, was = this.done;
    this.done = s;
    const once = (at: number): boolean => was < at && s >= at;
    if (g.gift === 'fist') this.tossed(k, g, s, once, helm);
  }

  private tossed(k: Kit, g: Readonly<Giving>, s: number, once: (at: number) => boolean, helm: number | null): void {
    const h = helm === null ? null : hullBy(k, helm);
    // Down on to her bow; with no ship of hers there to bear it, into the sea beside her (it waits for one).
    if (h) {
      fistAt(h, this.p);
      out(h.m, this.p[0], this.p[1], this.p[2], this.p);
    } else [this.p[0], this.p[1], this.p[2]] = [g.x + 3, SEA_Y, g.z + 3];
    const u = clamp01((s - 0.3) / 2.7), dx = g.fromX - this.p[0], dz = g.fromZ - this.p[2], d = Math.hypot(dx, dz) || 1, far = Math.min(34, d) * (1 - u);
    const x = this.p[0] + (dx / d) * far, z = this.p[2] + (dz / d) * far, y = this.p[1] + 16 * (1 - u) + 4 * u * (1 - u) * 9;
    const [fx, fz] = h ? [h.m[8]!, h.m[10]!] : [dx, dz], yaw = Math.atan2(fx, fz), spin = (1 - u) * 15;
    if (u < 1 || h) {
      k.cast.put('fist', () => fistMesh(false), fly(x, u < 1 ? y : this.p[1], z, yaw + (1 - u) * 5, u < 1 ? spin : 0.06, 0, FIST_SIZE * (1 + 1.6 * (1 - u)), k.m));
      if (u < 1) k.cast.put('gold', goldMesh, place(x, y, z, 0, 2 - 0.8 * u, 2 - 0.8 * u, 2 - 0.8 * u, k.m), 0.35);
    }
    if (once(0.3)) soundAt(k.stage, 'clank', { x: g.fromX, z: g.fromZ }, { rate: 0.6, gain: 1.4 });
    if (once(3)) {
      soundAt(k.stage, 'clank', { x: this.p[0], z: this.p[2] }, { rate: 0.75, gain: 1.8 });
      soundAt(k.stage, 'bell', { x: this.p[0], z: this.p[2] }, { rate: 0.55, gain: 1 });
      splashAt(k.fx, k.stage, this.p[0], this.p[2], h ? 1.5 : 2.6);
      spray(k.fx, this.p[0], this.p[2], 16, 5, 2.6, 1.3);
      wakeRing(k.stage, this.p[0], this.p[2], 0.8, 6, 2.4);
    }
  }
}
