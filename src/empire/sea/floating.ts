// Things on the water (design 8.3), pure. Owner: Voyage.
//
// The open sea is kept calm and clean (Derek, 2026-12-09: "random floating bullshit"): no crates,
// barrels, bottles, sacks, loose rocks, fog banks, gulls over shoals, whales or serpents are made any
// more, so `thingsOf` gives every region an empty sea. What taking one would give (a barrel's coins, a
// crate's pieces, a bottle's island) is kept below for a later, deliberate use (a wreck, a message in a
// bottle); nothing draws them.
//
// A taken one is remembered in `state.taken` (`<region>:<n>`) and never comes back (saves keep theirs).

import { rand, randInt } from '@/core/rand';
import type { Terrain } from '@/core/world';
import type { Chart, Floating, RegionId, SeaPos, StockCount } from '../api';
import { neighbours } from '../chart';

export type ThingKind = Floating['kind'];

export interface SeaThing {
  /** `<region>:<n>`: stable, what `taken` remembers. */
  key: string;
  kind: ThingKind;
  at: SeaPos;
}

/** Things a hull sails over to take. */
export const TAKEN_BY_SAILING: ReadonlySet<ThingKind> = new Set(['crate', 'barrel', 'bottle']);
/** Squares from her middle at which she takes a thing, or a rock slows her. */
export const REACH = 1.8;

/** A region's things on the water: none (the sea is kept clear; see the header). */
export function thingsOf(_chart: Chart, _id: RegionId, _land: Terrain): SeaThing[] {
  return [];
}

/** What a barrel holds: coins, more the further from home. */
export function barrelCoins(chart: Chart, thing: SeaThing): number {
  const id = Number(thing.key.split(':')[0]);
  const ring = chart.regions[id]!.ring;
  return randInt(8, 20, chart.regions[id]!.seed, 'barrel', thing.key) + ring * 4;
}

/** What a crate holds: a few Blocks, and a piece the nearest special island is known for. */
export function crateStock(chart: Chart, thing: SeaThing): StockCount {
  const id = Number(thing.key.split(':')[0]);
  const seed = chart.regions[id]!.seed;
  const out: StockCount = { blocks: randInt(3, 6, seed, 'crate', thing.key) };
  const bounties = [id, ...neighbours(id)].map((n) => chart.regions[n]!.bounty);
  if (bounties.includes('forest')) out.tree = 4;
  else if (bounties.includes('marble')) out.marble = 2;
  else if (bounties.includes('plain')) out.garden = 4;
  else out.path = 6;
  return out;
}

/** Where a bottle's message points: a region not yet inked, within four rings of where it was found, or null. */
export function bottleRegion(chart: Chart, thing: SeaThing, inked: ReadonlySet<RegionId>): RegionId | null {
  const id = Number(thing.key.split(':')[0]);
  const near = neighbours(id, 4).filter((n) => !inked.has(n) && chart.regions[n]!.bounty !== 'skerry');
  if (!near.length) return null;
  return near[Math.floor(rand(chart.regions[id]!.seed, 'bottle', thing.key) * near.length)]!;
}
