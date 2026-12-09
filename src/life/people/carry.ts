// EMPIRE-REQUEST(session): people carried from one stage to another (design 9.5). Owner: Jobs (people).
//
// When the focus moves between regions of Empire's sea, a region's life ends on one stage and begins on
// another (the view's own, or the sea's stage for an awake region). Its people are carried across so
// nobody watching sees them jump: the session says, before the new life is made, which crowd the
// people system on the new stage is to adopt its people from (Crowd.adopt).

import type { LifeStage } from '@/life/api';
import type { Crowd } from './crowd';

const carried = new WeakMap<LifeStage, Crowd>();

/** The people system made next on `to` takes its people from `from` (once). */
export function carryPeople(to: LifeStage, from: Crowd | null): void {
  if (from) carried.set(to, from);
  else carried.delete(to);
}

/** For the people system: the crowd to adopt people from on this stage, if any (taken once). */
export function takeCarried(stage: LifeStage): Crowd | null {
  const from = carried.get(stage) ?? null;
  carried.delete(stage);
  return from;
}
