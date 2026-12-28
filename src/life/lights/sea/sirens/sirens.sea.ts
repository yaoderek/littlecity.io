// A sea for the Sirens' tests: her frigate sailed by the game's own sailing, the ships with her where they are held, the rules and the
// deck as the game runs them.
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, tellHer, type FoeCraft } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { drawnHullOf, stepBoat, type Boat } from '@/empire/voyage/sailing';
import duel from '../../fighting/duel/duel.rules';
import { heldOf } from '../../fighting/kraken/held';
import wreckage from '../../fighting/wreckage/wreckage.rules';
import deck, { type Her } from '../met/deck/deck.rules';
import sirens, { type Prep } from './sirens.rules';

export const DT = 1 / 20;
/** Her at (500, 700) sailing `heading`; the rocks `off` columns from her. */
export function sirensSea(o: { seed?: number; kinds?: CraftKind[]; prep?: Prep; off?: readonly [number, number]; heading?: number; bag?: object } = {}) {
  const seed = o.seed ?? 3, kinds = o.kinds ?? ['frigate', 'galleon', 'frigate'], off = o.off ?? [0, -30];
  let ctx: Ctx | null = null;
  const spy = { ...sirens, install: (kit: Parameters<typeof sirens.install>[0]) => ((ctx = kit.ctx), sirens.install(kit)) } as typeof sirens;
  const content = [deck, duel, wreckage, spy];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const ships = kinds.map((kind, i) => ({ id: 9 + i, kind, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const boat = { x: 500, z: 700, heading: o.heading ?? 90, speed: 0, steer: 0, throttle: 0 } as unknown as Boat;
  const prep = o.prep ? { prep: { what: o.prep, x: boat.x + off[0], z: boat.z + off[1] } } : {};
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ships, content: { sirens: { ...o.bag, ...prep } } }, 0, content);
  e.setWater(() => true);
  const d = contentOf(e, deck)!, a = contentOf(e, spy)!, du = contentOf(e, duel)!;
  const craft = { kind: kinds[0]!, ship: 9 } as { kind: CraftKind; ship: number };
  const her: Her = { x: boat.x, z: boat.z, heading: boat.heading, kind: craft.kind, helm: true, home: { x: 100, z: 100 }, docked: false, wind: { x: 1, z: 0 }, dark: () => 40 } as Her;
  const fleet = new Map<string, { craft: FoeCraft; x: number; z: number; heading: number }>();
  kinds.slice(1).forEach((kind, i) => fleet.set(`${kind}-${10 + i}`, { craft: { kind, ship: 10 + i }, x: boat.x + 6 * (i + 1), z: boat.z + 4, heading: boat.heading }));
  claimShips(ctx!, 'test-fleet', () => [...fleet.entries()].filter(([, f]) => (f.craft.ship ?? 0) >= 10).map(([, f]) => ({ ...f })) as never);
  const helm = { steer: 0, throttle: 1 };
  let play = 0;
  const step = (): void => {
    Object.assign(boat, { throttle: helm.throttle });
    stepBoat(boat, helm.steer, { dirX: 1, dirZ: 0, strength: 0 } as never, () => false, DT, { top: CRAFT[craft.kind].top * du.craftPace(craft), turn: CRAFT[craft.kind].turn, momentum: true, hull: drawnHullOf(craft.kind) });
    boat.x += d.effect.set.x * DT;
    boat.z += d.effect.set.z * DT;
    boat.heading += (d.effect.turn ?? 0) * DT;
    for (const [key, f] of fleet) {
      const g = heldOf(ctx!, key);
      if (g) Object.assign(f, { x: f.x + (g.x - f.x) * DT * 3, z: f.z + (g.z - f.z) * DT * 3, heading: f.heading + g.spin * DT });
    }
    Object.assign(her, { x: boat.x, z: boat.z, heading: boat.heading });
    play = Math.round((play + DT) * 1000) / 1000;
    tellHer(ctx!, { x: her.x, z: her.z, heading: her.heading, craft });
    e.tick(play * 1000, play);
    d.step(DT, her);
  };
  return { e, d, a, du, her, boat, helm, craft, fleet, step, ctx: () => ctx!, played: () => play };
}
