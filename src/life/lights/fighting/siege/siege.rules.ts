// A siege of a great place belongs to her and the place alone (Fighting 46). Pure; nothing saved.
//
// The great places are the chart's guarded wonders and any wonder with a fight of its own (../wonder-fights). A siege
// begins when a ship of hers comes within SIEGE_WATER.on columns of the place's edge while its light is dark, and is over
// when the light is lit or all of hers have been SIEGE_WATER.off columns from its edge for SIEGE_WATER.gone seconds.
//
//   its water      SIEGE_WATER.clear columns round its edge.
//   squadrons      of others (the Grey Court's, the Red Sails', the Iron Fleet's own that are not the walls') that are not
//                  fighting her already see nothing, hold their fire, and go home till it is over (`staysOut`, asked by
//                  their own rules). One she strikes STRAY times fights back.
//                  One that has seen her but is not within its guns' reach of her as it begins turns away (`breaksOff`).
//                  Her fleet's gunners leave alone whatever keeps out (`keptOut`, ../fleet).
//   lone ships     (`LONE`: the wreckers' sloops, longships, harpooners …) are held at the foes' list: no gun, no chase,
//                  unless they were at her as it began, or she strikes them so.
//   others' guns   a small place's battery in its water holds its fire once a gun of the great place is down, unless she comes close to it or breaks a
//                  gun of it.
//   storms         none gathers, and one over her when it begins blows itself out (../../sea/hostile/rough-sea).
//
// `told`: what is left standing as she leaves, for ./siege.show.ts.

import { holdFoes, shipsSeen, foesOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { lightOfSlot } from '@/empire/lights/lighthouses/around';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { SLOTS } from '@/world/big/chart';
import { fightOf } from '../wonder-fights/fights';
import { isLastBox, LAST, gunQuiet } from '../last-battle/last-guns';
import { gunsAll, gunsFound, gunsStanding, isWonderGun, standingGuns, type WonderGun } from '../wonder-guns/wonder-guns.rules';

export const SIEGE_WATER = { on: 34, off: 62, gone: 6, clear: 75 } as const;

/**
 * Hits of hers in one siege on a ship that keeps out of it before it (and its mates) answers: a ball that goes astray in a
 * broadside at the walls rouses nobody. And within this of a ship of hers the guns of another place close by do fire.
 */
const STRAY = 5, BY = 9;

/** The place a wonder's gun belongs to, by its id. */
const placeOf = (id: string): string => id.slice('wgun-'.length).replace(/-\d+$/, '');

/** Owners of foes that sail alone, the duel moving them: held here. */
const LONE: ReadonlySet<string> = new Set(['sloop', 'longship', 'harpooners', 'warships', 'hulk', 'warship', 'route-raid']);

export interface SiegeNow {
  /** The wonder's slot. */
  place: string;
  x: number;
  z: number;
  /** Half its width. */
  r: number;
  since: number;
}

export interface Sieges {
  readonly now: Readonly<SiegeNow> | null;
  /** The one she broke off last, its light still dark. */
  readonly left: Readonly<{ place: string; at: number }> | null;
}

const byCtx = new WeakMap<Ctx, () => SiegeNow | null>();
/** (Fighting 52) Ships sent out by the place itself, by their foe ids: they are of the siege, not kept out of it. */
const joined = new WeakMap<Ctx, ReadonlySet<string>>();
export const joinSiege = (ctx: Ctx, ids: readonly string[]): void => void joined.set(ctx, new Set(ids));
const strays = new WeakMap<SiegeNow, Map<string, number>>();
/** She struck a ship of this company, which sails at (x, z) and keeps out of the siege: whether it has had enough of it. */
export function provoked(ctx: Ctx, company: string, x: number, z: number): boolean {
  const w = siegeOf(ctx);
  if (!w || !staysOut(ctx, x, z)) return false;
  const all = strays.get(w) ?? new Map<string, number>(), n = (all.get(company) ?? 0) + 1;
  strays.set(w, all.set(company, n));
  return n >= STRAY;
}
/** The siege she is in now, or null. */
export const siegeOf = (ctx: Ctx): SiegeNow | null => byCtx.get(ctx)?.() ?? null;

/** Whether what sails at (x, z) keeps out of the siege going on now (its rules ask; those in a fight with her already do not). */
export function staysOut(ctx: Ctx, x: number, z: number): boolean {
  const w = siegeOf(ctx);
  return !!w && Math.hypot(x - w.x, z - w.z) <= w.r + SIEGE_WATER.clear * 1.6;
}

const SQUADRONS: ReadonlySet<string> = new Set(['red-pair', 'grey-navy', 'iron-fleet']);
/** A ship that takes no part in the siege going on now: her fleet's gunners leave it alone too, unless she picks it. */
export const keptOut = (ctx: Ctx, f: { owner: string; id?: string; armed?: unknown; x: number; z: number }): boolean =>
  !f.armed && !(f.id !== undefined && joined.get(ctx)?.has(f.id)) && (LONE.has(f.owner) || SQUADRONS.has(f.owner)) && staysOut(ctx, f.x, f.z);

/** The siege has just begun, and these ships of a squadron that has seen her are not at her yet: they let her be. */
export function breaksOff(ctx: Ctx, ships: readonly { x: number; z: number }[], reach: number): boolean {
  const w = siegeOf(ctx);
  if (!w || ctx.s.played - w.since > 2 || !ships.some((q) => staysOut(ctx, q.x, q.z))) return false;
  return !shipsSeen(ctx).some((o) => ships.some((q) => Math.hypot(o.x - q.x, o.z - q.z) <= reach + 2));
}

/** Of the places a squadron may wait, the first outside the siege's water, else the farthest from it. */
export function outOf<P extends { x: number; z: number }>(ctx: Ctx, places: readonly P[]): P {
  const w = siegeOf(ctx), far = (p: P): number => (w ? Math.hypot(p.x - w.x, p.z - w.z) - w.r : Infinity);
  return places.find((p) => far(p) > SIEGE_WATER.clear) ?? places.reduce((a, b) => (far(b) > far(a) ? b : a));
}

export default defineRules<Record<string, never>, Sieges>({
  name: 'siege',
  read: () => ({}),
  install({ ctx }) {
    const s = ctx.s;
    let now: SiegeNow | null = null, left: { place: string; at: number } | null = null, near = 0;
    /** Lone ships that were at her as it began, or that she has struck since. */
    let since = new Map<string, number>();
    /** Other places' batteries close by that hold their fire, and their guns as it began. */
    let quiet = new Set<string>();
    const guns = new Map<string, number>();
    let hushed = 0;
    byCtx.set(ctx, () => now);
    const inside = (f: FoeClaim): boolean => !!now && Math.hypot(f.x - now.x, f.z - now.z) <= now.r + SIEGE_WATER.clear;
    holdFoes(ctx, (owner, f) => {
      if (!now) return false;
      if (isWonderGun(f.id)) return quiet.has(placeOf(f.id)) || gunQuiet(ctx, f.id);
      if (!LONE.has(owner) || !inside(f) || joined.get(ctx)?.has(f.id)) return false;
      const was = since.get(f.id);
      return was !== -1 && f.taken < (was ?? 0) + STRAY;
    });
    const dark = (id: string): boolean => !ctx.lighthouseLit(lightOfSlot(id)) && (gunsFound(ctx, id) > 0 || (id === LAST && gunsAll(ctx).some((g) => isLastBox(g.wonder))) || !!fightOf(ctx, id));
    /** The batteries of other places in its water hold their fire, but one she comes close to or has broken a gun of. */
    const hush = (ships: readonly { x: number; z: number }[]): void => {
      hushed = s.played;
      const up = new Map<string, WonderGun[]>();
      for (const g of standingGuns(ctx)) if (now && !g.wonder.startsWith(now.place) && Math.hypot(g.x - now.x, g.z - now.z) <= now.r + SIEGE_WATER.clear) up.set(g.wonder, [...(up.get(g.wonder) ?? []), g]);
      quiet = new Set();
      // (Till a gun of the place itself is down she may be there for the small one.)
      if (now && !fightOf(ctx, now.place) && gunsStanding(ctx, now.place) >= gunsFound(ctx, now.place)) return;
      for (const [id, list] of up) {
        if (!guns.has(id)) guns.set(id, list.length);
        if (list.length >= guns.get(id)! && !list.some((g) => ships.some((o) => Math.hypot(o.x - g.x, o.z - g.z) <= BY))) quiet.add(id);
      }
    };
    return {
      tick() {
        const ships = shipsSeen(ctx);
        const off = (p: { x: number; z: number; r: number }): number => Math.min(Infinity, ...ships.map((o) => Math.hypot(o.x - p.x, o.z - p.z) - p.r));
        if (now) {
          if (off(now) <= SIEGE_WATER.off) near = s.played;
          const lit = !dark(now.place);
          if (!lit && s.played - near < SIEGE_WATER.gone) {
            if (s.played - hushed >= 0.25) hush(ships);
            return false;
          }
          if (!lit) left = { place: now.place, at: s.played };
          now = null;
          return false;
        }
        for (const sl of SLOTS) {
          const p = { x: sl.x, z: sl.z, r: sl.across / 2 };
          if (off(p) > SIEGE_WATER.on || !dark(sl.id)) continue;
          const at = foesOf(ctx).filter((f) => LONE.has(f.owner) && f.armed && ships.some((o) => Math.hypot(o.x - f.x, o.z - f.z) <= f.armed!.reach + 2));
          // (-1: held never; else held till she has struck it STRAY times.)
          since = new Map(foesOf(ctx).filter((f) => LONE.has(f.owner)).map((f) => [f.id, at.includes(f) ? -1 : f.taken]));
          now = { place: sl.id, ...p, since: s.played };
          near = s.played;
          guns.clear();
          hush(ships);
          break;
        }
        return false;
      },
      api: {
        get now() {
          return now;
        },
        get left() {
          return left;
        },
      },
    };
  },
});
