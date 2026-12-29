// What every small thing of the sea shares (Sea 36): the swordfish, the sharks, the crab … each a folder of its own beside
// this one. Pure: whose guns, where the water is, how strong she is, a nibble, a coin.
//
//   grow       0 to 1: how strong a foe should be here, by her fleet (../../../fighting/kraken/fair.ts) and by how far from
//              home she is. Numbers and pay grow with it; a beast's one clear habit never changes
//   its water  none in home waters (fair.ts `safeWater`: the harbour, a shipyard's), none by a lighthouse. Within
//              BEAST.near columns of home only fish
//   nibble     a small bite: parts of a hit, added up on her ship; a whole one is taken by her hull (the duel's)
//   coin       paid at once where the beast was, with its coin (as a net's catch is): nothing to go and fetch

import { key, keyX, keyZ } from '@/core/grid';
import { craftKey, enemy, foesOf, goneOf, leadOf, type FoeCraft } from '@/empire/lights/fighting/foes';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { craftUpKey, gunsWith, levelsOf } from '@/empire/lights/sea/upgrades';
import { inSight, watched } from '@/empire/lights/shared/births';
import type { Ctx } from '@/empire/lights/shared/context';
import { craftSea } from '@/empire/voyage/solid';
import { hurtShip, partOfHit } from '../../../fighting/duel/duel.rules';
import { fightsOf } from '../../../fighting/wonder-fights/fights';
import { unarmed } from '../../rescue/early';
import { FAIR, fleetStrength, safeWater, shipsOwned } from '../../../fighting/kraken/fair';
import type { Her } from '../deck/deck.rules';

export const BEAST = {
  /** Within this many columns of home there are only fish. */
  near: 90,
  /** Columns from home at which distance has done all it does. */
  far: 420,
  /** Columns kept from a lighthouse. */
  light: 20,
  /** An armed foe within this many columns is a fight already. */
  fight: 34,
} as const;

export const TAU = Math.PI * 2;
export const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
export const smooth = (t: number): number => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
/** `a` eased toward `b` at `rate` a second. */
export const toward = (a: number, b: number, rate: number, dt: number): number => a + (b - a) * (1 - Math.exp(-rate * dt));
export const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
export const whole = (x: unknown): number => Math.max(0, Math.floor(num(x, 0)));
export const bagOf = (saved: unknown): Record<string, unknown> => (saved && typeof saved === 'object' && !Array.isArray(saved) ? (saved as Record<string, unknown>) : {});

/** Her craft at the helm (left in a fight, the one that leads her fleet on: Fighting 32). */
export const helmCraft = (ctx: Ctx, her: Readonly<Her>): FoeCraft => leadOf(ctx)?.craft ?? { kind: her.kind, ship: null };

/** Balls she fires at a click (0: no gun aboard). */
export function gunsAboard(ctx: Ctx, c: FoeCraft): number {
  if (c.kind === 'dinghy') return 0;
  const s = ctx.s;
  const g = s.content.gun as { fitted?: boolean; fits?: Record<string, unknown> } | undefined;
  const base = c.kind === 'first' ? (g?.fitted === true ? 1 : 0) : ((SHIP_WAR.guns as Record<string, number>)[c.kind] ?? 0);
  const all = gunsWith(base, levelsOf(s.sea?.up, craftUpKey(c)));
  const fits = g?.fits?.[craftKey(c)];
  return Math.max(Array.isArray(fits) && fits.length ? 1 : 0, all > 1 ? Math.ceil(all / 2) : all);
}

/** Open water at a point and `r` columns round it (sampled). */
export function wet(ctx: Ctx, x: number, z: number, r = 1): boolean {
  const w = craftSea(ctx.isWater, ctx.world);
  if (!w) return !ctx.isWater;
  if (!w(Math.floor(x), Math.floor(z))) return false;
  const n = r <= 1 ? 4 : 12;
  for (let q = r; q > 0.5; q -= 3) for (let i = 0; i < n; i++) if (!w(Math.floor(x + Math.sin((i / n) * TAU) * q), Math.floor(z + Math.cos((i / n) * TAU) * q))) return false;
  return true;
}

/** Home waters, or a shipyard's: nothing hunts her there. */
export const harbour = (ctx: Ctx, x: number, z: number, her: Readonly<Her>): boolean => unarmed(ctx) || safeWater(x, z, her.home, her.bay, ctx.yardList.map((y) => ({ x: keyX(y.at) + 0.5, z: keyZ(y.at) + 0.5 })));

/** Where a foe of the sea may be met: out of every harbour, clear of the lighthouses, `least` columns from home. */
export function wildWater(ctx: Ctx, x: number, z: number, her: Readonly<Her>, least: number = BEAST.near): boolean {
  if (Math.hypot(x - her.home.x, z - her.home.z) < least || harbour(ctx, x, z, her)) return false;
  for (const l of ctx.lighthouseList?.() ?? []) if (Math.hypot(x - l.x, z - l.z) < BEAST.light) return false;
  return true;
}

/** How strong a foe should be here, 0 to 1: half by her fleet, half by how far from home. */
export function grow(ctx: Ctx, her: Readonly<Her>): number {
  const fleet = clamp01((fleetStrength(shipsOwned(ctx.s)) - 1) / (FAIR.strong - 1));
  const far = clamp01((Math.hypot(her.x - her.home.x, her.z - her.home.z) - BEAST.near) / (BEAST.far - BEAST.near));
  return (fleet + far) / 2;
}

/** A fight is on already: an armed foe near her (a patrol, a raider, a fort's gun), or a wonder's own fight. */
export const fightNear = (ctx: Ctx, her: Readonly<{ x: number; z: number }>, r: number = BEAST.fight): boolean => fightsOf(ctx).some((f) => f.awake()) || foesOf(ctx).some((f) => !!f.armed && enemy(f) && Math.hypot(f.x - her.x, f.z - her.z) < Math.max(r, f.armed.reach + 4));

const bitten = new WeakMap<Ctx, Map<string, number>>();
/** A small bite: `part` of a hit on her ship, added up; its whole ones are her hull's. True: her hull took one. */
export function nibble(ctx: Ctx, craft: FoeCraft, part: number): boolean {
  if (goneOf(ctx, craft)) return false;
  let m = bitten.get(ctx);
  if (!m) bitten.set(ctx, (m = new Map()));
  const k = craftKey(craft), all = (m.get(k) ?? 0) + part, hits = Math.floor(all + 1e-9);
  m.set(k, all - hits);
  partOfHit(ctx, craft, part - hits); // (the whole ones are told by the hull)
  return hits > 0 && hurtShip(ctx, craft, hits);
}

/** Its pay, at once, with its coin rising where it was. */
export function coin(ctx: Ctx, x: number, z: number, gold: number): number {
  const n = Math.max(0, Math.round(gold));
  if (n > 0) ctx.payGold(n, key(Math.max(0, Math.floor(x)), 0, Math.max(0, Math.floor(z))), 'salvage');
  return n;
}

/** (Sea 52) What came into being out of her sight is told of as she comes to see it, or it to be by her. */
export class Hail {
  private due = false;
  private t = 0;
  begin(): void {
    [this.due, this.t] = [true, 0];
  }
  /** True once: now. `tall`: how high it stands. */
  now(ctx: Ctx, dt: number, her: Readonly<{ x: number; z: number }>, x: number, z: number, tall: number): boolean {
    if (!this.due) return false;
    const d = Math.hypot(x - her.x, z - her.z), near = d < 32;
    if (near) this.t += dt;
    if (!(near && (!watched(ctx) || this.t > 4)) && !(d < 70 && inSight(ctx, x, z, tall))) return false;
    this.due = false;
    return true;
  }
}

/** Her way (columns a second, smoothed) and her turn (degrees a second), read off where she is told to be. */
export class Way {
  x = 0;
  z = 0;
  speed = 0;
  turn = 0;
  private was: { x: number; z: number; h: number } | null = null;
  step(dt: number, her: Readonly<{ x: number; z: number; heading: number }>): void {
    const w = this.was;
    if (w && dt > 0) {
      const dx = her.x - w.x, dz = her.z - w.z;
      if (Math.hypot(dx, dz) < 3) {
        this.x = toward(this.x, dx / dt, 6, dt);
        this.z = toward(this.z, dz / dt, 6, dt);
        this.speed = Math.hypot(this.x, this.z);
        this.turn = toward(this.turn, Math.abs(((((her.heading - w.h) % 360) + 540) % 360) - 180) / dt, 4, dt);
      } else this.x = this.z = this.speed = this.turn = 0;
    }
    this.was = { x: her.x, z: her.z, h: her.heading };
  }
}
