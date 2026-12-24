// (Slice 06) The sea serpent as an actor: its film (src/life/lights/films/serpent) hands its drawing a serpent of its own,
// its joints laid by the film, and its face. Its rules know nothing of it. Owner: Fighting.

import type { LifeStage } from '@/life/api';
import type { SerpentNow } from './serpent.rules';

/** Its face, each eased toward what it means now. */
export interface Face {
  /** Its jaw (0 shut, 1 wide), its frills (0 folded, 1 spread), its lids (1 open), its head's turn from its neck's way, its nod, its tilt. */
  jaw: number;
  frill: number;
  lids: number;
  turn: number;
  nod: number;
  tilt: number;
  eyeX: number;
  eyeY: number;
}

export interface Staged {
  k: SerpentNow;
  /** What it looks at. */
  her: { x: number; z: number };
  /** Its face; its `nod` is the whole pitch of its head (radians, + up). */
  face: Face;
  dt: number;
}

const staged = new WeakMap<LifeStage, Staged>();
export function stageSerpent(stage: LifeStage, s: Staged | null): void {
  if (s) staged.set(stage, s);
  else staged.delete(stage);
}
export const stagedSerpent = (stage: LifeStage): Staged | null => staged.get(stage) ?? null;
