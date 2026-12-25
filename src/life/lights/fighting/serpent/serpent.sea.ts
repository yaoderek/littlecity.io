// A sea for the serpent's tests: her ship sailed by the game's own sailing (stepBoat), her gun as her hand fires it, the
// deck and the duel as the game runs them. `play` is a plain good player: it answers each sign half a second late.
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, foesOf, tellHer, type FoeCraft } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { drawnHullOf, stepBoat, type Boat } from '@/empire/voyage/sailing';
import gun, { flightOf } from '../../sea/acts/gun.rules';
import deck, { type Her } from '../../sea/met/deck/deck.rules';
import duel from '../duel/duel.rules';
import wreckage from '../wreckage/wreckage.rules';
import serpent, { type SerpentNow } from './serpent.rules';

export const HOME = { x: 331, z: 354 };
/** Warm open water in the south of the chart. */
export const SOUTH = { x: 400, z: 784 };

export function serpentSea(o: { seed?: number; kind?: CraftKind; ships?: { id: number; kind: string }[]; saved?: Record<string, unknown>; at?: { x: number; z: number }; bags?: Record<string, unknown> } = {}) {
  const seed = o.seed ?? 3, kind = o.kind ?? 'cog';
  let ctx: Ctx | null = null;
  const spy = { ...serpent, install: (kit: Parameters<typeof serpent.install>[0]) => ((ctx = kit.ctx), serpent.install(kit)) } as typeof serpent;
  const content = [deck, duel, wreckage, gun, spy];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const yard = (o.ships ?? [{ id: 9, kind: kind === 'first' ? 'cog' : kind }]).map((s) => ({ ...s, state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ships: yard, content: { gun: { fitted: true, shots: 0 }, ...o.bags }, ...o.saved }, 0, content);
  e.setWater(() => true);
  e.setLighthouses([]);
  const d = contentOf(e, deck)!, k = contentOf(e, spy)!, g = contentOf(e, gun)!, du = contentOf(e, duel)!;
  const craft = { kind, ship: kind === 'first' ? null : (yard[0]?.id ?? 9) } as { kind: CraftKind; ship: number | null };
  const boat = { x: (o.at ?? SOUTH).x, z: (o.at ?? SOUTH).z, heading: 0, speed: 0, steer: 0, throttle: 0 } as unknown as Boat;
  const her: Her = { x: boat.x, z: boat.z, heading: 0, kind, helm: true, home: HOME, docked: false, wind: { x: 1, z: 0 }, dark: () => 10 };
  const fleet = new Map<string, { craft: FoeCraft; x: number; z: number; heading: number }>();
  claimShips(ctx!, 'test-fleet', () => [...fleet.values()].map((f) => ({ ...f })) as never);
  let play = 0;
  const DT = 1 / 20;
  const helm = { steer: 0, throttle: 0 };
  /** The body stops her as the game's hulls do: a move that would lay her deeper into it is not made. */
  const inBody = (x: number, z: number): number => {
    let deep = 0;
    for (const f of foesOf(ctx!)) if (f.owner === 'serpent' && !f.passes) deep = Math.max(deep, f.r + 0.6 - Math.hypot(f.x - x, f.z - z), ...(f.long ? along(f, x, z) : []));
    return deep;
  };
  const along = (f: { x: number; z: number; heading: number | null; long?: number; beam?: number }, x: number, z: number): number[] => {
    const r = ((f.heading ?? 0) * Math.PI) / 180, fx = -Math.sin(r), fz = -Math.cos(r);
    const u = Math.max(-f.long! / 2, Math.min(f.long! / 2, (x - f.x) * fx + (z - f.z) * fz));
    return [f.beam! / 2 + 0.6 - Math.hypot(x - f.x - fx * u, z - f.z - fz * u)];
  };
  const run = (seconds: number, each?: (dt: number) => void, stop?: () => boolean): boolean => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      each?.(DT);
      const x0 = boat.x, z0 = boat.z;
      Object.assign(boat, { throttle: helm.throttle });
      stepBoat(boat, helm.steer, { dirX: 1, dirZ: 0, strength: 0 } as never, () => false, DT, { top: CRAFT[kind].top, turn: CRAFT[kind].turn, momentum: true, hull: drawnHullOf(kind) });
      if (k.now && inBody(boat.x, boat.z) > Math.max(0, inBody(x0, z0)) + 1e-9) [boat.x, boat.z] = [x0, z0];
      const set = d.effect.set;
      boat.x += set.x * DT;
      boat.z += set.z * DT;
      Object.assign(her, { x: boat.x, z: boat.z, heading: boat.heading });
      play = Math.round((play + DT) * 1000) / 1000;
      tellHer(ctx!, { x: her.x, z: her.z, heading: her.heading, craft });
      g.her({ x: her.x, z: her.z, heading: her.heading, craft });
      e.tick(play * 1000, play);
      d.step(DT, her);
      if (stop?.()) return true;
    }
    return false;
  };
  const hits = (): number => du.hull(craft).hits;
  return { e, d, k, g, du, her, boat, helm, craft, fleet, run, hits, ctx: () => ctx!, played: () => play };
}
export type SerpentSea = ReturnType<typeof serpentSea>;

/** Puts her helm over toward a heading (radians on the water), under sail. */
export function steerTo(s: SerpentSea, ang: number): void {
  const want = (Math.atan2(-Math.sin(ang), -Math.cos(ang)) * 180) / Math.PI;
  const off = ((((want - s.boat.heading) % 360) + 540) % 360) - 180;
  s.helm.steer = Math.max(-1, Math.min(1, -off / 10));
  s.helm.throttle = 1;
}

const chosen: { lane: object | null; side: number } = { lane: null, side: 1 };

/** A plain good player's helm, answering what is drawn on the water `late` seconds after it is drawn. */
export function sailWell(s: SerpentSea, late = 0.5): void {
  const k = s.k.now;
  s.helm.throttle = 1;
  s.helm.steer = 0.35;
  if (!k || k.ending) return;
  const b = s.boat;
  if ((k.phase === 'aim' || k.phase === 'lunge') && k.lane && (k.phase !== 'aim' || k.pt > late)) {
    // Out of the lane, to the side her bow is on already.
    const l = k.lane, dx = l.x1 - l.x0, dz = l.z1 - l.z0, d = Math.hypot(dx, dz);
    const r = (b.heading * Math.PI) / 180, fx = -Math.sin(r), fz = -Math.cos(r);
    const across = ((b.x - l.x0) * -dz + (b.z - l.z0) * dx) / d, bow = (fx * -dz + fz * dx) / d;
    // (Chosen once a lunge, and held to.)
    if (chosen.lane !== l) Object.assign(chosen, { lane: l, side: across + bow * 3 < 0 ? -1 : 1 });
    const side = chosen.side;
    steerTo(s, Math.atan2((-dz / d) * side, (dx / d) * side));
  } else if ((k.phase === 'ring' || k.phase === 'round' || k.phase === 'draw') && k.coiling && (k.phase !== 'ring' || k.pt > late)) {
    const c = k.coiling;
    const out = Math.hypot(b.x - c.x, b.z - c.z) > c.r0 + 1;
    if (!out) steerTo(s, Math.atan2(c.x + Math.sin(c.gap) * (c.r0 + 4) - b.x, c.z + Math.cos(c.gap) * (c.r0 + 4) - b.z));
    else steerTo(s, Math.atan2(b.x - c.x, b.z - c.z));
  } else if (k.phase === 'mark' || k.phase === 'shadow' || k.phase === 'dive') {
    s.helm.steer = 0;
  } else if ((k.phase === 'tail' || k.phase === 'sweep') && k.sweeping && (k.phase !== 'tail' || k.pt > late)) {
    steerTo(s, Math.atan2(b.x - k.sweeping.x, b.z - k.sweeping.z));
  } else if (k.phase === 'circle' || k.phase === 'up') {
    // Kept in its water and near it: round toward its own middle when she has strayed.
    if (Math.hypot(b.x - k.home.x, b.z - k.home.z) > 20) steerTo(s, Math.atan2(k.home.x - b.x, k.home.z - b.z));
  }
}

/** Her hand at the gun: loaded, at its head while that is up (led by its way), else at the nearest loop. `miss`: shares of balls thrown wide. */
export function shootWell(s: SerpentSea, miss: () => boolean = () => false): void {
  const k = s.k.now;
  if (!k || k.ending) return;
  const b = s.boat;
  const at = pick(s, k, b);
  if (!at) return;
  const a = s.g.aim(at);
  if (!a || a.loaded > 0 || !a.gun) return;
  s.g.fireAt(miss() ? { x: at.x + 3, z: at.z + 3 } : at);
}
function pick(s: SerpentSea, k: Readonly<SerpentNow>, b: { x: number; z: number }): { x: number; z: number } | null {
  const reach = s.g.reach(s.craft as never);
  if (k.phase === 'up' && k.pt > 0.9) {
    const d = Math.hypot(k.x - b.x, k.z - b.z), t = flightOf(d);
    if (d < reach && k.upFor - k.pt > t * 0.6) return { x: k.x + Math.sin(k.yaw) * (k.v * t + 0.5), z: k.z + Math.cos(k.yaw) * (k.v * t + 0.5) };
  }
  // (Saves its ball for the head when an attack is on its way, but for a coil that holds her.)
  if (k.phase !== 'circle' && k.phase !== 'hold') return null;
  if (k.phase === 'circle' && k.pt > 2.4) return null;
  let best: { x: number; z: number } | null = null, bd = Math.min(reach, 12);
  for (const f of foesOf(s.ctx())) {
    if (!f.id.startsWith('serpent-') || f.id.endsWith('head')) continue;
    const d = Math.hypot(f.x - b.x, f.z - b.z);
    if (d < bd) [best, bd] = [{ x: f.x, z: f.z }, d];
  }
  return best;
}
