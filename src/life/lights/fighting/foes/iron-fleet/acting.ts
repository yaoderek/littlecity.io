// (Slice 06) The Iron Fleet as actors: while its film (src/life/lights/films/ironclad) shows ships of its own, the
// squadron's are left out of the picture. Its rules know nothing of it. Owner: Fighting.
import type { LifeStage } from '@/life/api';

const staged = new WeakSet<LifeStage>();
export const stageIron = (stage: LifeStage, on: boolean): void => void (on ? staged.add(stage) : staged.delete(stage));
export const stagedIron = (stage: LifeStage): boolean => staged.has(stage);
