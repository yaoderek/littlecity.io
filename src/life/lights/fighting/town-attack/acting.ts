// (Slice 06) An attack from the sea as actors: while its film (src/life/lights/films/raid) shows ships and fog of its own,
// these are left out of the picture. Its rules know nothing of it. Owner: Fighting.
import type { LifeStage } from '@/life/api';

const staged = new WeakSet<LifeStage>();
export const stageAttack = (stage: LifeStage, on: boolean): void => void (on ? staged.add(stage) : staged.delete(stage));
export const stagedAttack = (stage: LifeStage): boolean => staged.has(stage);
