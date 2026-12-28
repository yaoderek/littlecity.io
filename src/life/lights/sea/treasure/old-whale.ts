// The old whale with a garden on its back (Sea 42): what the great map leads to. It comes up when the bell is rung over the
// last X, and from then on it swims with her wherever the sea is deep and wide enough for it. Owner: Sea.
//
//   up       the water domes and rings run, then it breaks the surface far off her side, white water all down its length;
//            it blows, twice
//   along    it keeps a good way off her beam, always on the side with open water, its garden dry, its lighthouse lit; its
//            tail beats slowly, and now and then it blows
//   under    where the sea narrows or shoals, in a fight, or when she lies at a pier, it goes down, and comes up again
//            beside her in open water
//
// A sight only: nothing fires at it, nothing runs into it, no rule knows it.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import type { Fx } from '@/life/lights/sea/acts/gun.show';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { angleDelta, clamp01, easeInOut, easeOut, glide, lerp } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { WHALE_HINGE, whaleMesh, whaleTailMesh, whaleUnderMesh } from '../life/sealife.meshes';
import { hinged } from '../life/sealife.show';
import { blow, splash } from '../life/splash';
import type { Waters } from '../life/waters';
import { gardenMesh, OLD } from './meshes';
import type { P } from './maps';
import { HIDDEN } from './cross';

const S = OLD.size;
/** Columns off her beam it keeps, and ahead of it (in sight of the helm's high eye); open water it needs round it; how deep it goes; how long it takes up or down. */
const SWIM = { off: 12.5, ahead: 9, room: 6, deep: -2.3 * S, rise: 4.2, dive: 3.4, back: 0.02 * S, breath: 19, turn: 0.35, pace: 5.2 } as const;

const M: Mat4 = new Array<number>(16).fill(0), M2: Mat4 = new Array<number>(16).fill(0), U: Mat4 = new Array<number>(16).fill(0);

export interface Swimmer {
  x: number;
  z: number;
  /** The way she heads (radians, +Z at 0). */
  yaw: number;
  speed: number;
}

export class OldWhale {
  private body: InstanceHandle | null = null;
  private tail!: InstanceHandle;
  private garden!: InstanceHandle;
  private under!: InstanceHandle;
  x = 0;
  z = 0;
  private yaw = 0;
  /** 0 under, 1 its back out of the water. */
  up = 0;
  private want = false;
  private side = 1;
  private look = 0;
  private breath = 0;
  private did = false;
  private wash = 0;
  constructor(private stage: LifeStage, private fx: Fx) {}

  /** Open water for the whole length of it. */
  private room(w: Waters, x: number, z: number, yaw: number): boolean {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (const a of [-1.8 * S, 0, 1.5 * S]) if (w.band(x + fx * a, z + fz * a) === 'shoal' || !w.open(x + fx * a, z + fz * a, SWIM.room)) return false;
    return true;
  }

  /** Comes up beside her now, if there is room on either side. */
  call(w: Waters, b: Swimmer): boolean {
    for (const off of [SWIM.off, SWIM.off + 5, SWIM.off + 12])
      for (const side of [this.side, -this.side])
        for (const ahead of [15, 10, 20, 3]) {
          const x = b.x + Math.cos(b.yaw) * off * side + Math.sin(b.yaw) * ahead, z = b.z - Math.sin(b.yaw) * off * side + Math.cos(b.yaw) * ahead;
          if (!this.room(w, x, z, b.yaw)) continue;
          [this.x, this.z, this.yaw, this.side, this.up, this.want, this.breath, this.did] = [x, z, b.yaw, side, 0, true, SWIM.breath - 5.4, false];
          return true;
        }
    return false;
  }

  /** `may`: she is at the helm and no fight is on. */
  step(dt: number, seconds: number, w: Waters, b: Swimmer, may: boolean, wind: { x: number; z: number }): void {
    if ((this.look -= dt) <= 0) {
      this.look = 0.7;
      if (this.up <= 0 && may) this.call(w, b);
      else if (this.want) {
        const f = 3 * Math.max(0.6, b.speed);
        this.want = may && Math.hypot(this.x - b.x, this.z - b.z) < 46 && this.room(w, this.x + Math.sin(this.yaw) * f, this.z + Math.cos(this.yaw) * f, this.yaw);
      }
    }
    const rising = this.want;
    const was = this.up;
    this.up = clamp01(this.up + dt / (rising ? SWIM.rise : -SWIM.dive));
    if (this.up <= 0) {
      if (was > 0 && this.body) for (const h of [this.body, this.tail, this.garden, this.under]) h.setMatrix(HIDDEN);
      return;
    }
    if (!this.body) {
      this.body = this.stage.spawnMesh(whaleMesh(), HIDDEN);
      this.tail = this.stage.spawnMesh(whaleTailMesh(), HIDDEN);
      this.garden = this.stage.spawnMesh(gardenMesh(), HIDDEN);
      this.under = this.stage.spawnMesh(whaleUnderMesh(), HIDDEN);
      this.garden.setParams(1);
    }
    // Where it would be: off her beam, a little ahead; it swims there as a whale does, turning slowly.
    const tx = b.x + Math.cos(b.yaw) * SWIM.off * this.side + Math.sin(b.yaw) * SWIM.ahead, tz = b.z - Math.sin(b.yaw) * SWIM.off * this.side + Math.cos(b.yaw) * SWIM.ahead;
    const dx = tx - this.x, dz = tz - this.z;
    // (Side by side with her; bent toward its place only as far as it has way to make to it, never turned back to it.)
    const goal = b.yaw + Math.atan2(dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw), Math.max(14, dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw)));
    const turn = angleDelta(this.yaw, goal);
    this.yaw += Math.max(-SWIM.turn * dt, Math.min(SWIM.turn * dt, turn * glide(1.2, dt)));
    const ahead = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw);
    const v = Math.max(0.35, Math.min(SWIM.pace, b.speed + 0.22 * ahead)) * (0.3 + 0.7 * this.up);
    this.x += Math.sin(this.yaw) * v * dt;
    this.z += Math.cos(this.yaw) * v * dt;
    const e = rising ? easeOut(this.up) : easeInOut(this.up);
    const y = SEA_Y + lerp(SWIM.deep, SWIM.back, e) + 0.05 * S * Math.sin(seconds * 0.55) * e;
    const pitch = (rising ? 0.26 : -0.34) * Math.sin(Math.PI * this.up) + 0.02 * Math.sin(seconds * 0.55 + 1.2);
    fly(this.x, y, this.z, this.yaw, pitch, 0.02 * Math.sin(seconds * 0.4), S, M);
    this.body.setMatrix(M);
    this.garden.setMatrix(M);
    this.tail.setMatrix(hinged(M2, M, WHALE_HINGE, 0.09 * Math.sin(seconds * 1.25)));
    this.under.setMatrix(place(this.x, SEA_Y + 0.03, this.z, this.yaw, S, 1, S, U));
    this.under.setParams(0.42 * clamp01(this.up * 2.5));
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)] as const;
    const at = (a: number): P => ({ x: this.x + f[0] * a * S, z: this.z + f[1] * a * S });
    // Breaking the surface: white water from its head to its tail.
    if (rising && !this.did && e > 0.72) {
      this.did = true;
      for (const [a, s, wait] of [[1.2, 2.3, 0], [0.4, 2.6, 0.12], [-0.5, 2.2, 0.26], [-1.4, 1.7, 0.42]] as const) {
        const p = at(a);
        for (const side of [-1, 1]) splash(this.fx, this.stage, p.x + f[1] * side * 0.4 * S, p.z - f[0] * side * 0.4 * S, s * 0.8, wait, this.yaw);
      }
      soundAt(this.stage, 'splash-big', at(0), { gain: 1.2, rate: 0.7 });
      soundAt(this.stage, 'whale', at(1), { wait: 1.4, rate: 0.8 });
      momentOf(this.stage, 'light');
    }
    // Rings run from it as it comes up and as it swims; it blows.
    if ((this.wash -= dt) <= 0) {
      this.wash = this.up < 1 ? 0.7 : 2.4;
      const p = at(this.up < 1 ? 0.2 : 1);
      wakeRing(this.stage, p.x, p.z, this.up < 1 ? 2.2 : 1.5, 3, 2.6);
    }
    if (this.up >= 1 && (this.breath += dt) >= SWIM.breath) {
      this.breath = 0;
      const p = at(1.36);
      blow(this.stage, p.x, y + 0.34 * S, p.z, this.yaw, 4.6, wind.x, wind.z);
      soundAt(this.stage, 'spout', p, { rate: 0.8 });
    }
  }

  get here(): P | null {
    return this.up > 0 ? { x: this.x, z: this.z } : null;
  }

  release(): void {
    if (this.body) for (const h of [this.body, this.tail, this.garden, this.under]) h.release();
  }
}
