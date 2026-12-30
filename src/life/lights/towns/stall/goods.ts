// What a trader's stall sells and buys, and for how much (Sea 54). Owner: Towns. Pure: the table.
//
// Every price she pays is above every price she is paid for the same thing, so nothing can be bought and sold round for gold:
//   buys   a Shop item: `STALL.off` of what the Shop asks (its unlock too, if it is not unlocked yet), a find of the
//          traders' own (`OWN`): its price; one she sold before (`back`): so many times what she was paid
//   sells  a Shop item for `STALL.piece` of a piece's price, never its unlock; what her own buildings make for `STALL.made`
//          of it, so that a workshop does not earn more by its goods than by its trade; each find (`FINDS`, `ITEMS_PAY`,
//          `OWN`) for its own price

import { PLAN_KINDS, type PlanKind } from '@/core/whole';
import { GEAR, TRADERS, type GearId, type OwnId, type RareId } from '@/empire/lights/sea/gear';
import type { ItemId } from '@/empire/lights/sea/items';
import type { Stage } from '@/empire/lights/sea/pay';

export const STALL = {
  /** Of the Shop's price, what a trader asks. */
  off: 0.75,
  /** Of a piece's price, what she pays; of a rocket's or a spear's, which her workshops make. */
  piece: 0.5,
  made: 0.25,
  /** What she sold, offered again: times what she got. */
  back: 1.5,
  /** Of the gold in the chest under its X, what a treasure map costs. */
  map: 0.4,
  /** Rockets or spears in one lot. */
  lot: 3,
  /** What pays less has no row of its own; what pays this or more is asked for once more. */
  row: 50,
  asks: 1000,
} as const;

/** What only the traders have: once each, hers for good, in no slot. `from`: the first water it is sold in. */
export const OWN = {
  pennant: { price: 400, from: 1 },
  stormglass: { price: 900, from: 2 },
  carpenter: { price: 1200, from: 2 },
  dragonsails: { price: 2500, from: 3 },
  powder: { price: 3000, from: 3 },
  dragonhead: { price: 9000, from: 4 },
  admiral: { price: 20000, from: 4 },
  // (World 26) The far sea's ports' own: each at its port alone, on the gold cloth till it is bought.
  goldenseed: { price: 900, from: 1, at: 'town:goldacre' },
  champion: { price: 3000, from: 3, at: 'town:marmora' },
  signalfires: { price: 1200, from: 2, at: 'town:longwatch' },
  pilgrim: { price: 9000, from: 4, at: 'town:saint-maren' },
  wardrum: { price: 2800, from: 3, at: 'town:drumhill' },
  bluesails: { price: 1200, from: 2, at: 'town:kalliste' },
} as const satisfies Record<OwnId, { price: number; from: Stage; at?: string }>;
export type { OwnId };
/** The port a thing is sold at alone (null: any trader's). */
export const soldAt = (id: OwnId): string | null => (OWN[id] as { at?: string }).at ?? null;
export const OWN_IDS: readonly OwnId[] = TRADERS;

/** The plans of the buildings she cannot build without them. */
export const PLANS = { rocketworks: { price: 300, from: 1 }, charthouse: { price: 900, from: 2 } } as const satisfies Record<PlanKind, { price: number; from: Stage }>;
export { PLAN_KINDS, type PlanKind };

/** What she pays for the finds of the wrecks. */
export const FINDS: Readonly<Record<RareId, number>> = { patched: 200, cat: 250, oldbell: 300, ghostlamp: 400, luckycoin: 500, goldnet: 600, pirateflag: 800, wheel: 900 };
/** For the treasures and the beaten giants' items. */
export const ITEMS_PAY: Readonly<Record<ItemId, number>> = {
  colours: 500, fireflies: 600, stripes: 1200, parrot: 1500, goldgun: 2500, ghost: 2500, goldhead: 2500, fishbowl: 4000, kite: 4000,
  'living-heart': 3000, 'drowned-bell': 3000, 'krakens-arm': 4000, 'serpents-crest': 5000, 'anglers-lamp': 5000, 'sirens-shell': 6000, 'sky-anchor': 8000,
};

const round = (n: number): number => (n < 100 ? Math.max(5, Math.round(n / 5) * 5) : Math.round(n / 10) * 10);

/** What a port of hers trades in: iron and guns at the fortresses, fair winds and tricks at the other wonders, a ship's daily things in the towns. */
const IRON: readonly GearId[] = ['heavy', 'long', 'chain', 'fire', 'swivel', 'mortar', 'mines', 'rocket', 'plating', 'ram'];
const WINDS: readonly GearId[] = ['topsails', 'kitesail', 'keel', 'rudder', 'maiden', 'decoy', 'smoke', 'grapnel', 'spyglass'];
const HARBOUR: readonly GearId[] = ['net', 'copper', 'pumps', 'lamp', 'hold', 'oars', 'anchor', 'bell'];
export const tasteOf = (port: string): readonly GearId[] =>
  port === 'home' ? [] : /^(fort:|iron-city|star-fortress|sea-wall)/.test(port) ? IRON : /^(town:|place:)/.test(port) ? HARBOUR : WINDS;

const MADE: readonly GearId[] = ['firework', 'spear'];

/** What she asks for one of the Shop's items, unlocked by her or not; a lot of `STALL.lot` for rockets and spears. */
export const askFor = (id: GearId, open: boolean): number => round((GEAR[id].price * (MADE.includes(id) ? STALL.lot : 1) + (open ? 0 : GEAR[id].unlock)) * STALL.off);
/** What she pays for one piece of it, or 0: it is not a thing that is sold (a dye, the lanterns). */
export const payFor = (id: GearId): number => (GEAR[id].price > 0 ? round(GEAR[id].price * (MADE.includes(id) ? STALL.made : STALL.piece)) : 0);
export const ownPay = (id: OwnId): number => round(OWN[id].price * STALL.piece);
/** What a thing she sold costs to have back. */
export const backFor = (paid: number): number => round(paid * STALL.back);
/** A treasure map, by the gold its chest holds now. */
export const mapFor = (holds: number): number => round(holds * STALL.map);
