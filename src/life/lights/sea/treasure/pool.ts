// The Moon Pool (Sea 42): the hidden place the eighth map leads to. A small moon hangs low over the water, water lilies of
// light lie open in a ring round it, and the water under it shines. Hers to come back to: it stays, and is named on her map.
// Owner: Sea.
//
// Posed once as she comes near (the lilies open one after another round the ring the first time); after that only the moon
// moves, a slow breath. Nothing at all from farther than FAR.

import { SEA_Y } from '@/core/grid';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { pop, span } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { rand } from '@/core/rand';
import { POOL_MOON } from './haul';
import { lilyMesh, moonMesh, poolMesh } from './meshes';
import type { P } from './maps';
import { HIDDEN } from './trail';

const POOL = { far: 130, lilies: 22, near: 2.6, wide: 7.2, light: 8.6 } as const;
const M = new Array<number>(16).fill(0);

export class Pool {
  private lilies: InstanceHandle[] = [];
  private moon: InstanceHandle | null = null;
  private light: InstanceHandle[] = [];
  private t = 0;
  private shown = false;
  /** `opening`: the moon has just been brought up; else it was hers already, and lies open. */
  constructor(private stage: LifeStage, private at: P, opening: boolean, private water: (x: number, z: number) => boolean) {
    this.t = opening ? 0 : 99;
  }

  step(dt: number, seconds: number, her: P): void {
    const near = Math.hypot(her.x - this.at.x, her.z - this.at.z) < POOL.far;
    if (!near) {
      if (this.shown) for (const h of [...this.lilies, ...this.light, this.moon]) h?.setMatrix(HIDDEN);
      this.shown = false;
      return;
    }
    const { x, z } = this.at;
    if (!this.moon) {
      this.moon = this.stage.spawnMesh(moonMesh(), HIDDEN);
      for (let i = 0; i < 3; i++) this.light.push(this.stage.spawnMesh(poolMesh(), HIDDEN));
      for (let i = 0; i < POOL.lilies; i++) this.lilies.push(this.stage.spawnMesh(lilyMesh(i % 3), HIDDEN));
    }
    const opening = this.t < 4;
    this.t += dt;
    const s = POOL_MOON.size;
    this.moon.setMatrix(place(x, POOL_MOON.high + 0.12 * Math.sin(seconds * 0.7), z, seconds * 0.12, s, s, s, M));
    if (this.shown && !opening) return;
    this.shown = true;
    this.light.forEach((h, i) => {
      const r = POOL.light * [1, 0.66, 0.36][i]! * Math.max(0.01, span(this.t, 0, 1.8));
      h.setMatrix(place(x, SEA_Y + 0.03 + i * 0.012, z, i, r, 1, r, M));
      h.setParams([0.34, 0.4, 0.5][i]!);
    });
    for (let i = 0; i < this.lilies.length; i++) {
      const a = i * 2.39996, r = POOL.near + (POOL.wide - POOL.near) * Math.sqrt((i + 0.4) / POOL.lilies) + 0.4 * rand(i, 'lily');
      const lx = x + Math.cos(a) * r, lz = z + Math.sin(a) * r;
      const k = pop(span(this.t, 0.5 + i * 0.09, 1.2 + i * 0.09)) * (0.85 + 0.5 * rand(i, 'lily-size'));
      this.lilies[i]!.setMatrix(k > 0.01 && this.water(lx, lz) ? place(lx, SEA_Y + 0.03, lz, a * 3, k, k, k, M) : HIDDEN);
    }
  }

  release(): void {
    for (const h of [...this.lilies, ...this.light, this.moon]) h?.release();
  }
}
