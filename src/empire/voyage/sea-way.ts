// The shortest way over the water between two places, as "Sail there", the launch, the tow and coming alongside ask
// for it (Platform 33). Owner: Sea. Pure: the voyage's mask of what is solid.
//
//   which way    a shortest one, column to column, a slant step √2 of a straight one, over columns with `clear` columns
//                of water round them: as long as the world maker's `seaPath` (src/world/big/finds.ts) finds where every
//                step costs its length. (That one weighs its steps by the coast, so it stays the world maker's.)
//   how fast     A*: the search leans toward the goal by the least the rest can cost (straight and slant steps over
//                open water), where `seaPath` spread evenly in all directions: at sail over the big chart it looked at
//                half a million columns to find a way of four hundred, 44 to 70 ms and 25 MB in the frame of the click.
//                Among ways as long as each other the farthest on goes first, a slant before a straight: over open water
//                it walks straight there, and the way has one bend and no steps.
//                The room round a column is looked at when the search comes to it, not worked out for the whole sea.
//   no way       a goal in a pocket of its own (a creek too narrow for `clear`) is found out from the goal's side, by
//                filling the pocket, before the whole sea is searched for it.

import { directionOf, type HullBox } from './sailing';

/** A straight step and a slant one, whole numbers √2 apart (8119 / 5741, right to eight places): sums tie exactly. */
const STRAIGHT = 5741, SLANT = 8119;
/** The goal's side is filled this many columns: past it, it is no pocket. */
const POCKET = 1500;
/** The steps, by number less one: slants first. */
const DX = [-1, 1, -1, 1, 0, -1, 1, 0], DZ = [-1, -1, 1, 1, -1, 0, 0, 1];
/** The heap's one number for (whole cost, less the cost so far): 2²⁷ is more than any way costs. */
const DEEP = 2 ** 27;

/** Where a way ends: the column (x, z), or any within `reach` of it, middle to middle. */
export interface SeaGoal {
  x: number;
  z: number;
  reach?: number;
}

/**
 * The columns of a shortest way from the column `from` to `goal`, both ends in it, or null: none. Each column on the
 * way has nothing of `mask` (1 solid, `size` a side) within `clear` − 1 of it and is not `shut`; `from`, and a goal of
 * one column, are let be whatever they are.
 */
export function seaWay(size: number, mask: Uint8Array, clear: number, from: number, goal: SeaGoal, shut?: (c: number) => boolean): number[] | null {
  const gx = Math.floor(goal.x), gz = Math.floor(goal.z), reach = goal.reach ?? 0;
  const one = reach > 0 ? -1 : gx + gz * size;
  const room = clear - 1;
  const open = (c: number, x: number, z: number): boolean => {
    if (c === from || c === one) return true;
    if (clear > 0) {
      const x1 = Math.min(size - 1, x + room), z1 = Math.min(size - 1, z + room);
      for (let zz = Math.max(0, z - room); zz <= z1; zz++) for (let xx = Math.max(0, x - room); xx <= x1; xx++) if (mask[xx + zz * size] !== 0) return false;
    }
    return !shut?.(c);
  };
  const there = (x: number, z: number): boolean => (reach > 0 ? Math.hypot(x - gx, z - gz) <= reach : x === gx && z === gz);

  // The goal's own water: a pocket she is not in has no way to it.
  {
    const seen = new Set<number>();
    const r = Math.floor(reach);
    for (let z = Math.max(0, gz - r); z <= Math.min(size - 1, gz + r); z++) for (let x = Math.max(0, gx - r); x <= Math.min(size - 1, gx + r); x++) if (there(x, z) && open(x + z * size, x, z)) seen.add(x + z * size);
    let met = false;
    // (A Set is walked in the order it is added to, what is added on the way too.)
    for (const c of seen) {
      if (c === from) met = true;
      if (met || seen.size > POCKET) {
        met = true;
        break;
      }
      const x = c % size, z = (c - x) / size;
      for (let k = 0; k < 8; k++) {
        const xx = x + DX[k]!, zz = z + DZ[k]!;
        if (xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
        const m = xx + zz * size;
        if (!seen.has(m) && open(m, xx, zz)) seen.add(m);
      }
    }
    if (!met) return null;
  }

  /** The least the way on from (x, z) can cost. (√2 steps go 1.0824 times as far as the crow at the most.) */
  const slack = Math.ceil(reach * 1.0824 * STRAIGHT);
  const rest = (x: number, z: number): number => {
    const a = Math.abs(x - gx), b = Math.abs(z - gz);
    const s = Math.min(a, b);
    return Math.max(0, s * SLANT + (a + b - 2 * s) * STRAIGHT - slack);
  };
  // (New arrays are all zeros and take no memory where they are not written: the way's own corner of the sea.)
  /** The cost so far plus one (0: not come to), and the step it was come to by, plus one. */
  const cost = new Uint32Array(size * size), by = new Uint8Array(size * size);
  const keys: number[] = [], cols: number[] = [];
  const push = (key: number, c: number): void => {
    let k = keys.length;
    keys.push(key);
    cols.push(c);
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (keys[p]! <= key) break;
      keys[k] = keys[p]!;
      cols[k] = cols[p]!;
      k = p;
    }
    keys[k] = key;
    cols[k] = c;
  };
  const pop = (): void => {
    const key = keys.pop()!, c = cols.pop()!, n = keys.length;
    if (!n) return;
    let k = 0;
    for (;;) {
      let m = 2 * k + 1;
      if (m >= n) break;
      if (m + 1 < n && keys[m + 1]! < keys[m]!) m++;
      if (keys[m]! >= key) break;
      keys[k] = keys[m]!;
      cols[k] = cols[m]!;
      k = m;
    }
    keys[k] = key;
    cols[k] = c;
  };
  cost[from] = 1;
  const fx = from % size;
  push(rest(fx, (from - fx) / size) * DEEP, from);
  while (keys.length) {
    const key = keys[0]!, c = cols[0]!;
    pop();
    const x = c % size, z = (c - x) / size, g = cost[c]! - 1;
    if (key > (g + rest(x, z)) * DEEP - g) continue; // (come to more cheaply since)
    if (there(x, z)) {
      const out = [c];
      for (let m = c; m !== from; ) {
        const k = by[m]! - 1;
        m -= DX[k]! + DZ[k]! * size;
        out.push(m);
      }
      return out.reverse();
    }
    for (let k = 0; k < 8; k++) {
      const xx = x + DX[k]!, zz = z + DZ[k]!;
      if (xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
      const m = xx + zz * size, ng = g + (k < 4 ? SLANT : STRAIGHT), had = cost[m]!;
      if (had !== 0 && had <= ng + 1) continue;
      if (had === 0 && !open(m, xx, zz)) {
        cost[m] = 1; // (nothing is cheaper: never looked at again)
        continue;
      }
      cost[m] = ng + 1;
      by[m] = k + 1;
      push((ng + rest(xx, zz)) * DEEP - ng, m);
    }
  }
  return null;
}

/** The columns under `hulls`, and within `room` of their sides and ends: what a way round them is `shut` to. */
export function underHulls(hulls: readonly HullBox[], room: number, size: number): Set<number> {
  const out = new Set<number>();
  for (const o of hulls) {
    const r = Math.hypot(o.long, o.beam) / 2 + room;
    const [fx, fz] = directionOf(o.heading);
    for (let z = Math.floor(o.z - r); z <= Math.floor(o.z + r); z++)
      for (let x = Math.floor(o.x - r); x <= Math.floor(o.x + r); x++) {
        const dx = x + 0.5 - o.x, dz = z + 0.5 - o.z;
        if (Math.abs(dx * fx + dz * fz) <= o.long / 2 + room && Math.abs(-dx * fz + dz * fx) <= o.beam / 2 + room) out.add(x + z * size);
      }
  }
  return out;
}
