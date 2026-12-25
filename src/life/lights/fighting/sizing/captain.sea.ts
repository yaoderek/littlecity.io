// The fights sized by playing them (Fighting 29). Tests only: her ship sailed by the game's own sailing with W, S, A
// and D's inputs, her gun as her hand fires it, her fleet, her fittings and the foes by the game's own rules; and three
// captains to sail her:
//
//   careless   sails straight at the nearest and stops there to shoot it out, shooting where it is and not where it goes
//   spinner    holds D down all the fight (her gun aims all round), leading her shots: the lazy way round a ring
//   plain      circles at a gun's length, leading her shots; never answers a ring
//   good       keeps her side to them just inside her own reach, leads her shots, keeps beside her fleet and picks out the one
//              most hurt for all of it (T), turns hard across a ring as it closes and straightens up again; alone and badly hurt she runs
import { createEmpire } from '@/empire/lights/empire';
import { foesOf, shipsSeen, tellHer, type Foe } from '@/empire/lights/fighting/foes';
import { hullWhat, tellHulls } from '@/empire/lights/fighting/hulls';
import { contentOf, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import type { GearId } from '@/empire/lights/sea/gear';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { craftUpKey, type Levels } from '@/empire/lights/sea/upgrades';
import { drawnHullOf, hullOf, stepBoat, type Boat, type HullBox } from '@/empire/voyage/sailing';
import gun, { flightOf } from '../../sea/acts/gun.rules';
import duel, { boxOfFoe, boxOfShip } from '../duel/duel.rules';
import { fleetStrength } from '../kraken/fair';
import fleet from '../fleet/fleet.rules';
import wreckage from '../wreckage/wreckage.rules';

/** `away`: she lets go of the helm two seconds in, and her fleet fights on by itself (Fighting 32). */
export type Captain = 'careless' | 'spinner' | 'plain' | 'good' | 'away';

/** A fleet of hers: the ship at the helm first, each with its levels and fittings. */
export interface Hers {
  name: string;
  ships: readonly CraftKind[];
  up?: Levels;
  gear?: readonly GearId[];
}

/** The chart's own patrols are laid already (none): only the fight's own ships are on the water. */
const NO_WORLD = { 'grey-navy': { laid: true }, 'iron-fleet': { laid: true }, 'red-pair': { laid: ['near', 'west', 'south', 'deep'] } };

export const HOME = { x: 331, z: 354 };
/** Open water on the chart's scale, where the fights are laid. */
export const SEA = { x: 560, z: 700 };
const DT = 0.1;

export interface FightDef {
  name: string;
  rules: ContentRules[];
  /** Lays the foes ahead of her (she lies at SEA, her bow north, toward smaller z). */
  lay(e: ReturnType<typeof createEmpire>, strength: number): void;
  /** The ids of its ships still in the fight (beaten, sunk or gone home: not among them). */
  left(e: ReturnType<typeof createEmpire>, ctx: Ctx): string[];
  seconds?: number;
}

export interface Result {
  won: boolean;
  /** Her ships lost, of how many. */
  lost: number;
  of: number;
  seconds: number;
  /** Hits she took and gave. */
  taken: number;
  given: number;
}

export function captainSea(def: FightDef, hers: Hers, seed: number) {
  let ctx: Ctx | null = null;
  const spy = { ...gun, install: (kit: Parameters<typeof gun.install>[0]) => ((ctx = kit.ctx), gun.install(kit)) } as typeof gun;
  const content = [duel, wreckage, spy, fleet, ...def.rules];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const yard = hers.ships.map((k, i) => ({ id: k === 'first' ? null : 9 + i, kind: k }));
  const ships = yard.filter((x) => x.id !== null).map((x) => ({ ...x, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const keys = yard.map((x) => craftUpKey({ kind: x.kind, ship: x.id })!);
  const up = hers.up ? Object.fromEntries(keys.map((k) => [k, hers.up])) : {};
  const shop = hers.gear ? { open: [...hers.gear], on: Object.fromEntries(keys.map((k) => [k, [...hers.gear!]])) } : undefined;
  const e = createEmpire(seed, { ...base, chapter: 3, gold: 500, boatRepaired: true, nextShip: 40, played: 5000, ships, sea: { ...(base.sea as object), up }, content: { gun: { fitted: true, shots: 0 }, ...NO_WORLD, ...(shop ? { shop } : {}) } }, 0, content);
  e.setFire(HOME.x, HOME.z);
  const wet = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < 1024 && z < 1024;
  e.setWater(wet);
  e.setLighthouses([]);
  const g = contentOf(e, spy)!, du = contentOf(e, duel)!, fl = contentOf(e, fleet)!;
  let craft = { kind: hers.ships[0]!, ship: yard[0]!.id } as { kind: CraftKind; ship: number | null };
  const boat = { x: SEA.x, z: SEA.z, heading: 0, speed: 0, steer: 0, throttle: 0 } as unknown as Boat;
  let play = 5000;
  const tell = (): void => tellHer(ctx!, { x: boat.x, z: boat.z, heading: boat.heading, craft });
  tell();
  e.tick(play * 1000, play);
  yard.forEach((x, i) => void (i > 0 && fl.lay(x.id === null ? 'first' : x.id, SEA.x + (i % 2 ? 4 : -4), SEA.z + 6 + i * 3, 0)));
  if (craft.ship !== null) fl.lay(craft.ship, SEA.x, SEA.z, 0);
  const hulls = (): (HullBox & { what: string })[] => {
    const out: (HullBox & { what: string })[] = foesOf(ctx!).filter((f) => f.afloat && !f.passes).map((f) => ({ what: `foe:${f.id}`, ...boxOfFoe(f) }));
    for (const s of shipsSeen(ctx!)) {
      const [long, beam] = hullOf(s.craft.kind as CraftKind);
      out.push({ what: hullWhat(s.craft), ...boxOfShip(s), ...({ sails: { long, beam } } as object) });
    }
    return out;
  };
  tellHulls(ctx!, hulls);
  def.lay(e, fleetStrength(hers.ships.map((kind) => ({ kind, levels: hers.up }))) + (hers.ships.includes('first') ? 0 : 1));
  const helm = { steer: 0, throttle: 0 };
  let hand = true;
  const leave = (): void => {
    hand = false;
    fl.lies(craft.ship ?? 'first', boat.x, boat.z, boat.heading);
  };
  const steps = (each: () => void): void => {
    if (!hand) {
      play = Math.round((play + DT) * 1000) / 1000;
      e.tick(play * 1000, play);
      return;
    }
    each();
    const not = hulls().filter((x) => x.what !== hullWhat(craft));
    Object.assign(boat, { throttle: helm.throttle });
    stepBoat(boat, helm.steer, { dirX: 1, dirZ: 0, strength: 0 } as never, (x, z) => !wet(Math.floor(x), Math.floor(z)), DT, { top: CRAFT[craft.kind].top * du.craftPace(craft), turn: CRAFT[craft.kind].turn, momentum: true, hull: drawnHullOf(craft.kind), hulls: not });
    play = Math.round((play + DT) * 1000) / 1000;
    tell();
    g.her({ x: boat.x, z: boat.z, heading: boat.heading, craft: craft as never });
    e.tick(play * 1000, play);
    // Her ship went down: command passes to the next, as the shell takes it.
    if (du.pass) {
      const to = du.pass.to, next = shipsSeen(ctx!).find((s) => s.key === to);
      if (next) {
        craft = { kind: next.craft.kind as CraftKind, ship: next.craft.ship };
        Object.assign(boat, { x: next.x, z: next.z, heading: next.heading, speed: 0 });
        du.passDone();
      }
    }
  };
  return { e, ctx: ctx! as Ctx, g, du, fl, boat, helm, craft: () => craft, steps, leave, played: () => play };
}
export type CaptainSea = ReturnType<typeof captainSea>;

const headingTo = (dx: number, dz: number): number => ((Math.atan2(-dx, -dz) * 180) / Math.PI + 360) % 360;
const off180 = (a: number, b: number): number => ((((a - b) % 360) + 540) % 360) - 180;

function steerTo(s: CaptainSea, heading: number): void {
  s.helm.steer = Math.max(-1, Math.min(1, -off180(heading, s.boat.heading) / 10));
  s.helm.throttle = 1;
}

/** Where each foe was a moment ago: what a captain's eye reads its way from. */
type Eye = Map<string, { x: number; z: number; t: number; vx: number; vz: number }>;

/** What a captain keeps in mind: the side she dodges to, how long, whether she stands off. */
interface Mind {
  eye: Eye;
  jink: number;
  until: number;
  off: boolean;
  /** (good) Which way round she circles. */
  way: 1 | -1;
}

function look(s: CaptainSea, m: Mind, foes: readonly Foe[]): void {
  const t = s.played();
  for (const f of foes) {
    const w = m.eye.get(f.id);
    if (!w) m.eye.set(f.id, { x: f.x, z: f.z, t, vx: 0, vz: 0 });
    else if (t - w.t >= 0.3) m.eye.set(f.id, { x: f.x, z: f.z, t, vx: (f.x - w.x) / (t - w.t), vz: (f.z - w.z) / (t - w.t) });
  }
}

/** Her hand at the gun: loaded and in reach, at `f`; led by its way (`lead`), a hand's shake off (`seed`ed by the clock). */
function shoot(s: CaptainSea, m: Mind, f: Foe, lead: boolean, shake: number): void {
  const b = s.boat, d = Math.hypot(f.x - b.x, f.z - b.z), w = m.eye.get(f.id), t = flightOf(d);
  const a0 = s.played() * 7.13;
  const at = { x: f.x + (lead && w ? w.vx * t : 0) + Math.sin(a0) * shake, z: f.z + (lead && w ? w.vz * t : 0) + Math.cos(a0 * 1.7) * shake };
  const a = s.g.aim(at);
  if (!a || !a.gun || a.loaded > 0 || Math.hypot(a.x - at.x, a.z - at.z) > 1.5) return;
  s.g.fireAt(at);
}

/** One step of a captain's hands. `left`: the foes still in the fight. */
export function sail(s: CaptainSea, who: Captain, m: Mind, left: readonly Foe[]): void {
  const b = s.boat, t = s.played();
  look(s, m, left);
  if (!left.length) return;
  const by = (f: Foe): number => Math.hypot(f.x - b.x, f.z - b.z);
  const near = left.reduce((p, q) => (by(q) < by(p) ? q : p));
  const reach = s.g.reach(s.craft() as never);
  if (who === 'careless') {
    s.helm.throttle = by(near) > 9 ? 1 : 0;
    if (by(near) > 9) steerTo(s, headingTo(near.x - b.x, near.z - b.z));
    else s.helm.steer = 0;
    shoot(s, m, near, false, 0.8);
    return;
  }
  if (who === 'spinner') {
    // (Near enough to fire; then round and round.)
    if (by(near) > reach - 1) steerTo(s, headingTo(near.x - b.x, near.z - b.z));
    else [s.helm.throttle, s.helm.steer] = [1, 1];
    shoot(s, m, near, true, 0.5);
    return;
  }
  // The one most hurt in her reach, else the nearest.
  const inReach = left.filter((f) => by(f) <= reach + 1);
  const mark = who === 'good' && inReach.length ? inReach.reduce((p, q) => ((q.hits - q.taken) * (1 + by(q) / 40) < (p.hits - p.taken) * (1 + by(p) / 40) ? q : p)) : near;
  if (who === 'good') s.fl.focus(mark.id);
  const keep = Math.max(6, reach - 2);
  const D = by(near), a = headingTo(near.x - b.x, near.z - b.z);
  // Side on, bent in or out to keep her distance.
  const bend = Math.max(-70, Math.min(80, (D - keep) * 14));
  let want = (a + m.way * (90 - bend) + 360) % 360;
  if (who === 'good') {
    const h = s.du.hull(s.craft());
    m.off = s.fl.ships().length <= 1 && h.of - h.hits <= Math.max(1, h.of * 0.25);
    if (m.off) {
      // Away from all of them together.
      const c = left.reduce((p, f) => ({ x: p.x + (b.x - f.x) / Math.max(1, by(f)) ** 2, z: p.z + (b.z - f.z) / Math.max(1, by(f)) ** 2 }), { x: 0, z: 0 });
      want = headingTo(c.x, c.z);
    }
    // With a fleet she fights beside it: never strung out ahead of her own guns.
    const mates = shipsSeen(s.ctx).filter((o) => !o.helm && !s.du.hull(o.craft).sunk);
    if (mates.length) {
      const cx = mates.reduce((p, o) => p + o.x, 0) / mates.length, cz = mates.reduce((p, o) => p + o.z, 0) / mates.length;
      if (Math.hypot(cx - b.x, cz - b.z) > 9) want = headingTo(cx - b.x, cz - b.z);
    }
    // A ring about to fire on her: a hard turn across it, the way her helm is over already, held till it is fired.
    const mine = s.du.rings().filter((r) => r.closing && r.in < 1.1 && r.craft === craftKeyOf(s));
    if (mine.length && t >= m.until) {
      m.jink = -m.jink || 1;
      m.until = t + 1.5;
    }
    if (t < m.until) {
      s.helm.throttle = 1;
      s.helm.steer = m.jink;
      shoot(s, m, mark, true, 0.5);
      return;
    }
  }
  steerTo(s, want);
  shoot(s, m, mark, true, 0.5);
}
const craftKeyOf = (s: CaptainSea): string => {
  const c = s.craft();
  return c.ship === null ? c.kind : `${c.kind}-${c.ship}`;
};

export const newMind = (seed: number): Mind => ({ eye: new Map(), jink: 1, until: -1, off: false, way: seed % 2 ? 1 : -1 });

/** Plays a fight to its end: won when none of its ships is left in the fight, lost when her last ship goes down, or no end in `seconds` (counted lost). */
export function playFight(def: FightDef, hers: Hers, who: Captain, seed: number): Result {
  const s = captainSea(def, hers, seed), m = newMind(seed);
  const hits0 = (): number => foesOf(s.ctx).reduce((a, f) => a + f.taken, 0);
  const t0 = s.played();
  const of = hers.ships.length;
  let given = 0, last = hits0(), taken = 0, ids = def.left(s.e, s.ctx), won = false, over = false;
  const hull = new Map<string, number>();
  let gone = false;
  while (s.played() - t0 < (def.seconds ?? 300) && !over) {
    if (who === 'away' && s.played() - t0 >= 2 && !gone) {
      gone = true;
      s.leave();
    }
    s.steps(() => {
      const left = foesOf(s.ctx).filter((f) => ids.includes(f.id) && f.afloat);
      sail(s, who === 'away' ? 'plain' : who, m, left);
    });
    ids = def.left(s.e, s.ctx);
    const now = hits0();
    if (now > last) given += now - last;
    last = now;
    for (const o of shipsSeen(s.ctx)) {
      const h = s.du.hull(o.craft).hits;
      taken += Math.max(0, h - (hull.get(o.key) ?? 0));
      hull.set(o.key, h);
    }
    if (!ids.length) [won, over] = [true, true];
    if (s.du.sinking || s.du.came || !shipsSeen(s.ctx).some((o) => !s.du.hull(o.craft).sunk)) over = true;
  }
  const alive = shipsSeen(s.ctx).filter((o) => !s.du.hull(o.craft).sunk).length;
  return { won, lost: Math.max(0, of - alive), of, seconds: Math.round(s.played() - t0), taken, given };
}

/** A row of the table: how many of `seeds` won, ships lost and seconds on the mean. */
export function sizeUp(def: FightDef, hers: Hers, who: Captain, seeds: number): { wins: number; of: number; lost: number; ships: number; seconds: number; taken: number } {
  const all = Array.from({ length: seeds }, (_, i) => playFight(def, hers, who, i + 1));
  const mean = (f: (r: Result) => number): number => all.reduce((a, r) => a + f(r), 0) / all.length;
  return { wins: all.filter((r) => r.won).length, of: seeds, lost: Math.round(mean((r) => r.lost) * 10) / 10, ships: hers.ships.length, seconds: Math.round(mean((r) => r.seconds)), taken: Math.round(mean((r) => r.taken)) };
}
