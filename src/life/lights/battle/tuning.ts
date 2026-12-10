// The fights' numbers (CONTRACTS Stage 5a; design 11.4). Owner: Battle. Columns, seconds, degrees.
//
// The measure (the Rules owner's model, src/empire/lights/war.ts): three cogs, the flagship's gun counted twice
// because the player lays it by hand, beat their four longships; two squads of eight beat a garrison of sixteen.
// Here that is played out: the player's gun reloads faster and falls where it is clicked, the other cogs lay
// theirs by themselves and miss more; a longship takes three hits, as in a raid.

export const SEA = {
  /** Their longships row at this share of a sailing ship's full way (so she can be outsailed). */
  rowing: 0.84,
  /** The player's other ships sail at this share (they keep station on the flagship without overrunning her). */
  escort: 0.92,
  /** A longship sighted this far off: their ships come out (and the horn calls the player to the helm). */
  sighted: 46,
  /** Their ships come out this far from the fort's harbour mouth, to meet the fleet. */
  sortie: 14,
  /** Their second wave comes out this many seconds after the first (sooner if the first is beaten). */
  wave: 60,
  /** Seconds a longship of theirs out of touch with every ship of ours (well beyond the guns) keeps on before she rows home. */
  giveUp: 30,
  /** Degrees either way a longship weaves under the guns. */
  weave: 28,
} as const;

/** A gun's reach, the arc either side of the beam in which it bears, and the ball's flight. */
export const GUN = {
  /** Least and most columns a ball is thrown. */
  near: 2.2,
  far: 22,
  /** Degrees either side of the beam that a broadside gun bears; a cog's one gun swivels wider. */
  arc: 62,
  swivel: 74,
  /** Seconds a ball is in the air: `flight + d / speed`. */
  flight: 0.45,
  speed: 14,
  /** How high the arc rises at its middle: `rise + d × riseBy`. */
  rise: 0.5,
  riseBy: 0.11,
  /** Where the player's ball falls about the point clicked (columns); the crews' own lay. */
  scatter: 0.6,
  crewScatter: 2.4,
  /** The crews' lead is only this good (share of the true lead). */
  crewLead: 0.75,
} as const;

/** Seconds to load again: the player's gun (laid by hand: the rules' gun counted twice), the crews' own. */
export const RELOAD = {
  cog: 3.6,
  galleon: 5,
  crewCog: 6,
  crewGalleon: 7.5,
} as const;

/** Hits a hull takes before she founders. */
export const HULL_HITS = { cog: 4, galleon: 10, longship: 3 } as const;

/** Fire aboard: a hit sets her afire one time in this many; afire, a hit more every `every` seconds until it is out. */
export const FIRE = { oneIn: 4, every: 7, lasts: 15 } as const;

/**
 * Their ways of fighting: alongside (centres this close) they throw torches after `torches` seconds and grapple
 * after `grapple`; boarders fight for `board` seconds; a squad aboard beats them off (she draws off for `drawOff`
 * seconds and comes again), else she is taken. Hurt (two hits) and alone (none of theirs fighting within `alone`), a longship strikes.
 */
export const CLOSE = { alongside: 2.6, torches: 1.4, grapple: 2.6, board: 7, alone: 20, strikeHits: 2, drawOff: 8 } as const;

/** The player's ships keep this range from their target, put her abeam, and fall out of line this far apart. */
export const STATION = { inner: 7, outer: 13, spacing: 8, engage: 28 } as const;

/** A struck ship taken as a prize: E within this many columns of her. */
export const PRIZE = { reach: 5 } as const;

/** The fight ends after this many seconds whatever stands (never stuck: their last ships row home). */
export const SEA_LONGEST = 300;

/** A swimmer's pace (columns a second); how long the crew of a ship that founders is seen swimming at most. */
export const SWIM = { pace: 0.7, longest: 30 } as const;

/** The landing: the squads' pace ashore, the gate's hits, the garrison seen. */
export const LAND = {
  pace: 0.75,
  /** Hits on the gate (the flagship's balls) that throw it open; or, without, seconds the squads take to break it. */
  gateHits: 3,
  breakGate: 45,
  /** Seconds a brawl lasts before one of the two sits down. */
  brawl: 3.2,
  /** A ball on the palisade sends this many of its defenders tumbling within this reach. */
  ballReach: 2.2,
  /** Soldiers drawn a side at most (the rest are counted, not drawn). */
  drawn: 16,
  /** Seconds the soldier takes to climb to the beacon. */
  climb: 3,
  /** Columns a squad's boat lies off the beach, and seconds to pull in. */
  boatOff: 7,
  row: 6,
} as const;

/** The voyage: "Sail on" is offered when the time to the sighting is longer than this (seconds). */
export const SAIL_ON = 90;
