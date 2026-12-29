// What is about to fall on her ships, as whoever sails one by itself reads it (Fighting 32). Pure. Owner: Fighting.
//
// Attacks made for a dodging hand (the serpent's lane and coil, the kraken's arms, the Colossus's ball and wave) are drawn
// on the water before they fall. With nobody at a helm her mate (./mate.ts) reads the same signs: whoever makes such an
// attack says it here (`claimDangers`), one Danger a sign, while its sign stands and while it falls.

import type { Ctx } from '@/empire/lights/shared/context';
import type { Sailing } from '../serpent/dodge';

export interface Danger {
  /** The same for as long as this one sign stands (what the mate has seen is kept by it). */
  id: string;
  /** Seconds from now until it is over. */
  ends: number;
  /** A ship of `kind` sailed to `s` in `t` seconds is struck by it then. */
  hits(t: number, s: Readonly<Sailing>, kind: string): boolean;
  /** Where to steer to be out of it, when one plain turn does not do (the coil's gap). */
  to?: { x: number; z: number };
}

const byCtx = new WeakMap<Ctx, Map<string, () => readonly Danger[]>>();

/** A fight's rules say its signs now (asked whenever wanted; a second claim of one name replaces the first). */
export function claimDangers(ctx: Ctx, name: string, list: () => readonly Danger[]): void {
  let m = byCtx.get(ctx);
  if (!m) byCtx.set(ctx, (m = new Map()));
  m.set(name, list);
}

/** Every sign standing now. */
export function dangersOf(ctx: Ctx): Danger[] {
  const out: Danger[] = [];
  for (const list of byCtx.get(ctx)?.values() ?? []) out.push(...list());
  return out;
}

/** A fight with no armed ship in it that goes on whoever is at a helm (one dealt at sea, a wonder's own), and where it is
 * held if it has a place of its own: with nothing to shoot at for a while, her mate keeps about there, `r` columns round it. */
export interface Battle {
  at: Readonly<{ x: number; z: number; r: number }> | null;
  /** The fight is over once she is this far from there: he turns back well inside it. */
  water?: Readonly<{ x: number; z: number; r: number }>;
  /** Water there the foe does not come into (a shore's, a harbour's): he keeps out of it. */
  shuns?(x: number, z: number): boolean;
}
const taken = new WeakMap<Ctx, () => boolean>();
/** (Fighting 52) While `on`, the sea she sails is a great battle's: the deck deals nothing beside it, no fight, no sight, no weather. */
export const claimSea = (ctx: Ctx, on: () => boolean): void => void taken.set(ctx, on);
export const seaTaken = (ctx: Ctx): boolean => taken.get(ctx)?.() ?? false;
const battles = new WeakMap<Ctx, Map<string, () => Battle | null>>();
export function claimBattle(ctx: Ctx, name: string, on: () => Battle | null): void {
  let m = battles.get(ctx);
  if (!m) battles.set(ctx, (m = new Map()));
  m.set(name, on);
}
export function battleOf(ctx: Ctx): Battle | null {
  let any: Battle | null = null;
  // (One that says where before one that does not: the deck says only that something it dealt is a fight.)
  for (const on of battles.get(ctx)?.values() ?? []) {
    const b = on();
    if (b && (!any || (b.at && !any.at) || (b.water && !any.water))) any = b;
  }
  return any;
}
