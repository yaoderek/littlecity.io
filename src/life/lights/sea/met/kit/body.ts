// Where her aim and her balls meet a beast as it is drawn (Sea 36): rounds, one or more a beast, told each frame to the one
// place the guns ask (../../../fighting/kraken/flesh.ts), so the crosshair laid over a leaping fish is laid on that fish,
// and a ball that strikes one throws no splinters.

import { SEA_Y } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import { claimFlesh, type FleshHit } from '@/life/lights/fighting/kraken/flesh';

/** Frames a round is flesh after it is gone. */
const LATE = 24;

export class Rounds {
  private at: { x: number; y: number; z: number; r: number }[] = [];
  private n = 0;
  /** Rounds just gone: a beast the ball killed is gone from the rules before its hit is drawn, and is flesh still. */
  private was: { x: number; z: number; r: number; left: number }[] = [];
  private last = 0;
  private before: { x: number; z: number; r: number; left: number }[] = [];
  constructor(private stage: LifeStage, private who: string) {}
  begin(): void {
    for (const w of this.was) w.left--;
    if (this.was.length && this.was[0]!.left <= 0) this.was = this.was.filter((w) => w.left > 0);
    this.before = this.at.slice(0, this.n).map((o) => ({ x: o.x, z: o.z, r: o.r, left: LATE }));
    this.last = this.n;
    this.n = 0;
  }
  add(x: number, y: number, z: number, r: number): void {
    const o = (this.at[this.n++] ??= { x: 0, y: 0, z: 0, r: 0 });
    Object.assign(o, { x, y, z, r });
  }
  end(): void {
    if (this.n < this.last) this.was.push(...this.before);
    if (this.n || this.was.length) claimFlesh(this.stage, this.on, this.ray, this.who);
    else claimFlesh(this.stage, null, null, this.who);
  }
  release(): void {
    claimFlesh(this.stage, null, null, this.who);
  }
  private on = (x: number, z: number): boolean => {
    for (let i = 0; i < this.n; i++) if (Math.hypot(x - this.at[i]!.x, z - this.at[i]!.z) < this.at[i]!.r + 1) return true;
    for (const w of this.was) if (Math.hypot(x - w.x, z - w.z) < w.r + 1) return true;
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
