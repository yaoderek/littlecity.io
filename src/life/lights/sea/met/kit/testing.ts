// A sea for the tests of what is met at sea (Sea 36): her ship sailed by the game's own sailing (stepBoat), her gun as her
// hand fires it, the deck and the duel as the game runs them (as ../../../fighting/serpent/serpent.sea.ts for the serpent).
import { createEmpire } from '@/empire/lights/empire';
import { foesOf, tellHer } from '@/empire/lights/fighting/foes';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { contentOf, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { drawnHullOf, stepBoat, type Boat } from '@/empire/voyage/sailing';
import duel from '../../../fighting/duel/duel.rules';
import wreckage from '../../../fighting/wreckage/wreckage.rules';
import gun from '../../acts/gun.rules';
import deck, { type Her } from '../deck/deck.rules';
import dolphins from '../dolphins/dolphins.rules';

export const HOME = { x: 331, z: 354 };
/** Warm open water in the south of the chart. */
export const SOUTH = { x: 400, z: 784 };

/* eslint-disable @typescript-eslint/no-explicit-any */
export function seaWith(rules: readonly ContentRules<any, any>[], o: { seed?: number; kind?: CraftKind; at?: { x: number; z: number }; home?: { x: number; z: number }; gun?: boolean; up?: { hull: number; guns: number; sails: number }; ships?: { id: number; kind: string }[]; bags?: Record<string, unknown>; water?: (x: number, z: number) => boolean; dt?: number } = {}) {
  const seed = o.seed ?? 3, kind = o.kind ?? 'first', home = o.home ?? HOME;
  let ctx: Ctx | null = null;
  const spy = { ...deck, install: (kit: Parameters<typeof deck.install>[0]) => ((ctx = kit.ctx), deck.install(kit)) } as typeof deck;
  const content = [...new Set<ContentRules<any, any>>([spy, duel, wreckage, gun, dolphins, ...rules])].filter((c, i, all) => all.findIndex((d) => d.name === c.name) === i);
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const ships = (o.ships ?? (kind === 'first' ? [] : [{ id: 9, kind }])).map((s) => ({ ...s, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const up = o.up ?? (kind === 'skiff' ? { hull: 0, guns: 1, sails: 0 } : undefined);
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ships, ...(up ? { sea: { ...(base.sea as object), up: { [kind === 'first' ? 'first' : String(ships[0]!.id)]: up } } } : {}), content: { gun: { fitted: o.gun !== false, shots: 0 }, ...o.bags } }, 0, content);
  const water = o.water ?? (() => true);
  e.setWater(water);
  e.setLighthouses([]);
  const d = contentOf(e, spy)!, g = contentOf(e, gun)!, du = contentOf(e, duel)!, pods = contentOf(e, dolphins)!;
  const craft = { kind, ship: kind === 'first' ? null : (ships[0]?.id ?? 9) } as { kind: CraftKind; ship: number | null };
  const at = o.at ?? SOUTH;
  const boat = { x: at.x, z: at.z, heading: 0, speed: 0, throttle: 0 } as Boat;
  const her: Her = { x: at.x, z: at.z, heading: 0, kind, helm: true, home, docked: false, wind: { x: 1, z: 0 }, dark: () => 40 };
  const helm = { steer: 0, throttle: 0 };
  const DT = o.dt ?? 1 / 20;
  let play = 0;
  const run = (seconds: number, each?: (dt: number) => void, stop?: () => boolean): boolean => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      each?.(DT);
      Object.assign(boat, { throttle: helm.throttle, pace: pods.pace });
      stepBoat(boat, helm.steer, { dirX: 1, dirZ: 0, strength: 0 } as never, (x, z) => !water(Math.floor(x), Math.floor(z)), DT, { top: CRAFT[kind].top, turn: CRAFT[kind].turn, momentum: true, hull: drawnHullOf(kind) });
      const set = d.effect.set;
      boat.x += set.x * DT;
      boat.z += set.z * DT;
      Object.assign(her, { x: boat.x, z: boat.z, heading: boat.heading });
      play = Math.round((play + DT) * 1000) / 1000;
      tellHer(ctx!, { x: her.x, z: her.z, heading: her.heading, craft });
      g.her({ x: her.x, z: her.z, heading: her.heading, craft: craft as never });
      e.tick(play * 1000, play);
      d.step(DT, her);
      if (stop?.()) return true;
    }
    return false;
  };
  /** Her hand at a point, if her gun is loaded for it. */
  const shoot = (p: { x: number; z: number }): boolean => {
    const a = g.aim(p);
    return !!a?.gun && a.loaded <= 0 && g.fireAt(p);
  };
  /** Her helm put over toward a way (radians on the water), under sail. */
  const steerTo = (ang: number): void => {
    const want = (Math.atan2(-Math.sin(ang), -Math.cos(ang)) * 180) / Math.PI;
    const off = ((((want - boat.heading) % 360) + 540) % 360) - 180;
    helm.steer = Math.max(-1, Math.min(1, -off / 10));
    helm.throttle = 1;
  };
  const own = (name: string) => foesOf(ctx!).filter((f) => f.owner === name);
  return { e, d, g, du, pods, her, boat, helm, craft, run, shoot, steerTo, own, hull: () => du.hull(craft as never), ctx: () => ctx!, played: () => play };
}
export type TestSea = ReturnType<typeof seaWith>;
