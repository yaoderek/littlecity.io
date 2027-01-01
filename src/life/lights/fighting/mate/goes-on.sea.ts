// A sea for the fights that go on (Fighting 32): the game's own deck, duel, fleet, gun and foes, her ship sailed by the game's
// own sailing while a hand has her (`hand`), and let go of when it is not. Tests only.
import { createEmpire } from '@/empire/lights/empire';
import { atHelmOf, foesOf, tellHer, type FoeClaim, type FoeCraft } from '@/empire/lights/fighting/foes';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { craftUpKey } from '@/empire/lights/sea/upgrades';
import { contentOf, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf, drawnHullOf, overlapOf, stepBoat, type Boat } from '@/empire/voyage/sailing';
import { SLOTS, slotBox, slotOf } from '@/world/big/chart';
import { WONDER_N } from '@/world/big/lighthouses';
import { wonderOf } from '@/world/big/wonders';
import '../../wonders/make';
import { battleOf, dangersOf } from './danger';
import { Mate } from './mate';
import gun from '../../sea/acts/gun.rules';
import deck, { type Her } from '../../sea/met/deck/deck.rules';
import conquest from '../conquest/conquest.rules';
import duel, { boxOfFoe } from '../duel/duel.rules';
import fleet from '../fleet/fleet.rules';
import kraken from '../kraken/kraken.rules';
import serpent from '../serpent/serpent.rules';
import wonderFights from '../wonder-fights/wonder-fights.rules';
import colossus from '../wonder-fights/colossus/colossus.rules';
import cathedral from '../wonder-fights/cathedral/cathedral.rules';
import isles from '../wonder-fights/floating-isles/floating-isles.rules';
import wonderGuns from '../wonder-guns/wonder-guns.rules';
import wreckage from '../wreckage/wreckage.rules';

export const HOME = { x: 331, z: 354 };
const DT = 1 / 20;

export interface GoesOnOptions {
  kinds: readonly CraftKind[];
  at: { x: number; z: number; heading: number };
  seed?: number;
  /** Dealt by the deck at once. */
  deal?: 'serpent' | 'kraken';
  /** The wonder's own land in its slot. */
  slot?: string;
  /** Her ships' equipment, where it is not a middling fleet's (hull 2, guns 1, sails 1). */
  up?: Partial<Record<'hull' | 'guns' | 'sails', number>>;
  more?: ContentRules[];
  /** What stands on the water now and lets no hull through (a gate). */
  shut?: (x: number, z: number) => boolean;
  content?: Record<string, unknown>;
}

export function goesOn(o: GoesOnOptions) {
  const seed = o.seed ?? 3;
  let ctx: Ctx | null = null;
  const spy = { ...gun, install: (kit: Parameters<typeof gun.install>[0]) => ((ctx = kit.ctx), gun.install(kit)) } as typeof gun;
  const content = [deck, duel, fleet, spy, serpent, kraken, wreckage, conquest, ...(o.slot ? [wonderGuns, wonderFights, colossus, cathedral, isles] : [wonderFights]), ...(o.more ?? [])] as ContentRules[];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const ships = o.kinds.map((kind, i) => ({ id: 9 + i, kind, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const up = Object.fromEntries(ships.map((s) => [craftUpKey({ kind: s.kind, ship: s.id })!, { hull: 2, guns: 1, sails: 1, ...o.up }]));
  const e = createEmpire(seed, { ...base, chapter: 3, gold: 500, boatRepaired: true, nextShip: 40, played: 5000, ships, sea: { ...(base.sea as object), up }, content: { gun: { fitted: true, shots: 0 }, kraken: { sails: 2, since: 0 }, ...o.content } }, 0, content);
  e.setFire(HOME.x, HOME.z);
  const slot = o.slot ? slotOf(o.slot)! : null, box = slot ? slotBox(slot) : null, w = o.slot ? wonderOf(o.slot)! : null;
  const water = (x: number, z: number): boolean => !o.shut?.(x, z) && (!box || !w || x < box[0] || z < box[1] || x >= box[2] || z >= box[3] || w.height[Math.floor(x) - box[0] + (Math.floor(z) - box[1]) * w.across] === 0);
  e.setWater(water);
  e.setLighthouses(slot && box ? [{ n: WONDER_N + SLOTS.filter((s) => s.id !== 'great-lighthouse').findIndex((s) => s.id === o.slot), id: `wonder-${o.slot}`, x: slot.x, z: box[1], landmass: -1, kind: 'wonder', off: { x: slot.x, z: box[1] } } as never] : []);
  const c = ctx as unknown as Ctx;
  const d = contentOf(e, deck)!, fl = contentOf(e, fleet)!, g = contentOf(e, spy)!, du = contentOf(e, duel)!, wf = contentOf(e, wonderFights)!;
  const craft = { kind: o.kinds[0]!, ship: 9 } as { kind: CraftKind; ship: number };
  const boat = { x: o.at.x, z: o.at.z, heading: o.at.heading, speed: 0, steer: 0, throttle: 0 } as unknown as Boat;
  const [fx, fz] = directionOf(o.at.heading);
  let play = 5000, hand = true;
  const helm = { steer: 0, throttle: 0 };
  const tell = (): void => {
    if (!hand) return;
    const at = { x: boat.x, z: boat.z, heading: boat.heading, craft };
    tellHer(c, at);
    g.her(at);
  };
  tell();
  e.tick(play * 1000, play);
  ships.slice(1).forEach((s, i) => void fl.lay(s.id, o.at.x - fx * 7 * (i + 1) + fz * (i % 2 ? 3 : -3), o.at.z - fz * 7 * (i + 1) - fx * (i % 2 ? 3 : -3), o.at.heading));
  if (o.deal) d.prepare(o.deal);
  let byHand = false, sailed: ((dt: number) => void) | null = null;
  const step = (): void => {
    if (byHand) play1();
    if (hand && sailed) sailed(DT);
    else if (hand && !byHand) {
      Object.assign(boat, { throttle: helm.throttle });
      const hulls = foesOf(c).filter((f) => f.afloat && !f.passes && Math.hypot(f.x - boat.x, f.z - boat.z) < 14).map((f) => boxOfFoe(f));
      stepBoat(boat, helm.steer, { dirX: 1, dirZ: 0, strength: 0 } as never, (x, z) => !water(x, z), DT, { top: CRAFT[craft.kind].top * du.craftPace(craft), turn: CRAFT[craft.kind].turn, momentum: true, hull: drawnHullOf(craft.kind), hulls });
      const set = d.effect.set, p = wf.push, nx = boat.x + (set.x + p.x) * DT, nz = boat.z + (set.z + p.z) * DT;
      if (water(nx, nz)) [boat.x, boat.z] = [nx, nz];
    } else if (!hand) {
      const at = fl.where(9);
      if (at) Object.assign(boat, at, { speed: 0 });
    }
    play = Math.round((play + DT) * 1000) / 1000;
    tell();
    e.tick(play * 1000, play);
    const her: Her = { x: boat.x, z: boat.z, heading: boat.heading, kind: craft.kind, helm: hand, home: HOME, docked: false, wind: { x: 1, z: 0 }, dark: () => 10 };
    d.step(DT, her);
  };
  /** A middling player at the helm: the mate's own eye for a sign, and her hand at the gun, a ball in four wide. */
  let pilot = new Mate(0, 0.8), shot = 0, pick: ((all: readonly FoeClaim[]) => FoeClaim | undefined) | undefined;
  const play1 = (): void => {
    if (!hand) return;
    const near = foesOf(c).filter((f) => (f.afloat || pick) && f.taken < f.hits).map((f) => ({ f, d: Math.hypot(f.x - boat.x, f.z - boat.z) })).sort((a, b) => a.d - b.d);
    const want = pick?.(near.map((q) => q.f)), mark = pick ? want && { f: want } : near[0];
    const s = { x: boat.x, z: boat.z, heading: boat.heading }, p = wf.push, set = d.effect.set;
    const hulls = foesOf(c).filter((f) => f.afloat && !f.passes).map((f) => boxOfFoe(f)), hull = drawnHullOf(craft.kind);
    const box = (q: { x: number; z: number; heading: number }) => ({ x: q.x, z: q.z, heading: q.heading, long: hull[0], beam: hull[1] });
    const at = mark ? null : battleOf(c)?.at;
    pilot.step(s, { kind: craft.kind, pace: du.craftPace(craft), carry: { x: p.x + set.x, z: p.z + set.z, turn: 0 }, fits: (q) => water(q.x, q.z) && hulls.every((h) => overlapOf(box(q), h) <= overlapOf(box(boat), h) + 1e-9), foe: mark?.f ?? at ?? null, stand: at?.r ?? 11, dangers: dangersOf(c) }, play, DT);
    Object.assign(boat, s, { speed: pilot.v });
    if (!mark) return;
    const a = g.aim(mark.f);
    if (a && a.gun && a.loaded <= 0 && Math.hypot(a.x - mark.f.x, a.z - mark.f.z) < 1.5) g.fireAt(shot++ % 4 === 3 ? { x: mark.f.x + 3, z: mark.f.z + 3 } : { x: mark.f.x, z: mark.f.z });
  };
  /** Ships of hers that have sunk since it began (one sunk is laid up at home, and whole again in time). */
  const lost = new Set<number>();
  const run = (seconds: number, each?: () => void, stop?: () => boolean): boolean => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      each?.();
      step();
      for (const q of ships) if (hullOf(q).sunk) lost.add(q.id);
      if (stop?.()) return true;
    }
    return false;
  };
  const hullOf = (s: { id: number; kind: string }): { hits: number; of: number; sunk: boolean } => du.hull({ kind: s.kind, ship: s.id } as FoeCraft);
  return {
    e, d, fl, g, du, c, craft, boat, helm, run, water, ships,
    now: () => play,
    /** From now on a middling player has the helm; `at`: which foe she is after, of all, the nearest first (left out: the nearest afloat). */
    player(at?: (all: readonly FoeClaim[]) => FoeClaim | undefined): void {
      byHand = true;
      pick = at;
      pilot = new Mate(boat.speed, 0.8);
    },
    /** From now on this sails her ship at the helm, a step at a time. */
    by(sail: (dt: number) => void): void {
      sailed = sail;
    },
    /** Moored at a pier where she lies. */
    tie(): void {
      hand = false;
      fl.pier(boat.x, boat.z);
      fl.tie(9, boat.x, boat.z, boat.heading);
    },
    /** Escape: the ship lies where the helm left her, as the sea says it. */
    leave(): void {
      hand = false;
      fl.lies(9, boat.x, boat.z, boat.heading);
    },
    /** Her ship is sunk: at the helm of the next of her fleet. False: none is left. */
    next(): boolean {
      const to = ships.find((q) => !lost.has(q.id) && fl.where(q.id));
      if (!to) return false;
      Object.assign(craft, { kind: to.kind, ship: to.id });
      Object.assign(boat, fl.where(to.id), { speed: 0 });
      pilot = new Mate(0, 0.8);
      tell();
      return true;
    },
    take(): void {
      const at = fl.where(9);
      if (at) Object.assign(boat, at, { speed: 0 });
      hand = true;
      tell();
    },
    atHelm: () => atHelmOf(c) !== null,
    lost,
    left: () => ships.filter((s) => fl.ships().some((q) => q.ship === s.id) && !hullOf(s).sunk).length,
    hits: () => ships.map((s) => (fl.ships().some((q) => q.ship === s.id) ? hullOf(s).hits : hullOf(s).of)),
    of: () => ships.map((s) => hullOf(s).of),
    serpent: contentOf(e, serpent)!,
    kraken: contentOf(e, kraken)!,
    colossus: contentOf(e, colossus),
    cathedral: contentOf(e, cathedral),
    isles: contentOf(e, isles),
  };
}
export type GoesOn = ReturnType<typeof goesOn>;
