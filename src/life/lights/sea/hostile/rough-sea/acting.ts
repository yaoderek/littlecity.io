// (Slice 06) The rough sea as a film has it (src/life/lights/films/storm): while one plays, whoever draws or sounds the
// storm asks here, and is told the film's own. Owner: Sea.

import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import roughSea, { type RoughSea } from './rough-sea.rules';

export type SeaSeen = Pick<RoughSea, 'patches' | 'roughAt' | 'storm' | 'stormAt' | 'strikes' | 'played' | 'shipAt'>;
export interface Staged {
  sea: SeaSeen;
  /** The way the storm's wind blows (a unit way), and the film's step. */
  wind: { dirX: number; dirZ: number };
  dt: number;
  /** A great flash over all of it (0 to 1). */
  light: number;
}

/** (Slice 08) The `key` of a film's great bolt: seen as long as its light lasts. */
export const GREAT = 'great';

const staged = new WeakMap<LifeStage, Staged>();
export function stageStorm(stage: LifeStage, s: Staged | null): void {
  if (s) staged.set(stage, s);
  else staged.delete(stage);
}
export const stagedStorm = (stage: LifeStage): Staged | null => staged.get(stage) ?? null;

/** The rough sea to be seen and heard now: a film's, else the rules'. */
export function roughSeaOf(stage: LifeStage): SeaSeen | null {
  const s = staged.get(stage);
  if (s) return s.sea;
  const e = empireOf(stage);
  return e ? contentOf(e, roughSea) : null;
}
