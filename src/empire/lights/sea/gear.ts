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
// What each does (read where the fight, the lamp and the fishing read it):
//   net     she may fish at a fishing spot (`hasNet`: Life 01's fishing)
//   lamp    her lamp carries GEAR_FX.lamp × as far past lit water, and she sees as much further through the mist
//   long    her guns reach GEAR_FX.long columns further (her hand's, and her fleet's guns)
//   heavy   each hit of her guns counts GEAR_FX.heavy hits
//   chain   a hit tears the struck ship's sails: she sails at GEAR_FX.chain.pace of her pace for GEAR_FX.chain.seconds
//   fire    a hit sets the struck ship burning: one more hit every GEAR_FX.fire.every seconds for GEAR_FX.fire.seconds
//   mortar  a frigate or a galleon: one long-recharge arcing shell that lands a small blast (the mortar's own rules)
//
// Saved in the shop's bag (`state.content.shop`, src/life/lights/sea/shop/shop.rules.ts): `open` the unlocked items,
// `store` the pieces bought and not fitted, `on` what each ship has fitted, by her key (`'first'` or her id, as
// ./upgrades.ts `shipKey`). Anything broken reads as nothing.

export type GearId = 'net' | 'lamp' | 'long' | 'heavy' | 'chain' | 'fire' | 'mortar';
/** The Shop's order: cheap and early first, the mortar last. */
export const GEAR_IDS: readonly GearId[] = ['net', 'lamp', 'long', 'heavy', 'chain', 'fire', 'mortar'];

/** A ship's kind as the card names her: the first boat, or a shipyard kind. */
export type GearKind = 'first' | 'skiff' | 'cog' | 'pathfinder' | 'frigate' | 'galleon';

export interface GearDef {
  /** Gold, once: the item is unlocked in the Shop. */
  unlock: number;
  /** Gold, a piece. */
  price: number;
  /** The kinds she may be fitted to; left out: every kind. */
  kinds?: readonly GearKind[];
}

/**
 * Prices in gold (the town makes about 1.3–1.7 g/s in the first half hour, several g/s by the frigate): the net is a
 * minute's gold, the lamp and long guns a few minutes', the shots a goal of the first hour, the mortar "a lot of gold".
 */
export const GEAR: Readonly<Record<GearId, GearDef>> = {
  net: { unlock: 40, price: 25 },
  lamp: { unlock: 150, price: 80 },
  long: { unlock: 300, price: 150 },
  heavy: { unlock: 400, price: 180 },
  chain: { unlock: 450, price: 200 },
  fire: { unlock: 600, price: 250 },
  mortar: { unlock: 2500, price: 1000, kinds: ['frigate', 'galleon'] },
};

/** What each does, in numbers (see the header). */
export const GEAR_FX = {
  lamp: 1.5,
  long: 4,
  heavy: 1.5,
  chain: { pace: 0.5, seconds: 8 },
  fire: { every: 3, seconds: 9 },
} as const;

/** Slots by kind: a skiff 1, a cog 2, a frigate 3, a galleon 4 (the first boat 1, the pathfinder 2). */
export const SLOTS: Readonly<Record<GearKind, number>> = { first: 1, skiff: 1, cog: 2, pathfinder: 2, frigate: 3, galleon: 4 };

export interface GearBag {
  open: GearId[];
  store: Partial<Record<GearId, number>>;
  on: Record<string, GearId[]>;
}

const isGear = (x: unknown): x is GearId => typeof x === 'string' && (GEAR_IDS as readonly string[]).includes(x);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/** The bag read back (never throws: anything broken is nothing). */
export function readGear(saved: unknown): GearBag {
  const o = rec(saved);
  const open = Array.isArray(o.open) ? [...new Set(o.open.filter(isGear))] : [];
  const store: Partial<Record<GearId, number>> = {};
  for (const [k, v] of Object.entries(rec(o.store))) if (isGear(k) && typeof v === 'number' && Number.isFinite(v) && v >= 1) store[k] = Math.min(99, Math.floor(v));
  const on: Record<string, GearId[]> = {};
  for (const [k, v] of Object.entries(rec(o.on))) {
    if (!/^(first|\d+)$/.test(k) || !Array.isArray(v)) continue;
    const list = [...new Set(v.filter(isGear))];
    if (list.length) on[k] = list;
  }
  return { open, store, on };
}

/** What a ship has fitted (by her key; none for a bag that is not one). */
export function gearOn(bag: unknown, key: string | null): readonly GearId[] {
  if (key === null) return [];
  const list = rec(rec(bag).on)[key];
  return Array.isArray(list) ? list.filter(isGear) : [];
}

/** She has this item fitted. */
export const fitted = (bag: unknown, key: string | null, id: GearId): boolean => gearOn(bag, key).includes(id);

/** (Life 01) She may fish: a net is fitted. `bag`: `state.content.shop`. */
export const hasNet = (bag: unknown, key: string | null): boolean => fitted(bag, key, 'net');

/** Her lamp's reach (and her sight through the mist) as a share of her kind's: GEAR_FX.lamp with the bright lamp. */
export const lampShare = (bag: unknown, key: string | null): number => (fitted(bag, key, 'lamp') ? GEAR_FX.lamp : 1);

/** Columns her guns reach further: GEAR_FX.long with long guns. */
export const reachMore = (bag: unknown, key: string | null): number => (fitted(bag, key, 'long') ? GEAR_FX.long : 0);

/** What a hit of her guns counts: GEAR_FX.heavy with heavy shot. */
export const hitShare = (bag: unknown, key: string | null): number => (fitted(bag, key, 'heavy') ? GEAR_FX.heavy : 1);

/** The shot's effects on a hit: chain (slows) and fire (burns). */
export const shotFxOf = (bag: unknown, key: string | null): { chain: boolean; fire: boolean } => {
  const g = gearOn(bag, key);
  return { chain: g.includes('chain'), fire: g.includes('fire') };
};

/** She may be fitted with this item (her kind). */
export const fitsKind = (id: GearId, kind: GearKind): boolean => !GEAR[id].kinds || GEAR[id].kinds!.includes(kind);

/** Why an item cannot be unlocked: unlocked already, or not the gold. */
export type UnlockWhy = 'open' | 'gold';
export function unlockWhy(bag: GearBag, id: GearId, gold: number): UnlockWhy | null {
  if (bag.open.includes(id)) return 'open';
  return gold < GEAR[id].unlock ? 'gold' : null;
}

/** Why a piece cannot be bought: not unlocked, or not the gold. */
export type BuyWhy = 'locked' | 'gold';
export function buyWhy(bag: GearBag, id: GearId, gold: number): BuyWhy | null {
  if (!bag.open.includes(id)) return 'locked';
  return gold < GEAR[id].price ? 'gold' : null;
}

/** Why a piece cannot be fitted to her: not her kind, one fitted already, none in the store, or her slots are full. */
export type FitWhy = 'none' | 'kind' | 'fitted' | 'full';
export function fitWhy(bag: GearBag, id: GearId, key: string, kind: GearKind, fromStore = true): FitWhy | null {
  if (!fitsKind(id, kind)) return 'kind';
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
  (bag.on[key] ??= []).push(id);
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
}
