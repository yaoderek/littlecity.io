// Wreckers' Rock, number 4 of the chain (docs/studio/areas/lighthouses.md, "The ten"): a dead lighthouse on a rock
// out past the first three, and beside it the wreckers' false light. Their ship (the wreckers' sloop, Fighting's
// armed foe: ../../fighting/foes/sloop/sloop.rules.ts) lies off the rock on her side of it, holding its place until a ship of
// hers comes within its gun's reach, and then hunts her inside its home water round the rock (the duel fights it:
// ../../fighting/duel/duel.rules.ts). While it floats unbeaten the lighthouse cannot be bought (its guard, `ready`).
// Beaten (struck, whether or not she takes it as her prize) it never comes back; the lighthouse is hers for its gold.
// Its gift: their hoard, CHAIN.hoard gold home once (`ctx.pay`, at the tower).
//
// Its taking begins (contested) when their ship wakes to her. Crippled, she is turned away from as the duel does;
// mended at her pier she comes back and it is fought again. Nothing here is ever lost.
//
// The lee (07b: its station, no longer behind the rock): open water off the rock's seaward side, the side she
// comes from (LEE), with room all round to fight; the ship's home water a circle of HOME columns round it, which
// holds the lighthouse and where she lies off it.
//
// Its bag (`state.content.wreckers-rock`): `beaten`, once their ship has struck. An old save has none: the
// lighthouse dead and untouched, their ship laid in the lee on the first tick the water is known (a save in which
// number 4 is already lit lays no ship at all).

import { key } from '@/core/grid';
import { foesOf } from '@/empire/lights/fighting/foes';
import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { beaten as struck, placeSloop, SLOOP } from '../../fighting/foes/sloop/sloop.rules';

/** Its number in the chain. */
export const N = 4;
/** Their ship's name among the sloops (`sloop-wreckers` among the foes). */
export const SHIP = 'wreckers';
/** Its home water round the lee (columns): the rock, the lighthouse and where she lies off it. */
export const HOME = 24;
/** It holds its place in the lee until she is within its gun's reach. */
export const HOLDS = SLOOP.armed.reach;
/**
 * (07b) Its station, "the lee" in the code: open water off the rock's seaward side, the side she comes from (home's
 * fire), so it comes out to her across open water and the fight is fought clear of the rock. Sought from `near` to
 * `far` columns off it, within `spread` degrees of straight toward the fire, `clear` columns of open water all round,
 * and `room` columns off where a boat lies off the tower (her landing stays free, and a struck ship lying there is
 * never in her way). Of those, the one with the most open water within `open` columns wins, then the straightest.
 */
export const LEE = { near: 6, far: 11, spread: 70, clear: 3, room: 6, open: 7 } as const;

export interface WreckersBag {
  beaten: boolean;
}

export interface WreckersRock extends LighthouseHandle {
  /** Their ship has struck: the false light is out, the huts empty, the lighthouse may be bought. */
  beaten(): boolean;
  /** Their ship is awake to her (the fight has begun). */
  woke(): boolean;
  /** Where their ship lies in wait (null: not known yet). */
  lee(): { x: number; z: number } | null;
}

/**
 * Their ship's station off the rock at `at`: open water on its seaward side, toward `from` (LEE says how it is
 * chosen), clear of `off` (where a boat lies off the tower); failing that, the best all round it. Pure. Null: none.
 */
export function leeOf(at: { x: number; z: number }, from: { x: number; z: number } | null, water: (x: number, z: number) => boolean, off: { x: number; z: number } | null = null): { x: number; z: number } | null {
  const cx = at.x + 0.5, cz = at.z + 0.5;
  const toward = from ? Math.atan2(from.z + 0.5 - cz, from.x + 0.5 - cx) : 0;
  const square = (x: number, z: number, r: number): number => {
    let n = 0;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (water(x + dx, z + dz)) n++;
    return n;
  };
  // Toward her first; failing that (a rock in a narrow sound: 07b, seed 23), anywhere round it a little further out;
  // failing that, with less clear water round it.
  const tries = [
    { spread: from ? LEE.spread : 180, far: LEE.far, clear: LEE.clear },
    { spread: 180, far: LEE.far + 4, clear: LEE.clear },
    { spread: 180, far: LEE.far + 4, clear: LEE.clear - 1 },
  ];
  let best: { x: number; z: number } | null = null;
  for (const go of tries) {
    const all = (2 * go.clear + 1) ** 2;
    let score = -Infinity;
    for (let t = 0; t <= go.spread; t += 10)
      for (const side of t === 0 || t === 180 ? [1] : [1, -1]) {
        const a = toward + (side * t * Math.PI) / 180;
        for (let r = LEE.near; r <= go.far; r++) {
          const x = Math.floor(cx + Math.cos(a) * r), z = Math.floor(cz + Math.sin(a) * r);
          if (off && Math.hypot(x + 0.5 - (off.x + 0.5), z + 0.5 - (off.z + 0.5)) < LEE.room) continue;
          if (square(x, z, go.clear) < all) continue;
          // (The most open water round it, then the straightest toward her, then the nearest the rock.)
          const s = square(x, z, LEE.open) - t * 0.4 - r * 0.2;
          if (s > score) {
            score = s;
            best = { x: x + 0.5, z: z + 0.5 };
          }
        }
      }
    if (best) break;
  }
  return best;
}

export default defineRules<WreckersBag, WreckersRock>({
  name: 'wreckers-rock',
  read: (saved) => ({ beaten: !!saved && typeof saved === 'object' && (saved as { beaten?: unknown }).beaten === true }),
  install({ ctx, bag }) {
    let lee: { x: number; z: number } | null = null;
    const beaten = (): boolean => bag.beaten || struck(ctx, SHIP);
    const woke = (): boolean => !beaten() && foesOf(ctx).some((f) => f.id === `sloop-${SHIP}` && f.moves === 'hunt');
    const me: LighthouseHandle = ctx.claimLighthouse({
      n: N,
      name: 'wreckers-rock',
      gold: CHAIN.gold[N - 1]!,
      carried: CHAIN.carried[N] ?? [],
      ready: beaten,
      gift: () => {
        const at = me.place;
        ctx.pay(CHAIN.hoard, at ? key(at.x, 0, at.z) : key(0, 0, 0), 'salvage');
      },
    });
    return {
      api: {
        get place() {
          return me.place;
        },
        state: () => me.state(),
        given: (what) => me.given(what),
        begin: () => me.begin(),
        beaten,
        woke,
        lee: () => lee,
      },
      tick() {
        let changed = false;
        // Struck: kept in its own bag, so it never comes back whatever becomes of the sloop's.
        if (!bag.beaten && struck(ctx, SHIP)) {
          bag.beaten = true;
          changed = true;
        }
        const place = me.place;
        if (!place || bag.beaten || me.state() === 'lit') return changed;
        // Their ship laid in the lee once the water is known (once: the sloop keeps it from then on).
        if (!lee && ctx.isWater) {
          const water = ctx.isWater;
          const f = ctx.s.fire;
          lee = leeOf(place, f.x !== null && f.z !== null ? { x: f.x, z: f.z } : null, water, place.off) ?? { x: place.off.x + 0.5, z: place.off.z + 0.5 };
        }
        if (lee) placeSloop(ctx, SHIP, lee, HOME, HOLDS);
        // Their ship awake to her: its taking has begun.
        if (me.state() === 'dead' && woke()) {
          me.begin();
          changed = true;
        }
        return changed;
      },
    };
  },
});
