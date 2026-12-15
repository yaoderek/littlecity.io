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
