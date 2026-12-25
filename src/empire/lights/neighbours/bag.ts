// Neighbours' own bag of the save (`s.content['@neighbours']`, Neighbours 02): what the towns' older record
// (state.ts `towns`) has no room for. Owner: Neighbours.
//
// By town: hailed; when she was last touched by anything that moves her standing (seconds of play: a town day
// with nothing drifts her toward 25). How many towns were asked to join and paid (the next one's price).
//
// A save from before this order has no bag: every town reads as never hailed (a town already met took its +5
// at meeting, so it reads as hailed), none asked; its quiet starts on its first tick. (Slice 03) A save's wants
// met, loads carried and the boat's hold (take-on and give, cut) are read and dropped.

import type { LightsState } from '../shared/state';

export const NEIGHBOURS_BAG = '@neighbours';

export interface TownBag {
  hailed: boolean;
  /** Seconds of play since which nothing has moved her standing (null: from the next tick). */
  quiet: number | null;
  /** (Neighbours 10) What it remembers of her (./memory.ts); left out: nothing has passed between them. */
  mem?: TownMemory;
}

export interface TownMemory {
  /** Acts against it since it was last at peace with her. */
  wrongs: number;
  /** Seconds of play of the last act against it, or kindness to it. */
  last: number;
  /** Fired on, and not made up. */
  sore: boolean;
  /** Seconds of play when its ships come for her home, and how often they have. */
  due: number | null;
  came: number;
  /** Deals done with it, its thanks, and the ship it owes her. */
  deals: number;
  thanks: 'none' | 'owed' | 'said';
  aid: 'none' | 'owed' | 'given';
}
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
function readMemory(v: unknown): TownMemory | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  const sore = o.sore === true;
  return {
    wrongs: sore ? Math.floor(count(o.wrongs)) : 0,
    last: count(o.last),
    sore,
    due: sore && typeof o.due === 'number' && Number.isFinite(o.due) ? o.due : null,
    came: Math.floor(count(o.came)),
    deals: Math.floor(count(o.deals)),
    thanks: o.thanks === 'owed' || o.thanks === 'said' ? o.thanks : 'none',
    aid: o.aid === 'owed' || o.aid === 'given' ? o.aid : 'none',
  };
}

export interface NeighboursBag {
  towns: Record<string, TownBag>;
  joins: number;
}

const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/** The bag, made whole in the save if it was missing or broken (its good parts kept). */
export function neighboursBag(s: LightsState): NeighboursBag {
  const raw = s.content[NEIGHBOURS_BAG];
  if (raw && typeof raw === 'object' && read.has(raw)) return raw as NeighboursBag;
  const o = rec(raw);
  const towns: Record<string, TownBag> = {};
  for (const [id, v] of Object.entries(rec(o.towns))) {
    const t = rec(v);
    const mem = readMemory(t.mem);
    towns[id] = {
      hailed: t.hailed === true,
      quiet: typeof t.quiet === 'number' && Number.isFinite(t.quiet) ? t.quiet : null,
      ...(mem ? { mem } : {}),
    };
  }
  const bag: NeighboursBag = {
    towns,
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
  return (b.towns[id] ??= { hailed: s.towns[id]?.met === true, quiet: null });
}
