// Show them once (discovery round A, proposal 11), the pure part: where each taught settler goes. Owner: Work.
//
//   woodcutter  the nearest standing tree to her home (not a stump), within ROUND_REACH; she sets off in
//               time to be chopping when the rules' next felling comes (every ROUND seconds)
//   rock fisher fishes from the landing's rocks and carries the catch to the stall the rules' link feeds
//               (the `fisher` producer's link), else the nearest stall within 40 steps
//   gatherer    the nearest ripe bubble within GATHER_REACH columns of her home: she goes as it ripens and
//               stands by it; the rules gather it themselves once it is plump (`gather(key, 'auto')`)

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { ShapePlan } from '@/resolve/plan';
import type { ChainLink } from '@/empire/lights-api';
import type { Producer, Ripe } from '../empire';

/** Seconds of play between two of the woodcutter's trees (the rules': +1 block per 120 s). */
export const ROUND = 120;
/** Seconds she chops before the tree comes down (she is there a little early). */
export const CHOP = 6;
/** Columns from her home she looks for a tree. */
export const ROUND_REACH = 24;
/** The gatherer's reach from her home (the rules': 12 columns). */
export const GATHER_REACH = 12;
/** The rock fisher's catch goes no further than this (the rules': 40 steps). */
export const FISHER_REACH = 40;
/** Seconds the rock fisher fishes before carrying the catch up. */
export const FISHING = 40;

const dist = (a: CellKey, b: CellKey): number => Math.hypot(keyX(a) - keyX(b), keyZ(a) - keyZ(b));

/** The woodcutter's tree: the nearest standing tree to her home, not felled, within reach; null if none. */
export function nearestTree(shape: ShapePlan, home: CellKey, stumps: readonly CellKey[], reach = ROUND_REACH): CellKey | null {
  const down = new Set(stumps);
  let best: CellKey | null = null, bd = Infinity;
  for (const s of shape.structures.values()) {
    if (s.kind !== 'tree' || s.cells.length === 0) continue;
    const c = s.cells[0]!;
    if (down.has(c)) continue;
    const d = dist(c, home);
    if (d <= reach && (d < bd || (d === bd && best !== null && c < best))) {
      bd = d;
      best = c;
    }
  }
  return best;
}

/** When to set off after the last tree: in time to walk there and chop a little before the next comes down. */
export function setOffAfter(walkSeconds: number): number {
  return Math.max(0, ROUND - walkSeconds - CHOP);
}

/** Where the rock fisher sells: the stall her link feeds, else the nearest stall within reach of the rocks. */
export function fisherStall(producers: readonly Producer[], links: readonly ChainLink[], rock: CellKey): CellKey | null {
  const fisher = producers.find((p) => p.kind === 'fisher');
  const link = fisher ? links.find((l) => l.from === fisher.key) : undefined;
  if (link) return link.toAt;
  let best: CellKey | null = null, bd = Infinity;
  for (const p of producers) {
    if (p.kind !== 'stall') continue;
    const d = Math.abs(keyX(p.at) - keyX(rock)) + Math.abs(keyZ(p.at) - keyZ(rock));
    if (d <= FISHER_REACH && d < bd) {
      bd = d;
      best = p.at;
    }
  }
  return best;
}

/** The gatherer's next bubble: the nearest one at least `least` in size within her reach. */
export function bubbleNear(ripe: readonly Ripe[], home: CellKey, least = 0): Ripe | null {
  let best: Ripe | null = null, bd = Infinity;
  for (const r of ripe) {
    if ((r.size ?? 0) < least) continue;
    const d = dist(r.at, home);
    if (d <= GATHER_REACH && d < bd) {
      bd = d;
      best = r;
    }
  }
  return best;
}
