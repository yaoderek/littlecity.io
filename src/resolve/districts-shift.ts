// A world's districts when a column or two is newly built on, or no more (Platform 33). Owner: Logic (Perf).
//
// Which columns belong to which district (./districts.ts partition) is worked out over the whole chart, a million
// columns, and then every piece of the world is given out again: tens of milliseconds, for a house set on the water,
// and as many for each square of water the pointer crossed. One column more or less changes only whose the water within
// REACH steps of it is, as long as it joins no two districts, parts none and does not change their order. That is looked
// at here, round the column alone, with the same walk out from the shores in the same order: the same districts to the
// column. Null: it does join, part or renumber; the chart is divided as before. (For the pointer's preview, `apart`: a
// column with no shore near is a district of its own, put after the others: nobody goes by its number.)

import { SIZE_X, SIZE_Z } from '@/core/grid';
import type { DistrictSpec } from './districts';

const NONE = new Int32Array(0);

export interface Shift {
  /** The districts, the changed ones new objects. */
  list: DistrictSpec[];
  /** Columns whose district is another now. */
  owner: Map<number, number>;
}

/**
 * `list` and `owner` with the columns `cols` turned from solid to not, or the other way (`solidAt` says how they are
 * now; every other column is as it was). `join`, `reach`: the districts' own (DISTRICT_JOIN, DISTRICT_REACH).
 */
export function shiftDistricts(list: readonly DistrictSpec[], owner: Int32Array, cols: readonly number[], solidAt: (col: number) => boolean, join: number, reach: number, apart = false): Shift | null {
  let count = list.length;
  const now = new Map<number, number>();
  const ownerAt = (c: number): number => now.get(c) ?? owner[c]!;
  // The columns are turned one after another: those still to come are as they were.
  const waits = new Set(cols);
  const solid = (c: number): boolean => solidAt(c) !== waits.has(c);
  for (const c of cols) {
    waits.delete(c);
    const x = c % SIZE_X, z = (c / SIZE_X) | 0, added = solidAt(c);
    // The solid columns within `join` of it: all of one district, and joined to each other without it.
    const near: number[] = [];
    for (let zz = Math.max(0, z - join); zz <= Math.min(SIZE_Z - 1, z + join); zz++)
      for (let xx = Math.max(0, x - join); xx <= Math.min(SIZE_X - 1, x + join); xx++) {
        const i = xx + zz * SIZE_X;
        if (i !== c && solid(i)) near.push(i);
      }
    if (near.length === 0 && !(apart && added)) return null;
    const p = near.length === 0 ? count++ : ownerAt(near[0]!);
    if (near.some((i) => ownerAt(i) !== p)) return null;
    if (!added && !joined(near, join)) return null;
    // Its district's first column is still the one it is numbered by. (Its own columns are in order, water and all.)
    const own = list[p]?.own ?? NONE;
    let first = p < list.length ? -1 : c;
    for (let k = 0; k < own.length && own[k]! <= c; k++)
      if (own[k] !== c && solid(own[k]!)) {
        first = own[k]!;
        break;
      }
    if (first < 0) return null;
    // Whose the water round it is, worked out as the whole chart's is: outward from the shores, in the shores' order.
    const r = 2 * reach + 1;
    const x0 = Math.max(0, x - r), z0 = Math.max(0, z - r), w = Math.min(SIZE_X - 1, x + r) - x0 + 1, h = Math.min(SIZE_Z - 1, z + r) - z0 + 1;
    const mine = new Int32Array(w * h).fill(-1), dist = new Uint8Array(w * h), queue = new Int32Array(w * h);
    let head = 0, tail = 0;
    for (let k = 0; k < w * h; k++) {
      const i = x0 + (k % w) + (z0 + ((k / w) | 0)) * SIZE_X;
      if (!solid(i)) continue;
      mine[k] = i === c ? p : ownerAt(i);
      queue[tail++] = k;
    }
    while (head < tail) {
      const k = queue[head++]!;
      if (dist[k]! >= reach) continue;
      const kx = k % w, kz = (k / w) | 0;
      for (let s = 0; s < 4; s++) {
        const m = s === 0 ? (kx > 0 ? k - 1 : -1) : s === 1 ? (kx < w - 1 ? k + 1 : -1) : s === 2 ? (kz > 0 ? k - w : -1) : kz < h - 1 ? k + w : -1;
        if (m < 0 || mine[m] !== -1) continue;
        mine[m] = mine[k]!;
        dist[m] = dist[k]! + 1;
        queue[tail++] = m;
      }
    }
    for (let dz = -reach; dz <= reach; dz++)
      for (let dx = -(reach - Math.abs(dz)); dx <= reach - Math.abs(dz); dx++) {
        const xx = x + dx, zz = z + dz;
        if (xx < 0 || zz < 0 || xx >= SIZE_X || zz >= SIZE_Z) continue;
        const i = xx + zz * SIZE_X, to = mine[xx - x0 + (zz - z0) * w]!;
        if (to === ownerAt(i)) continue;
        if (to === owner[i]) now.delete(i);
        else now.set(i, to);
      }
  }
  const out = list.slice();
  const come = new Map<number, number[]>(), gone = new Map<number, Set<number>>();
  now.forEach((to, i) => {
    if (to >= 0) come.set(to, [...(come.get(to) ?? []), i]);
    const was = owner[i]!;
    if (was >= 0) gone.set(was, (gone.get(was) ?? new Set()).add(i));
  });
  for (const p of new Set([...come.keys(), ...gone.keys()])) out[p] = specOf(list[p]?.own ?? NONE, come.get(p) ?? [], gone.get(p));
  return { list: out, owner: now };
}

/** These solid columns are one district among themselves, each within `join` of the next. */
function joined(cols: readonly number[], join: number): boolean {
  const left = new Set(cols), next = [cols[0]!];
  left.delete(cols[0]!);
  while (next.length) {
    const c = next.pop()!, x = c % SIZE_X, z = (c / SIZE_X) | 0;
    for (const i of left)
      if (Math.abs((i % SIZE_X) - x) <= join && Math.abs(((i / SIZE_X) | 0) - z) <= join) {
        left.delete(i);
        next.push(i);
      }
  }
  return left.size === 0;
}

function specOf(own: Int32Array, come: number[], gone?: ReadonlySet<number>): DistrictSpec {
  come.sort((a, b) => a - b);
  const cols = new Int32Array(own.length + come.length - (gone?.size ?? 0));
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  let n = 0, k = 0;
  const put = (i: number): void => {
    cols[n++] = i;
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    if (x < box[0]) box[0] = x;
    if (z < box[1]) box[1] = z;
    if (x + 1 > box[2]) box[2] = x + 1;
    if (z + 1 > box[3]) box[3] = z + 1;
  };
  for (const i of own) {
    while (k < come.length && come[k]! < i) put(come[k++]!);
    if (!gone?.has(i)) put(i);
  }
  while (k < come.length) put(come[k++]!);
  return { box, own: cols };
}
