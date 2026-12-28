// (Look 12) A whirlpool drawn: its water a funnel standing in the hole of the sea, spray and low mist off its lip, what it has
// caught going round and down. One each for whoever has one: the whirlpools (./whirlpool.show.ts) and the Angler's throat
// (../../../fighting/angler/angler.body.ts). The hole itself is told apart (../wild.ts).
import { SEA_Y } from '@/core/grid';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { barrelMesh } from '@/life/lights/sea/rescue/meshes';
import { rough } from '@/life/lights/view';
import { fly, place } from '@/life/motion/pose';
import { debrisMesh } from '@/parts/lights/landfall';
import { WHIRL, whirlDrop } from '@/render/whirl';
import { funnelMesh, mastMesh, mistMesh, sprayMesh } from './funnel.meshes';

/** `turn`: how fast its shape goes round (radians a second); how much there is of each thing. */
export const WHIRLS = { turn: 0.42, caught: 15, mist: 17 } as const;
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

export class WhirlDraw {
  private readonly funnel: InstanceHandle;
  private readonly spray: InstanceHandle[];
  private readonly mist: InstanceHandle[];
  private readonly caught: InstanceHandle[];
  private readonly m = new Array<number>(16).fill(0);
  private shown = false;
  /** `much`: the share of what comes off it and goes down it. */
  constructor(stage: LifeStage, much = 1) {
    const some = (n: number, mesh: (i: number) => Parameters<LifeStage['spawnMesh']>[0]): InstanceHandle[] => Array.from({ length: Math.ceil(n * much) }, (_, i) => stage.spawnMesh(mesh(i), HIDDEN));
    this.funnel = stage.spawnMesh(funnelMesh(), HIDDEN);
    this.spray = some(rough() ? 1 : 3, sprayMesh);
    this.mist = some(rough() ? 7 : WHIRLS.mist, mistMesh);
    this.caught = some(rough() ? 6 : WHIRLS.caught, (i) => (i === 4 ? mastMesh() : i % 3 === 1 ? barrelMesh() : debrisMesh('planks')));
  }
  /** The whole of it at `p`, `t` seconds on (null: none). `full`: the reach it grows to, if it is still opening: what goes down it keeps its time. */
  draw(p: { x: number; z: number; r: number; full?: number } | null, t: number): void {
    if (!p) {
      if (this.shown) for (const h of this.all()) h.setMatrix(HIDDEN);
      this.shown = false;
      return;
    }
    this.shown = true;
    const { m } = this;
    // (Anticlockwise from above is a growing yaw, and a shrinking atan2(z, x).)
    this.funnel.setMatrix(place(p.x, SEA_Y, p.z, WHIRLS.turn * t, p.r, p.r, p.r, m));
    this.spray.forEach((h, i) => {
      // Each ring of it leaps and falls in its own time, faster round than the lip it comes off.
      const u = (t * 0.55 + i / this.spray.length) % 1, up = Math.sin(Math.PI * u);
      h.setMatrix(place(p.x, SEA_Y + p.r * 0.02 - p.r * 0.05 * u, p.z, (WHIRLS.turn + 0.16) * t + i * 2.1, p.r * (1.01 - 0.05 * u), p.r * (0.25 + 1.1 * up), p.r * (1.01 - 0.05 * u), m));
      h.setParams(1);
    });
    this.mist.forEach((h, i) => {
      const a = (i / this.mist.length) * Math.PI * 2 - 0.3 * t, k = p.r * (0.06 + 0.025 * Math.sin(i * 2.7)), breath = 0.5 + 0.5 * Math.sin(t * 0.7 + i * 1.9);
      h.setMatrix(place(p.x + Math.cos(a) * p.r * 0.99, SEA_Y + 0.1, p.z + Math.sin(a) * p.r * 0.99, Math.PI / 2 - a + Math.PI / 2, k * 1.5, k * (0.7 + 0.5 * breath), k, m));
      h.setParams(0.08 + 0.1 * breath);
    });
    this.caught.forEach((h, i) => {
      // Down the water's own path, by the time the water takes: over the lip, round and round, and under.
      const whole = (p.full ?? p.r) / (2 * WHIRL.pace), was = (t / whole + i * 0.6180339) % 1, e = Math.sqrt(1 - was) * 0.97 + 0.02;
      const a = i * 2.39996 + Math.floor(t / whole + i * 0.6180339) * 1.7 + WHIRL.wind * Math.log(e), r = e * p.r;
      const slope = Math.atan2(whirlDrop(r + 0.3, p.r) - whirlDrop(r - 0.3, p.r), 0.6), size = (i === 4 ? 1.25 : i % 3 === 1 ? 3 : 2.8) * Math.min(1, was * 14, (1 - was) * 9) * (0.6 + p.r / 40);
      const yaw = Math.PI - a + 0.5 * Math.sin(t * 0.8 + i * 2) + (i % 2 ? 0.4 : -0.3), rock = 0.16 * Math.sin(t * 2.3 + i);
      // (Its lean: up the wall is outward.)
      const along = Math.sin(yaw) * Math.cos(a) + Math.cos(yaw) * Math.sin(a), across = Math.cos(yaw) * Math.cos(a) - Math.sin(yaw) * Math.sin(a);
      h.setMatrix(fly(p.x + Math.cos(a) * r, SEA_Y + whirlDrop(r, p.r) + 0.12, p.z + Math.sin(a) * r, yaw, slope * along + rock, slope * across + rock * 0.7, Math.max(0.001, size), m));
    });
  }
  private all(): InstanceHandle[] {
    return [this.funnel, ...this.spray, ...this.mist, ...this.caught];
  }
  release(): void {
    for (const h of this.all()) h.release();
  }
}
