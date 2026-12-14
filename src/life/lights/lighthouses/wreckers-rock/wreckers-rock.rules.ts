// Wreckers' Rock, number 4 of the chain (docs/studio/areas/lighthouses.md, "The ten"): a dead lighthouse on a rock
// out past the first three, and beside it the wreckers' false light. Their ship (the wreckers' sloop, Fighting's
// armed foe: ../../fighting/foes/sloop/sloop.rules.ts) lies in the rock's lee, holding its place until a ship of
// hers comes within its gun's reach, and then hunts her inside its home water round the rock (the duel fights it:
// ../../fighting/duel/duel.rules.ts). While it floats unbeaten the lighthouse cannot be bought (its guard, `ready`).
// Beaten (struck, whether or not she takes it as her prize) it never comes back; the lighthouse is hers for its gold.
// Its gift: their hoard, CHAIN.hoard gold home once (`ctx.pay`, at the tower).
//
// Its taking begins (contested) when their ship wakes to her. Crippled, she is turned away from as the duel does;
// mended at her pier she comes back and it is fought again. Nothing here is ever lost.
//
// The lee: open water on the rock's far side from home's fire (LEE), the nearest such to the rock; the ship's home
// water a circle of HOME columns round it, which holds the lighthouse and where she lies off it.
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
/** The lee is sought this far from the rock (columns), within `spread` degrees of straight away from the fire; `clear`: open water all round. */
export const LEE = { near: 4, far: 12, spread: 80, clear: 2 } as const;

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
 * The lee of the rock at `at`: open water (`clear` columns all round) on its far side from `from`, the straightest
 * away such, then the nearest. Pure. Null: none within LEE.far.
 */
export function leeOf(at: { x: number; z: number }, from: { x: number; z: number } | null, water: (x: number, z: number) => boolean): { x: number; z: number } | null {
  const cx = at.x + 0.5, cz = at.z + 0.5;
  const away = from ? Math.atan2(cz - (from.z + 0.5), cx - (from.x + 0.5)) : 0;
  const open = (x: number, z: number): boolean => {
    for (let dz = -LEE.clear; dz <= LEE.clear; dz++) for (let dx = -LEE.clear; dx <= LEE.clear; dx++) if (!water(x + dx, z + dz)) return false;
    return true;
  };
  const turns: number[] = [0];
  for (let a = 10; a <= (from ? LEE.spread : 180); a += 10) turns.push(a, -a);
  for (const t of turns)
    for (let r = LEE.near; r <= LEE.far; r++) {
      const a = away + (t * Math.PI) / 180;
      const x = Math.floor(cx + Math.cos(a) * r), z = Math.floor(cz + Math.sin(a) * r);
      if (open(x, z)) return { x: x + 0.5, z: z + 0.5 };
    }
  return null;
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
          lee = leeOf(place, f.x !== null && f.z !== null ? { x: f.x, z: f.z } : null, water) ?? { x: place.off.x + 0.5, z: place.off.z + 0.5 };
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
