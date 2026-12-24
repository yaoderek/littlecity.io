// The isle ship's isle (Fighting 31). Owner: Fighting. Pure.
//
// The isle rides at its winch. Sent, it flies out on its chain to its mark, hangs there a moment and drops one bomb; every enemy
// whose hull the burst touches is hit ISLE.hits times. Then it is wound back in and loaded again: a long wait with no other
// weapon aboard. At the helm she clicks where it goes; a ship of her fleet sends it herself at the nearest enemy (or the one she
// picked), and never where the bomb would fall on a ship of hers. Nearer than ISLE.near it cannot be dropped at all.
import { atHelmOf, enemy, foeById, foesOf, shipsSeen, strikeFoe, type Foe, type SeenShip } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf, drawnHullOf } from '@/empire/voyage/sailing';
import { keepLate, shipsOf } from '../gift';

export const ISLE = { reach: 20, near: 5, fly: 6, back: 5, hang: 0.7, fall: 0.8, load: 8, burst: 3.2, hits: 7, kept: 5 } as const;

export type IslePhase = 'home' | 'out' | 'over' | 'back';
export interface IsleNow {
  ship: string;
  phase: IslePhase;
  /** Where it hangs, and seconds of play it came to this phase. */
  x: number;
  z: number;
  since: number;
  /** Its mark, and the enemy it follows there (none: a point she clicked). */
  tx: number;
  tz: number;
  foe: string | null;
  /** Seconds of play it is loaded again. */
  ready: number;
  dropped: boolean;
}
export interface Bomb {
  n: number;
  x: number;
  z: number;
  /** Let go, and down. */
  at: number;
  lands: number;
  /** Down: the enemies it struck. */
  foes: string[] | null;
}
export interface IsleAim {
  x: number;
  z: number;
  /** Too near to drop. */
  near: boolean;
  /** Seconds till it may be sent again. */
  wait: number;
  /** The share of the wait that is over (0 to 1). */
  loaded: number;
}

/** A foe's hull lies within `r` of a point: its rectangle where it has one, else its round. */
export function touches(f: Pick<Foe, 'x' | 'z' | 'r' | 'heading' | 'long' | 'beam'>, x: number, z: number, r: number): boolean {
  const dx = x - f.x, dz = z - f.z;
  if (!f.long || !f.beam || f.heading === null) return Math.hypot(dx, dz) <= f.r + r;
  const [fx, fz] = directionOf(f.heading);
  return Math.hypot(Math.max(0, Math.abs(dx * fx + dz * fz) - f.long / 2), Math.max(0, Math.abs(dz * fx - dx * fz) - f.beam / 2)) <= r;
}

export function isles(ctx: Ctx, picked: () => string | null) {
  const now = new Map<string, IsleNow>(), bombs: Bomb[] = [];
  let n = 0;
  const of = (o: SeenShip): IsleNow => {
    let i = now.get(o.key);
    if (!i) now.set(o.key, (i = { ship: o.key, phase: 'home', x: o.x, z: o.z, since: 0, tx: o.x, tz: o.z, foe: null, ready: 0, dropped: false }));
    return i;
  };
  const send = (i: IsleNow, x: number, z: number, foe: string | null): void => {
    Object.assign(i, { phase: 'out', since: ctx.s.played, tx: x, tz: z, foe, dropped: false });
  };
  const oursUnder = (x: number, z: number): boolean =>
    shipsSeen(ctx).some((o) => {
      const [long, beam] = drawnHullOf(o.craft.kind as Parameters<typeof drawnHullOf>[0]);
      return touches({ x: o.x, z: o.z, r: 1, heading: o.heading, long, beam }, x, z, ISLE.burst);
    });
  const mark = (o: SeenShip): Foe | null => {
    const fits = (f: Foe | null): f is Foe => {
      if (!f || !enemy(f) || f.taken >= f.hits) return false;
      const d = Math.hypot(f.x - o.x, f.z - o.z);
      return d >= ISLE.near && d <= ISLE.reach && !oursUnder(f.x, f.z);
    };
    const p = picked(), pf = p ? (foeById(ctx, p) ?? null) : null;
    if (fits(pf)) return pf;
    let best: Foe | null = null, d = Infinity;
    for (const f of foesOf(ctx)) {
      const q = Math.hypot(f.x - o.x, f.z - o.z);
      if (q < d && fits(f)) [best, d] = [f, q];
    }
    return best;
  };
  /** Goes toward a point at a pace; true: there. */
  const go = (i: IsleNow, x: number, z: number, step: number): boolean => {
    const dx = x - i.x, dz = z - i.z, d = Math.hypot(dx, dz);
    if (d <= step) return ([i.x, i.z] = [x, z]), true;
    i.x += (dx / d) * step;
    i.z += (dz / d) * step;
    return false;
  };
  const helmShip = (): SeenShip | null => {
    const h = atHelmOf(ctx);
    return h?.craft?.kind === 'isleship' ? (shipsOf(ctx, 'isleship').find((o) => o.helm) ?? null) : null;
  };
  const aim = (p: { x: number; z: number }): IsleAim | null => {
    const o = helmShip();
    if (!o || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
    const i = of(o), d = Math.hypot(p.x - o.x, p.z - o.z) || 1, k = Math.min(1, ISLE.reach / d);
    // (Out on its chain, its way home is yet to come: the wait is shown full till it is in.)
    const wait = i.phase !== 'home' ? ISLE.load : Math.max(0, i.ready - ctx.s.played);
    return { x: o.x + (p.x - o.x) * k, z: o.z + (p.z - o.z) * k, near: d < ISLE.near, wait, loaded: 1 - Math.min(1, wait / ISLE.load) };
  };
  return {
    isle: (ship: string): Readonly<IsleNow> | null => now.get(ship) ?? null,
    bombs: bombs as readonly Bomb[],
    aim,
    /** Her hand sends it. False: none at the helm, too near, or not wound in. */
    send(p: { x: number; z: number }): boolean {
      const a = aim(p), o = helmShip();
      if (!a || !o || a.near || a.wait > 0) return false;
      send(of(o), a.x, a.z, null);
      return true;
    },
    step(dt: number): boolean {
      const t = ctx.s.played, ships = shipsOf(ctx, 'isleship');
      let changed = false;
      for (const k of [...now.keys()]) if (!ships.some((o) => o.key === k)) now.delete(k);
      for (const o of ships) {
        const i = of(o);
        if (i.phase === 'home') {
          [i.x, i.z] = [o.x, o.z];
          if (o.helm || t < i.ready) continue;
          const f = mark(o);
          if (f) send(i, f.x, f.z, f.id);
        } else if (i.phase === 'out') {
          const f = i.foe ? foeById(ctx, i.foe) : null;
          if (f) [i.tx, i.tz] = [f.x, f.z];
          const there = go(i, i.tx, i.tz, ISLE.fly * dt);
          // (Its chain is only so long; the enemy gone, it comes home with its bomb.)
          if ((i.foe && !f) || Math.hypot(i.x - o.x, i.z - o.z) > ISLE.reach + 4) [i.phase, i.since] = ['back', t];
          else if (there) [i.phase, i.since] = ['over', t];
        } else if (i.phase === 'over') {
          const f = i.foe ? foeById(ctx, i.foe) : null;
          if (f && !i.dropped) go(i, f.x, f.z, ISLE.fly * dt);
          if (!i.dropped && t - i.since >= ISLE.hang) {
            i.dropped = true;
            if (!i.foe || !oursUnder(i.x, i.z)) bombs.push({ n: n++, x: i.x, z: i.z, at: t, lands: t + ISLE.fall, foes: null });
          }
          if (t - i.since >= ISLE.hang * 1.6) [i.phase, i.since] = ['back', t];
        } else if (go(i, o.x, o.z, ISLE.back * dt)) {
          [i.phase, i.since, i.ready] = ['home', t, t + ISLE.load];
          changed = true;
        }
      }
      for (const b of bombs) {
        if (b.foes || t < b.lands) continue;
        b.foes = [];
        for (const f of foesOf(ctx)) {
          if (!enemy(f) || !touches(f, b.x, b.z, ISLE.burst)) continue;
          for (let k = 0; k < ISLE.hits && f.taken + k < f.hits; k++) if (!strikeFoe(ctx, f.id)) break;
          b.foes.push(f.id);
        }
        changed = true;
      }
      keepLate(bombs, t, ISLE.kept);
      return changed;
    },
  };
}
