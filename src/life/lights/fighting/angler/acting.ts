// (Fighting 50) The Angler as an actor: the film of its turn (src/life/lights/films/angler) hands its drawing one of its own, and
// asks whether every piece of it has been made. Its rules know nothing of it.
import type { LifeStage } from '@/life/api';
import type { Hold } from './angler.hold';
import type { Shape } from './angler.rules';

export interface StagedAngler {
  k: Hold;
  shape: Shape;
  dt: number;
}
const staged = new WeakMap<LifeStage, StagedAngler>();
const made = new WeakSet<LifeStage>();
export function stageAngler(stage: LifeStage, s: StagedAngler | null): void {
  if (s) staged.set(stage, s);
  else staged.delete(stage);
}
export const stagedAngler = (stage: LifeStage): StagedAngler | null => staged.get(stage) ?? null;
export const anglerMade = (stage: LifeStage, whole?: boolean): boolean => {
  if (whole) made.add(stage);
  return made.has(stage);
};
