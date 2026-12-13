// Hands wanted: staffing in the order built (Home 06e; was by walk, Round A proposal 3). Owner: Rules. Pure.
//
// One worker per three people; each worker lives in a house (the town's people fill its homes in the order the
// homes were built, and every third person works). The pieces are staffed in the order they were built, hives
// last (a hive is staffed only when every other piece is): each in turn takes the free worker with the shortest
// walk from their door, never past WORK_REACH steps (a piece nobody can walk to stays shut, and a house built
// beside it opens it). So a piece that has a worker keeps it when a newer piece goes up: the newest waits.
//
// The walks are found once a look (`see`): which producers each node of the town's walking graph is a place of,
// and each home's door node. Staffing (each boat, each look) walks out from each piece in turn, at most
// WORK_REACH steps. Without a walking graph (between an edit and its dressing), steps along the grid stand in.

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

/** A worker: the home they live in (its place in the build order) and its door. */
interface Worker {
  home: Home;
  /** Their place among the workers (the older home's first). */
  n: number;
}

/** (Home 06e) The order pieces are staffed in: the order built, hives last. */
export function staffOrder(found: readonly Found[]): Found[] {
  return found
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.kind === 'hives' ? 1 : 0) - (b.p.kind === 'hives' ? 1 : 0) || a.p.age - b.p.age || a.i - b.i)
    .map((x) => x.p);
}

/** The free worker nearest `p` by walk (the older home's on a tie), within WORK_REACH; null if none. */
function nearestFree(p: Found, free: readonly Worker[], offNav: readonly Worker[], used: Uint8Array, w: Walks, byNode: ReadonlyMap<number, Worker[]>): Worker | null {
  const nav = w.nav;
  const starts = nav ? placesOf(p, nav) : [];
  if (!nav || starts.length === 0) return nearestOnGrid(p, free, used);
  const onFoot = walkOut(nav, starts, used, byNode);
  // A worker whose door is not on the walking graph counts steps along the grid, as before.
  return onFoot ?? (offNav.length > 0 ? nearestOnGrid(p, offNav, used) : null);
}

/** The free worker nearest `p` along the grid (the older home's on a tie), within WORK_REACH. */
function nearestOnGrid(p: Found, free: readonly Worker[], used: Uint8Array): Worker | null {
  let best: Worker | null = null;
  let bd = Infinity;
  for (const k of free) {
    if (used[k.n]) continue;
    let d = Infinity;
    for (const c of p.cells.length > 0 ? p.cells : [p.at]) d = Math.min(d, Math.abs(keyX(c) - keyX(k.home.door)) + Math.abs(keyZ(c) - keyZ(k.home.door)));
    if (d > WORK_REACH) continue;
    if (d < bd) {
      best = k;
      bd = d;
    }
  }
  return best;
}

/** One walk out from a piece's places: the free worker whose door is nearest (the older home's on a tie). */
function walkOut(nav: NavGraph, starts: readonly number[], used: Uint8Array, byNode: ReadonlyMap<number, Worker[]>): Worker | null {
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
    if (d > bestDepth) break; // the nearest ring is done: the older home's worker in it has been chosen
    for (const k of byNode.get(node) ?? NONE_HERE) {
      if (used[k.n]) continue;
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
 * Who works where: `people` fill the homes in order and every PEOPLE_PER_WORKER-th is a worker (the first
 * person works at once); the first `taken` workers are the town's taught trades (they work their own trade).
 * Then each piece in the order built, hives last (`staffOrder`), takes the free worker nearest it by walk (the
 * older home's on a tie), never past WORK_REACH. Answers producer key → the worker's door.
 */
export function staff(found: readonly Found[], homes: readonly Home[], walks: Walks, people: number, taken = 0): Map<string, CellKey> {
  const out = new Map<string, CellKey>();
  const free: Worker[] = [];
  let person = 0;
  let k = 0;
  for (const h of homes)
    for (let i = 0; i < h.cap && person < people; i++, person++) {
      if (person % PEOPLE_PER_WORKER !== 0 || k++ < taken) continue;
      free.push({ home: h, n: free.length });
    }
  if (free.length === 0) return out;
  const byNode = new Map<number, Worker[]>();
  const offNav: Worker[] = [];
  for (const wk of free) {
    const node = walks.door.get(wk.home.id);
    if (node === undefined) {
      offNav.push(wk);
      continue;
    }
    let l = byNode.get(node);
    if (!l) byNode.set(node, (l = []));
    l.push(wk);
  }
  const used = new Uint8Array(free.length);
  let left = free.length;
  for (const p of staffOrder(found)) {
    if (left === 0) break;
    const wk = nearestFree(p, free, offNav, used, walks, byNode);
    if (!wk) continue;
    used[wk.n] = 1;
    left--;
    out.set(p.key, wk.home.door);
  }
  return out;
}
