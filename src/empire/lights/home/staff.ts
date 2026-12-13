// Hands wanted (Round A, proposal 3): staffing by walk. Owner: Rules. Pure.
//
// One worker per three people, as before; but each worker lives in a house (the town's people fill its homes
// in the order the homes were built, and every third person works), and takes the unstaffed producer with the
// shortest walk from their own door: the dearest on a tie, never past WORK_REACH steps. "Oldest building
// first" is gone: a producer nobody can walk to is shut, and a house built beside it opens it.
//
// The walks are found once a look (`see`): one walk out from each producer, at most WORK_REACH steps, over the
// town's walking graph; each home's door is read off it. Without a walking graph (between an edit and its
// dressing), steps along the grid stand in. Staffing itself (each boat, each look) is then a small greedy pass.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { NavGraph, Structure } from '@/resolve/plan';
import { householdOf } from '@/rules/life/people.lib';
import { placesOf } from './chains';
import type { Found } from './gold';
import { PEOPLE_PER_WORKER, WORK_REACH } from '../tuning';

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

/** No producer's place is this node (one shared list for the walks). */
const NONE_HERE: readonly Found[] = [];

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

/** The shut producer nearest `home` by walk (the dearest among the nearest), within WORK_REACH; null if none. */
function nearestShut(home: Home, found: readonly Found[], w: Walks, taken: ReadonlySet<string>): Found | null {
  const nav = w.nav;
  const start = w.door.get(home.id);
  if (!nav || start === undefined) {
    // Steps along the grid, while the walking graph is not known.
    let best: Found | null = null;
    let bd = Infinity;
    for (const p of found) {
      if (taken.has(p.key)) continue;
      const d = Math.abs(keyX(p.at) - keyX(home.door)) + Math.abs(keyZ(p.at) - keyZ(home.door));
      if (d > WORK_REACH) continue;
      if (d < bd || (d === bd && best && p.base > best.base)) {
        best = p;
        bd = d;
      }
    }
    return best;
  }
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
  seenAt[start] = stamp;
  depth[start] = 0;
  queue[tail++] = start;
  let best: Found | null = null;
  let bestDepth = Infinity;
  while (head < tail) {
    const node = queue[head++]!;
    const d = depth[node]!;
    if (d > bestDepth) break; // the nearest ring is done: the dearest in it has been chosen
    for (const p of w.at.get(node) ?? NONE_HERE) {
      if (taken.has(p.key)) continue;
      if (!best || p.base > best.base) best = p;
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
 * Who works where: `people` fill the homes in order and every PEOPLE_PER_WORKER-th is a worker (the first
 * person works at once); each, in turn, takes the shut producer nearest their door by walk (the dearest on a
 * tie), never past WORK_REACH. The first `taken` workers are the town's taught trades (they work their own
 * trade). Answers producer key → the worker's door.
 */
export function staff(found: readonly Found[], homes: readonly Home[], walks: Walks, people: number, taken = 0): Map<string, CellKey> {
  const out = new Map<string, CellKey>();
  const keys = new Set<string>();
  let person = 0;
  let k = 0;
  for (const h of homes) {
    for (let i = 0; i < h.cap && person < people; i++, person++) {
      if (person % PEOPLE_PER_WORKER !== 0 || k++ < taken) continue;
      const p = nearestShut(h, found, walks, keys);
      if (!p) continue;
      keys.add(p.key);
      out.set(p.key, h.door);
    }
  }
  return out;
}
