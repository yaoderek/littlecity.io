// What the empire's jobs (src/empire/jobs) reach of the living town on a stage. Owner: Jobs.
//
//   livingTownOf(stage)   the town the people system runs there (its crowd and its chains) and the
//                         signals it reads: a job finds the fisher, the field and the time of day here
//   setAside(stage, p)    somebody whose work the player has taken over is not drawn (their rod and
//                         line go with them) until they are given back; the crowd runs them on as ever
//
// A WeakMap keyed by the stage, as crowdOf and mischiefOf are: nothing is global, and a Free build town
// never asks.

import type { LifeStage, Signals } from '@/life/api';
import type { LivingTown } from '../town';
import type { Person } from './crowd';

const towns = new WeakMap<LifeStage, { town: LivingTown; signals: Signals }>();
const aside = new WeakMap<LifeStage, Set<Person>>();

/** The living town on this stage and its signals, or null (no people system runs there). */
export function livingTownOf(stage: LifeStage): { town: LivingTown; signals: Signals } | null {
  return towns.get(stage) ?? null;
}

/** The people system says which town it runs (null when it goes). */
export function setLivingTown(stage: LifeStage, town: LivingTown | null, signals: Signals | null): void {
  if (town && signals) towns.set(stage, { town, signals });
  else towns.delete(stage);
}

/** Takes somebody out of the picture while the player does their work (on), or gives them back (off). */
export function setAside(stage: LifeStage, p: Person, on: boolean): void {
  let set = aside.get(stage);
  if (on) {
    if (!set) aside.set(stage, (set = new Set()));
    set.add(p);
  } else set?.delete(p);
}

/** Whether somebody is set aside now (the people system does not draw them). */
export function isAside(stage: LifeStage, p: Person): boolean {
  const set = aside.get(stage);
  return set !== undefined && set.size > 0 && set.has(p);
}
