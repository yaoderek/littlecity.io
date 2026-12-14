// The first boat's steps (Sea order 15): a pier, the mend at it, the lamp oil, casting off. Owner: Sea. Pure: the
// look's producers, the water and the blocks in; no clock, no chance, no stage.
//
//   a pier     the town's Pier (R-D02, the almanac's Pier entry: a straight run of three or more docks out from
//              the shore, the rules' `pier` producer): hers, on clear land, of her home town (the landing's), with
//              water at its end deep enough for her to lie afloat: her hull, lying where ./berths.ts lays the first
//              boat at that pier (alongside its end on either side, else at anchor off its end), is all over water
//              and touches no block. The rules judge it only when told where the sea is (`setWater`, as the shell
//              does at boot): a rules-only Empire (the tests, the pacing sim before chapter 5) has no pier to judge
//              and the mend is not refused for one.
//   the steps  in order, each done or not, with its gold and what stops it now; none before chapter 3 (the
//              wreck is not hers yet) and none once she has cast off (the lighthouse to chase is another's to say).
//              A boat mended in a save from before this order has her pier step done whether or not one stands.

import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { Found } from '../home/gold';
import { alongside, ANCHOR_OFF, BERTH_LENGTH, GAP, HULL, onPier, type Pier } from './berths';

export type BoatStepName = 'pier' | 'mend' | 'oil' | 'cast-off';
/** What stops a step now: no pier stands (the mend), she is not mended (the oil, casting off), no lamp oil aboard (casting off), gold short by `short`. */
export type BoatStepStop = 'no-pier' | 'unmended' | 'no-oil' | 'gold';

export interface BoatStep {
  step: BoatStepName;
  done: boolean;
  /** Its price in gold (0 for the pier, which is built of blocks, and for casting off). */
  gold: number;
  /** What stops it now (null: nothing, or done). */
  stop: BoatStepStop | null;
  /** With stop 'gold': how much gold is short. Else 0. */
  short: number;
}

/** What the steps are read from. */
export interface BoatFacts {
  chapter: number;
  gold: number;
  repaired: boolean;
  pier: boolean;
  oil: boolean;
  sailed: boolean;
  mendGold: number;
  oilGold: number;
}

/** The first boat's steps, in order; empty before chapter 3 and once she has cast off. */
export function boatSteps(f: BoatFacts): BoatStep[] {
  if (f.chapter < 3 || (f.sailed && f.repaired && f.oil)) return [];
  const pierDone = f.repaired || f.pier;
  const gold = (price: number): { stop: BoatStepStop | null; short: number } => (f.gold >= price ? { stop: null, short: 0 } : { stop: 'gold', short: price - f.gold });
  const mendStop = f.repaired ? { stop: null, short: 0 } : !pierDone ? { stop: 'no-pier' as const, short: 0 } : gold(f.mendGold);
  const oilStop = f.oil ? { stop: null, short: 0 } : !f.repaired ? { stop: 'unmended' as const, short: 0 } : gold(f.oilGold);
  const offStop = !f.repaired ? { stop: 'unmended' as const, short: 0 } : !f.oil ? { stop: 'no-oil' as const, short: 0 } : { stop: null, short: 0 };
  return [
    { step: 'pier', done: pierDone, gold: 0, stop: null, short: 0 },
    { step: 'mend', done: f.repaired, gold: f.mendGold, ...mendStop },
    { step: 'oil', done: f.oil, gold: f.oilGold, ...oilStop },
    { step: 'cast-off', done: f.sailed, gold: 0, ...offStop },
  ].map((s) => (s.done ? { ...s, stop: null, short: 0 } : s)) as BoatStep[];
}

/** A Pier's frame (./berths.ts) from the producer's dock cells and its head (the deck over its seaward cell). */
export function pierFrame(cells: readonly CellKey[], head: CellKey): Pier | null {
  if (cells.length < 2) return null;
  const xs = cells.map(keyX), zs = cells.map(keyZ);
  const alongX = new Set(zs).size === 1;
  if (!alongX && new Set(xs).size !== 1) return null; // not a straight line
  const along = alongX ? xs : zs;
  const lo = Math.min(...along), hi = Math.max(...along);
  const h = alongX ? keyX(head) : keyZ(head);
  const step = h === lo ? -1 : 1; // the seaward way: toward the head's end
  const land = step > 0 ? lo : hi;
  const across = (alongX ? zs[0]! : xs[0]!) + 0.5;
  const edge = land + 0.5 - step * 0.5;
  return alongX ? { x: edge, z: across, dx: step, dz: 0, n: hi - lo + 1, w: 1 } : { x: across, z: edge, dx: 0, dz: step, n: hi - lo + 1, w: 1 };
}

/** Where the first boat may lie at this pier: alongside its end on either side (when it is long enough), or at anchor off its end. */
export function liesAt(p: Pier): { x: number; z: number; dx: number; dz: number }[] {
  const out: { x: number; z: number; dx: number; dz: number }[] = [];
  const len = BERTH_LENGTH.first, hull = HULL.first;
  if (p.n - len >= GAP) for (const side of [1, -1]) out.push({ ...onPier(p, p.n - len / 2, side * alongside(p, hull.beam)), dx: p.dx, dz: p.dz });
  out.push({ ...onPier(p, p.n + ANCHOR_OFF + hull.length / 2, 0), dx: p.dx, dz: p.dz });
  return out;
}

/** Her hull lying here (along dx, dz) is all over water and touches no block at the water's level. */
export function afloat(at: { x: number; z: number; dx: number; dz: number }, water: (x: number, z: number) => boolean, block: (c: CellKey) => boolean): boolean {
  const { length, beam } = HULL.first;
  for (let u = -length / 2; u <= length / 2 + 1e-9; u += 0.5)
    for (const v of [-beam / 2, 0, beam / 2]) {
      const x = Math.floor(at.x + at.dx * u - at.dz * v), z = Math.floor(at.z + at.dz * u + at.dx * v);
      if (!water(x, z) || block(key(x, 0, z))) return false;
    }
  return true;
}

/** A straight run's two end cells (lowest and highest along it). */
function endsOf(cells: readonly CellKey[]): CellKey[] {
  if (cells.length < 2) return [];
  const along = new Set(cells.map(keyZ)).size === 1 ? keyX : keyZ;
  let lo = cells[0]!, hi = cells[0]!;
  for (const c of cells) {
    if (along(c) < along(lo)) lo = c;
    if (along(c) > along(hi)) hi = c;
  }
  return [lo, hi];
}

/** Her home pier: the first `pier` producer of the home town (town 0) at which she lies afloat; null if none. */
export function homePier(found: readonly Found[], townOf: ReadonlyMap<string, number>, water: (x: number, z: number) => boolean, block: (c: CellKey) => boolean): Pier | null {
  for (const p of found) {
    if (p.kind !== 'pier' || (townOf.get(p.key) ?? 0) !== 0) continue;
    // (Sea 16) The producer's `at` is its structure's last cell (home/gold.ts `pierHead`), which is the seaward end
    // only when the pier was stored that way round: a pier pointing the other way had its frame face the land and
    // never counted. Both ends are tried: the head is the end away from the land (R-D02: a pier leads away from it).
    for (const head of [p.at, ...endsOf(p.cells)]) {
      const frame = pierFrame(p.cells, head);
      if (!frame || water(Math.floor(frame.x - frame.dx * 0.5), Math.floor(frame.z - frame.dz * 0.5))) continue;
      if (liesAt(frame).some((l) => afloat(l, water, block))) return frame;
    }
  }
  return null;
}
