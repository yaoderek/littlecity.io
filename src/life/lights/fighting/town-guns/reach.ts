// A gun's reach drawn on the water (Fighting 40): white dashes on the sea alone, where the gun can put a ball; a Mortar's inner
// ring too, where a ship is too near under it. Up while the gun is pointed at, or one is in her hand.

import { columnIndex, inColumnBounds, key, SEA_Y } from '@/core/grid';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { place } from '@/life/motion/pose';
import type { ShapePlan } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';

export interface Reach {
  x: number;
  z: number;
  far: number;
  near: number;
}
const wanted = new WeakMap<LifeStage, Reach | null>();
/** Shows how far a gun at a spot reaches, or no longer. */
export const showReach = (stage: LifeStage, r: Reach | null): void => void wanted.set(stage, r);

const WIDE = 0.2;
/** Dashes of `r` round the middle, those on open water. */
function dashes(b: MeshBuilder, at: Reach, r: number, wide: number, wet: (x: number, z: number) => boolean): void {
  const n = Math.max(12, Math.round((r * Math.PI * 2) / 1.5));
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.56) / n) * Math.PI * 2, mid = (a0 + a1) / 2;
    if (!wet(at.x + Math.cos(mid) * r, at.z + Math.sin(mid) * r)) continue;
    const p = (a: number, k: number): [number, number, number] => [Math.cos(a) * k, 0, Math.sin(a) * k];
    b.quad(p(a0, r - wide / 2), p(a1, r - wide / 2), p(a1, r + wide / 2), p(a0, r + wide / 2));
  }
}

export class ReachRing {
  private h: InstanceHandle | null = null;
  private of = '';
  private t = 0;
  private m = new Array<number>(16).fill(0);
  private at: Reach | null = null;
  constructor(private readonly stage: LifeStage) {}

  step(dt: number, shape: ShapePlan | null): void {
    const r = wanted.get(this.stage) ?? null, of = r && shape ? `${r.x},${r.z},${r.far},${r.near}` : '';
    if (of !== this.of) {
      this.of = of;
      this.h?.release();
      this.h = null;
      if (r && shape) {
        // (One taking the other's place, a gun carried along the shore, does not grow anew each square.)
        if (!this.at) this.t = 0;
        this.h = this.stage.spawnMesh(this.draw(r, shape), place(r.x, SEA_Y + 0.08, r.z, 0, 1, 1, 1, this.m));
      }
      this.at = r;
    }
    if (!this.h || !this.at) return;
    // It opens out from the gun, once.
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / 0.28);
    const k = 0.86 + 0.14 * (1 - (1 - this.t) ** 3);
    this.h.setMatrix(place(this.at.x, SEA_Y + 0.08, this.at.z, 0, k, 1, k, this.m));
  }
  private draw(r: Reach, shape: ShapePlan): MeshData {
    const wet = (x: number, z: number): boolean => {
      const cx = Math.floor(x), cz = Math.floor(z);
      return !inColumnBounds(cx, cz) || (!(shape.terrain.height[columnIndex(cx, cz)]! > 0) && !shape.kinds.has(key(cx, 0, cz)));
    };
    const b = new MeshBuilder({ ink: 'gun-reach' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.none)).setInk('reach');
    dashes(b, r, r.far, WIDE, wet);
    if (r.near > 0) dashes(b, r, r.near, WIDE * 0.7, wet);
    return b.build();
  }
  dispose(): void {
    this.h?.release();
    this.h = null;
    wanted.delete(this.stage);
  }
}
