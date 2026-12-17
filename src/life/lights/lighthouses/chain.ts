// The chain as it is named and told apart (Lighthouses, order 04): a lighthouse's name by its number or its id
// (./chain.lines.ts), which of them is the next (ringed) and which the far one (a thinner ring), and how much
// taller the Great one stands than a lesser one. Read by the relight's word at the helm, the find's card, the
// map's marks and the far beam. Pure but for `t()`.

import type { Empire } from '@/empire/lights-api';
import { slotBox, slotOf } from '@/world/big/chart';
import lines from './chain.lines';

/** The Great one's number and id (src/empire/lights/lighthouses/tuning.ts GREAT; the world's GREAT_N, GREAT_ID). */
export const GREAT = { n: 11, id: 'great' } as const;
/** The Great one stands this many times a lesser one's height, in the world and above the mist. */
export const GREAT_TALL = 2;
/** And this many times as broad (the world's tower; twice the height on a lesser one's width would be a needle). */
export const GREAT_WIDE = 1.5;

/** How far outside the Great Lighthouse's slot its foot may lie: the find stands in open water off the island's shore (src/world/big/lighthouses.ts OPEN_SEA), which can be past the slot's edge. */
const GREAT_FOOT_OFF = 8;

/** (World 04, 05) Whether the Great one at (x, z) stands at the Great Lighthouse's foot (in or just off its slot): the wonder is its tower then, and no plain tower is drawn for it (./plain.show.ts, ../finds/finds.system.ts). */
export function greatOnWonder(x: number, z: number): boolean {
  const slot = slotOf('great-lighthouse');
  if (!slot) return false;
  const [x0, z0, x1, z1] = slotBox(slot);
  return x >= x0 - GREAT_FOOT_OFF && x < x1 + GREAT_FOOT_OFF && z >= z0 - GREAT_FOOT_OFF && z < z1 + GREAT_FOOT_OFF;
}

type NameKey = Parameters<typeof lines.line>[0];

/** (Slice 01c) The wonders' lights' last number (12 to 21, the chart's order: src/world/big/lighthouses.ts WONDER_N; World 13: 21 the Iron City). */
export const LAST_WONDER_N = 21;

/** The name of the chain's number `n` (1 to 10, 11 the Great one, 12 to 20 the wonders), or '' for any other number. */
export function nameOf(n: number): string {
  return Number.isInteger(n) && n >= 1 && n <= LAST_WONDER_N ? lines.line(`chain.name-${n}` as NameKey) : '';
}

/** The name of the lighthouse of this id, or null if it is none of the chain (an old world's beacon keeps "A dead beacon"). */
export function lighthouseName(empire: Pick<Empire, 'lighthouses'> | null | undefined, id: string): string | null {
  let n: number | undefined;
  try {
    n = empire?.lighthouses?.().find((l) => l.id === id)?.n;
  } catch {
    n = undefined;
  }
  return n === undefined ? null : nameOf(n) || null;
}

/** What a lighthouse is to the chase now: the `next` to steer for, the `far` one pointed out beside it, or neither. */
export type Chase = 'next' | 'far' | null;

/** The next and the far one now (ids), read once for a frame's marks. */
export function chaseOf(empire: Pick<Empire, 'nextLighthouse' | 'farLighthouse'>): { next: string | null; far: string | null } {
  return { next: empire.nextLighthouse()?.id ?? null, far: empire.farLighthouse()?.id ?? null };
}

/**
 * The one word at a dead lighthouse (Slice 01, the plain one): "Light it · 1,200 gold", E does it; null if it is
 * none of the chain (the caller keeps its plain word).
 */
export function relightWord(empire: Pick<Empire, 'lighthouses'>, id: string, gold: number): string | null {
  return lighthouseName(empire, id) === null ? null : lines.line('chain.relight', { gold });
}

/** What she is told when she is short of its gold ("Need 1,200 gold"), or null as above. */
export function relightTakes(empire: Pick<Empire, 'lighthouses'>, id: string, gold: number): string | null {
  return lighthouseName(empire, id) === null ? null : lines.line('chain.takes', { gold });
}
