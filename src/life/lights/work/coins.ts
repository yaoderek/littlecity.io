// The return after time away (discovery round A, mend 10), the pure part. Owner: Work.
//
// Each roof gives up its coins in turn over five seconds, the biggest earner first (gold.system.ts draws
// them). (Proposal 14, "Coins say what sold", and the market's double coins were cancelled by Derek on
// 2026-12-09: steady income raises no coin at all.)

import type { CellKey } from '@/core/grid';

/**
 * The return (mend 10): each roof gives up its coins in turn over `over` seconds, biggest first. For each
 * building (at most `most`), when it starts and how many coins it sends (by its share of the sum, at least
 * one, `coins` in all at most).
 */
export function returnShower(by: readonly { at: CellKey; gold: number }[], over: number, most: number, coins: number): { at: CellKey; start: number; n: number; big: number }[] {
  const list = [...by].filter((q) => q.gold > 0).sort((a, b) => b.gold - a.gold || a.at - b.at).slice(0, most);
  if (!list.length) return [];
  const total = list.reduce((s, q) => s + q.gold, 0);
  const gap = list.length > 1 ? over / list.length : 0;
  let left = coins;
  return list.map((q, i) => {
    const n = Math.max(1, Math.min(left - (list.length - 1 - i), Math.round((q.gold / total) * coins)));
    left -= n;
    // The biggest earners' coins are drawn a little bigger.
    return { at: q.at, start: i * gap, n: Math.max(1, n), big: 1 + 0.15 * Math.sqrt(q.gold / list[0]!.gold) };
  });
}
