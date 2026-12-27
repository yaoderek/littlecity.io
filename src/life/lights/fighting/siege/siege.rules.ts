// A siege of a great place belongs to her and the place alone (Fighting 46). Pure; nothing saved.
//
// The great places are the chart's guarded wonders and any wonder with a fight of its own (../wonder-fights). A siege
// begins when a ship of hers comes within SIEGE_WATER.on columns of the place's edge while its light is dark, and is over
// when the light is lit or all of hers have been SIEGE_WATER.off columns from its edge for SIEGE_WATER.gone seconds.
//
//   its water      SIEGE_WATER.clear columns round its edge.
//   squadrons      of others (the Grey Court's, the Red Sails', the Iron Fleet's own that are not the walls') that are not
//                  fighting her already see nothing, hold their fire, and go home till it is over (`staysOut`, asked by
//                  their own rules). One she strikes herself fights back.
//   lone ships     (`LONE`: the wreckers' sloops, longships, harpooners …) are held at the foes' list: no gun, no chase,
//                  unless they were at her as it began, or she strikes them.
//   storms         none gathers, and one over her when it begins blows itself out (../../sea/hostile/rough-sea).
//
// `told`: what is left standing as she leaves, for ./siege.show.ts.

import { holdFoes, shipsSeen, foesOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { SLOTS } from '@/world/big/chart';
import { fightOf } from '../wonder-fights/fights';
import { gunsFound } from '../wonder-guns/wonder-guns.rules';

export const SIEGE_WATER = { on: 34, off: 62, gone: 6, clear: 75 } as const;

/** Owners of foes that sail alone, the duel moving them: held here. */
const LONE: ReadonlySet<string> = new Set(['sloop', 'longship', 'harpooners', 'hulk', 'warship', 'route-raid']);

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
/** The siege she is in now, or null. */
export const siegeOf = (ctx: Ctx): SiegeNow | null => byCtx.get(ctx)?.() ?? null;

/** Whether what sails at (x, z) keeps out of the siege going on now (its rules ask; those in a fight with her already do not). */
export function staysOut(ctx: Ctx, x: number, z: number): boolean {
  const w = siegeOf(ctx);
  return !!w && Math.hypot(x - w.x, z - w.z) <= w.r + SIEGE_WATER.clear * 1.6;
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
    byCtx.set(ctx, () => now);
    const inside = (f: FoeClaim): boolean => !!now && Math.hypot(f.x - now.x, f.z - now.z) <= now.r + SIEGE_WATER.clear;
    holdFoes(ctx, (owner, f) => {
      if (!now || !LONE.has(owner) || !inside(f)) return false;
      const was = since.get(f.id);
      return was === undefined || f.taken <= was;
    });
    const dark = (id: string): boolean => !ctx.lighthouseLit(`wonder-${id}`) && (gunsFound(ctx, id) > 0 || !!fightOf(ctx, id));
    return {
      tick() {
        const ships = shipsSeen(ctx);
        const off = (p: { x: number; z: number; r: number }): number => Math.min(Infinity, ...ships.map((o) => Math.hypot(o.x - p.x, o.z - p.z) - p.r));
        if (now) {
          if (off(now) <= SIEGE_WATER.off) near = s.played;
          const lit = !dark(now.place);
          if (!lit && s.played - near < SIEGE_WATER.gone) return false;
          if (!lit) left = { place: now.place, at: s.played };
          now = null;
          return false;
        }
        for (const sl of SLOTS) {
          const p = { x: sl.x, z: sl.z, r: sl.across / 2 };
          if (off(p) > SIEGE_WATER.on || !dark(sl.id)) continue;
          const at = foesOf(ctx).filter((f) => LONE.has(f.owner) && f.armed && ships.some((o) => Math.hypot(o.x - f.x, o.z - f.z) <= f.armed!.reach + 2));
          // (-1: held never; else held till it has more hits than it had.)
          since = new Map(foesOf(ctx).filter((f) => LONE.has(f.owner)).map((f) => [f.id, at.includes(f) ? -1 : f.taken]));
          now = { place: sl.id, ...p, since: s.played };
          near = s.played;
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
