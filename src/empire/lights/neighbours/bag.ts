// Neighbours' own bag of the save (`s.content['@neighbours']`, Neighbours 02): what the towns' older record
// (state.ts `towns`) has no room for. Owner: Neighbours.
//
// By town: hailed; the wants met (want folders' names, in the order met) and the loads carried toward the one
// she has now; when she was last touched by anything that moves her standing (seconds of play: a town day with
// nothing drifts her toward 25). The boat's hold: one load of a good, or nothing. How many towns were asked to
// join and paid (the next one's price).
//
// A save from before this order has no bag: every town reads as never hailed (a town already met took its +5
// at meeting, so it reads as hailed), nothing met, the hold empty, none asked; its quiet starts on its first tick.

import type { Good } from '../../lights-api';
import type { LightsState } from '../shared/state';

export const NEIGHBOURS_BAG = '@neighbours';

export interface TownBag {
  hailed: boolean;
  met: string[];
  /** Loads carried toward the want she has now. */
  loads: number;
  /** Seconds of play since which nothing has moved her standing (null: from the next tick). */
  quiet: number | null;
}

export interface NeighboursBag {
  towns: Record<string, TownBag>;
  hold: Good | null;
  joins: number;
}

const GOODS: readonly string[] = ['grain', 'flour', 'loaves', 'fish', 'apples', 'wool', 'herbs', 'honey'];
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/** The bag, made whole in the save if it was missing or broken (its good parts kept). */
export function neighboursBag(s: LightsState): NeighboursBag {
  const raw = s.content[NEIGHBOURS_BAG];
  if (raw && typeof raw === 'object' && read.has(raw)) return raw as NeighboursBag;
  const o = rec(raw);
  const towns: Record<string, TownBag> = {};
  for (const [id, v] of Object.entries(rec(o.towns))) {
    const t = rec(v);
    towns[id] = {
      hailed: t.hailed === true,
      met: Array.isArray(t.met) ? t.met.filter((x): x is string => typeof x === 'string') : [],
      loads: typeof t.loads === 'number' && t.loads > 0 ? Math.floor(t.loads) : 0,
      quiet: typeof t.quiet === 'number' && Number.isFinite(t.quiet) ? t.quiet : null,
    };
  }
  const bag: NeighboursBag = {
    towns,
    hold: typeof o.hold === 'string' && GOODS.includes(o.hold) ? (o.hold as Good) : null,
    joins: typeof o.joins === 'number' && o.joins > 0 ? Math.floor(o.joins) : 0,
  };
  read.add(bag);
  s.content[NEIGHBOURS_BAG] = bag;
  return bag;
}
/** Bags already read whole (the save's object itself is the bag from then on). */
const read = new WeakSet<object>();

/** A town's part of the bag, made if missing: a town already met (before the hail) reads as hailed. */
export function townBag(s: LightsState, id: string): TownBag {
  const b = neighboursBag(s);
  return (b.towns[id] ??= { hailed: s.towns[id]?.met === true, met: [], loads: 0, quiet: null });
}
