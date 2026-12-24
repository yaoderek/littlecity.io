// (Slice 06) The Colossus as an actor: its film (src/life/lights/films/wonders/colossus.film.ts) holds its body while it is not being
// fought. Told once a frame; let go, it goes back to its sleep at its own pace. Owner: Fighting.
import type { LifeStage } from '@/life/api';
import type { Pose } from './bones';

/** Fills in the whole of its pose but its chained fist, which its ball keeps. */
export type Holds = (pose: Pose) => void;
const staged = new WeakMap<LifeStage, Holds>();
export const stageColossus = (stage: LifeStage, h: Holds | null): void => void (h ? staged.set(stage, h) : staged.delete(stage));
export const stagedColossus = (stage: LifeStage): Holds | null => staged.get(stage) ?? null;
