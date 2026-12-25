// Her ships' upgrades (Slice 05, the dock card). Owner: Sea. Pure.
//
// Three upgrades a ship, three levels each, bought at a dock where she lies (src/ui/lights/dock.ts), paid in gold
// AND blocks (Derek, 2026-12-15: "gold and blocks are used to pay for upgrades, and it'll require both"):
//
//   hull    UPGRADE.hull more hits before she sinks, a level (the duel's hull: src/life/lights/fighting/duel)
//   guns    UPGRADE.guns more gun a side, a level: she fires that many more balls a broadside (her hand's at the
//           helm, src/life/lights/sea/acts/gun.rules.ts; the fleet's, src/life/lights/fighting/fleet/fleet.rules.ts)
//   sails   UPGRADE.sails more of her pace, a level: at the helm and following (the duel's `craftPace`)
//
// Saved with each ship by her key (`'first'`: the first boat; else the shipyard ship's id as a string) in Sea's
// part of the save (`s.sea.up`); a ship with no entry, or a missing field, is level 0. Sunk, her upgrades go with
// her (`dropUpgrades`). The price is the same for every kind of ship and rises by level (UPGRADE_PRICE).
//
// Paced on Slice 04's first half hour (the boat mended by about minute 4, her dock by 5, the town making about
// 1.3–1.7 gold a second, felled trees and found buildings paying blocks): level 1 (100 gold, 6 blocks) is about a
// minute and a half after the dock; level 2 (250, 15) a few minutes more; level 3 (600, 30) a goal of the first hour,
// all nine of one ship 2,850 gold and 153 blocks.
//
// (Sea 24) Levels 2 and 3 need a bigger shipyard (UPGRADE_TIER, her best yard's tier: ./yard.ts): level 2 its timber
// shed, level 3 its long slip. Level 1 needs none (the first boat's, bought before any yard).

export type Upgrade = 'hull' | 'guns' | 'sails';
export const UPGRADES: readonly Upgrade[] = ['hull', 'guns', 'sails'];
export type Levels = Record<Upgrade, number>;

/** The levels an upgrade has. */
export const UPGRADE_TOP = 3;

/** What each level adds: hits before she sinks, guns a side, a share of her pace. */
export const UPGRADE = { hull: 2, guns: 1, sails: 0.12 } as const;

/** The price of level 1, 2 and 3 of any upgrade, on any ship: gold and blocks, both. (Home 33: a cog's stage, a frigate's, a galleon's.) */
export const UPGRADE_PRICE: readonly { gold: number; blocks: number }[] = [
  { gold: 100, blocks: 6 },
  { gold: 500, blocks: 20 },
  { gold: 2500, blocks: 70 },
];

/** (Sea 24) The yard tier each level needs (her best yard's: ./yard.ts): level 1 none, 2 a shed, 3 the long slip. */
export const UPGRADE_TIER: readonly number[] = [0, 2, 3];

/** (Sea 24) The yard tier the next level of an upgrade at `level` needs (0: none; at the top, 0). */
export function tierFor(level: number): number {
  return level >= 0 && level < UPGRADE_TOP ? UPGRADE_TIER[Math.floor(level)]! : 0;
}

/** The key a ship's upgrades are saved by: `'first'` for the first boat, else her id. */
export function shipKey(ship: 'first' | number | null | undefined): string {
  return ship === 'first' || ship === null || ship === undefined ? 'first' : String(ship);
}

/** The key of a craft as the fight names her (`{ kind: 'first', ship: null }` or a shipyard ship's id). */
export function craftUpKey(c: { kind: string; ship: number | null } | null | undefined): string | null {
  if (!c || c.kind === 'dinghy') return null;
  return c.kind === 'first' || c.ship === null ? 'first' : String(c.ship);
}

const ZERO: Levels = Object.freeze({ hull: 0, guns: 0, sails: 0 }) as Levels;
const lvl = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(UPGRADE_TOP, Math.floor(x))) : 0);

/** The saved upgrades read back (never throws: anything broken is level 0). */
export function readUpgrades(x: unknown): Record<string, Levels> {
  const out: Record<string, Levels> = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
    if (!/^(first|\d+)$/.test(k) || !v || typeof v !== 'object') continue;
    const o = v as Record<string, unknown>;
    const l = { hull: lvl(o.hull), guns: lvl(o.guns), sails: lvl(o.sails) };
    if (l.hull || l.guns || l.sails) out[k] = l;
  }
  return out;
}

/** Her levels (all 0 for a ship with none, or no saved bag at all). */
export function levelsOf(up: Readonly<Record<string, Levels>> | undefined | null, key: string | null): Levels {
  if (!up || key === null) return ZERO;
  const l = up[key];
  return l ? { hull: lvl(l.hull), guns: lvl(l.guns), sails: lvl(l.sails) } : ZERO;
}

/** The price of the next level of an upgrade at `level` (null: at the top). */
export function upgradePrice(level: number): { gold: number; blocks: number } | null {
  return level >= 0 && level < UPGRADE_TOP ? UPGRADE_PRICE[Math.floor(level)]! : null;
}

/** Hits she takes before she sinks: her kind's, and UPGRADE.hull a level. */
export function hullWith(base: number, l: Levels): number {
  return base + UPGRADE.hull * l.hull;
}

/** Guns a side: her own (0 for a boat with none), and UPGRADE.guns a level. */
export function gunsWith(base: number, l: Levels): number {
  return Math.max(0, base) + UPGRADE.guns * l.guns;
}

/** Her share of her kind's pace (1 with no sails bought). */
export function paceWith(l: Levels): number {
  return 1 + UPGRADE.sails * l.sails;
}

/** Why an upgrade cannot be bought now, or null: it can. */
export type UpgradeWhy = 'top' | 'yard' | 'gold' | 'blocks' | 'ship';
/** `tier`: her best shipyard's (0: none); a level whose yard is not built yet is 'yard'. */
export function upgradeWhy(level: number, gold: number, blocks: number, tier = Infinity): Exclude<UpgradeWhy, 'ship'> | null {
  const p = upgradePrice(level);
  if (!p) return 'top';
  if (tier < tierFor(level)) return 'yard';
  if (gold < p.gold) return 'gold';
  if (blocks < p.blocks) return 'blocks';
  return null;
}

/** Her upgrades go down with her. */
export function dropUpgrades(up: Record<string, Levels> | undefined | null, key: string | null): void {
  if (up && key !== null) delete up[key];
}
