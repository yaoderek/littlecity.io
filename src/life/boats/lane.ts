// The sea lane as the boats read it (src/rules/life/sea-lanes.fact.ts), kept across town plans that
// leave it the same. Lights (fix 11): the lane depends only on the land and on the columns with a block
// in them over water; a house on land leaves both alone, and on Empire's one world working the lane out
// again cost 12 ms in the frame after every house. Pure but for its one-entry memory.

import { SIZE_X, type CellKey } from '@/core/grid';
import { hyp } from '@/core/hyp';
import { BOATS } from '@/style/boats';
import type { Facts } from '@/resolve/facts/api';
import { columnsOfPart, eachColumn, partsOfMap } from '@/resolve/layers';
import { laneSteps, seaLane, type SeaLane } from '@/rules/life/sea-lanes.fact';
import { moreToRead } from '../seen';

let last: { terrain: object; water: readonly number[]; lane: SeaLane; at: number } | null = null;

/**
 * (2026-12-15) On a big world (Empire's 1024 chart) the lane is worked out over the whole chart, about 170 ms;
 * as districts stream in round a ship or a flying eye their piers change the blocks over water almost every
 * frame. There the last lane on the same land stands this long (ms) before it is worked out again.
 */
export const BIG_LANE_STALE_MS = 10_000;
const BIG = 512;

/**
 * (Platform 33) A district's columns over water that hold a block, on this land: a district never changes, so it is asked
 * once. (Every ten seconds all of them were gone through again, and those that had come in meanwhile read whole, in one
 * frame: 4 to 7 ms of it.)
 */
const overWater = new WeakMap<object, { terrain: object; columns: readonly number[] }>();
const known = (part: object, f: Facts): readonly number[] | undefined => {
  const had = overWater.get(part);
  return had?.terrain === f.terrain ? had.columns : undefined;
};
function overWaterOf(part: ReadonlyMap<CellKey, unknown>, f: Facts): readonly number[] {
  const had = known(part, f);
  if (had) return had;
  const h = f.terrain.height, columns: number[] = [];
  for (const i of columnsOfPart(part)) if (!(h[i]! > 0)) columns.push(i);
  overWater.set(part, { terrain: f.terrain, columns });
  return columns;
}

/** The columns over water that hold a block, ascending (none in most towns). */
function waterBlocks(f: Facts): readonly number[] {
  const h = f.terrain.height, parts = partsOfMap(f.kinds), out: number[] = [];
  // (A town that is no joined world: one map, another after every edit.)
  if (parts.length === 1 && parts[0] === f.kinds) {
    eachColumn(f.kinds, (i) => {
      if (!(h[i]! > 0)) out.push(i);
    });
  } else for (const part of parts) for (const i of overWaterOf(part, f)) out.push(i);
  return out.sort((a, b) => a - b);
}
/**
 * (Platform 33) A big world's lane stands while nothing new stands on it or beside it: a pier come in an ocean away had
 * it worked out afresh, 11 ms, every ten seconds of a voyage. (What was taken away leaves it as clear as it was.)
 */
function standsClear(lane: SeaLane, was: readonly number[], now: readonly number[]): boolean {
  if (lane.kind === 'none') return false;
  let k = 0;
  for (const i of now) {
    while (k < was.length && was[k]! < i) k++;
    if (was[k] === i) continue;
    const x = (i % SIZE_X) + 0.5, z = Math.floor(i / SIZE_X) + 0.5, p = lane.at(lane.nearest(x, z));
    if (hyp(p.x - x, p.z - z) < BOATS.laneClear + 1) return false;
  }
  return true;
}
const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * The town's sea lane: the last one again when neither the land nor the blocks over water changed. `fresh`: asked by a
 * boat that knows none yet (Platform 33: on a big world she takes the one the others sail, and reads on with them).
 */
export function laneOf(f: Facts, fresh = false): SeaLane {
  const now = performance.now();
  if (fresh && last && SIZE_X >= BIG && last.terrain === f.terrain) return last.lane;
  if (last && SIZE_X >= BIG && last.terrain === f.terrain && now - last.at < BIG_LANE_STALE_MS) return last.lane;
  const water = waterBlocks(f);
  if (last && last.terrain === f.terrain && (same(last.water, water) || (SIZE_X >= BIG && standsClear(last.lane, last.water, water)))) {
    last = { ...last, water, at: now };
    return last.lane;
  }
  const lane = seaLane(f);
  last = { terrain: f.terrain, water, lane, at: now };
  return lane;
}

/** A big world's lane being worked out for what stands on the water now. */
let coming: { terrain: object; water: readonly number[]; steps: Generator<void, SeaLane> } | null = null;

/**
 * (Platform 33) `laneOf` would answer at once. On a big world a lane that must be made again is made here, a little a
 * frame (./seen.ts, the turn it is asked in), and false said until it is there: the boats sail the one they know, and
 * read the town once it is. (Platform 38) So is the first: 27 ms in the frame the first boats came, some seconds into a
 * game. `fresh`: asked by a boat that knows none, who takes the others' as it is and waits only when there is none.
 */
export function laneReady(f: Facts, fresh = false): boolean {
  if (SIZE_X < BIG) return true;
  const had = last?.terrain === f.terrain ? last : null;
  if (fresh && had) return true;
  if (coming?.terrain !== f.terrain) {
    coming = null;
    const now = performance.now();
    if (had && now - had.at < BIG_LANE_STALE_MS) return true;
    // The districts that came in since, a few a frame (one at the least: however slow the machine, it gets there).
    const parts = partsOfMap(f.kinds), fresh = parts.length > 1 ? parts.filter((part) => !known(part, f)) : [];
    for (let k = 0; k < fresh.length; k++) {
      if (k > 0 && !moreToRead()) return false;
      overWaterOf(fresh[k]!, f);
    }
    const water = waterBlocks(f);
    if (had && (same(had.water, water) || standsClear(had.lane, had.water, water))) {
      last = { ...had, water, at: now };
      return true;
    }
    coming = { terrain: f.terrain, water, steps: laneSteps(f.terrain, f.kinds) };
  }
  do {
    const r = coming.steps.next();
    if (!r.done) continue;
    last = { terrain: coming.terrain, water: coming.water, lane: r.value, at: performance.now() };
    coming = null;
    return true;
  } while (moreToRead());
  return false;
}
