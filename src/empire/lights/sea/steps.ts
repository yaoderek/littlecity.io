// The first boat's steps (Sea order 15): a pier, the mend at it, the lamp oil, casting off. Owner: Sea. Pure: the
// look's producers, the water and the blocks in; no clock, no chance, no stage.
//
//   a pier     the town's Pier (R-D02, the almanac's Pier entry: a straight run of three or more docks out from
//              the shore, the rules' `pier` producer): hers, on clear land, of her home town (the landing's), with
//              water at its head deep enough for her to lie afloat: her hull (the voyage's), lying alongside its
//              head with a hand's width of water between (`liesAt`, Sea 16b; never off its end), is all over water
//              and touches no block. Its head is Home's `pierHead` (home/gold.ts). The rules judge it only when told where the sea is (`setWater`, as the shell
//              does at boot): a rules-only Empire (the tests, the pacing sim before chapter 5) has no pier to judge
//              and the mend is not refused for one.
//   the steps  in order, each done or not, with its gold and what stops it now; none before chapter 2 (the
//              wreck is not hers yet) and none once she has cast off (the lighthouse to chase is another's to say).
//              A boat mended in a save from before this order has her pier step done whether or not one stands.

import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import { HULL as FIRST_HULL, headingOf } from '@/empire/voyage/sailing';
import { pierHead, type Found } from '../home/gold';
import { onPier, type Pier } from './berths';

export type BoatStepName = 'pier' | 'mend' | 'oil' | 'cast-off';
/** What stops a step now: she is not mended (her pier, casting off), no pier stands (casting off), no lamp oil aboard (an old save's), gold short by `short`. */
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

/**
 * The first boat's steps, in order; empty before chapter 2 (Slice 04b) and once she has cast off. (Slice 04) The mend first,
 * where she lies on the sand (the lamp oil comes aboard with it: the oil is no step of its own); then her pier,
 * which she comes round to by herself; then casting off. An old save with the oil bought and the mend not is read
 * the same.
 */
export function boatSteps(f: BoatFacts): BoatStep[] {
  // (Slice 04b) From chapter 2: the mend is her first mission, asked before the stall.
  if (f.chapter < 2 || (f.sailed && f.repaired)) return [];
  const gold = (price: number): { stop: BoatStepStop | null; short: number } => (f.gold >= price ? { stop: null, short: 0 } : { stop: 'gold', short: price - f.gold });
  const mendStop = f.repaired ? { stop: null, short: 0 } : gold(f.mendGold);
  const pierStop = f.pier ? { stop: null, short: 0 } : !f.repaired ? { stop: 'unmended' as const, short: 0 } : { stop: null, short: 0 };
  const offStop = !f.repaired ? { stop: 'unmended' as const, short: 0 } : !f.pier ? { stop: 'no-pier' as const, short: 0 } : { stop: null, short: 0 };
  return [
    { step: 'mend', done: f.repaired, gold: f.mendGold, ...mendStop },
    { step: 'pier', done: f.pier && f.repaired, gold: 0, ...pierStop },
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

/** (Sea 16b) A hand's width of water between her side and the pier's (columns), as she lies at any dock. */
export const HAND = 0.15;
/** How far her bow may stand past the pier's end, the least first, so that her stern lies off the shallows. */
const OVER = [0, 0.25, 0.5, 0.75, 1];

/** Where she lies at a pier: her middle, her bow's way (dx, dz: out to sea along it), the side (1: left looking out). */
export interface PierLie {
  x: number;
  z: number;
  dx: number;
  dz: number;
  side: 1 | -1;
}

/**
 * (Sea 16b) Where the first boat may lie at this pier: alongside its head, her side to its side with a hand's width
 * of water between, her bow out to sea and level with its end (or a little past, over the shallows); either side,
 * the side `first` before the other. Never off its end: three Docks are enough.
 */
export function liesAt(p: Pier, first: 1 | -1 = 1): PierLie[] {
  const out: PierLie[] = [];
  const [length, beam] = FIRST_HULL;
  for (const side of [first, first === 1 ? -1 : 1] as const)
    for (const over of OVER) out.push({ ...onPier(p, p.n - length / 2 + over, side * (p.w / 2 + HAND + beam / 2)), dx: p.dx, dz: p.dz, side });
  return out;
}

/** Her hull lying here (along dx, dz) is all over water and touches no block at the water's level. */
export function afloat(at: { x: number; z: number; dx: number; dz: number }, water: (x: number, z: number) => boolean, block: (c: CellKey) => boolean): boolean {
  const [length, beam] = FIRST_HULL;
  for (let u = -length / 2; u <= length / 2 + 1e-9; u += 0.25)
    for (const v of [-beam / 2, 0, beam / 2]) {
      const x = Math.floor(at.x + at.dx * u - at.dz * v), z = Math.floor(at.z + at.dz * u + at.dx * v);
      if (!water(x, z) || block(key(x, 0, z))) return false;
    }
  return true;
}

/** Open water beside the pier's head on a side: the columns clear of land and blocks out to four past where she lies. */
function openSide(p: Pier, side: 1 | -1, water: (x: number, z: number) => boolean, block: (c: CellKey) => boolean): number {
  let n = 0;
  for (let u = p.n - 2.5; u <= p.n + 0.01; u += 0.5)
    for (let a = 1; a <= 6; a++) {
      const q = onPier(p, u, side * (p.w / 2 + a - 0.5));
      const x = Math.floor(q.x), z = Math.floor(q.z);
      if (water(x, z) && !block(key(x, 0, z))) n++;
    }
  return n;
}

/** The first boat at her home pier: the pier and where she lies alongside it, on the side with the more open water. */
export interface HomeBerth {
  pier: Pier;
  lie: PierLie;
  /** Her heading as the voyage turns it (degrees; bow along −Z at 0, as src/empire/voyage/sailing.ts `headingOf`). */
  heading: number;
}

/** Her home pier and where she lies at it: the first `pier` producer of the home town (town 0) she lies afloat alongside; null if none. */
export function homeBerth(found: readonly Found[], townOf: ReadonlyMap<string, number>, water: (x: number, z: number) => boolean, block: (c: CellKey) => boolean): HomeBerth | null {
  for (const p of found) {
    if (p.kind !== 'pier' || (townOf.get(p.key) ?? 0) !== 0) continue;
    // (Sea 16b) Its head is Home's to say (home/gold.ts `pierHead`: the end that leads away from the land), read
    // afresh here from its cells and the water, so a producer saved with its head at the other end counts too.
    const frame = pierFrame(p.cells, pierHead(p.cells, (x, z) => !water(x, z)));
    if (!frame || water(Math.floor(frame.x - frame.dx * 0.5), Math.floor(frame.z - frame.dz * 0.5))) continue;
    const first: 1 | -1 = openSide(frame, -1, water, block) > openSide(frame, 1, water, block) ? -1 : 1;
    const lie = liesAt(frame, first).find((l) => afloat(l, water, block));
    if (lie) return { pier: frame, lie, heading: headingOf(lie.dx, lie.dz) };
  }
  return null;
}

/** Her home pier: the first `pier` producer of the home town (town 0) at which she lies afloat; null if none. */
export function homePier(found: readonly Found[], townOf: ReadonlyMap<string, number>, water: (x: number, z: number) => boolean, block: (c: CellKey) => boolean): Pier | null {
  return homeBerth(found, townOf, water, block)?.pier ?? null;
}
