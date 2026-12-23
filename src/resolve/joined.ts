// Facts asked of a world resolved district by district (./districts.ts). Owner: Logic (Perf owner, Lights).
//
// The district resolver joins the districts' shapes into one plan for the whole world, with facts of its own:
// a fact asked of that plan is worked out again over the whole 256 world, every district at once, on every
// edit (the rules' see() asked for the land's uses: about 10 ms a house). A fact registered here is instead
// the join of each district's own value, asked of the district's own facts inside its scan box, where the
// district's dressing asks it too: a district that did not change keeps its value, and the one that changed
// works it out once for the rules and its dressing alike.
//
// Only for facts that are local to a district's land (districts are JOIN columns apart, and a fact of this
// kind never reaches across open water): the join is then what the whole world would give, in district order.
// Free build's island is never joined (one district, the staged resolver): nothing here touches it.

import type { CellKey } from '@/core/grid';
import type { Fact } from './facts/api';
import type { StructureId } from './plan';

/** (Platform 33) The districts' maps read as one, none of them poured into another (./layers.ts): by cell, or by a structure's id. */
export interface AsOne {
  cells<V>(maps: readonly ReadonlyMap<CellKey, V>[]): ReadonlyMap<CellKey, V>;
  names<V>(maps: readonly ReadonlyMap<StructureId, V>[]): ReadonlyMap<StructureId, V>;
}
type Join<T> = (parts: readonly T[], one: AsOne) => T;
const joins = new Map<Fact<unknown>, Join<unknown>>();

/** Registers how a fact's values of separate districts join into the whole world's. Returns the fact. */
export function joinable<T>(fact: Fact<T>, join: Join<T>): Fact<T> {
  joins.set(fact as Fact<unknown>, join as Join<unknown>);
  return fact;
}

/** The join of a fact, if it has one. */
export function joinOf(fact: Fact<unknown>): Join<unknown> | undefined {
  return joins.get(fact);
}

/** (Platform 33) Every fact that joins, in the order they were registered. */
export const joinables = (): Fact<unknown>[] => [...joins.keys()];
