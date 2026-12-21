// The one thing to do for a town in sight now (Neighbours 09), read by the Missions ashore (src/ui/lights/guide/todo.ts
// `townStops`) and at the helm (../fighting/helm-missions). Owner: Neighbours.
//
// Of the towns in sight (./start.ts notes them, nearest to Home first) the first that has something to do:
//
//   hail   not hailed yet                          "Hail Haverstock"; done the moment she is hailed
//   join   hailed, not wary of her, not joined      "Ask Haverstock to join: 800 gold" (short of gold too: the gold is
//                                                  the way forward); done the moment she joins
//   mole   hailed, the Mole Light's town            "Relight The Mole Light: Penmarsh joins you", only while that light
//                                                  may be relit now (short of gold too); done the moment she joins
//
// A town with nothing to do (joined; wary of her; the Mole Light asleep or guarded) is passed over, never listed: the
// next town in sight is asked instead. A step's id says its town and its act (`town-<id>:hail`), so whether it is done
// is read from the rules even once the step has gone from the list (`townStepDone`: the Missions tick it).

import { contentOf } from '@/empire/lights/shared/content';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { num } from '@/i18n';
import type { WorldTown } from '@/world/big/towns';
import { nameOf } from '../lighthouses/chain';
import mole, { N as MOLE_N } from '../lighthouses/mole/mole.rules';
import townsLines from '../sea/acts/towns.lines';
import type { TodoLine } from '../todo';
import { ringOf, townsAtSea, townsSighted } from './hail';
import lines from './town-step.lines';

export type TownAct = 'hail' | 'join' | 'mole';

export interface TownStep {
  /** `town-<her id>:<act>`. */
  id: string;
  town: WorldTown;
  act: TownAct;
  /** (join) Her price now. */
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
  if (!n.hailed(tw.id)) return { id: idOf(tw.id, 'hail'), town: tw, act: 'hail', at };
  if (why === 'lighthouse') {
    const place = contentOf(s.empire, mole)?.place;
    const block = place ? s.empire.relightBlock(place.id) : 'asleep';
    return block === null || block === 'gold' ? { id: idOf(tw.id, 'mole'), town: tw, act: 'mole', at } : null;
  }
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
  const m = /^town-(.+):(hail|join|mole)$/.exec(id);
  const s = townsAtSea();
  if (!m || !s || !s.towns.some((q) => q.id === m[1])) return null;
  const n = neighboursOf(s.empire);
  return m[2] === 'hail' ? n.hailed(m[1]!) : n.joinWhy(m[1]!) === 'joined';
}

/**
 * The town step as the helm's Missions list it (../fighting/helm-missions), from chapter 4 as ashore: its line, her
 * picture, where it is done and, under it, how ("Sail to her pier and press E."). Null: none.
 */
export function townTodo(): TodoLine | null {
  const s = townsAtSea();
  const step = townStep();
  if (!s || !step || s.empire.chapter < 4) return null;
  const tw = step.town;
  const text =
    step.act === 'hail'
      ? townsLines.line('towns.hail', { town: tw.name })
      : step.act === 'mole'
        ? townsLines.line('towns.mole-relight', { town: tw.name, light: nameOf(MOLE_N) })
        : townsLines.line('towns.join', { town: tw.name, gold: num(step.gold ?? 0) });
  const hint = lines.line(step.act === 'mole' ? 'town-step.helm-light' : 'town-step.helm-pier');
  const at = step.act === 'mole' ? (contentOf(s.empire, mole)?.place ?? step.at) : step.at;
  return { id: step.id, text, picture: `town-${tw.character}`, at: { x: at.x, z: at.z }, hint };
}
