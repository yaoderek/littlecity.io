// The Missions' one goal line: the nearest light still dark, and what holds it (Lighthouses 10; Derek, 2026-12-13: "the
// standing objective is always the next lighthouse", and he wants "obvious connected quests").
//
//   "Light Wreckers' Rock"   under it: "Their ship guards it", or, nothing holding it, "Sail to it and press E."
//
// Which light: the rules' `nextLighthouse()` (Firstlight, the near sea's nearest, then the nearest wonder's, then the
// Great one once it is awake), read afresh each time and always pointed at. Its id names its number (`next-light-4`): it
// is done the moment that light is lit, so the Missions tick it as it leaves and the next one comes. From chapter 4 on, or
// from the first light she lights.
//
// Ashore it is a stop of the story (./todo.ts `lightStops`); at the helm the guide hands it to the logbook's hook
// (src/life/lights/todo.ts), which the helm's Missions read. Nothing here is saved.

import type { Empire } from '../api';
import { heldWords, nameOf } from '@/life/lights/lighthouses/chain';
import chainLines from '@/life/lights/lighthouses/chain.lines';
import type { TodoLine } from '@/life/lights/todo';
import lines from './next-light.lines';

/** The id of the line for light number `n`. */
export const LIGHT_ID = 'next-light-';

export interface NextLight {
  /** `next-light-<n>`. */
  id: string;
  /** Its number (11: the Great one). */
  n: number;
  /** Where it stands (columns). */
  at: { x: number; z: number };
  /** "Light Wreckers' Rock". */
  text: string;
  /** Under it at the helm: what holds it, or how it is done. */
  hint: string;
  /** The guide's note when it is tapped ashore. */
  how: string;
}

type Reads = Pick<Empire, 'chapter' | 'nextLighthouse' | 'lighthouses' | 'relightBlock' | 'lightsLit'>;

/** The goal line now, or null: before chapter 4 (unless she has lit one already), or every light lit. Never throws. */
export function nextLight(e: Reads): NextLight | null {
  try {
    if (e.chapter < 4 && !litLights(e).size) return null;
    const next = e.nextLighthouse();
    const l = next && e.lighthouses().find((q) => q.id === next.id);
    if (!l) return null;
    const name = nameOf(l.n);
    const held = heldWords(e, l.id);
    return {
      id: `${LIGHT_ID}${l.n}`,
      n: l.n,
      at: { x: l.x, z: l.z },
      text: chainLines.line('chain.goal', { name }),
      hint: held ?? lines.line('next-light.sail'),
      how: held ?? lines.line('next-light.how', { name }),
    };
  } catch {
    return null;
  }
}

/** The numbers of the lights lit now (never throws). */
export function litLights(e: Pick<Empire, 'lighthouses'>): ReadonlySet<number> {
  try {
    return new Set(e.lighthouses().filter((l) => l.state === 'lit').map((l) => l.n));
  } catch {
    return new Set();
  }
}

/** Whether a goal line (by its id) is done now: its light lit. Null: not such a line's id. */
export function lightDone(id: string, lit: ReadonlySet<number> | undefined): boolean | null {
  if (!id.startsWith(LIGHT_ID)) return null;
  const n = Number(id.slice(LIGHT_ID.length));
  return Number.isInteger(n) ? !!lit?.has(n) : null;
}

/** The line as the helm's Missions list it (the logbook's hook). */
export function lightTodo(e: Reads): TodoLine | null {
  const l = nextLight(e);
  if (!l) return null;
  return { id: l.id, text: l.text, picture: 'lighthouse', hint: l.hint, keep: true, at: { ...l.at }, isDone: () => lightDone(l.id, litLights(e)) === true };
}
