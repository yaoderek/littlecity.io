// What every wonder's own fight shares (Fighting 25). Pure. Owner: Fighting. How to add one: ./README.md.
//
// A wonder's fight is a folder here (./colossus, …): its rules claim its slot (`claimFight`), and from then on the
// wonder is won when the fight says so, not when its guns of blocks are down: its light (../wonder-guns, or this file for
// a wonder with no guns), its conquest (../conquest) and its pins read `fightOf`. A wonder with a fight has `quiet` guns:
// they are no foes, fire at nothing and wear no pin.
//
// Its water may carry her ship (`push`: a wave, a current): the sea's own hook asks for it (../../sea/hostile/carry.ts, by
// ./wonder-fights.rules.ts).

import { craftKey, goneOf, leadOf, shipsSeen, type FoeCraft } from '@/empire/lights/fighting/foes';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { craftUpKey, gunsWith, levelsOf } from '@/empire/lights/sea/upgrades';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import { SLOTS } from '@/world/big/chart';
import { WONDER_N } from '@/world/big/lighthouses';
import { hullLeft, hurtShip } from '../duel/duel.rules';
import { sailOn, type Sailing } from '../serpent/dodge';

/** Something to shoot: `y` over its top (world units), `r` how big it is (columns). */
export interface Mark {
  id: string;
  x: number;
  y: number;
  z: number;
  r?: number;
}

export interface WonderFight {
  /** The chart's slot (`colossus`). */
  slot: string;
  won(): boolean;
  /** It is awake and fighting her now: nothing else rises beside it. */
  awake(): boolean;
  /** (Fighting 32) Where her ships lie to fight it with nothing to shoot at, and how far round there; its slot's middle unsaid. */
  stay?(): Readonly<{ x: number; z: number; r: number }>;
  /** Columns a second its water carries her ship at the helm now; left out: it never does. */
  push?(): Readonly<{ x: number; z: number }>;
  /** (Fighting 60) Its hand has her ship at the helm: where she is, `y` over the water; null: she sails. */
  holds?(): Readonly<{ x: number; y: number; z: number }> | null;
  /** (Fighting 60) How many degrees lower the helm's eye stands for it now, so that it is in the picture (src/empire/jobs/helm.ts `tall`). */
  tall?(): number;
  /** While it holds her: the share of its way from her (x, z) the eye at (ex, ez) may stand, clear of its body. */
  room?(ex: number, ez: number, x: number, z: number): number;
  /** She is under it: the height the eye at (ex, ez) keeps below, to see her and not its insides; null: it stands clear. */
  under?(ex: number, ez: number, x: number, z: number): number | null;
  /** What to shoot now (../under-fire lists them). `y`: over its top. */
  targets?(): readonly Mark[];
  /** (Wonders 02) What still stands to be beaten, marked while she is in its waters, asleep or awake (../wonder-task); left out: `targets`. */
  marks?(): readonly Mark[];
  /** (Wonders 02) What to do, in a few words (in the player's language), and how much of it is done: its row in the Missions. */
  says?(): string;
  /** (Wonders 02) How, under it: what helps now. */
  hint?(): string;
  count?(): { n: number; of: number };
  /** (Wonders 02) Seconds from `won` to its light coming on by itself: its own end is seen first. Left out: TASK.after. */
  lightsAfter?: number;
  /** Great waves running out over its water now: her ships are drawn riding them (./swell.ts). */
  crests?(): readonly Crest[];
}

/** A great wave: a round of water `r` columns out from (x, z), `high` (world units) at its crest, running outward. */
export interface Crest {
  x: number;
  z: number;
  r: number;
  high: number;
}

const byCtx = new WeakMap<Ctx, Map<string, WonderFight>>();
const mapOf = (ctx: Ctx): Map<string, WonderFight> => {
  let m = byCtx.get(ctx);
  if (!m) byCtx.set(ctx, (m = new Map()));
  return m;
};

/** A wonder's rules claim its slot (once, in `install`). One with no guns of blocks has its light claimed here too. */
export function claimFight(ctx: Ctx, f: WonderFight): void {
  const m = mapOf(ctx);
  if (m.has(f.slot)) throw new Error(`two fights are the wonder '${f.slot}'s`);
  m.set(f.slot, f);
  const i = SLOTS.filter((s) => s.id !== 'great-lighthouse').findIndex((s) => s.id === f.slot);
  if (i < 0) throw new Error(`no wonder '${f.slot}' on the chart`);
  // (A guarded one's light is claimed by ../wonder-guns, which asks `fightOf`.)
  if (!SLOTS.find((s) => s.id === f.slot)!.guarded) ctx.claimLighthouse({ n: WONDER_N + i, name: `wonder-${f.slot}`, won: () => f.won() });
}

/** The fight of a wonder, or null: it has none of its own. */
export const fightOf = (ctx: Ctx, slot: string): WonderFight | null => byCtx.get(ctx)?.get(slot) ?? null;
export const fightsOf = (ctx: Ctx): readonly WonderFight[] => [...(byCtx.get(ctx)?.values() ?? [])];

/** Every foe of a wonder's fight is named so: `fight-<slot>-<part>`. Its owner's name is `fight-<slot>`. */
export const isFightFoe = (id: string): boolean => id.startsWith('fight-');

// ── her ships ──

export interface Ship {
  craft: FoeCraft;
  key: string;
  x: number;
  z: number;
  heading: number;
  helm: boolean;
}

/** Her ships afloat, hers at the helm first; (Fighting 32) left in a fight, the one that leads her fleet on. None while neither is. */
export function shipsNow(ctx: Ctx): Ship[] {
  if (!leadOf(ctx)) return [];
  return shipsSeen(ctx).filter((o) => !goneOf(ctx, o.craft));
}

/** Guns her craft fires at once (a broadside's one side). */
export function gunsOn(ctx: Ctx, c: FoeCraft): number {
  const g = ctx.s.content.gun as { fitted?: boolean; fits?: Record<string, unknown> } | undefined;
  const base = c.kind === 'first' ? (g?.fitted === true ? 1 : 0) : ((SHIP_WAR.guns as Record<string, number>)[c.kind] ?? 0);
  const all = gunsWith(base, levelsOf(ctx.s.sea?.up, craftUpKey(c)));
  const fits = g?.fits?.[craftKey(c)];
  return Math.max(Array.isArray(fits) && fits.length ? 1 : 0, all > 1 ? Math.ceil(all / 2) : all);
}

/** Hits a fight takes from these ships: `one` for a single gun, `more` for each further one, `most` at the most. */
export function healthFor(ctx: Ctx, ships: readonly Ship[], h: { one: number; more: number; most: number }): number {
  let n = 0;
  for (const o of ships) n += gunsOn(ctx, o.craft);
  return Math.min(h.most, h.one + h.more * Math.max(0, n - 1));
}

/** Hits a hull must take to be a match for a wonder: a blow is never over a quarter of it. */
export const LEAST_HULL = 4;
/** She may wake a wonder: a gun aboard, and a hull that stands a blow. */
export function matches(ctx: Ctx, c: FoeCraft): boolean {
  return c.kind !== 'dinghy' && gunsOn(ctx, c) > 0 && (hullLeft(ctx, c)?.of ?? LEAST_HULL) >= LEAST_HULL;
}

/** A wonder's blow: one hit, two on a hull of eight and more, (Fighting 29) a fifth of a greater one: a strong ship feels it too. (Fighting 60) `share`: that much of a sound hull instead, never all of it. A ship of her fleet, which her hand does not steer, is never sunk by one. */
export function strike(ctx: Ctx, o: Ship, share?: number): boolean {
  const h = hullLeft(ctx, o.craft), of = h?.of ?? 4;
  if (!o.helm && h && h.of - h.hits <= 1) return false;
  return hurtShip(ctx, o.craft, share === undefined ? Math.max(of >= 8 ? 2 : 1, Math.floor(of / 5)) : Math.max(1, Math.min(of - 1, Math.round(of * share))));
}

/** Her way at the helm, watched from tick to tick. */
export class Way {
  private x = 0;
  private z = 0;
  private on = false;
  /** Columns a second, smoothed. */
  vx = 0;
  vz = 0;

  /** `carried`: what the water carries her by now, which is no way of her own. */
  step(o: Readonly<Ship> | undefined, dt: number, carried: Readonly<{ x: number; z: number }>): void {
    if (!o) {
      this.on = false;
      this.vx = this.vz = 0;
      return;
    }
    const dx = (o.x - this.x) / dt - carried.x, dz = (o.z - this.z) / dt - carried.z;
    // (Laid somewhere else, by a scene or her helm changing ships: no way.)
    if (this.on && Math.hypot(dx, dz) < 12) {
      const k = 1 - Math.exp(-6 * dt);
      this.vx += (dx - this.vx) * k;
      this.vz += (dz - this.vz) * k;
    } else this.vx = this.vz = 0;
    this.x = o.x;
    this.z = o.z;
    this.on = true;
  }

  sailing(o: Readonly<Ship>): Sailing {
    const [fx, fz] = directionOf(o.heading);
    return { x: o.x, z: o.z, heading: o.heading, v: this.vx * fx + this.vz * fz };
  }

  /** Where she will be in `t` seconds if she sails on as she goes. */
  ahead(o: Readonly<Ship>, t: number): Sailing {
    const s = this.sailing(o), sail = s.v > 0.3 ? 1 : 0;
    for (let q = 0; q < t; q += 0.1) sailOn(s, o.craft.kind as CraftKind, { steer: 0, sail }, 0.1);
    return s;
  }
}

/** Seconds she is out of a fight before the wonder mends (Fighting 43: her ships mend by themselves, so going back and forth would beat it). */
export const WONDER_MENDS = 60;
/** How long she has been out of a fight. */
export class Rest {
  private t = 0;
  /** True once, as she has been `out` for WONDER_MENDS seconds: what is half done is whole again; what she broke stays broken. */
  step(out: boolean, dt: number): boolean {
    const was = this.t;
    this.t = out ? was + dt : 0;
    return was < WONDER_MENDS && this.t >= WONDER_MENDS;
  }
}

/** Signs stand longer for a ship that turns slower than a cog. */
export const slowness = (kind: string): number => Math.max(1, Math.min(1.35, CRAFT.cog.turn / (CRAFT[kind as CraftKind]?.turn ?? CRAFT.cog.turn)));

// ── what is told to the drawing ──

/** What happened, kept a few seconds for the drawing to say once. */
export class Told<T extends { at: number }> {
  list: T[] = [];
  add(t: T): void {
    this.list.push(t);
  }
  forget(now: number, kept = 8): void {
    if (this.list.length && this.list[0]!.at < now - kept) this.list = this.list.filter((t) => t.at >= now - kept);
  }
}

export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
export const ease = (t: number): number => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
/** `a` eased toward `b` at `rate` a second. */
export const toward = (a: number, b: number, rate: number, dt: number): number => a + (b - a) * (1 - Math.exp(-rate * dt));
export const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
