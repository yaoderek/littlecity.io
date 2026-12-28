// A sea for the Harpooners' tests: her ship sailed by the game's own sailing with her real hull, stopped by every other hull
// as the game stops her, her gun as her hand fires it, her fleet the game's own. Every step looks whether any two hulls,
// or a hull and the land, lie in each other (`deepest`).
import { createEmpire } from '@/empire/lights/empire';
import { foesOf, shipsSeen, tellHer } from '@/empire/lights/fighting/foes';
import { hullWhat, tellHulls } from '@/empire/lights/fighting/hulls';
import { contentOf } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { paceWith, levelsOf, type Levels } from '@/empire/lights/sea/upgrades';
import { deepestIn, drawnHullOf, HULL_GAP, hullFits, hullOf, overlapOf, stepBoat, type Boat, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { depthIn } from '@/empire/voyage/solid';
import gun, { flightOf } from '../../sea/acts/gun.rules';
import deck, { type Her } from '../../sea/met/deck/deck.rules';
import duel, { boxOfFoe, boxOfShip } from '../duel/duel.rules';
import fleet from '../fleet/fleet.rules';
import wreckage from '../wreckage/wreckage.rules';
import herHarpoon from './her-harpoon.rules';
import harpooners, { LANCE, type Prep } from './harpooners.rules';

export const HOME = { x: 331, z: 354 };
export const SEA = { x: 560, z: 700 };

export interface SeaOptions {
  seed?: number;
  /** Her ship at the helm, and those with her. */
  kind?: CraftKind;
  consorts?: readonly CraftKind[];
  up?: Levels;
  prep?: Prep | null;
  bag?: Record<string, unknown>;
  land?: (x: number, z: number) => boolean;
  /** Craft of others lying about (a moored boat, a ferry): solid to all. */
  others?: () => HullBox[];
  played?: number;
  gold?: number;
}

export function harpoonSea(o: SeaOptions = {}) {
  const seed = o.seed ?? 3, kind = o.kind ?? 'cog', consorts = o.consorts ?? [];
  let ctx: Ctx | null = null;
  const spy = { ...harpooners, install: (kit: Parameters<typeof harpooners.install>[0]) => ((ctx = kit.ctx), harpooners.install(kit)) } as typeof harpooners;
  const content = [deck, duel, wreckage, gun, fleet, herHarpoon, spy];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const kinds = kind === 'first' ? consorts : [kind, ...consorts];
  const ships = kinds.map((k, i) => ({ id: 9 + i, kind: k, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const up = o.up ? Object.fromEntries([['first', o.up], ...ships.map((x) => [String(x.id), o.up])]) : {};
  const e = createEmpire(seed, { ...base, chapter: 3, gold: o.gold ?? 500, boatRepaired: true, nextShip: 40, played: o.played ?? 5000, ships, sea: { ...(base.sea as object), up }, content: { gun: { fitted: true, shots: 0 }, harpooners: o.bag } }, 0, content);
  const wet = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < 1024 && z < 1024 && !(o.land?.(x, z) ?? false);
  e.setFire(HOME.x, HOME.z);
  e.setWater(wet);
  e.setLighthouses([]);
  const d = contentOf(e, deck)!, h = contentOf(e, spy)!, g = contentOf(e, gun)!, du = contentOf(e, duel)!, fl = contentOf(e, fleet)!, mine2 = contentOf(e, herHarpoon)!;
  const craft = { kind, ship: kind === 'first' ? null : 9 } as { kind: CraftKind; ship: number | null };
  const boat = { x: SEA.x, z: SEA.z, heading: 0, speed: 0, steer: 0, throttle: 0 } as unknown as Boat;
  const her: Her = { x: boat.x, z: boat.z, heading: 0, kind, helm: true, home: HOME, docked: false, wind: { x: 1, z: 0 }, dark: () => 10 };
  let play = o.played ?? 5000;
  const tell = (): void => tellHer(ctx!, { x: her.x, z: her.z, heading: her.heading, craft });
  tell();
  e.tick(play * 1000, play);
  const mine = kind === 'first' ? ships : ships.slice(1);
  mine.forEach((x, i) => fl.lay(x.id, SEA.x + (i % 2 ? 3.5 : -3.5), SEA.z + 7 + i * 4, 0));
  if (kind !== 'first') fl.lay(9, SEA.x, SEA.z, 0);
  const hulls = (): (HullBox & { what: string; sails?: { long: number; beam: number } })[] => {
    const out: (HullBox & { what: string; sails?: { long: number; beam: number } })[] = foesOf(ctx!).filter((f) => f.afloat && !f.passes).map((f) => ({ what: `foe:${f.id}`, ...boxOfFoe(f) }));
    for (const s of shipsSeen(ctx!)) {
      const [long, beam] = hullOf(s.craft.kind as CraftKind);
      out.push({ what: hullWhat(s.craft), ...boxOfShip(s), sails: { long, beam } });
    }
    for (const b of o.others?.() ?? []) out.push({ what: 'other', ...b });
    return out;
  };
  // (As the shell tells of every hull it sees drawn: ../../sea/start.ts.)
  tellHulls(ctx!, () => hulls());
  const solid: Solid = (x, z) => !wet(Math.floor(x), Math.floor(z));
  const helm = { steer: 0, throttle: 0 };
  const levels = levelsOf(up as never, kind === 'first' ? 'first' : '9');
  /** The deepest any two hulls, or a hull and the land, have lain in each other. */
  const deep = { hulls: 0, land: 0, what: '' };
  const look = (after = ''): void => {
    const all = hulls();
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        // (Her fleet's own sailing is not told of others' boats lying about.)
        if (all[j]!.what === 'other' && !all[i]!.what.startsWith('foe:') && all[i]!.what !== hullWhat(craft)) continue;
        const v = overlapOf(all[i]!, all[j]!);
        if (v > deep.hulls) Object.assign(deep, { hulls: v, what: `${all[i]!.what} in ${all[j]!.what} at ${play.toFixed(2)} ${after}` });
      }
      // (Her ships sail by land by their sailing hull, a hair shorter than the drawn one: ../fleet `hullOk`.)
      if (o.land && all[i]!.what !== 'other') deep.land = Math.max(deep.land, depthIn(solid, { ...all[i]!, ...all[i]!.sails }));
    }
  };
  if (o.prep !== null) {
    if (o.prep) h.prepare(o.prep);
    d.prepare('harpooners', { x: SEA.x, z: SEA.z - 45 });
  }
  const DT = 1 / 20;
  let longest = 0, mineMs = 0;
  const run = (seconds: number, each?: (dt: number) => void, stop?: () => boolean): boolean => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      each?.(DT);
      const not = hulls().filter((x) => x.what !== hullWhat(craft));
      // (As src/life/lights/sea/start.ts: the deck first, then her sailing, then what the deck's thing does to her.)
      const t1 = performance.now();
      d.step(DT, her);
      mineMs = Math.max(mineMs, performance.now() - t1);
      look('after theirs');
      // (Fighting 32: nobody at the helm: her fleet sails by itself.)
      if (her.helm) {
        Object.assign(boat, { throttle: helm.throttle });
        stepBoat(boat, helm.steer, { dirX: 1, dirZ: 0, strength: 0 } as never, solid, DT, { top: CRAFT[kind].top * paceWith(levels), turn: CRAFT[kind].turn, momentum: true, hull: drawnHullOf(kind), hulls: not });
        const { set, turn = 0 } = d.effect;
        const [hl, hb] = hullOf(kind);
        const at = (x: number, z: number, a: number): HullBox => ({ x, z, heading: a, long: hl + 2 * HULL_GAP, beam: hb + 2 * HULL_GAP });
        const nx = boat.x + set.x * DT, nz = boat.z + set.z * DT;
        if (hullFits(solid, nx, nz, boat.heading) && deepestIn(at(nx, nz, boat.heading), not) <= deepestIn(at(boat.x, boat.z, boat.heading), not) + 1e-9) [boat.x, boat.z] = [nx, nz];
        const a = (boat.heading + turn * DT + 360) % 360;
        if (hullFits(solid, boat.x, boat.z, a) && deepestIn(at(boat.x, boat.z, a), not) <= deepestIn(at(boat.x, boat.z, boat.heading), not) + 1e-9) boat.heading = a;
        Object.assign(her, { x: boat.x, z: boat.z, heading: boat.heading });
      }
      play = Math.round((play + DT) * 1000) / 1000;
      if (her.helm) {
        tell();
        g.her({ x: her.x, z: her.z, heading: her.heading, craft });
      }
      const t0 = performance.now();
      e.tick(play * 1000, play);
      longest = Math.max(longest, performance.now() - t0);
      look();
      if (stop?.()) return true;
    }
    return false;
  };
  const hull = () => du.hull(craft);
  /** (Sea 56) Her hand takes another ship's helm, where it lies. */
  const takes = (k: CraftKind, ship: number): void => {
    const at = fl.where(ship);
    Object.assign(craft, { kind: k, ship });
    her.kind = k;
    if (at) Object.assign(boat, { x: at.x, z: at.z, heading: at.heading, speed: 0 });
    Object.assign(her, { x: boat.x, z: boat.z, heading: boat.heading });
    tell();
  };
  return { e, d, h, own: mine2, g, du, fl, her, boat, helm, craft, run, hull, takes, hulls, deep, ctx: () => ctx!, played: () => play, longest: () => longest, mine: () => mineMs };
}
export type HarpoonSea = ReturnType<typeof harpoonSea>;

export function steerTo(s: HarpoonSea, heading: number): void {
  const off = ((((heading - s.boat.heading) % 360) + 540) % 360) - 180;
  s.helm.steer = Math.max(-1, Math.min(1, -off / 10));
  s.helm.throttle = 1;
}
const headingTo = (dx: number, dz: number): number => (Math.atan2(-dx, -dz) * 180) / Math.PI;

/**
 * A simple careful player: turns across a line that lies on her once she has seen it `late` seconds; held, sails straight
 * away and shoots at the winch; else keeps them abeam at a gun's length and shoots at the hull, leading it a little.
 */
export function playWell(s: HarpoonSea, o: { late?: number; miss?: () => boolean } = {}): void {
  const h = s.h.hunt;
  s.helm.throttle = 1;
  s.helm.steer = 0.2;
  if (!h) return;
  const b = s.boat, up = h.pirates.filter((p) => p.phase !== 'sunk');
  if (!up.length) return;
  const near = [...up].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]!;
  const key = s.craft.kind === 'first' ? 'first' : `${s.craft.kind}-9`;
  const holder = up.find((p) => p.hook?.on === key || p.lances.some((l) => l.phase === 'held' && l.on === key));
  const line = up.flatMap((p) => p.lances).find((l) => (l.phase === 'aim' || l.phase === 'fly') && l.line && l.on === key && (l.pt > (o.late ?? 0.5) || l.phase === 'fly'));
  const [fx, fz] = [-Math.sin((b.heading * Math.PI) / 180), -Math.cos((b.heading * Math.PI) / 180)];
  if (holder) steerTo(s, headingTo(b.x - holder.x, b.z - holder.z));
  else if (line) {
    const q = line.line!, dx = q.x1 - q.x0, dz = q.z1 - q.z0, d = Math.hypot(dx, dz);
    const across = ((b.x - q.x0) * -dz + (b.z - q.z0) * dx) / d, bow = (fx * -dz + fz * dx) / d;
    const side = across + bow * 2 < 0 ? -1 : 1;
    steerTo(s, headingTo((-dz / d) * side, (dx / d) * side));
  } else {
    const dx = near.x - b.x, dz = near.z - b.z, D = Math.hypot(dx, dz), a = Math.atan2(dx, dz) + (D > 12.5 ? 0.7 : D < 9 ? 2 : Math.PI / 2);
    steerTo(s, headingTo(Math.sin(a), Math.cos(a)));
  }
  const p = holder ?? near, r = (p.heading * Math.PI) / 180, D = Math.hypot(p.x - b.x, p.z - b.z), t = flightOf(D);
  const at = { x: p.x - Math.sin(r) * p.way * t, z: p.z - Math.cos(r) * p.way * t };
  const a = s.g.aim(at);
  if (!a || !a.gun || a.loaded > 0) return;
  s.g.fireAt(o.miss?.() ? { x: at.x + 3.5, z: at.z + 3.5 } : at);
}
export const REACH = LANCE.reach;
