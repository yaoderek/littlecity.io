// Little Empire tuning: the Neighbours (towns, traders, standing, nations) numbers. Re-exported whole by ../tuning.ts.

/** A survivor town the player's Flag was dropped on (its clearing's reach, 12) becomes the player's: an ally. */
export const ALLY_REACH = 12;

/**
 * Survivor towns' standing (design 10): 0–100, from 30; neutral from 25, friendly from 50. Meeting a town +5,
 * a deal +4 (the contract's +8 made a town friendly after two calls; +4 makes it about three, as asked), a
 * gift 1 per 25 gold, at most 10 a town day.
 */
export const STANDING = { start: 30, neutral: 25, friendly: 50, met: 5, deal: 4, giftGold: 25, giftDayMax: 10 } as const;

/**
 * The trader (docs/lights/CONTRACTS.md, Stage 3): the first call 45 s of play after chapter 4 begins; she waits
 * 120 s, then calls again 4 minutes after she last landed. Her blocks: a lot of 10 to 20 at half the first
 * bought block's price each, however many the player has bought (the cheapest blocks in the game, about
 * five minutes of a flagged town's gold for a lot). Her load: about three minutes of the
 * producer's gold (a quarter more for the good the town wants), at least 30; a load of hand-caught fish 40
 * (a little more than a catch is worth: the trade is the point).
 */
export const TRADE = {
  firstCall: 45,
  waits: 120,
  every: 240,
  blocksMin: 10,
  blocksMax: 20,
  blockShare: 0.5,
  loadSeconds: 180,
  wantedBonus: 1.25,
  loadMin: 30,
  fishLoad: 40,
} as const;

/** A survivor town may be asked to join at standing 80, its route (friendly) run ten minutes of play. */
export const JOIN = { standing: 80, routeFor: 600 } as const;
