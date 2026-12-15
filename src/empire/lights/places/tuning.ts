// What the chart's ordinary places pay (World 07; WORLD-PLAN §5). Every payment is once: nothing here pays a
// steady coin (Derek's quiet-income rule). Owner: World.

import { SALVAGE } from '../sea/tuning';

export const PLACE_PAY = {
  /** A fishing village's gift, with the headman's line, the first time she comes to its pier. */
  village: { gold: 60, blocks: 0 },
  /** A ruin's relic, on its plinth. */
  relic: { gold: 150, blocks: 0 },
  /** A ring of stones' gift. */
  stones: { gold: 40, blocks: 0 },
  /** A fallen watchtower's stones and its reeve's purse. */
  tower: { gold: 30, blocks: 12 },
  /** A small island's hidden chest. */
  chest: { gold: 80, blocks: 10 },
  /** A wrecked barge's salvage: a wreck find's own (../sea/tuning.ts `SALVAGE`). */
  wreck: { gold: SALVAGE.wreck.gold, blocks: SALVAGE.wreck.blocks },
  /** Greenhaven's welcome, with the reeve's line. */
  welcome: { gold: 150, blocks: 0 },
} as const;

/** A trading post's chart of its region (every place marked on her map): its price, once. */
export const CHART_PRICE = 100;

/** How near her boat must come to a place's mark for E (columns). */
export const PLACE_REACH = 7;

/**
 * (World 08) A guarded place taken (an outpost): the land its light clears (columns), the water it lights, and the
 * gold a second it pays from then on (steady, shown in her gold a second, never a coin: WORLD-PLAN §9).
 */
export const TAKEN = { light: 16, water: 30, rate: 0.3 } as const;

/**
 * (World 08) Who guards a guarded place. An outpost's patrol sloop: put on its water once she sails within `wake` of
 * it, its home water a circle of `r` round the outpost, holding its place till she comes within `holds`. A raider
 * camp's longships: `n` put out once a ship of hers comes within `near`, their home water `r`; both sunk, its stash
 * floats out (`stash`, once).
 */
export const GUARDS = {
  sloop: { wake: 120, r: 40, holds: 40 },
  camp: { near: 40, n: 2, r: 40 },
  stash: { gold: 120, blocks: 10 },
} as const;
