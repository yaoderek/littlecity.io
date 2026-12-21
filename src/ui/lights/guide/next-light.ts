// (Neighbours 09b) The Missions always name the next lighthouse. Derek, 2026-12-13: "the standing objective is always the
// next lighthouse", and he wants "obvious connected quests". Owner: Neighbours (the Missions' line); the chain's rules are
// the Lighthouses' (src/empire/lights/lighthouses/rules.ts), read here and never changed.
//
// From chapter 4 on, one line for the chain's next lighthouse (`nextLighthouse()`: the lowest of the ten not lit, then the
// Great one), read afresh each time:
//
//   relight  she has found it (its tower seen: `finds().seen`)   "Relight Wreckers' Rock: 1,200 gold"
//   take     a fort's (never bought: won by beating them)        "Take The Red Fort"
//   find     not found, but the chain marks it on the map        "Find The Great Lighthouse" (the pointer toward it)
//            (the Great one, whose beams meet on it; a fort's ring stands wherever it is)
//   seek     not found and not marked: never named               "Find the next lighthouse" (the tap shows her boat)
//
// Under it, what stands in the way, in plain words (its guard, its fort, the Great one asleep, the gold still wanted), or
// how it is done ("Sail to it and press E."). Its id names its number (`next-light-4`): it is done the moment that light is
// lit, so the Missions tick it as it leaves and the next one comes. With all of them lit, none.
//
// The Mole Light's town in sight already says its relight ("Relight The Mole Light: Penmarsh joins you", ../../../life/lights/
// towns/town-step.ts): while it does, this line steps aside for it, so the same light is never listed twice.
//
// Ashore it is a stop of the story (./todo.ts `lightStops`); at the helm the guide hands it to the logbook's hook
// (src/life/lights/todo.ts), which the helm's Missions read. Nothing here is saved: an old save simply reads its chain.

import type { Empire, RelightBlock } from '../api';
import { GREAT, nameOf } from '@/life/lights/lighthouses/chain';
import { N as MOLE_N } from '@/life/lights/lighthouses/mole/mole.rules';
import { N as SEALED_N } from '@/life/lights/lighthouses/sealed-light/sealed-light.rules';
import { N as ROCK_N } from '@/life/lights/lighthouses/wreckers-rock/wreckers-rock.rules';
import type { TodoLine } from '@/life/lights/todo';
import { townStep } from '@/life/lights/towns/town-step';
import { goldText } from '../words';
import lines from './next-light.lines';

/** The id of the line for lighthouse number `n`. */
export const LIGHT_ID = 'next-light-';
const idOf = (n: number): string => `${LIGHT_ID}${n}`;

export type LightAct = 'relight' | 'take' | 'find' | 'seek';

export interface NextLight {
  /** `next-light-<n>`. */
  id: string;
  /** Its number in the chain (11: the Great one). */
  n: number;
  act: LightAct;
  /** Its price (a fort's: 0). */
  gold: number;
  /** Why it cannot be lit now, or null. */
  block: RelightBlock | null;
  /** Where it stands (columns); null while it is not to be pointed at (`seek`). */
  at: { x: number; z: number } | null;
  /** The Missions' line (at the helm: with its price). */
  text: string;
  /** Ashore: the same without its price, which the line's own coin shows beside it ("Relight Wreckers' Rock"). */
  log: string;
  /** Under it at the helm: what stands in the way, or how it is done. */
  hint: string;
  /** The guide's note when it is tapped ashore. */
  how: string;
}

type Reads = Pick<Empire, 'chapter' | 'gold' | 'nextLighthouse' | 'lighthouses' | 'relightBlock' | 'finds'>;

/** What stands in the way, in plain words (null: nothing but the sail). */
function blockHint(n: number, block: RelightBlock | null, short: number): string | null {
  if (block === 'asleep') return lines.line('next-light.asleep');
  if (block === 'fort') return lines.line('next-light.fort');
  if (block === 'guarded') return lines.line(n === ROCK_N ? 'next-light.ship' : n === SEALED_N ? 'next-light.stone' : 'next-light.guarded');
  if (block === 'gold' && short > 0) return lines.line('next-light.gold', { gold: goldText(short) });
  return null;
}

/** The next lighthouse's line now, or null: before chapter 4, every light lit, or the Mole town's own line says it. Never throws. */
export function nextLight(e: Reads): NextLight | null {
  try {
    if (e.chapter < 4) return null;
    const next = e.nextLighthouse();
    if (!next) return null;
    const l = e.lighthouses().find((q) => q.id === next.id);
    if (!l || l.state === 'lit') return null;
    if (l.n === MOLE_N && townStep()?.act === 'mole') return null;
    const great = l.n === GREAT.n;
    const fort = l.kind === 'fort';
    const found = e.finds().seen.includes(l.id);
    const name = nameOf(l.n) || null;
    const act: LightAct = !name ? 'seek' : fort ? 'take' : found ? 'relight' : great ? 'find' : 'seek';
    const block = e.relightBlock(l.id);
    const gold = l.gold;
    const short = Math.max(0, gold - e.gold);
    const at = act === 'seek' ? null : { x: l.x, z: l.z };
    const text =
      act === 'relight' ? lines.line('next-light.relight', { name: name!, gold: goldText(gold) })
      : act === 'take' ? lines.line('next-light.take', { name: name! })
      : act === 'find' ? lines.line('next-light.find', { name: name! })
      : lines.line('next-light.seek');
    const stands = act === 'seek' ? null : blockHint(l.n, block, short);
    const hint = stands ?? lines.line(act === 'seek' ? 'next-light.mist' : act === 'find' ? 'next-light.marked' : 'next-light.sail');
    const how =
      act === 'seek' ? lines.line('next-light.how-seek')
      : act === 'find' ? lines.line('next-light.how-find', { name: name! })
      : stands ?? lines.line('next-light.how', { name: name! });
    const log = act === 'relight' ? lines.line('next-light.log', { name: name! }) : text;
    return { id: idOf(l.n), n: l.n, act, gold, block, at, text, log, hint, how };
  } catch {
    return null;
  }
}

/** The numbers of the chain lit now (never throws). */
export function litLights(e: Pick<Empire, 'lighthouses'>): ReadonlySet<number> {
  try {
    return new Set(e.lighthouses().filter((l) => l.state === 'lit').map((l) => l.n));
  } catch {
    return new Set();
  }
}

/** Whether a next-light line (by its id) is done now: its light lit. Null: not such a line's id. */
export function lightDone(id: string, lit: ReadonlySet<number> | undefined): boolean | null {
  if (!id.startsWith(LIGHT_ID)) return null;
  const n = Number(id.slice(LIGHT_ID.length));
  return Number.isInteger(n) ? !!lit?.has(n) : null;
}

/** The line as the helm's Missions list it (the logbook's hook): its words, the hint under it, where it is, done once lit. */
export function lightTodo(e: Reads): TodoLine | null {
  const l = nextLight(e);
  if (!l) return null;
  return { id: l.id, text: l.text, picture: 'lighthouse', hint: l.hint, keep: true, ...(l.at ? { at: { x: l.at.x, z: l.at.z } } : {}), isDone: () => lightDone(l.id, litLights(e)) === true };
}
