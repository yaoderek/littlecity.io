// The town's taps, reached without depending on them (CONTRACTS Stage 1; the Town owner's, branch
// lights/1-town). Owner: Interface.
//
// The Town owner's `src/life/lights/taps.ts` is to export `tapAt(stage, ray): boolean` (a ripe bubble or
// anything else of the town's under the ray was taken; the click goes no further) and
// `setCoinTarget(fn | null)` (where on the canvas gathered coins fly: the count's coin). Until that file
// exists, a click is never the town's and no coins fly (docs/lights/requests/interface.md).

import type { LifeStage } from '@/life/api';

export interface Ray {
  origin: readonly [number, number, number] | { x: number; y: number; z: number };
  dir: readonly [number, number, number] | { x: number; y: number; z: number };
}
interface TownTaps {
  tapAt?(stage: LifeStage, ray: Ray): boolean;
  setCoinTarget?(fn: (() => [number, number]) | null): void;
}

// Eager and optional: an empty table while the file is not there.
const found = Object.values(import.meta.glob<TownTaps>('/src/life/lights/taps.ts', { eager: true }))[0] ?? null;

/** The town's answer to a click: true if it took it (a ripe bubble gathered). */
export function townTap(stage: LifeStage, ray: Ray, taps: TownTaps | null = found): boolean {
  return typeof taps?.tapAt === 'function' ? taps.tapAt(stage, ray) === true : false;
}

/** Tells the town where the count's coin is on the canvas (null: nowhere, the interface is gone). */
export function coinTarget(fn: (() => [number, number]) | null, taps: TownTaps | null = found): void {
  if (typeof taps?.setCoinTarget === 'function') taps.setCoinTarget(fn);
}
