// Little Empire tuning: the Sea (sailing, finds, ships, the shipyard) numbers. Re-exported whole by ../tuning.ts.

/** Chapter 3 (the Sea's core, 2026-12-13): mending the settlers' boat costs this much gold and no blocks: two to three minutes of the flagged town's gold (sim). */
export const BOAT_REPAIR = 150;

/** The kit, bought once each after the mend and kept with the boat: lamp oil (needed to cast off), the spyglass (far shapes), the grapnel (salvage). */
export const KIT = { oil: 60, glass: 80, grapnel: 80 } as const;
export type KitPiece = keyof typeof KIT;
export const KIT_PIECES: readonly KitPiece[] = ['oil', 'glass', 'grapnel'];

/** Lit water: the sea within this many columns of the home pier, a lit lighthouse, a relit beacon or a sea light. Calm and bright. */
export const LIT_WATER = 30;

/** A lamp's reach past lit water, columns, by what sails: the first boat and a skiff 45, a cog 80, a galleon 140. The dinghy has none. */
export const LAMP = { first: 45, skiff: 45, cog: 80, galleon: 140 } as const;
/** Past her lamp's reach she ships water over this many columns; at its end she founders. */
export const TAKING = 8;
/** Her top speed in a heavy sea (past her reach, or in a rough patch she does not ride); a cog or galleon riding a rough patch. */
export const HEAVY = { speed: 0.6, ride: 0.85 } as const;

/** Speed (columns a second) and turn (degrees a second) at the helm, by what sails. */
export const CRAFT = {
  first: { top: 2.6, turn: 45 },
  skiff: { top: 3.0, turn: 50 },
  cog: { top: 2.2, turn: 36 },
  galleon: { top: 1.9, turn: 28 },
  dinghy: { top: 1.5, turn: 60 },
} as const;
export type CraftKind = keyof typeof CRAFT;

/** The dinghy, after a foundering: sees this far, runs at `run` while her heading is within `cone` degrees of the nearest light, and is home within `home` columns of a lit pier or lit beach. */
export const DINGHY = { sight: 10, run: 2.0, cone: 45, home: 4 } as const;

/** Far shapes over the mist: this many columns, or with the spyglass aboard. */
export const FAR_SIGHT = { plain: 90, glass: 180 } as const;

/** A sunk hull: raised from any craft within `reach` columns for `share` of her kind's price (the first boat's price is `first`); the tower then makes `tow` of her speed, and the hull is afloat within `home` columns of the home pier or a yard's quay. */
export const RAISE = { reach: 6, share: 0.25, first: 160, tow: 0.7, home: 4 } as const;

/** The first dead beacon relit: gold (the rest of the chain's prices: lighthouses/tuning.ts, CHAIN). 900 is about twelve minutes of the flagged town's gold: with the wreck's chest, the beacon is relit at 20 to 24 minutes of play (sim). */
export const BEACON = { price: 900 };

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
