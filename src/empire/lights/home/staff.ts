// The homes and the walks of a look (Home 12, Derek 2026-12-13: "If I build a mill, I should just start getting
// money"). Owner: Rules. Pure.
//
// Every producer of a town is worked from the moment it stands, whatever the people; no worker is found for it
// (Platform 26). What is left: the homes with their doors, and the walks found once a look (`see`): which producers
// each node of the town's walking graph is a place of, and each home's door node (what reaches each home, ./goods.ts,
// and the hand lent to fell a tree, ./lend.ts, walk them). Without a walking graph (between an edit and its
// dressing), steps along the grid stand in.

import type { CellKey } from '@/core/grid';
import type { NavGraph, Structure } from '@/resolve/plan';
import { householdOf } from '@/rules/life/people.lib';
import { placesOf } from './chains';
import type { Found } from './gold';

/** A home of the town on clear land: its door, and how many it holds. */
export interface Home {
  id: number;
  door: CellKey;
  cap: number;
}

/** What a look finds of the walks: the walking graph, which producers each node is a place of, each home's door node. */
export interface Walks {
  nav: NavGraph | null;
  at: Map<number, Found[]>;
  door: Map<number, number>;
}

/** The homes, in the order they were built, with their doors (the main door's node, else the first cell). */
export function homesFor(houses: readonly Structure[], nav: NavGraph | null): Home[] {
  return [...houses]
    .sort((a, b) => a.id - b.id)
    .map((h) => {
      let door: CellKey = h.cells[0]!;
      if (nav) {
        const doors = nav.doorsOf.get(h.id) ?? [];
        const main = doors.map((i) => nav.doors[i]!).find((d) => d.node >= 0 && d.main) ?? doors.map((i) => nav.doors[i]!).find((d) => d.node >= 0);
        if (main) door = nav.nodes[main.node]!.cell;
      }
      return { id: h.id, door, cap: householdOf(h) };
    });
}

/** Read once a look: where each producer can be reached on the walking graph, and where each home's door is. */
export function findWalks(found: readonly Found[], homes: readonly Home[], nav: NavGraph | null): Walks {
  const at = new Map<number, Found[]>();
  const door = new Map<number, number>();
  if (!nav || nav.nodes.length === 0) return { nav: null, at, door };
  for (const p of found)
    for (const node of placesOf(p, nav)) {
      let l = at.get(node);
      if (!l) at.set(node, (l = []));
      l.push(p);
    }
  for (const h of homes) {
    const node = nav.nodeAt.get(h.door);
    if (node !== undefined) door.set(h.id, node);
  }
  return { nav, at, door };
}
