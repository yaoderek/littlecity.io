// Purses (design 6.2): filling with clock time, caps, banking on a change of rate, collecting.
// Owner: Ledger. Pure: `now` is clock ms, passed in.
//
//   amount(now) = min(cap, amount₀ + rate × (now − t₀) / 3 600 000)
//
// A clock that has gone backwards counts as no time passed. A purse already holding more than a new,
// smaller cap keeps what it holds (it only stops filling). When the rate or cap changes, the amount so
// far is banked first.

import type { CellKey } from '@/core/grid';
import type { PurseState } from './api';
import { HOUR_MS, PURSE_HOURS, PURSE_HOURS_MAX, PURSE_HOURS_PER_WAREHOUSE, PURSE_START } from './tuning';

/** Coins in a purse at clock time `now`. */
export function purseAmount(p: Readonly<PurseState>, now: number): number {
  if (p.amount >= p.cap || p.rate <= 0) return p.amount;
  const dt = Math.max(0, now - p.t);
  return Math.min(p.cap, p.amount + (p.rate * dt) / HOUR_MS);
}

/** Brings `amount` and `t` up to `now` (a clock gone backwards moves `t` back without adding anything). */
export function bankPurse(p: PurseState, now: number): void {
  p.amount = purseAmount(p, now);
  p.t = now;
}

/** A new rate and cap from `now` on; the amount so far is banked first. */
export function setPurseRate(p: PurseState, rate: number, cap: number, now: number): void {
  if (p.rate === rate && p.cap === cap) return;
  bankPurse(p, now);
  p.rate = rate;
  p.cap = cap;
}

/** Empties a purse; returns the coins. */
export function emptyPurse(p: PurseState, now: number): number {
  const coins = purseAmount(p, now);
  p.amount = 0;
  p.t = now;
  return coins;
}

/** Hours a purse holds on a region with this many warehouses. */
export function purseHours(warehouses: number): number {
  return Math.min(PURSE_HOURS_MAX, PURSE_HOURS + PURSE_HOURS_PER_WAREHOUSE * warehouses);
}

/** A new earner's purse: a quarter full of its full rate's cap, so building one pays at once. */
export function newPurse(key: string, fullRate: number, rate: number, hours: number, now: number, since: number): PurseState {
  const cap = fullRate * hours;
  return { key, amount: cap * PURSE_START, t: now, rate, cap, since };
}

/** The purse of an earner that is gone: it stops filling and lies at `at` until collected. */
export function orphanPurse(p: PurseState, at: CellKey, now: number): void {
  setPurseRate(p, 0, p.cap, now);
  p.orphanAt = at;
}

/** Clock ms until a purse is full (0 when full or not filling). */
export function msToFull(p: Readonly<PurseState>, now: number): number {
  const a = purseAmount(p, now);
  if (a >= p.cap || p.rate <= 0) return 0;
  return ((p.cap - a) / p.rate) * HOUR_MS;
}
