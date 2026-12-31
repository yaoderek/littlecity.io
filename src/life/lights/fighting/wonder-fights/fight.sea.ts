// A sea for the wonders' fights' tests (Fighting 25), in the manner of ../serpent/serpent.sea.ts: the wonder's own land laid in its
// slot, her ship sailed by the game's own sailing with her real hull, her gun as her hand fires it, the ships that follow
// her keeping station astern and firing as the fleet does (one ball in two hits, every reload).
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, foesOf, strikeFoe, tellHer, type FoeCraft } from '@/empire/lights/fighting/foes';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { contentOf, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf, drawnHullOf, stepBoat, type Boat, type HullBox } from '@/empire/voyage/sailing';
import { rand } from '@/core/rand';
import { slotBox, slotOf } from '@/world/big/chart';
import { WONDER_N } from '@/world/big/lighthouses';
import { SLOTS } from '@/world/big/chart';
import { wonderOf } from '@/world/big/wonders';
import '../../wonders/make';
import gun from '../../sea/acts/gun.rules';
import conquest from '../conquest/conquest.rules';
import duel from '../duel/duel.rules';
import wonderTask from '../wonder-task/wonder-task.rules';
import wonderGuns from '../wonder-guns/wonder-guns.rules';
import wreckage from '../wreckage/wreckage.rules';
import wonderFights from './wonder-fights.rules';

export interface FightSeaOptions {
  slot: string;
  kind?: CraftKind;
  /** Ships that follow her. */
  consorts?: readonly CraftKind[];
  seed?: number;
  at: { x: number; z: number; heading?: number };
  content?: Record<string, unknown>;
  saved?: Record<string, unknown>;
}

const DT = 1 / 20;

export function fightSea<A>(rules: ContentRules<never, A> | object, o: FightSeaOptions) {
  const seed = o.seed ?? 3, kind = o.kind ?? 'cog', consorts = o.consorts ?? [];
  let ctx: Ctx | null = null;
  const mine = rules as { name: string; install(kit: { ctx: Ctx }): unknown };
  const spy = { ...mine, install: (kit: { ctx: Ctx }) => ((ctx = kit.ctx), mine.install(kit)) };
  const content = [duel, wreckage, gun, wonderGuns, conquest, wonderFights, wonderTask, spy] as never[];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const yard = [kind, ...consorts].map((k, i) => ({ id: 9 + i, kind: k === 'first' ? 'cog' : k, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ships: yard, content: { gun: { fitted: true, shots: 0 }, ...o.content }, ...o.saved }, 0, content);

  const slot = slotOf(o.slot)!, [X0, Z0, X1, Z1] = slotBox(slot), w = wonderOf(o.slot)!;
  /** The wonder's land, open sea all round it. */
  const water = (x: number, z: number): boolean => x < X0 || z < Z0 || x >= X1 || z >= Z1 || w.height[Math.floor(x) - X0 + (Math.floor(z) - Z0) * w.across] === 0;
  // (Blocks at the water's level: its landing stages.)
  const wet = new Map<number, boolean>();
  for (const [c] of w.blocks as unknown as [number, unknown][]) void c;
  e.setWater(water);
  const n = WONDER_N + SLOTS.filter((s) => s.id !== 'great-lighthouse').findIndex((s) => s.id === o.slot);
  e.setLighthouses([{ n, id: `wonder-${o.slot}`, x: slot.x, z: Z0, landmass: -1, kind: 'wonder', off: { x: slot.x, z: Z0 } } as never]);
  void wet;

  const api = contentOf(e, spy as never) as A, g = contentOf(e, gun)!, du = contentOf(e, duel)!, wf = contentOf(e, wonderFights)!;
  const craft = { kind, ship: kind === 'first' ? null : 9 } as { kind: CraftKind; ship: number | null };
  const boat = { x: o.at.x, z: o.at.z, heading: o.at.heading ?? 180, speed: 0, steer: 0, throttle: 0 } as unknown as Boat;
  const fleet = consorts.map((k, i) => ({ craft: { kind: k, ship: 10 + i } as FoeCraft, x: boat.x, z: boat.z - 4 * (i + 1), heading: boat.heading, ready: 2 + i }));
  claimShips(ctx!, 'test-fleet', () => fleet.map((f) => ({ craft: f.craft, x: f.x, z: f.z, heading: f.heading })));
  const helm = { steer: 0, throttle: 0 };
  let play = 0, shot = 0;
  const hulls = (): HullBox[] => foesOf(ctx!).filter((f) => f.id.startsWith('fight-') && !f.passes && Math.hypot(f.x - boat.x, f.z - boat.z) < 9).map((f) => ({ x: f.x, z: f.z, heading: f.heading ?? 0, long: f.long ?? f.r * 2, beam: f.beam ?? f.r * 2 }));
  const trail: { x: number; z: number; heading: number }[] = [];
  const run = (seconds: number, each?: (dt: number) => void, stop?: () => boolean): boolean => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      each?.(DT);
      Object.assign(boat, { throttle: helm.throttle });
      stepBoat(boat, helm.steer, { dirX: 1, dirZ: 0, strength: 0 } as never, (x, z) => !water(x, z), DT, { top: CRAFT[kind].top, turn: CRAFT[kind].turn, momentum: true, hull: drawnHullOf(kind), hulls: hulls() });
      const p = wf.push, half = drawnHullOf(kind)[0] / 2, [fx, fz] = directionOf(boat.heading);
      const nx = boat.x + p.x * DT, nz = boat.z + p.z * DT;
      if ([-half, 0, half].every((q) => water(nx + fx * q, nz + fz * q))) [boat.x, boat.z] = [nx, nz];
      if (wf.held) Object.assign(boat, { x: wf.held.x, z: wf.held.z, speed: 0 });
      trail.push({ x: boat.x, z: boat.z, heading: boat.heading });
      fleet.forEach((f, j) => {
        const t = trail[Math.max(0, trail.length - 1 - Math.round((1.9 * (j + 1)) / DT))]!;
        [f.x, f.z, f.heading] = [t.x, t.z, t.heading];
        f.ready -= DT;
        if (f.ready > 0) return;
        const foe = foesOf(ctx!).filter((q) => q.id.startsWith('fight-') && Math.hypot(q.x - f.x, q.z - f.z) < 13).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0];
        if (!foe) return;
        f.ready = 3.6;
        if (rand(seed, 'consort', shot++) < 0.5) strikeFoe(ctx!, foe.id);
      });
      play = Math.round((play + DT) * 1000) / 1000;
      tellHer(ctx!, { x: boat.x, z: boat.z, heading: boat.heading, craft });
      g.her({ x: boat.x, z: boat.z, heading: boat.heading, craft });
      e.tick(play * 1000, play);
      if (stop?.()) return true;
    }
    return false;
  };
  return { e, api, g, du, wf, boat, helm, craft, fleet, run, water, ctx: () => ctx!, hits: () => du.hull(craft).hits, played: () => play };
}
export type FightSea<A> = ReturnType<typeof fightSea<A>>;

/** Puts her helm over toward a point, under sail; true: her bow is on it. */
export function steerTo(s: { boat: Boat; helm: { steer: number; throttle: number } }, x: number, z: number, sail = 1): boolean {
  const want = (Math.atan2(-(x - s.boat.x), -(z - s.boat.z)) * 180) / Math.PI;
  const off = ((((want - s.boat.heading) % 360) + 540) % 360) - 180;
  s.helm.steer = Math.max(-1, Math.min(1, -off / 10));
  s.helm.throttle = sail;
  return Math.abs(off) < 8;
}
