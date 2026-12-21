// A sea for the fleet's tests (order 06a): her ships idle at a home pier, the fleet, the duel and her gun. Tests only.
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import gun from '@/life/lights/sea/acts/gun.rules';
import duel from '../duel/duel.rules';
import fleet, { type Fleet } from './fleet.rules';

const SEA = 200;
export const HOME = { x: 40.5, z: 100.5 };

export interface FleetSea {
  e: ReturnType<typeof createEmpire>;
  f: Fleet;
  ctx: () => Ctx;
  run(seconds: number, each?: (t: number) => void): void;
  now(): number;
}

/** Her ships at sea: `ships` shipyard ships idle (cogs 1..n unless given), the home pier at HOME, `land` not water. */
/** (Sea 35) `cast`: every ship of hers is cast off where she lies at home (unmoored), as E "Cast off" does: near her helm they join her. */
export function fleetSea(o: { ships?: { id: number; kind: string }[]; land?: (x: number, z: number) => boolean; saved?: Record<string, unknown>; seed?: number; more?: ContentRules[]; dt?: number; cast?: boolean } = {}): FleetSea {
  let kept: Ctx | null = null;
  const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx }) => ((kept = ctx), { api: null }) });
  const content = [duel, fleet, gun, probe, ...(o.more ?? [])];
  const seed = o.seed ?? 1;
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const ships = (o.ships ?? [1, 2, 3].map((id) => ({ id, kind: 'cog' }))).map((x) => ({ ...x, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, gold: 400, ships, content: { gun: { fitted: true } }, ...o.saved }, 0, content);
  e.setFire(20, 20);
  e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA && !(o.land?.(x, z) ?? false));
  const f = contentOf(e, fleet)!;
  const ctx = (): Ctx => kept!;
  if (!o.saved) f.moor(HOME.x, HOME.z);
  let play = 0;
  e.tick(0, 0);
  if (o.cast) for (const s of f.ships()) f.loose(s.ship);
  const dt = o.dt ?? 0.1;
  return {
    e,
    f,
    ctx,
    now: () => play,
    run(seconds, each) {
      for (let i = 0; i < Math.round(seconds / dt); i++) {
        play = Math.round((play + dt) * 1000) / 1000;
        each?.(play);
        e.tick(play * 1000, play);
      }
    },
  };
}
