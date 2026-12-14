// Little Empire tuning: the Neighbours (towns, traders, standing, nations) numbers. Re-exported whole by ../tuning.ts.

/** A survivor town the player's Flag was dropped on (its clearing's reach, 12) becomes the player's: an ally. */
export const ALLY_REACH = 12;

/**
 * Survivor towns' standing (design 10; Neighbours 02): 0–100, from 30; wary under 25, neutral from 25, friendly
 * from 50. Hailed +5 once (the first hail; a town met before the hail took its +5 when met), a deal +4, her
 * want carried +8; her trader leaves with nothing -3; a gun fired within the town's reach (TOWN_REACH, 12) of
 * her -10. A town day (TOWN_DAY, 480 s of play) with none of these drifts her 1 toward 25 (`home`); a town not
 * yet met, or joined, never drifts. `giftGold`, `giftDayMax`: the old gift's (kept only for two prepared scenes).
 */
export const STANDING = {
  start: 30,
  neutral: 25,
  friendly: 50,
  hailed: 5,
  deal: 4,
  want: 8,
  leftEmpty: -3,
  gun: -10,
  drift: 1,
  home: 25,
  giftGold: 10,
  giftDayMax: 10,
} as const;

/**
 * The trader (docs/lights/CONTRACTS.md, Stage 3): the first call 45 s of play after chapter 4 begins; she waits
 * 120 s, then calls again 4 minutes after she last landed. Her blocks: a lot of 10 to 20 at half the first
 * bought block's price each, however many the player has bought (the cheapest blocks in the game, about
 * five minutes of a flagged town's gold for a lot). Her load: about three minutes of the
 * producer's gold (a quarter more for the good the town wants), at least 10; a load of hand-caught fish 15
 * (a little more than a catch is worth: the trade is the point). Platform 05: were 30 and 40, set on the old gold
 * (an orchard's load is 10 now). The lot follows the player's block price (Home 03's): 4 to 6 minutes at 1.30 g/s.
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
  loadMin: 10,
  fishLoad: 15,
} as const;

/**
 * Joining for a price (Neighbours 02): a friendly town asked to join comes in for gold, paid at once: 800 for the
 * first town asked, 1,200 for each after (`prices`, the last repeating). It replaced standing 80 and a route run
 * ten minutes of play.
 */
export const JOIN = { prices: [800, 1200] } as const;
