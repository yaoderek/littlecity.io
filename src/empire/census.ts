// Stock is derived, never tallied (design 6.1): the census of what is placed in a world, and what is
// left of each stock across the empire. Owner: Ledger. Pure.
//
//   left[s] = owned[s] − Σ over regions of max(0, placed[s] − natural[s])

import type { World } from '@/core/world';
import type { EmpireState, RegionId, StockCount, StockId } from './api';
import { STOCKS } from './state';

/** Placed kinds and floors that draw on the shared Blocks stock: Auto becomes any of them by itself. */
const BLOCKS = new Set(['auto', 'house', 'tower', 'lighthouse', 'arch', 'dock']);
const OWN = new Set<string>(STOCKS);

/** Which stock a tray piece (a placed kind, a floor, an edge piece, Cannon, Flag) draws on; null for anything else. */
export function stockOf(piece: string): StockId | null {
  if (BLOCKS.has(piece)) return 'blocks';
  return OWN.has(piece) && piece !== 'blocks' ? (piece as StockId) : null;
}

/** What stands in a world, by stock: blocks by placed kind, floors, and edge pieces. */
export function census(world: World): StockCount {
  const out: StockCount = {};
  for (const b of world.blocks.values()) {
    const s = stockOf(b.kind);
    if (s) out[s] = (out[s] ?? 0) + 1;
  }
  for (const f of world.floors.values()) {
    const s = stockOf(f);
    if (s) out[s] = (out[s] ?? 0) + 1;
  }
  for (const e of world.edges.values()) {
    const s = stockOf(e);
    if (s) out[s] = (out[s] ?? 0) + 1;
  }
  return out;
}

/** What a region uses of a stock: what is placed beyond what it came with. */
export function usedOf(placed: StockCount, natural: StockCount, s: StockId): number {
  return Math.max(0, (placed[s] ?? 0) - (natural[s] ?? 0));
}

/**
 * What is left of every stock. `focus` (when given) is the focus region's live census, used in place of
 * its saved `placed`.
 */
export function leftOf(state: Readonly<EmpireState>, focus?: { region: RegionId; placed: StockCount; natural: StockCount }): Record<StockId, number> {
  const out = { ...state.owned };
  for (const reg of Object.values(state.regions)) {
    if (focus && reg.id === focus.region) continue;
    for (const s of STOCKS) out[s] -= usedOf(reg.placed, reg.natural, s);
  }
  if (focus) for (const s of STOCKS) out[s] -= usedOf(focus.placed, focus.natural, s);
  return out;
}
