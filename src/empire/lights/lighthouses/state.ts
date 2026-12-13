// Lighthouses' part of the save (`LightsState.chain`): the lighthouses whose fight for them has begun, what has
// been carried out to each, and what is aboard on the way. Owner: Lighthouses.
// Plain data only; readChain never throws: a missing or broken part reads as empty.

import type { Carried } from '../../lights-api';

/** What is aboard for the lighthouses, and on which craft. */
export interface ChainAboard {
  oil: number;
  blocks: number;
  /** The craft carrying it: the first boat, or a shipyard ship's id. */
  craft: 'first' | number;
  /** The sea's next sunk id when it went aboard: a hull of hers sunk since holds it. */
  since: number;
  /** The sunk hull (Sea's record id) whose hold has it now; back aboard when she is afloat. */
  sunk: number | null;
}

export interface ChainState {
  /** Ids of the lighthouses whose taking has begun (contested while still dark). */
  begun: string[];
  /** What has been set down at each lighthouse, by id: never lost. */
  given: Record<string, Partial<Record<Carried, number>>>;
  aboard: ChainAboard;
}

export const CARRIED: readonly Carried[] = ['oil', 'blocks'];

export function newAboard(): ChainAboard {
  return { oil: 0, blocks: 0, craft: 'first', since: 0, sunk: null };
}

export function newChain(): ChainState {
  return { begun: [], given: {}, aboard: newAboard() };
}

const count = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
const rec = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null);

/** Lighthouses' part of a saved state read back (absent in saves before the chain: empty). */
export function readChain(saved: unknown): ChainState {
  const c = newChain();
  const o = rec(saved);
  if (!o) return c;
  const begun = o.begun;
  if (Array.isArray(begun)) for (const id of begun) if (typeof id === 'string' && !c.begun.includes(id)) c.begun.push(id);
  for (const [id, g] of Object.entries(rec(o.given) ?? {})) {
    const r = rec(g);
    if (!r) continue;
    const kept: Partial<Record<Carried, number>> = {};
    for (const k of CARRIED) if (count(r[k]) > 0) kept[k] = count(r[k]);
    if (Object.keys(kept).length) c.given[id] = kept;
  }
  const a = rec(o.aboard);
  if (a) {
    const craft = a.craft === 'first' || (typeof a.craft === 'number' && Number.isInteger(a.craft)) ? a.craft : 'first';
    const sunk = typeof a.sunk === 'number' && Number.isInteger(a.sunk) ? a.sunk : null;
    c.aboard = { oil: count(a.oil), blocks: count(a.blocks), craft, since: count(a.since), sunk };
  }
  return c;
}
