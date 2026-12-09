// Raids (design 6.6): the schedule, the terms, and the sums: what a sack takes, the raid's limit, the
// repelled prize. Owner: Ledger. Pure. The raid itself (the longship, looters, sacks in the world) is
// the town's (src/life/raid); it asks the empire through EmpireStage.raid.

import { rand, randInt } from '@/core/rand';
import type { Rank, StockId } from './api';
import { RAID } from './tuning';

/** Play seconds of the raid after the `count`-th (seeded, 18–30 minutes later). */
export function nextRaidAt(seed: number, count: number, from: number): number {
  return from + RAID.gapMin + rand(seed, 'raid-gap', count) * (RAID.gapMax - RAID.gapMin);
}

/** When the first raid is due, once the empire reaches the raids' rank at play second `play`. */
export function firstRaidAt(play: number): number {
  return Math.max(RAID.firstAt, play + RAID.afterArrival);
}

/** Hits the longship takes at a rank. */
export function hullAt(rank: Rank): number {
  return RAID.hull[rank]!;
}

/** The most one raid may take from the treasury: a share of the coins held when it was sighted. */
export function raidLimit(coins: number, keep = false): number {
  return Math.floor(Math.max(0, coins) * (keep ? RAID.limitShareKeep : RAID.limitShare));
}

/** A looter's sack from a purse: all of it, if it holds enough to be worth the trip (else 0: he goes elsewhere). */
export function sackFromPurse(amount: number): number {
  const a = Math.floor(Math.max(0, amount));
  return a >= RAID.sackPurseMin ? a : 0;
}

/** A purse is worth a looter's trip. */
export function purseWorthLooting(amount: number): boolean {
  return amount >= RAID.sackPurseMin;
}

/**
 * A looter's sack from the treasury: a share of the coins held when the raid was sighted (at least
 * sackMin, at most sackMax), within what the raid has left of its limit, and never more than is held now.
 */
export function sackFromTreasury(sighted: number, held: number, limitLeft: number): number {
  const want = Math.min(RAID.sackMax, Math.max(RAID.sackMin, Math.floor(Math.max(0, sighted) * RAID.sackShare)));
  return Math.max(0, Math.min(want, Math.floor(limitLeft), Math.floor(held)));
}

/** A repelled raid's prize: coins × the rank's number (Landing as one), and one time in four a piece. */
export function repelledPrize(seed: number, count: number, rank: Rank, known: readonly StockId[]): { coins: number; stock: StockId | null } {
  const coins = RAID.prizePerRank * Math.max(1, rank);
  const piece = rand(seed, 'raid-prize', count) * RAID.prizePieceOneIn < 1 && known.length > 0;
  return { coins, stock: piece ? known[randInt(0, known.length - 1, seed, 'raid-piece', count)]! : null };
}
