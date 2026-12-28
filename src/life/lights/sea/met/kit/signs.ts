// The signs a beast of the sea draws on the water before it strikes (Sea 36), the serpent's and the kraken's own strokes and
// wash (../../../fighting): a warm wash filling as the time runs out inside red strokes. One language for every foe: what is
// inside it when it is full is struck. Drawn afresh each frame between `begin` and `end`; what is not drawn is hidden.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { strokeMesh } from '@/life/lights/fighting/kraken/kraken.meshes';
import { discMesh, washMesh } from '@/life/lights/fighting/serpent/serpent.meshes';
import { clamp01, easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';

export const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const TAU = Math.PI * 2;
const LIFT = { wash: 0.035, stroke: 0.06 } as const;

/** How strong the wash is at `u` (0 to 1) of what it covers, `e` (0 to 1) of the sign gone. */
const fill = (u: number, e: number): number => 0.4 * clamp01(e * 6) + 0.45 * clamp01((e - u) * 7 + 0.5);

/** Instances made as they are first wanted, the ones not used this frame hidden. */
export class Pool {
  readonly list: InstanceHandle[] = [];
  private n = 0;
  constructor(private stage: LifeStage, private mesh: () => Parameters<LifeStage['spawnMesh']>[0], private most: number) {}
  begin(): void {
    this.n = 0;
  }
  next(): InstanceHandle | null {
    if (this.n >= this.most) return null;
    const i = this.n++;
    return (this.list[i] ??= this.stage.spawnMesh(this.mesh(), HIDDEN));
  }
  end(): void {
    for (let i = this.n; i < this.list.length; i++) this.list[i]!.setMatrix(HIDDEN);
  }
  release(): void {
    for (const h of this.list.splice(0)) h.release();
  }
}

export class Signs {
  private strokes: Pool;
  private washes: Pool;
  private discs: Pool;
  private m = new Array<number>(16).fill(0);
  /** So much higher than others' (a beast's own dark lies over the water under it). */
  private over = 0;
  constructor(stage: LifeStage, most: { strokes?: number; washes?: number; discs?: number } = {}) {
    this.strokes = new Pool(stage, strokeMesh, most.strokes ?? 60);
    this.washes = new Pool(stage, washMesh, most.washes ?? 24);
    this.discs = new Pool(stage, discMesh, most.discs ?? 4);
  }
  begin(): void {
    this.strokes.begin();
    this.washes.begin();
    this.discs.begin();
  }
  end(): void {
    this.strokes.end();
    this.washes.end();
    this.discs.end();
  }
  release(): void {
    this.strokes.release();
    this.washes.release();
    this.discs.release();
  }
  stroke(x0: number, z0: number, x1: number, z1: number, thick = 2): void {
    const dx = x1 - x0, dz = z1 - z0;
    this.strokes.next()?.setMatrix(place((x0 + x1) / 2, SEA_Y + LIFT.stroke + this.over, (z0 + z1) / 2, Math.atan2(-dz, dx), Math.hypot(dx, dz), 1, thick, this.m));
  }
  arc(x: number, z: number, r: number, a: number, b: number, n: number, dash = 1.04): void {
    for (let j = 0; j < n; j++) {
      const a0 = a + ((b - a) * j) / n, a1 = a + ((b - a) * (j + dash)) / n;
      this.stroke(x + Math.sin(a0) * r, z + Math.cos(a0) * r, x + Math.sin(a1) * r, z + Math.cos(a1) * r);
    }
  }
  /** A lane from (x0, z0) to (x1, z1), `wide` to either side: `e` (0 to 1) of its sign gone, `gone` (0 to 1) of it run already. */
  lane(x0: number, z0: number, x1: number, z1: number, wide: number, e: number, gone = 0, n = 10): void {
    const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz) || 1, sx = (dz / d) * wide, sz = (-dx / d) * wide;
    const drawn = easeOut(clamp01(e * 2.6)), dash = 0.58 / n;
    for (let j = 0; j < n; j++) {
      const u0 = j / n, u1 = (j + 1) / n;
      if (u0 >= drawn || u1 < gone) continue;
      const h = this.washes.next();
      h?.setMatrix(place(x0 + dx * u0, SEA_Y + LIFT.wash, z0 + dz * u0, Math.atan2(dx, dz), wide * 2, 1, d / n, this.m));
      h?.setParams(fill(u0, e));
      for (const s of [-1, 1]) this.stroke(x0 + dx * u0 + sx * s, z0 + dz * u0 + sz * s, x0 + dx * (u0 + dash) + sx * s, z0 + dz * (u0 + dash) + sz * s, 1.6);
    }
    const yaw = Math.atan2(dx, dz);
    if (drawn >= 1) this.arc(x1, z1, wide, yaw - Math.PI / 2, yaw + Math.PI / 2, 5);
  }
  /** A round where something comes down: its ring, and one drawing in on it as the time runs out. */
  round(x: number, z: number, r: number, e: number, t = 0): void {
    const k = r * easeOut(clamp01(e * 4)), h = this.discs.next();
    h?.setMatrix(place(x, SEA_Y + LIFT.wash, z, 0, k, 1, k, this.m));
    h?.setParams(0.25 + 0.5 * e);
    this.arc(x, z, r, 0, TAU * easeOut(clamp01(e * 3)), 18);
    if (e > 0 && e < 1) this.arc(x, z, r + (1 - e) * r * 1.7, t * 0.25, t * 0.25 + TAU, 16, 0.55);
  }
  /** (Fighting 50) A longish ring about (x, z), `a` half across and `b` half along the way it lies (`yaw`), and one drawing in on it as the time runs out; the wash in it fills. */
  ring(x: number, z: number, yaw: number, a: number, b: number, e: number, n = 26): void {
    const s = Math.sin(yaw), c = Math.cos(yaw), at = (t: number, k: number): [number, number] => {
      const u = Math.cos(t) * a * k, v = Math.sin(t) * b * k;
      return [x + u * c + v * s, z - u * s + v * c];
    };
    const line = (k: number, dash: number): void => {
      for (let i = 0; i < n; i++) {
        const p = at((i / n) * TAU, k), q = at(((i + dash) / n) * TAU, k);
        this.stroke(p[0], p[1], q[0], q[1], 2.6);
      }
    };
    if (e <= 0.02) return;
    this.over = 0.09;
    const grown = easeOut(clamp01(e * 4)), h = this.discs.next();
    h?.setMatrix(place(x, SEA_Y + LIFT.wash + this.over, z, yaw, a * grown, 1, b * grown, this.m));
    h?.setParams(0.3 + 0.5 * e);
    line(1, 0.72);
    if (e < 1) line(1 + (1 - e) * 0.9, 0.4);
    this.over = 0;
  }
}
