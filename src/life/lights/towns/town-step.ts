// The one thing to do for a town in sight now (Neighbours 09), read by the Missions ashore (src/ui/lights/guide/todo.ts
// `townStops`) and at the helm (../fighting/helm-missions). Owner: Neighbours.
//
// Of the towns in sight (./start.ts notes them, nearest to Home first) the first that has something to do:
//
//   hail   not hailed yet                          "Talk to Haverstock"; done the moment she is hailed
//   sorry  she has fired on it (Neighbours 10)     "Say sorry to Haverstock: 200 gold"; done once it is made up
//   join   hailed, not wary of her, not joined      "Ask Haverstock to join you: 800 gold" (short of gold too: the gold is
//                                                  the way forward); done the moment she joins
// A town with nothing to do (joined; wary of her) is passed over, never listed: the
// next town in sight is asked instead. A step's id says its town and its act (`town-<id>:hail`), so whether it is done
// is read from the rules even once the step has gone from the list (`townStepDone`: the Missions tick it).

import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { num } from '@/i18n';
import type { WorldTown } from '@/world/big/towns';
import townsLines from '../sea/acts/towns.lines';
import type { TodoLine } from '../todo';
import { ringOf, townsAtSea, townsSighted } from './hail';
import moodLines from './mood/mood.lines';
import lines from './town-step.lines';

export type TownAct = 'hail' | 'join' | 'sorry';

export interface TownStep {
  /** `town-<her id>:<act>`. */
  id: string;
  town: WorldTown;
  act: TownAct;
  /** (join, sorry) Its price now. */
  gold?: number;
  /** Where it is done: her ring on the water by her pier (columns). */
  at: { x: number; z: number };
}

const idOf = (town: string, act: TownAct): string => `town-${town}:${act}`;

/** The step for one town now, or null: nothing to do for her. */
export function stepFor(tw: WorldTown): TownStep | null {
  const s = townsAtSea();
  if (!s) return null;
  const n = neighboursOf(s.empire);
  const why = n.joinWhy(tw.id);
  if (why === 'joined' || why === 'unknown') return null;
  const ring = ringOf(tw);
  const at = { x: ring.x, z: ring.z };
  const sorry = n.sorryPrice(tw.id);
  if (sorry !== null) return { id: idOf(tw.id, 'sorry'), town: tw, act: 'sorry', gold: sorry, at };
  if (!n.hailed(tw.id)) return { id: idOf(tw.id, 'hail'), town: tw, act: 'hail', at };
  if (why === null || why === 'gold') return { id: idOf(tw.id, 'join'), town: tw, act: 'join', gold: n.joinPrice(tw.id) ?? 0, at };
  return null;
}

/** The first town in sight with something to do now, and that step; null: none. */
export function townStep(): TownStep | null {
  for (const tw of townsSighted()) {
    const step = stepFor(tw);
    if (step) return step;
  }
  return null;
}

/** Whether a town step (by its id) is done now; null: not a town step's id, or no towns at sea. */
export function townStepDone(id: string): boolean | null {
  const m = /^town-(.+):(hail|join|sorry)$/.exec(id);
  const s = townsAtSea();
  if (!m || !s || !s.towns.some((q) => q.id === m[1])) return null;
  const n = neighboursOf(s.empire);
  return m[2] === 'sorry' ? n.grudge(m[1]!) === null : m[2] === 'hail' ? n.hailed(m[1]!) : n.joinWhy(m[1]!) === 'joined';
}

/** A step's line in the Missions. */
export function stepText(step: Pick<TownStep, 'act' | 'town' | 'gold'>): string {
  const town = step.town.name, gold = num(step.gold ?? 0);
  return step.act === 'hail' ? townsLines.line('towns.hail', { town }) : step.act === 'sorry' ? moodLines.line('mood.todo', { town, gold }) : townsLines.line('towns.join', { town, gold });
}

/**
 * The town step as the helm's Missions list it (../fighting/helm-missions), from chapter 4 as ashore: its line, her
 * picture, where it is done and, under it, how ("Sail to the pier and press E."). Null: none.
 */
export function townTodo(): TodoLine | null {
  const s = townsAtSea();
  const step = townStep();
  if (!s || !step || s.empire.chapter < 4) return null;
  const tw = step.town;
  const text = stepText(step);
  const hint = lines.line('town-step.helm-pier');
  return { id: step.id, text, picture: `town-${tw.character}`, at: { ...step.at }, hint };
}
