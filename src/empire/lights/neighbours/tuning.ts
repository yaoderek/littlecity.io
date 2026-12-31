// Little Empire tuning: the Neighbours (towns, traders, standing, nations) numbers. Re-exported whole by ../tuning.ts.

/** A survivor town the player's Flag was dropped on (its clearing's reach, 12) becomes the player's: an ally. */
export const ALLY_REACH = 12;

/**
 * Survivor towns' standing (design 10; Neighbours 02): 0–100, from 30; wary under 25, neutral from 25, friendly
 * from 50. Hailed +5 once (the first hail; a town met before the hail took its +5 when met), the first deal of a trader's call +8 (Sea 54; two at +4 before), a
 * kindness +8 (`want`); fired on, it turns wary at once (MEMORY). A town day (TOWN_DAY, 480 s of play) with none of these drifts her 1 toward 25 (`home`); a town not
 * yet met, or joined, never drifts. The old gift of gold is gone (Neighbours 02b): only these deeds move her.
 */
export const STANDING = {
  start: 30,
  neutral: 25,
  friendly: 50,
  hailed: 5,
  deal: 8,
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
 * The trader: the first call due 45 s of play after chapter 4 begins. Made fast she stays five minutes, long enough to
 * come back for from the near sea (longer while her card is open), and calls again three minutes after she has left
 * (Sea 54; it was two minutes and two). What she sells and buys: src/life/lights/towns/stall/goods.ts.
 */
export const TRADE = {
  firstCall: 45,
  waits: 300,
  /** From one coming in to the next. */
  every: 480,
  /** (Sea 53) Her visit this long overdue: the first raid waits for her no more. */
  missed: 300,
} as const;

/**
 * Joining for a price (Neighbours 02): a friendly town asked to join comes in for gold, paid at once: 800 for the
 * first town asked, 1,200 for each after (`prices`, the last repeating). It replaced standing 80 and a route run
 * ten minutes of play.
 */
export const JOIN = { prices: [1000, 2500] } as const;

/** (Home 45) A town she has fired on asks this many times the plain price for all it sells; sorry costs at most this share of what the dearest thing there costs her more. */
export const SORE = { asks: 2, sorry: 0.6 } as const;
