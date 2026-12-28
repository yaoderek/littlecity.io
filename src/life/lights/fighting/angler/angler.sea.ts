// A sea for the Angler's tests: her fleet's leader sailed by the game's own sailing, its rules and the deck as the game runs them.
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, tellHer, type FoeCraft } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { drawnHullOf, stepBoat, type Boat } from '@/empire/voyage/sailing';
import deck, { type Her } from '../../sea/met/deck/deck.rules';
import duel from '../duel/duel.rules';
import wreckage from '../wreckage/wreckage.rules';
import angler from './angler.rules';

export const DT = 1 / 20;
export function anglerSea(o: { seed?: number; kinds?: CraftKind[]; bag?: unknown; lights?: { x: number; z: number }[] } = {}) {
  const seed = o.seed ?? 3, kinds = o.kinds ?? ['frigate', 'galleon', 'frigate'];
  let ctx: Ctx | null = null;
  const spy = { ...angler, install: (kit: Parameters<typeof angler.install>[0]) => ((ctx = kit.ctx), angler.install(kit)) } as typeof angler;
  const content = [deck, duel, wreckage, spy];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const ships = kinds.map((kind, i) => ({ id: 9 + i, kind, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ships, content: { angler: o.bag } }, 0, content);
  e.setWater(() => true);
  e.setLighthouses((o.lights ?? []).map((l, i) => ({ n: i + 1, id: `beacon-${i + 1}`, x: l.x, z: l.z, kind: 'light', off: { x: l.x, z: l.z + 4 } })) as never);
  const d = contentOf(e, deck)!, a = contentOf(e, spy)!, du = contentOf(e, duel)!;
  const craft = { kind: kinds[0]!, ship: 9 } as { kind: CraftKind; ship: number };
  const boat = { x: 508, z: 566, heading: 90, speed: 0, steer: 0, throttle: 0 } as unknown as Boat;
  const her: Her = { x: boat.x, z: boat.z, heading: 90, kind: craft.kind, helm: true, home: { x: 331, z: 354 }, docked: false, wind: { x: 1, z: 0 }, dark: () => 30 };
  const fleet = new Map<string, { craft: FoeCraft; x: number; z: number; heading: number }>();
  claimShips(ctx!, 'test-fleet', () => [...fleet.values()].map((f) => ({ ...f })) as never);
  const helm = { steer: 0, throttle: 1 };
  let play = 0;
  const step = (): void => {
    Object.assign(boat, { throttle: helm.throttle });
    stepBoat(boat, helm.steer, { dirX: 1, dirZ: 0, strength: 0 } as never, () => false, DT, { top: CRAFT[craft.kind].top, turn: CRAFT[craft.kind].turn, momentum: true, hull: drawnHullOf(craft.kind) });
    boat.x += d.effect.set.x * DT;
    boat.z += d.effect.set.z * DT;
    Object.assign(her, { x: boat.x, z: boat.z, heading: boat.heading });
    play = Math.round((play + DT) * 1000) / 1000;
    tellHer(ctx!, { x: her.x, z: her.z, heading: her.heading, craft });
    e.tick(play * 1000, play);
    d.step(DT, her);
  };
  return { e, d, a, du, her, boat, helm, craft, fleet, step, ctx: () => ctx!, played: () => play };
}
