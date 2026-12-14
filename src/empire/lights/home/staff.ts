// Every place works (Home 12, Derek 2026-12-13: "If I build a mill, I should just start getting money"; was
// Hands wanted, Home 06e). Owner: Rules. Pure.
//
// People are no longer a resource a building waits on: every producer of a town is worked from the moment it
// stands, whatever the people. Its drawn worker (the sawyer, the miller, a stall's keeper) still comes from a
// home: the lived-in home of its town whose door is nearest by walk (the older home's on a tie), else the
// nearest along the grid, else any home of its town, else she is at the place itself (a town with no home yet).
// She is part of the place: she takes nobody from their home (the free people for a hand are not counted down).
//
// The walks are found once a look (`see`): which producers each node of the town's walking graph is a place of,
// and each home's door node. Without a walking graph (between an edit and its dressing), steps along the grid
// stand in.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { NavGraph, Structure } from '@/resolve/plan';
import { householdOf } from '@/rules/life/people.lib';
import { placesOf } from './chains';
import type { Found } from './gold';
import { WORK_REACH } from '../tuning';

/** A home of the town on clear land: its door (where its workers set out), and how many it holds. */
export interface Home {
  id: number;
  door: CellKey;
  cap: number;
}

/** What staffing needs of a look: the walking graph, which producers each node is a place of, each home's door node. */
export interface Walks {
  nav: NavGraph | null;
  at: Map<number, Found[]>;
  door: Map<number, number>;
}

/** No worker's door is this node (one shared list for the walks). */
const NONE_HERE: readonly Worker[] = [];

let seenAt = new Int32Array(0);
let depth = new Int32Array(0);
let queue = new Int32Array(0);
let stamp = 0;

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

/** A home a place's worker may come from, by its place in the build order. */
interface Worker {
  home: Home;
  n: number;
}

/** The home nearest `p` by walk (the older home's on a tie), within WORK_REACH; else along the grid, any distance. */
function nearestHome(p: Found, all: readonly Worker[], w: Walks, byNode: ReadonlyMap<number, Worker[]>): Worker | null {
  const nav = w.nav;
  const starts = nav ? placesOf(p, nav) : [];
  if (!nav || starts.length === 0) return nearestOnGrid(p, all);
  return walkOut(nav, starts, byNode) ?? nearestOnGrid(p, all);
}

/** The home nearest `p` along the grid (the older home's on a tie). */
function nearestOnGrid(p: Found, homes: readonly Worker[]): Worker | null {
  let best: Worker | null = null;
  let bd = Infinity;
  for (const k of homes) {
    let d = Infinity;
    for (const c of p.cells.length > 0 ? p.cells : [p.at]) d = Math.min(d, Math.abs(keyX(c) - keyX(k.home.door)) + Math.abs(keyZ(c) - keyZ(k.home.door)));
    if (d < bd) {
      best = k;
      bd = d;
    }
  }
  return best;
}

/** One walk out from a place's nodes: the home whose door is nearest (the older home's on a tie), within WORK_REACH. */
function walkOut(nav: NavGraph, starts: readonly number[], byNode: ReadonlyMap<number, Worker[]>): Worker | null {
  const n = nav.nodes.length;
  if (seenAt.length < n) {
    seenAt = new Int32Array(n);
    depth = new Int32Array(n);
    queue = new Int32Array(n);
    stamp = 0;
  }
  stamp++;
  let head = 0;
  let tail = 0;
  for (const s of starts) {
    if (seenAt[s] === stamp) continue;
    seenAt[s] = stamp;
    depth[s] = 0;
    queue[tail++] = s;
  }
  let best: Worker | null = null;
  let bestDepth = Infinity;
  while (head < tail) {
    const node = queue[head++]!;
    const d = depth[node]!;
    if (d > bestDepth) break; // the nearest ring is done: the older home in it has been chosen
    for (const k of byNode.get(node) ?? NONE_HERE) {
      if (!best || k.n < best.n) best = k;
      bestDepth = d;
    }
    if (d + 1 > WORK_REACH) continue;
    for (let i = nav.linkStart[node]!; i < nav.linkStart[node + 1]!; i++) {
      const l = nav.links[nav.linkOf[i]!]!;
      const o = l.a === node ? l.b : l.a;
      if (seenAt[o] === stamp) continue;
      seenAt[o] = stamp;
      depth[o] = d + 1;
      queue[tail++] = o;
    }
  }
  return best;
}

/**
 * (Home 12) Who works where: every place, always. Answers producer key → the door its drawn worker comes from:
 * the nearest of `lived` (the town's lived-in homes) by walk, else along the grid; with none lived in, the
 * nearest of `homes`; with no home at all, the place's own spot. Never fewer entries than `found`.
 */
export function workDoors(found: readonly Found[], homes: readonly Home[], walks: Walks, lived: ReadonlySet<number> | null = null): Map<string, CellKey> {
  const out = new Map<string, CellKey>();
  const pool = lived ? homes.filter((h) => lived.has(h.id)) : [];
  const from = (pool.length > 0 ? pool : homes).map((home, n) => ({ home, n }));
  const byNode = new Map<number, Worker[]>();
  for (const wk of from) {
    const node = walks.door.get(wk.home.id);
    if (node === undefined) continue;
    let l = byNode.get(node);
    if (!l) byNode.set(node, (l = []));
    l.push(wk);
  }
  for (const p of found) {
    const wk = from.length > 0 ? nearestHome(p, from, walks, byNode) : null;
    out.set(p.key, wk ? wk.home.door : p.at);
  }
  return out;
}
