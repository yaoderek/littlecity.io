// A thin wisp of smoke from a hut's chimney (Lighthouses 06), told of over the mist so it shows from the helm at 20
// columns by day and by night (the overlay's own word for it: param c = -2, src/render/shaders/surface.ts). It is a third of a column
// wide at the fire. Caps: 9 soft puffs in one wisp.

import type { Mat4Like } from '@/core/mat4';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { stageSmokeMesh } from '@/parts/lights/finds';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/**
 * Its puffs (long and narrow and lying well over one another, so it is one thread and never a line of dots or rings),
 * how wide one is as it leaves the fire and at the top (columns), how many times taller than wide, how high it rises,
 * how far it draws away and leans with the wind, how long a puff lives (slow: it drifts, it does not climb), and how
 * thick the wash is laid.
 */
const SMOKE = { puffs: 9, low: 0.3, high: 0.75, tall: 2.6, rise: 2.5, away: 0.45, lean: 0.6, seconds: 24, strong: 0.34 } as const;
/** How thick a puff is through its life: coming on softly, thinning away over its upper half. */
const thick = (a: number): number => {
  const k = Math.max(0, Math.min(1, (a - 0.4) / 0.6));
  return Math.min(1, a / 0.12) * (1 - k * k * (3 - 2 * k));
};

/** One wisp: its puffs, each with how far through its life it is. */
export type Wisp = { h: InstanceHandle; age: number; turn: number }[];

/** A wisp's puffs, not yet shown (`driftWisp` places them each frame; release each `h` to take it away). */
export function spawnWisp(stage: LifeStage): Wisp {
  const puffs: Wisp = [];
  for (let i = 0; i < SMOKE.puffs; i++) puffs.push({ h: stage.spawnMesh(stageSmokeMesh(), HIDDEN), age: i / SMOKE.puffs, turn: i * 1.7 });
  return puffs;
}

/** The wisp a frame on: rising from `at`, drawing a little `away` and leaning with the `wind`; each puff widens and thins as it rises. */
export function driftWisp(puffs: Wisp, at: { x: number; y: number; z: number }, away: { x: number; z: number }, wind: { dirX: number; dirZ: number }, dt: number): void {
  const ox = away.x * SMOKE.away + wind.dirX * SMOKE.lean, oz = away.z * SMOKE.away + wind.dirZ * SMOKE.lean;
  for (const q of puffs) {
    q.age = (q.age + dt / SMOKE.seconds) % 1;
    const a = q.age, up = easeOut(a);
    const sz = SMOKE.low + (SMOKE.high - SMOKE.low) * up;
    q.h.setMatrix(place(at.x + ox * a * a, at.y + 0.45 + SMOKE.rise * (0.5 * a + 0.5 * up), at.z + oz * a * a, q.turn, sz, sz * SMOKE.tall, sz, M));
    q.h.setParams(SMOKE.strong * thick(a), q.turn, -2);
  }
}
