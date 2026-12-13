// Foes: anything in the world the player's guns may fire at (Fighting, order 02a). Owner: Fighting.
//
// Any rules (an area's, or a content's `<name>.rules.ts` in its install) put foes in the world by claiming them:
//
//   install({ ctx }) {
//     ctx.claimFoes('hulk', () => (bag.at ? [{ id: 'hulk-3', x, z, hits: 3, taken: bag.taken, afloat: true }] : []), (id) => bag.taken++);
//   }
//
// The list is asked again whenever foes are wanted, so it is always the owner's own state; nothing here is saved.
// `struck` tells the owner one ball hit one of its foes (the owner counts it, sinks it, pays for it).
// The Empire lists every foe (`foes()`); a gun's rules list them with `foesOf(ctx)` and strike with `strikeFoe`.
//
// Where she is: whoever knows (the gun's act at the helm) tells it here (`tellHer`), so a foe's rules can lay
// itself near her (`herOf`). Not saved: until she is told, null.

import type { Ctx } from '../shared/context';

/** What an owner says of one of its foes. */
export interface FoeClaim {
  /** Its own name among all foes (begin it with the owner's name: `hulk-3`). */
  id: string;
  /** Where it lies (world columns, its middle). */
  x: number;
  z: number;
  /** Its hull's radius (columns). Left out: FOE_HULL. */
  r?: number;
  /** Hits it takes before it is beaten, and hits it has taken. */
  hits: number;
  taken: number;
  /** On the water (a ship, a serpent) or ashore (raiders). */
  afloat: boolean;
  /** The way its bow points (degrees, the boat's convention), if it has one. */
  heading?: number | null;
}

/** A foe as the Empire lists it: its claim, its owner's name, its radius and heading filled in. */
export interface Foe extends Required<FoeClaim> {
  owner: string;
  heading: number | null;
}

/** A foe's hull radius when its owner leaves it out (columns). */
export const FOE_HULL = 0.9;

/** Where she is (world columns, heading in degrees) and when she was told (seconds of play). */
export interface FoeHer {
  x: number;
  z: number;
  heading: number;
  at: number;
}

interface Claimed {
  list: () => readonly FoeClaim[];
  struck: (id: string) => void;
}

interface Registry {
  claims: Map<string, Claimed>;
  her: FoeHer | null;
}

const registries = new WeakMap<object, Registry>();
const registryOf = (ctx: Ctx): Registry => {
  let r = registries.get(ctx);
  if (!r) registries.set(ctx, (r = { claims: new Map(), her: null }));
  return r;
};

const finite = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Every foe claimed, in the owners' order (by name); a claim whose list throws or lies has none. */
export function foesOf(ctx: Ctx): Foe[] {
  const out: Foe[] = [];
  const claims = registryOf(ctx).claims;
  for (const owner of [...claims.keys()].sort()) {
    let list: readonly FoeClaim[] = [];
    try {
      list = claims.get(owner)!.list();
    } catch {
      list = [];
    }
    for (const f of Array.isArray(list) ? list : []) {
      if (!f || typeof f.id !== 'string' || !Number.isFinite(f.x) || !Number.isFinite(f.z)) continue;
      out.push({
        id: f.id,
        owner,
        x: f.x,
        z: f.z,
        r: Math.max(0.05, finite(f.r, FOE_HULL)),
        hits: Math.max(1, Math.floor(finite(f.hits, 1))),
        taken: Math.max(0, Math.floor(finite(f.taken, 0))),
        afloat: f.afloat !== false,
        heading: typeof f.heading === 'number' && Number.isFinite(f.heading) ? f.heading : null,
      });
    }
  }
  return out;
}

/** One ball hit this foe: its owner is told. False: no such foe now. */
export function strikeFoe(ctx: Ctx, id: string): boolean {
  const foe = foesOf(ctx).find((f) => f.id === id);
  if (!foe) return false;
  registryOf(ctx).claims.get(foe.owner)!.struck(foe.id);
  return true;
}

/** Tells the foes where she is now (the gun's act, at the helm). */
export function tellHer(ctx: Ctx, her: { x: number; z: number; heading: number }): void {
  if (![her.x, her.z, her.heading].every(Number.isFinite)) return;
  registryOf(ctx).her = { x: her.x, z: her.z, heading: her.heading, at: ctx.s.played };
}

/** Where she was last told to be, or null. */
export function herOf(ctx: Ctx): FoeHer | null {
  return registryOf(ctx).her;
}

/** Puts `claimFoes` on the context (installFighting). A second claim of one name replaces the first. */
export function installFoes(ctx: Ctx): void {
  const reg = registryOf(ctx);
  ctx.claimFoes = (name, list, struck) => {
    reg.claims.set(name, { list, struck });
  };
}

/** Fighting's part of the Empire for foes: every foe in the world now. */
export function foesApi(ctx: Ctx): { foes(): readonly Foe[] } {
  return { foes: () => foesOf(ctx) };
}
