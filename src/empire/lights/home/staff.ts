// The homes and the walks of a look (Home 12, Derek 2026-12-13: "If I build a mill, I should just start getting
// money"). Owner: Rules. Pure.
//
// Every producer of a town is worked from the moment it stands, whatever the people; no worker is found for it
// (Platform 26). What is left: the homes with their doors. (Platform 29: nothing walks between buildings now, so
// no walks are found.)

import type { CellKey } from '@/core/grid';
import type { NavGraph, Structure } from '@/resolve/plan';
import { householdOf } from '@/rules/life/people.lib';

/** A home of the town on clear land: its door, and how many it holds. */
export interface Home {
  id: number;
  door: CellKey;
  cap: number;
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
