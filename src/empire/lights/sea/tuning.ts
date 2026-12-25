// Little Empire tuning: the Sea (sailing, finds, ships, the shipyard) numbers. Re-exported whole by ../tuning.ts.
// Prices re-set by Platform 05 against Home 03's gold; "g/s" is the model player's active income (its town, its
// fishing and its taps) where the price is first offered, as the simulator measured it on seed 1.
// (Sea 43) The light boats have theirs in ./boats, a file each; the tables here take them in (`ofBoats`).

import { PAY } from './pay';
import { BOAT_KINDS, ofBoats } from './boats';
import { GIFT_KINDS, ofGifts } from './gifts';

/**
 * Mending the settlers' boat: this much gold, no Blocks. (Home 36) 50: the guide falls silent at the orchard and no longer
 * asks for bread, a shop and a second stall, so the first stall alone earns it (about 0.35 a second): two and a half
 * minutes. It was 150, which those errands earned in one.
 */
export const BOAT_REPAIR = 50;

/** Lit water: the sea within this many columns of the home pier, a lit lighthouse, a relit beacon or a sea light. Calm and bright. */
export const LIT_WATER = 30;

/** A lamp's reach past lit water, columns, by what sails: the first boat and a skiff 45, a cog 80, a galleon 140. The dinghy has none. */
export const LAMP = { first: 45, skiff: 45, cog: 80, galleon: 140, pathfinder: 220, frigate: 100, ironclad: 150, ...ofGifts((g) => g.lamp), ...ofBoats((b) => b.lamp) } as const;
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
  /** (Sea 22, World's S-pathfinder) The explorer: nearly a skiff's pace on a long hull. */
  pathfinder: { top: 2.8, turn: 46 },
  /** (Sea 22, World's F-frigate) The fighting ship: faster and handier than the galleon. */
  frigate: { top: 2.4, turn: 40 },
  /** (Sea 40) The ironclad: steam and sail. Faster than the galleon, and the slowest to turn. */
  ironclad: { top: 2.2, turn: 25 },
  ...ofGifts((g) => ({ top: g.top, turn: g.turn })),
  dinghy: { top: 1.5, turn: 60 },
  ...ofBoats((b) => ({ top: b.top, turn: b.turn })),
} as const;
export type CraftKind = keyof typeof CRAFT;

/** The dinghy, after a foundering: sees this far, runs at `run` while her heading is within `cone` degrees of the nearest light, and is home within `home` columns of a lit pier or lit beach. */
export const DINGHY = { sight: 10, run: 2.0, cone: 45, home: 4 } as const;

/** Far shapes over the mist: this many columns, for every craft (Slice 03 cut the spyglass). */
export const FAR_SIGHT = 90;


/** What salvage pays, once (design 8): a wreck's chest (half the boat's repair again: a minute of the flagged town's gold, 1.28 g/s), the good timber's stand (a house's worth of blocks), a chart fragment's bottle (a little gold, half a minute's: its worth is the shape it shows). Kept by Platform 05. */
export const SALVAGE = PAY.finds;

/** The good timber's stand: its trees within this many columns of the find (the woodcutter leaves them to salvage). */
export const TIMBER_STAND = 4;

/** A ship's two prices, and both together. */
const costs = (unlock: number, build: number): { unlock: number; build: number; price: number } => ({ unlock, build, price: unlock + build });

/**
 * What a shipyard builds (design 12; Stage 4): each kind's gold, Blocks and minutes on the slip (clock time, also while away).
 * Derek, 2026-12-14: "make the shipyard build way faster": 15 s for a skiff to two minutes for an ironclad.
 *
 * (Home 37, Derek 2026-12-24: "You have to first unlock a type of ship before building it … with a good amount of gold.") Two
 * numbers each: `unlock`, once for the kind (../sea/unlocks.ts), about three quarters, and `build`, for every ship of it, the rest
 * with her Blocks. The skiff and the cog come unlocked. Gold is the one gate: every yard whose slip is whole builds every kind,
 * however big it is. `price`: both together, what the first of a kind costs.
 *
 * Priced by the stage each opens (Home 33, docs/studio/economy/model.py): the cog about 16 minutes after she first sails; the
 * frigate and a second cog 4,500 and 110 Blocks together, about 47 minutes; the galleon and a second frigate 20,000 and 400, about
 * 2.1 hours; the ironclad 80,000 and 1,200. The light boats stand between by what they do (./boats).
 */
export const SHIPS = {
  skiff: { ...costs(0, 150), blocks: 5, minutes: 0.25, trades: false },
  cog: { ...costs(0, 600), blocks: 25, minutes: 0.5, trades: true },
  galleon: { ...costs(14250, 4750), blocks: 315, minutes: 1.5, trades: true }, // a warship: twelve guns, three squads (Stage 5a)
  // (Sea 22, World's cards S-pathfinder and F-frigate) The explorer, 45 s; the fighting ship, 60 s. Neither trades:
  // one is for the edge of the dark, the other for a fight.
  pathfinder: { ...costs(1650, 550), blocks: 60, minutes: 0.75, trades: false },
  frigate: { ...costs(2900, 1000), blocks: 85, minutes: 1, trades: false },
  // (Sea 40) The ironclad: the end of the list, two minutes on the slip.
  ironclad: { ...costs(60000, 20000), blocks: 1200, minutes: 2, trades: false },
  // (Fighting 31) The wonders' ships: never bought first, only built again when lost (./rules.ts `yards`).
  ...ofGifts((g) => ({ ...costs(0, g.price), blocks: g.blocks, minutes: g.minutes, trades: false })),
  ...ofBoats((b) => ({ ...costs(b.unlock, b.build), blocks: b.blocks, minutes: b.minutes, trades: false })),
} as const;

/** The Blocks a ship costs besides her gold (Home 33: every ship; Sea 40: only the ironclad's plates did). */
export const shipBlocks = (kind: keyof typeof SHIPS): number => (SHIPS[kind] as { blocks?: number }).blocks ?? 0;

/** The great ships. */
export const YARD_KINDS = ['skiff', 'cog', 'galleon', 'pathfinder', 'frigate', 'ironclad'] as const;
/** Every ship she can have: the great ships, (Fighting 31) the wonders', and (Sea 43) the light boats. */
export const SHIP_KINDS = [...YARD_KINDS, ...GIFT_KINDS, ...BOAT_KINDS] as const;

/** (Home 37) The one list a shipyard shows and builds, small to great: by what the first of a kind costs, the wonders' ships last. */
export const SHIP_LIST: readonly (typeof SHIP_KINDS)[number][] = [
  ...[...YARD_KINDS, ...BOAT_KINDS].sort((a, b) => SHIPS[a].price - SHIPS[b].price || SHIPS[a].unlock - SHIPS[b].unlock),
  ...GIFT_KINDS,
];

/**
 * (Sea 22) What the slip is doing, by the rules' progress (0–1): the keel laid, the ribs going up, the planking,
 * the mast stepped; a quarter each. The yard draws the hull at the stage (src/life/lights/ships/yard.system.ts)
 * and its card says it in words with the seconds left (src/ui/lights/shipyard.ts).
 */
export const BUILD_STAGES = ['keel', 'ribs', 'planks', 'mast'] as const;
export type BuildStage = (typeof BUILD_STAGES)[number];
export function buildStageOf(progress: number): { stage: BuildStage; within: number } {
  const p = Math.max(0, Math.min(0.999999, progress)) * BUILD_STAGES.length;
  const i = Math.floor(p);
  return { stage: BUILD_STAGES[i]!, within: p - i };
}

/**
 * (Slice 04) A Dock costs gold besides its Block, taken as it is laid (and given back as it is taken up), as a
 * bridge's squares are. (Slice 04d, Derek 2026-12-16: "the first two [Docks] are free, the last needs to wait like
 * 1 second [of income]") Her first `DOCK_FREE` Docks are free, each after them `DOCK_GOLD` (about a second of the
 * town's gold when her first pier is laid, 0.4 to 0.7 g/s): her first pier (3) is 1 gold, a four-part shipyard's
 * slip and quay (20 more) 20.
 */
export const DOCK_GOLD = 1;
export const DOCK_FREE = 2;
/** The gold `n` of her Docks on the water cost together. */
export const docksGold = (n: number): number => Math.max(0, n - DOCK_FREE) * DOCK_GOLD;

/** A bridge: free up to six squares in a span (the base game's arch), 40 gold each square beyond (about a bought block; kept by Platform 05: 13 s a square of chapter 6's 3.1 g/s, a 16-square span 2 min). */
export const BRIDGE = { free: 6, gold: 40 } as const;
