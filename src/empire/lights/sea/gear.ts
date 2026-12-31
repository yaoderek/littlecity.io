// Her ships' equipment (Sea 29, the ship's card and its Shop). Owner: Sea. Pure.
//
// Derek, 2026-12-16: "you shouldn't just start with fishing nets, you should have to buy them … buy a stronger light
// that lets you see further, cannons with longer range, more damage or special effects … for a lot of gold, unlock more
// weapons on one ship, e.g. a mortar … as you get more gold you unlock new upgrades, and once unlocked you can buy more
// of them and put them on your boats."
//
//   unlock    each item is unlocked once, for its `unlock` gold (the Shop's unlock moment)
//   buy       then bought a piece at a time, for its `price` gold; a piece is kept in her store until fitted
//   fit       a piece is fitted to one ship (one of each item a ship), taking one of her slots (SLOTS by kind); taken
//             off, it goes back to the store. A ship that sinks takes what is fitted to her down with her (`dropGear`)
//
// What each does (read where the fight and the fishing read it):
//   net     she may fish at a fishing spot (`hasNet`: Life 01's fishing)
//   long    her guns reach GEAR_FX.long columns further (her hand's, and her fleet's guns)
//   heavy   each hit of her guns counts GEAR_FX.heavy hits
//   chain   a hit tears the struck ship's sails: she sails at GEAR_FX.chain.pace of her pace for GEAR_FX.chain.seconds
//   fire    a hit sets the struck ship burning: one more hit every GEAR_FX.fire.every seconds for GEAR_FX.fire.seconds
//   mortar  a frigate or a galleon: one long-recharge arcing shell that lands a small blast (the mortar's own rules)
//   (Fighting 23 §5) fittings for how she sails and lasts, one number each, read where speed, turning, hull, reload,
//   the chart and gold are already read:
//   copper    copper sheathing: her pace × GEAR_FX.copper (the duel's `craftPace`: at the helm and following)
//   topsails  her pace × GEAR_FX.topsails.pace, her turn × GEAR_FX.topsails.turn (at her helm)
//   rudder    a big rudder: her turn × GEAR_FX.rudder (at her helm)
//   plating   iron plating: her hull's hits × GEAR_FX.plating.hull (rounded), her pace × GEAR_FX.plating.pace
//   pumps     she mends a hit every GEAR_FX.pumps seconds besides what every ship mends by herself, in a fight too
//             (src/life/lights/fighting/mends/mends.rules.ts)
//   swivel    swivel guns: her guns' reload × GEAR_FX.swivel (her hand's gun and her fleet's)
//   spyglass  she sees GEAR_FX.spyglass × as far: the lane she explores, and the helm's chart (foes, towns, lights)
//             (Home 45: the bright lamp, which did half of that, is gone, its gold given back: `GearBag.owed`)
//   hold      a big hold: the fish she nets and her trade route's gold × GEAR_FX.hold
//   (Sea 43) things that change how she sails or fights. Fitted, and there: oars (she turns where she lies and backs as
//   fast as she sails), keel (rough water and whirlpools hardly move her), ram (run bow on into an enemy), maiden (a
//   figurehead: the hit that would sink her leaves her half whole, once in GEAR_FX.maiden seconds). Fitted, and used
//   from her belt with a number key (`USED`; what each does: src/life/lights/sea/shop/belt/belt.rules.ts): kitesail, anchor,
//   bell, mines, grapnel, smoke, decoy, rocket. And two that only make her hers, in no slot (`LOOKS`): dye, lanterns.
//   firework (Fighting 41) the firework rocket: in no slot and on no ship. It is unlocked from the start, and the store's
//           count of it is what any ship of hers with a cannon has to fly (src/life/lights/sea/firework)
//   (Fighting 48) The glider was sold here once; it flies from the runway now. A save that bought it keeps the word in `open`
//           (`boughtGlider`), and src/life/lights/sky/planes.rules.ts gives it to her there
//   spear   (Fighting 23) the kraken spear: not fitted in a slot but carried aboard as a count (SPEAR.most a ship),
//           each thrown once at the helm drives a kraken off at once (the kraken's rules, `takeSpear`)
//   (Sea 50) And a few the Shop never sells (`RARES`), found in a wreck now and then: hers for good, in no slot, and at work for
//   every ship of hers; they stand on the ship she steers (what each does: src/life/lights/sea/wrecks)
//
// Saved in the shop's bag (`state.content.shop`, src/life/lights/sea/shop/shop.rules.ts): `open` the unlocked items,
// `store` the pieces bought and not fitted, `on` what each ship has fitted, by her key (`'first'` or her id, as
// ./upgrades.ts `shipKey`), and (Fighting 23) `spears` the kraken spears aboard each ship, by her key. Anything broken
// reads as nothing; a save from before the spear has none aboard. (Sea 50) `rare`: the finds.

import { hasTubes, ofBoats, type BoatKind } from './boats';

export type GearId = NewGear | 'net' | 'copper' | 'rudder' | 'pumps' | 'spyglass' | 'plating' | 'hold' | 'topsails' | 'long' | 'heavy' | 'chain' | 'swivel' | 'fire' | 'spear' | 'mortar' | 'firework';
/** (Sea 43) What came with the Boatyard. */
export type NewGear = 'oars' | 'kitesail' | 'anchor' | 'keel' | 'bell' | 'ram' | 'mines' | 'grapnel' | 'smoke' | 'decoy' | 'maiden' | 'rocket' | 'dye' | 'lanterns';
/** (Sea 43) The Shop's shelves, by what a thing is for; on each the cheap and early first. */
export const GEAR_GROUPS = [
  { id: 'sail', items: ['copper', 'oars', 'rudder', 'anchor', 'topsails', 'keel', 'kitesail'] },
  { id: 'earn', items: ['net', 'spyglass', 'bell', 'hold'] },
  { id: 'fight', items: ['firework', 'ram', 'long', 'mines', 'grapnel', 'heavy', 'chain', 'swivel', 'fire', 'spear', 'mortar'] },
  { id: 'safe', items: ['pumps', 'smoke', 'plating', 'rocket', 'decoy', 'maiden'] },
  { id: 'hers', items: ['dye', 'lanterns'] },
] as const satisfies readonly { id: string; items: readonly GearId[] }[];
/** The Shop's order. */
export const GEAR_IDS: readonly GearId[] = GEAR_GROUPS.flatMap((g): readonly GearId[] => g.items);
/** (Sea 43) Used from her belt with a number key, by its slot's order: seconds before each can be used again. */
export const USED: Readonly<Partial<Record<GearId, number>>> = { kitesail: 24, anchor: 5, bell: 3, mines: 7, grapnel: 14, smoke: 32, decoy: 38, rocket: 30 };
/** (Sea 43) In no slot, bought once for every ship: how she looks (`GearBag.looks`). */
export const LOOKS: readonly GearId[] = ['dye', 'lanterns'];
/** (Sea 43) The sail colours: 0 her own canvas, then these. */
export const DYES = 7;
/** (Fighting 23) The items carried aboard as a count, not fitted in a slot. */
export const COUNTED: readonly GearId[] = ['spear'];
/** (Sea 50) Found in wrecks, never sold: each once in a game. */
export const RARES = ['goldnet', 'ghostlamp', 'pirateflag', 'cat', 'patched', 'oldbell', 'luckycoin', 'wheel'] as const;
export type RareId = (typeof RARES)[number];
/** (Sea 50) The patched sails, chosen among her dyes once found: the number after the last dye. */
export const PATCHED = DYES;
/** (Sea 54) What only the traders sell (src/life/lights/towns/stall): each once, hers for every ship, in no slot. */
export const TRADERS = ['pennant', 'stormglass', 'carpenter', 'dragonsails', 'powder', 'dragonhead', 'admiral', 'bluesails', 'goldenseed', 'champion', 'signalfires', 'pilgrim', 'wardrum'] as const;
export type OwnId = (typeof TRADERS)[number];
/** (Sea 54) The dragon sails, chosen among her dyes as the patched ones are. */
export const DRAGON = PATCHED + 1;
/** (World 26) Kalliste's blue sails, the same way. */
export const BLUE = DRAGON + 1;
/** The canvases among her dyes that are a thing of the traders' own. */
export const OWN_DYES: Readonly<Partial<Record<OwnId, number>>> = { dragonsails: DRAGON, bluesails: BLUE };
/** (Fighting 41) Kept in her store for every ship, never fitted, and unlocked from the start. */
export const STOCKED: readonly GearId[] = ['firework'];
/** (Fighting 48) A glider bought here before planes had a runway. `bag`: `state.content.shop`, any shape. */
export const boughtGlider = (bag: unknown): boolean => {
  const open = rec(bag).open;
  return Array.isArray(open) && open.includes('glider');
};
/** Unlocked: by her gold, or from the start. */
export const openIn = (bag: Pick<GearBag, 'open'>, id: GearId): boolean => bag.open.includes(id) || STOCKED.includes(id);
/** The items fitted in a slot. */
export const SLOTTED: readonly GearId[] = GEAR_IDS.filter((id) => !COUNTED.includes(id) && !LOOKS.includes(id) && !STOCKED.includes(id));
/** (Fighting 23) Kraken spears a ship carries at most. */
export const SPEAR = { most: 3 } as const;

/** A ship's kind as the card names her: the first boat, or a shipyard kind. */
export type GearKind = 'first' | 'skiff' | 'cog' | 'pathfinder' | 'frigate' | 'galleon' | 'ironclad' | BoatKind;

export interface GearDef {
  /** Gold, once: the item is unlocked in the Shop. */
  unlock: number;
  /** Gold, a piece. */
  price: number;
  /** The kinds she may be fitted to; left out: every kind. */
  kinds?: readonly GearKind[];
}

/**
 * Prices in gold, by the stage a thing helps in (Home 33): the net to the pumps in her first boat's water, for a trip or
 * less; the spyglass to the long guns with a cog; what a fleet fights with (heavy shot to fire) with a frigate; the
 * figurehead and the mortar with a galleon.
 */
export const GEAR: Readonly<Record<GearId, GearDef>> = {
  net: { unlock: 40, price: 25 },
  // (Fighting 23 §5) Cheap and early: copper, the rudder and the pumps can all be had before the first fight.
  copper: { unlock: 60, price: 35 },
  rudder: { unlock: 90, price: 50 },
  pumps: { unlock: 120, price: 60 },
  spyglass: { unlock: 250, price: 120 },
  plating: { unlock: 450, price: 200 },
  hold: { unlock: 450, price: 200 },
  topsails: { unlock: 500, price: 220 },
  long: { unlock: 600, price: 280 },
  heavy: { unlock: 1500, price: 600 },
  chain: { unlock: 1500, price: 600 },
  swivel: { unlock: 1800, price: 700 },
  fire: { unlock: 2200, price: 900 },
  spear: { unlock: 400, price: 80 },
  // (Fighting 41) A third of a first boat's trip.
  firework: { unlock: 0, price: 80 },
  // (Sea 43)
  oars: { unlock: 80, price: 45 },
  anchor: { unlock: 140, price: 70 },
  dye: { unlock: 150, price: 0 },
  lanterns: { unlock: 200, price: 0 },
  ram: { unlock: 400, price: 180 },
  smoke: { unlock: 400, price: 180 },
  bell: { unlock: 400, price: 180 },
  keel: { unlock: 500, price: 220 },
  mines: { unlock: 1200, price: 500 },
  rocket: { unlock: 1200, price: 500 },
  kitesail: { unlock: 1200, price: 500 },
  grapnel: { unlock: 1600, price: 650 },
  decoy: { unlock: 1500, price: 600 },
  maiden: { unlock: 6000, price: 2500 },
  mortar: { unlock: 9000, price: 3500, kinds: ['frigate', 'galleon', 'ironclad'] },
};

/** What each does, in numbers (see the header). */
export const GEAR_FX = {
  long: 5,
  heavy: 1.5,
  chain: { pace: 0.5, seconds: 8 },
  fire: { every: 3, seconds: 9 },
  copper: 1.15,
  topsails: { pace: 1.25, turn: 0.9 },
  rudder: 1.35,
  plating: { hull: 1.4, pace: 0.9 },
  pumps: 20,
  swivel: 0.7,
  spyglass: 2,
  hold: 1.5,
  /** (Sea 43) The share of a rough sea and a whirlpool a storm keel lets through; seconds before the figurehead saves her again. */
  keel: 0.15,
  /** (Sea 50) The golden net's fish at a haul; what floats on the water is worth so much more with the lucky coin; the old captain's wheel. */
  goldnet: 2,
  luckycoin: 1.5,
  wheel: 1.2,
  maiden: 300,
  /** (Sea 54) The traders' own: her pace, her sight, her mending at sea, her reload, the hits of the ships that follow her. */
  pennant: 1.08,
  stormglass: 1.25,
  carpenter: 2,
  powder: 0.9,
  admiral: 1.25,
  /** (World 26) The ports' own (src/world/big/ports.ts): her ships' turning under Kalliste's sails. */
  bluesails: 1.15,
  /** (Drumhill's) How long the ships that follow her take to load, of their own time. */
  wardrum: 0.8,
  /** (Saint Maren's) What it costs to raise a ship of hers off the bottom, of the usual. */
  pilgrim: 0.5,
  /** (Longwatch's) Columns further off that a ship of theirs is shown on her maps. */
  signalfires: 130,
  /** (Marmora's) Gold more for every ship sunk, by each ball it took. */
  champion: 4,
  /** (Goldacre's) What her fields and herb gardens pay. */
  goldenseed: 4 / 3,
} as const;

/** Slots by kind: a skiff 1, a cog 2, a frigate 3, a galleon 4, (Sea 40) the ironclad 5 (the first boat 1, the pathfinder 2). */
export const SLOTS: Readonly<Record<GearKind, number>> = { first: 1, skiff: 1, cog: 2, pathfinder: 2, frigate: 3, galleon: 4, ironclad: 5, ...ofBoats((b) => b.slots) };

export interface GearBag {
  open: GearId[];
  store: Partial<Record<GearId, number>>;
  on: Record<string, GearId[]>;
  /** (Fighting 23) Kraken spears aboard, by her key. */
  spears: Record<string, number>;
  /** (Sea 43) How she looks, by her key: her sails' colour (1 to DYES − 1), her string of lanterns. */
  looks: Record<string, Look>;
  /** (Sea 50) What she has found that the Shop never sells. */
  rare: RareId[];
  /** (Sea 54) What she has of the traders' own. */
  own: OwnId[];
  /** (Home 45) Gold owed for bright lamps an older save held; paid and dropped as the game opens (the shop's install). */
  owed?: number;
}
export interface Look {
  dye?: number;
  lanterns?: true;
}

const isGear = (x: unknown): x is GearId => typeof x === 'string' && (GEAR_IDS as readonly string[]).includes(x);
const isSlotted = (x: unknown): x is GearId => isGear(x) && !COUNTED.includes(x) && !LOOKS.includes(x) && !STOCKED.includes(x);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/** The bag read back (never throws: anything broken is nothing). */
export function readGear(saved: unknown): GearBag {
  const o = rec(saved);
  const open = Array.isArray(o.open) ? [...new Set(o.open.filter((id): id is GearId => isGear(id) || id === 'glider'))] : [];
  const store: Partial<Record<GearId, number>> = {};
  for (const [k, v] of Object.entries(rec(o.store))) if (isGear(k) && typeof v === 'number' && Number.isFinite(v) && v >= 1) store[k] = Math.min(99, Math.floor(v));
  const on: Record<string, GearId[]> = {};
  for (const [k, v] of Object.entries(rec(o.on))) {
    if (!/^(first|\d+)$/.test(k) || !Array.isArray(v)) continue;
    const list = [...new Set(v.filter(isSlotted))];
    if (list.length) on[k] = list;
  }
  const spears: Record<string, number> = {};
  for (const [k, v] of Object.entries(rec(o.spears))) if (/^(first|\d+)$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v >= 1) spears[k] = Math.min(SPEAR.most, Math.floor(v));
  const looks: Record<string, Look> = {};
  for (const [k, v] of Object.entries(rec(o.looks))) {
    if (!/^(first|\d+)$/.test(k)) continue;
    const l = rec(v), dye = typeof l.dye === 'number' && Number.isInteger(l.dye) && l.dye >= 1 && l.dye <= BLUE ? l.dye : 0;
    if (dye || l.lanterns === true) looks[k] = { ...(dye ? { dye } : {}), ...(l.lanterns === true ? { lanterns: true as const } : {}) };
  }
  const rare = RARES.filter((id) => Array.isArray(o.rare) && o.rare.includes(id));
  const own = TRADERS.filter((id) => Array.isArray(o.own) && o.own.includes(id));
  const owed = oldLamps(o);
  return { open, store, on, spears, looks, rare, own, ...(owed ? { owed } : {}) };
}

/** (Home 45) The gold a saved bag's bright lamps cost: unlocking it, and each one kept or fitted. `readGear` drops them. */
function oldLamps(saved: unknown): number {
  const o = rec(saved), n = rec(o.store).lamp;
  const kept = typeof n === 'number' && Number.isFinite(n) && n >= 1 ? Math.min(99, Math.floor(n)) : 0;
  const on = Object.values(rec(o.on)).filter((v) => Array.isArray(v) && v.includes('lamp')).length;
  return (Array.isArray(o.open) && o.open.includes('lamp') ? 150 : 0) + 80 * (kept + on);
}

/** (Fighting 23) Kraken spears aboard her (0 for a bag that is not one, or none). */
export function spearsOn(bag: unknown, key: string | null): number {
  if (key === null) return 0;
  const n = rec(rec(bag).spears)[key];
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

/** (Fighting 23) One spear thrown from her: one fewer aboard. False: none aboard. `bag`: `state.content.shop`, any shape. */
export function takeSpear(bag: unknown, key: string | null): boolean {
  const n = spearsOn(bag, key);
  if (n <= 0 || key === null) return false;
  const sp = rec(bag).spears as Record<string, number>;
  if (n > 1) sp[key] = n - 1;
  else delete sp[key];
  return true;
}

/** What a ship has fitted (by her key; none for a bag that is not one). */
export function gearOn(bag: unknown, key: string | null): readonly GearId[] {
  if (key === null) return [];
  const list = rec(rec(bag).on)[key];
  return Array.isArray(list) ? list.filter(isGear) : [];
}

/** She has this item fitted. */
export const fitted = (bag: unknown, key: string | null, id: GearId): boolean => gearOn(bag, key).includes(id);

/** (Sea 50) She has found this one. `bag`: `state.content.shop`, any shape. */
export const hasRare = (bag: unknown, id: RareId): boolean => {
  const list = rec(bag).rare;
  return Array.isArray(list) && list.includes(id);
};

/** (Sea 54) She has this one of the traders' own. `bag`: `state.content.shop`, any shape. */
export const hasOwn = (bag: unknown, id: OwnId): boolean => {
  const list = rec(bag).own;
  return Array.isArray(list) && list.includes(id);
};
const ownShare = (bag: unknown, id: 'pennant' | 'stormglass' | 'carpenter' | 'powder' | 'admiral' | 'bluesails' | 'wardrum' | 'champion' | 'goldenseed' | 'pilgrim' | 'wardrum'): number => (hasOwn(bag, id) ? GEAR_FX[id] : 1);
/** (Sea 54) How fast her ships mend at sea, as a share; what a hit of the ships that follow her counts, besides their own shot. */
/** What a field of hers pays, by its kind (1: no field, or no golden seed). */
export const fieldShare = (bag: unknown, kind: string): number => (kind === 'wheat-field' || kind === 'herb-garden' ? ownShare(bag, 'goldenseed') : 1);
/** (World 26) What a ship of theirs that took `hits` balls pays more as it goes under (0: no champion's pennant). */
export const purseOf = (bag: unknown, hits: number): number => (hasOwn(bag, 'champion') ? Math.round((GEAR_FX.champion * hits) / 5) * 5 : 0);
/** (World 26) Columns further off that ships of theirs are shown to her (0: no signal fires). */
export const signalReach = (bag: unknown): number => (hasOwn(bag, 'signalfires') ? GEAR_FX.signalfires : 0);
/** (World 26) What raising a ship of hers costs, of the usual (Saint Maren's lantern). */
export const raiseShare = (bag: unknown): number => ownShare(bag, 'pilgrim');
/** (World 26) The loading of the ships that follow her, of their own time (Drumhill's drum). */
export const drumShare = (bag: unknown): number => ownShare(bag, 'wardrum');
export const mendShare = (bag: unknown): number => ownShare(bag, 'carpenter');
export const fleetHitShare = (bag: unknown): number => ownShare(bag, 'admiral');

/** (Sea 50) `n` pieces of an item found: in her store, and opened in the Shop. */
export function giveGear(bag: GearBag, id: GearId, n = 1): void {
  if (!openIn(bag, id)) bag.open.push(id);
  bag.store[id] = Math.min(99, (bag.store[id] ?? 0) + n);
}

/** (Life 01) She may fish: a net is fitted, or she has the golden one. `bag`: `state.content.shop`. */
export const hasNet = (bag: unknown, key: string | null): boolean => fitted(bag, key, 'net') || hasRare(bag, 'goldnet');


/** Columns her guns reach further: GEAR_FX.long with long guns. */
export const reachMore = (bag: unknown, key: string | null): number => (fitted(bag, key, 'long') ? GEAR_FX.long : 0);

/** What a hit of her guns counts: GEAR_FX.heavy with heavy shot. */
export const hitShare = (bag: unknown, key: string | null): number => (fitted(bag, key, 'heavy') ? GEAR_FX.heavy : 1);

/** The shot's effects on a hit: chain (slows) and fire (burns). */
export const shotFxOf = (bag: unknown, key: string | null): { chain: boolean; fire: boolean } => {
  const g = gearOn(bag, key);
  return { chain: g.includes('chain'), fire: g.includes('fire') };
};

// ── (Fighting 23 §5) how she sails and lasts ──

/** Her pace as a share of her kind's: copper sheathing, topsails, iron plating (1 with none). */
export function paceShare(bag: unknown, key: string | null): number {
  const g = gearOn(bag, key);
  return ownShare(bag, 'pennant') * (g.includes('copper') ? GEAR_FX.copper : 1) * (g.includes('topsails') ? GEAR_FX.topsails.pace : 1) * (g.includes('plating') ? GEAR_FX.plating.pace : 1);
}

/** Her turn as a share of her kind's: a big rudder, topsails (1 with none). */
export function turnShare(bag: unknown, key: string | null): number {
  const g = gearOn(bag, key);
  return (hasRare(bag, 'wheel') ? GEAR_FX.wheel : 1) * ownShare(bag, 'bluesails') * (g.includes('rudder') ? GEAR_FX.rudder : 1) * (g.includes('topsails') ? GEAR_FX.topsails.turn : 1);
}

/** Her hull's hits with iron plating: `of` × GEAR_FX.plating.hull, rounded (else `of`). */
export const hullShare = (bag: unknown, key: string | null, of: number): number => (fitted(bag, key, 'plating') ? Math.round(of * GEAR_FX.plating.hull) : of);

/** Her guns' reload as a share: GEAR_FX.swivel with swivel guns. */
export const reloadShare = (bag: unknown, key: string | null): number => (fitted(bag, key, 'swivel') ? GEAR_FX.swivel : 1) * ownShare(bag, 'powder');

/** How far the helm's chart reaches as a share: GEAR_FX.spyglass with a spyglass. */
export const chartShare = (bag: unknown, key: string | null): number => (fitted(bag, key, 'spyglass') ? GEAR_FX.spyglass : 1);

/** How far she sees as she sails, as a share: the spyglass, and the traders' storm glass. */
export const seeShare = (bag: unknown, key: string | null): number => chartShare(bag, key) * ownShare(bag, 'stormglass');

/** Gold she brings in (her nets' fish, her trade route) as a share: GEAR_FX.hold with a big hold. */
export const holdShare = (bag: unknown, key: string | null): number => (fitted(bag, key, 'hold') ? GEAR_FX.hold : 1);

/** Seconds between hits her pumps mend, in a fight as out of one (null: no pumps). */
export const pumpsEvery = (bag: unknown, key: string | null): number | null => (fitted(bag, key, 'pumps') ? GEAR_FX.pumps : null);

/** (Sea 43) How she looks (none for a bag that is not one). */
export function lookOn(bag: unknown, key: string | null): Look {
  return key === null ? {} : (rec(rec(rec(bag).looks)[key]) as Look);
}

/** (Sea 43) The share of a rough sea and a whirlpool she feels: GEAR_FX.keel with a storm keel. */
export const keelShare = (bag: unknown, key: string | null): number => (fitted(bag, key, 'keel') ? GEAR_FX.keel : 1);

/** She may be fitted with this item (her kind). */
/** (Fighting 44) What is loaded into a gun or stands beside one: nothing to a ship of rocket tubes. */
const GUNS_OWN: readonly GearId[] = ['long', 'heavy', 'chain', 'swivel', 'fire'];
export const fitsKind = (id: GearId, kind: GearKind): boolean => !(hasTubes(kind) && GUNS_OWN.includes(id)) && (!GEAR[id].kinds || GEAR[id].kinds!.includes(kind));

/** Why an item cannot be unlocked: unlocked already, or not the gold. */
export type UnlockWhy = 'open' | 'gold';
export function unlockWhy(bag: GearBag, id: GearId, gold: number): UnlockWhy | null {
  if (openIn(bag, id)) return 'open';
  return gold < GEAR[id].unlock ? 'gold' : null;
}

/** Why a piece cannot be bought: not unlocked, or not the gold. */
export type BuyWhy = 'locked' | 'gold';
export function buyWhy(bag: GearBag, id: GearId, gold: number): BuyWhy | null {
  if (!openIn(bag, id) || LOOKS.includes(id)) return 'locked';
  return gold < GEAR[id].price ? 'gold' : null;
}

/**
 * Why a piece cannot be fitted to her: not her kind, one fitted already, none in the store, or her slots are full.
 * (Fighting 23) A counted item (the spear) takes no slot: it goes aboard, 'full' once she carries SPEAR.most.
 */
export type FitWhy = 'none' | 'kind' | 'fitted' | 'full';
export function fitWhy(bag: GearBag, id: GearId, key: string, kind: GearKind, fromStore = true): FitWhy | null {
  if (!fitsKind(id, kind) || LOOKS.includes(id) || STOCKED.includes(id)) return 'kind';
  if (COUNTED.includes(id)) {
    if (fromStore && !((bag.store[id] ?? 0) >= 1)) return 'none';
    return (bag.spears[key] ?? 0) >= SPEAR.most ? 'full' : null;
  }
  const on = bag.on[key] ?? [];
  if (on.includes(id)) return 'fitted';
  if (fromStore && !((bag.store[id] ?? 0) >= 1)) return 'none';
  if (on.length >= SLOTS[kind]) return 'full';
  return null;
}

/** Fits a piece (from the store, or one just bought: `fromStore` false). False: it cannot be (see `fitWhy`). */
export function fitGear(bag: GearBag, id: GearId, key: string, kind: GearKind, fromStore = true): boolean {
  if (fitWhy(bag, id, key, kind, fromStore)) return false;
  if (fromStore) {
    const n = (bag.store[id] ?? 0) - 1;
    if (n > 0) bag.store[id] = n;
    else delete bag.store[id];
  }
  if (COUNTED.includes(id)) bag.spears[key] = (bag.spears[key] ?? 0) + 1;
  else (bag.on[key] ??= []).push(id);
  return true;
}

/** Takes a piece off her, back to the store. False: none fitted. */
export function unfitGear(bag: GearBag, id: GearId, key: string): boolean {
  const on = bag.on[key];
  const i = on?.indexOf(id) ?? -1;
  if (!on || i < 0) return false;
  on.splice(i, 1);
  if (!on.length) delete bag.on[key];
  bag.store[id] = (bag.store[id] ?? 0) + 1;
  return true;
}

/** What is fitted to her goes down with her (Sunk is gone for good). `bag`: `state.content.shop`, any shape. */
export function dropGear(bag: unknown, key: string | null): void {
  const on = rec(bag).on;
  if (key !== null && on && typeof on === 'object') delete (on as Record<string, unknown>)[key];
  const sp = rec(bag).spears;
  if (key !== null && sp && typeof sp === 'object') delete (sp as Record<string, unknown>)[key];
  const lk = rec(bag).looks;
  if (key !== null && lk && typeof lk === 'object') delete (lk as Record<string, unknown>)[key];
}
