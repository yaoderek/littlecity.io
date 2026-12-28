// (Look 10, for Fighting 48) How her aircraft carrier goes down: how she lies at each moment, and what bursts when. She heels to
// port, away from her house, so that her planes slide off the open deck (../../sky/slides.ts); her bow fills; her stern comes up out
// of the sea, screws and all, and goes last. Pure; seconds since her last hit, of the `down` in
// src/empire/lights/sea/boats/carrier.ts. The fleet's drawing lays her so and tells `sinksNow` where she is; ./carrier-end.show.ts
// plays the rest. Owner: Look.

import type { Mat4, Vec3 } from '@/core/mat4';
import { carrier } from '@/empire/lights/sea/boats/carrier';
import type { LifeStage } from '@/life/api';

const DOWN = carrier.down ?? 6;
export interface Beat {
  at: number;
  /** Where on her (Look's plan: src/parts/actors/ships/carrier/plan.ts). */
  q: Vec3;
  big: number;
  shake?: number;
  /** Water thrown up there, not fire. */
  wet?: true;
}
export const BEATS: readonly Beat[] = [
  { at: 0.05, q: [1.6, 1.1, 8.2], big: 0.75, shake: 0.9 },
  { at: 0.7, q: [1.7, 1.2, 4.2], big: 0.75, shake: 1.2 },
  { at: 3.0, q: [-1.6, 1.2, -1.5], big: 0.42, shake: 0.5 },
  { at: 3.3, q: [0, 1, 8.5], big: 1.7, wet: true },
  { at: 6, q: [0, 0, -8.5], big: 2.6, wet: true },
];
/** Where she burns. */
export const FIRES: readonly Vec3[] = [[1.5, 2.05, 6.6], [0.4, 2.05, 2], [1.6, 2.05, -4.6]];
/** When the blimp slips the mast. */
export const SLIPS = 1.3;

const ease = (t: number, a: number, b: number): number => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** Seconds into it, of the share the rules' pose carries (0 to 1, eased in and out). */
export const secondsOf = (share: number): number => DOWN * (0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, Math.max(0, share))) / 3));
/** How she lies then: how deep, her bow's pitch (under nought: down), her roll (under nought: to port). */
export function lieOf(share: number): { drop: number; pitch: number; roll: number } {
  const t = secondsOf(share), sinks = Math.max(0, t - 3.3) / (DOWN - 0.1 - 3.3);
  return { drop: 0.45 * ease(t, 0.3, 2.4) + 11.5 * sinks ** 2.6, pitch: -0.1 * ease(t, 0.2, 1.8) - 0.85 * ease(t, 1.6, 4.9), roll: -0.17 * ease(t, 0, 1) - 0.2 * ease(t, 0.8, 2.8) };
}

export interface Ending {
  /** Her drawing's place now; seconds into it (null: afloat, at sea); told since the last look. */
  m: Mat4;
  t: number | null;
  fresh: boolean;
}
const told = new WeakMap<LifeStage, Map<number, Ending>>();
/** The fleet's drawing tells where a carrier of hers at sea is, every frame. */
export function carrierAt(stage: LifeStage, id: number, m: Mat4, share: number): void {
  let all = told.get(stage);
  if (!all) told.set(stage, (all = new Map()));
  const e = all.get(id), t = share > 0 ? secondsOf(share) : null;
  if (e) Object.assign(e, { m, t, fresh: true });
  else all.set(id, { m, t, fresh: true });
}
export const carriersOf = (stage: LifeStage): Map<number, Ending> | undefined => told.get(stage);
/** The one going down now. */
export function sinksNow(stage: LifeStage): Ending | null {
  for (const e of told.get(stage)?.values() ?? []) if (e.t !== null) return e;
  return null;
}
