// The sea lane as the boats read it (src/rules/life/sea-lanes.fact.ts), kept across town plans that
// leave it the same. Lights (fix 11): the lane depends only on the land and on the columns with a block
// in them over water; a house on land leaves both alone, and on Empire's one world working the lane out
// again cost 12 ms in the frame after every house. Pure but for its one-entry memory.

import { SIZE_X } from '@/core/grid';
import { hyp } from '@/core/hyp';
import { BOATS } from '@/style/boats';
import type { Facts } from '@/resolve/facts/api';
import { eachColumn } from '@/resolve/layers';
import { seaLane, type SeaLane } from '@/rules/life/sea-lanes.fact';

let last: { terrain: object; water: readonly number[]; lane: SeaLane; at: number } | null = null;

/**
 * (2026-12-15) On a big world (Empire's 1024 chart) the lane is worked out over the whole chart, about 170 ms;
 * as districts stream in round a ship or a flying eye their piers change the blocks over water almost every
 * frame. There the last lane on the same land stands this long (ms) before it is worked out again.
 */
export const BIG_LANE_STALE_MS = 10_000;
const BIG = 512;

/** The columns over water that hold a block, ascending (none in most towns). */
function waterBlocks(f: Facts): readonly number[] {
  const h = f.terrain.height;
  const out: number[] = [];
  eachColumn(f.kinds, (i) => {
    if (!(h[i]! > 0)) out.push(i);
  });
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

/** The town's sea lane: the last one again when neither the land nor the blocks over water changed. */
export function laneOf(f: Facts): SeaLane {
  const now = performance.now();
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
