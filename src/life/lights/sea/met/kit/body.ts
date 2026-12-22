// Where her aim and her balls meet a beast as it is drawn (Sea 36): rounds, one or more a beast, told each frame to the one
// place the guns ask (../../../fighting/kraken/flesh.ts), so the crosshair laid over a leaping fish is laid on that fish,
// and a ball that strikes one throws no splinters.

import { SEA_Y } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import { claimFlesh, type FleshHit } from '@/life/lights/fighting/kraken/flesh';

export class Rounds {
  private at: { x: number; y: number; z: number; r: number }[] = [];
  private n = 0;
  constructor(private stage: LifeStage, private who: string) {}
  begin(): void {
    this.n = 0;
  }
  add(x: number, y: number, z: number, r: number): void {
    const o = (this.at[this.n++] ??= { x: 0, y: 0, z: 0, r: 0 });
    Object.assign(o, { x, y, z, r });
  }
  end(): void {
    if (this.n) claimFlesh(this.stage, this.on, this.ray, this.who);
    else claimFlesh(this.stage, null, null, this.who);
  }
  release(): void {
    claimFlesh(this.stage, null, null, this.who);
  }
  private on = (x: number, z: number): boolean => {
    for (let i = 0; i < this.n; i++) if (Math.hypot(x - this.at[i]!.x, z - this.at[i]!.z) < this.at[i]!.r + 1) return true;
    return false;
  };
  private ray = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, out: FleshHit): boolean => {
    const a = dx * dx + dy * dy + dz * dz;
    let best = far, found = false;
    for (let i = 0; i < this.n; i++) {
      const o = this.at[i]!;
      if (o.y + o.r < SEA_Y) continue;
      const wx = ox - o.x, wy = oy - o.y, wz = oz - o.z, b = 2 * (wx * dx + wy * dy + wz * dz), disc = b * b - 4 * a * (wx * wx + wy * wy + wz * wz - o.r * o.r);
      if (disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / (2 * a);
      if (t <= 0 || t >= best) continue;
      best = t;
      found = true;
      [out.x, out.y, out.z, out.t] = [o.x, o.y, o.z, t];
    }
    return found;
  };
}
