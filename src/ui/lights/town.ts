// The town of "The lights went out", reached without depending on it (CONTRACTS Stage 1; the Town owner's
// `src/life/lights/**`, branch lights/1-town). Owner: Interface.
//
// From `src/life/lights/taps.ts`: `tapAt(stage, ray)` (a ripe bubble or anything else of the town's under
// the ray was taken; the click goes no further), `setCoinTarget(fn)` and `setBlocksTarget(fn)` (where on
// the canvas gathered coins and won blocks fly: the count's coin, the tray's Blocks count). From
// `src/life/lights/empire.ts`: `useEmpire(stage, empire)` (the town's own hold on the Empire, which the
// retired lattice systems never see) and `setLanding(stage, landing)` (where the wreck lies).
// Until those files are on this branch, a click is never the town's and nothing flies.

import type { LifeStage } from '@/life/api';
import type { Empire } from './api';

export interface Ray {
  origin: readonly [number, number, number] | { x: number; y: number; z: number };
  dir: readonly [number, number, number] | { x: number; y: number; z: number };
}
type Target = (() => readonly [number, number] | null) | null;
interface TownTaps {
  tapAt?(stage: LifeStage, ray: Ray): boolean;
  setCoinTarget?(fn: Target): void;
  setBlocksTarget?(fn: Target): void;
}
interface TownEmpire {
  useEmpire?(stage: LifeStage, empire: Empire | null): void;
  setLanding?(stage: LifeStage, landing: { fire: { x: number; z: number }; cove: { x: number; z: number } } | null): void;
}

// Eager and optional: an empty table while a file is not there.
const taps = Object.values(import.meta.glob<TownTaps>('/src/life/lights/taps.ts', { eager: true }))[0] ?? null;
const town = Object.values(import.meta.glob<TownEmpire>('/src/life/lights/empire.ts', { eager: true }))[0] ?? null;

/** The town's answer to a click: true if it took it (a ripe bubble gathered). */
export function townTap(stage: LifeStage, ray: Ray, t: TownTaps | null = taps): boolean {
  return typeof t?.tapAt === 'function' ? t.tapAt(stage, ray) === true : false;
}

/** Tells the town where the count's coin and the Blocks count are on the canvas (null: the interface is gone). */
export function flyTargets(coin: Target, blocks: Target, t: TownTaps | null = taps): void {
  t?.setCoinTarget?.(coin);
  t?.setBlocksTarget?.(blocks);
}

/** Gives the town the Empire and the landing (null: taken away). */
export function townPlays(stage: LifeStage, empire: Empire | null, landing: { fire: { x: number; z: number }; cove: { x: number; z: number } } | null, t: TownEmpire | null = town): void {
  t?.useEmpire?.(stage, empire);
  t?.setLanding?.(stage, landing);
}
