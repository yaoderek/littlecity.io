// Little Empire tuning: the Sea (sailing, finds, ships, the shipyard) numbers. Re-exported whole by ../tuning.ts.

/** Chapter 3 (design 4, 8): repairing the settlers' boat costs this many blocks: two to three minutes of felling and buying after the flag (sim). */
export const BOAT_REPAIR = 20;

/** A dead beacon relit: gold, dearer for each relit before it. 900 is about twelve minutes of the flagged town's gold: with the wreck's chest, the beacon is relit at 20 to 24 minutes of play (sim). */
export const BEACON = { price: 900, growth: 1.5 };

/** What salvage pays, once (design 8): a wreck's chest (half the boat's repair again, and two minutes' gold), the good timber's stand (a house's worth of blocks), a chart fragment's bottle (a little gold: its worth is the shape it shows). */
export const SALVAGE = {
  wreck: { blocks: 10, gold: 80 },
  timber: { blocks: 12, gold: 0 },
  fragment: { blocks: 0, gold: 40 },
} as const;

/** The good timber's stand: its trees within this many columns of the find (the woodcutter leaves them to salvage). */
export const TIMBER_STAND = 4;

/**
 * The shipyard (design 12; Stage 4): what a slip builds, its price in gold, minutes on the slip (clock time, also
 * while away) and the slipway it needs. A skiff for scouting; a cog for trade (six slipways); a galleon (eight).
 */
export const SHIPS = {
  skiff: { price: 150, minutes: 2, slip: 0, trades: false },
  cog: { price: 600, minutes: 4, slip: 6, trades: true },
  galleon: { price: 12000, minutes: 12, slip: 8, trades: true }, // a warship: twelve guns, three squads (Stage 5a)
} as const;

export const SHIP_KINDS = ['skiff', 'cog', 'galleon'] as const;

/** A ship on a route to a friendly town: about two good stalls (1.2 gold/s) at standing 50, growing with standing (2.4 at 100). */
export const SHIP_ROUTE = { rate: 1.2 } as const;

/** A bridge: free up to six squares in a span (the base game's arch), 40 gold each square beyond (about a bought block). */
export const BRIDGE = { free: 6, gold: 40 } as const;
