// Little Empire tuning: the Neighbours (towns, traders, standing, nations) numbers. Re-exported whole by ../tuning.ts.

/** A survivor town the player's Flag was dropped on (its clearing's reach, 12) becomes the player's: an ally. */
export const ALLY_REACH = 12;

/**
 * Survivor towns' standing (design 10; Neighbours 02): 0–100, from 30; wary under 25, neutral from 25, friendly
 * from 50. Hailed +5 once (the first hail; a town met before the hail took its +5 when met), a deal +4, a
 * kindness +8 (`want`); fired on, it turns wary at once (MEMORY). A town day (TOWN_DAY, 480 s of play) with none of these drifts her 1 toward 25 (`home`); a town not
 * yet met, or joined, never drifts. The old gift of gold is gone (Neighbours 02b): only these deeds move her.
 */
export const STANDING = {
  start: 30,
  neutral: 25,
  friendly: 50,
  hailed: 5,
  deal: 4,
  want: 8,
  drift: 1,
  home: 25,
} as const;

/**
 * What a town remembers of her (Neighbours 10, ./memory.ts). A shot counts within `town` columns of its middle, on it or
 * `beside` columns off, unless an enemy lies within `meant` of where it fell; balls within `one` seconds are one act. `wary`:
 * its standing once fired on (and after its revenge); `made`: at least, once she said sorry. It fires back for `fires` seconds
 * after her last shot at it. Its ships come `revenge` seconds of play later (Derek: 10 to 25 minutes), `apart` at least from
 * another town's or a raid. A kindness: an enemy sunk within `near` columns, or `deals` deals; thanked once in `kindly`
 * seconds, when she is within `by` columns and has had `breath` seconds after it.
 */
export const MEMORY = {
  town: 14.5,
  beside: 2,
  meant: 5,
  one: 2.5,
  wary: 12,
  made: 30,
  fires: 60,
  revenge: [600, 1500],
  apart: 600,
  near: 45,
  deals: 5,
  kindly: 1200,
  by: 22,
  breath: 8,
  told: 8,
} as const;

/**
 * The trader (docs/lights/CONTRACTS.md, Stage 3): the first call due 45 s of play after chapter 4 begins; made fast, she
 * stays 120 s (longer while her card is open), then calls again 4 minutes after she last came in. Her blocks: a lot of 10 to 20 at half the first
 * bought block's price each, however many the player has bought (over twice what the market post pays for one, so nothing
 * is made by carrying them there). Her load: about a minute of the
 * producer's gold (Home 33; it was three) (a quarter more for the good the town wants), at least 10; a load of hand-caught fish 15
 * (a little more than a catch is worth: the trade is the point). Platform 05: were 30 and 40, set on the old gold
 * (an orchard's load is 10 now). The lot follows the player's block price (Home 03's): 4 to 6 minutes at 1.30 g/s.
 */
export const TRADE = {
  firstCall: 45,
  waits: 120,
  every: 240,
  /** (Sea 53) Her visit this long overdue: the first raid waits for her no more. */
  missed: 300,
  blocksMin: 10,
  blocksMax: 20,
  blockShare: 0.5,
  loadSeconds: 60,
  wantedBonus: 1.25,
  loadMin: 10,
  fishLoad: 15,
} as const;

/**
 * Joining for a price (Neighbours 02): a friendly town asked to join comes in for gold, paid at once: 800 for the
 * first town asked, 1,200 for each after (`prices`, the last repeating). It replaced standing 80 and a route run
 * ten minutes of play.
 */
export const JOIN = { prices: [1000, 2500] } as const;
