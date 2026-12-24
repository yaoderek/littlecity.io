// (Slice 06) The Floating Isles as actors: their film (src/life/lights/films/wonders/floating-isles.film.ts) says how each hangs, asked
// once an isle a frame while they are not being fought. Owner: Fighting.
import type { LifeStage } from '@/life/api';

export interface Hangs {
  /** World units under its place (less than nothing: over it), its lean (radians) and the way it leans. */
  down: number;
  tilt: number;
  way: number;
}
export type Poses = (isle: number, out: Hangs) => void;
const staged = new WeakMap<LifeStage, Poses>();
export const stageIsles = (stage: LifeStage, p: Poses | null): void => void (p ? staged.set(stage, p) : staged.delete(stage));
export const stagedIsles = (stage: LifeStage): Poses | null => staged.get(stage) ?? null;
