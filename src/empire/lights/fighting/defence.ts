// The town's own defence against a raid (Fighting 04a). Owner: Fighting. Pure: no clock, no chance but
// `rand(seed, …)`, no DOM.
//
// `defend(plan, defences, seed)` answers 03a's plan (./raid-plan.ts) with the stops the town's defence makes,
// and what it did, for the screen to keep to (04b draws it). Life hands in what stands:
//
//   cannons  each Cannon (where it stands). Reach DEFENCE.reach (18) columns, over her own roofs. By itself
//            it fires a ball every DEFENCE.every seconds from the moment a longship is in reach, each a hit
//            one time in two (the gun's `own` ring: FOE_HULL × √2): at a longship while she comes in (three
//            hits sink her: nobody lands from her), then at the raiders ashore, the one nearest his building
//            first (a hit throws him in the sea: he swims to his ship and is out of it), then at a beached
//            longship, then at raiders going home. Its balls never hit a building of hers.
//
// Every time answered is in seconds after the bell, on DEFENCE.step. The same plan, defences and seed always
// give the same answer.

import { rand } from '@/core/rand';
import { FOE_HULL } from './foes';
import { outcomeOf, stop, type RaidOutcome, type RaidPlan, type RaidStopHow, type RaidWho, type PlannedRaider } from './raid-plan';
import { DEFENCE, RAID } from './tuning';

/** The Cannon's reach (columns), for 04b's drawing. */
export const CANNON_REACH = DEFENCE.reach;
/** The ring a gun nobody's hand is on fires at: one ball in two hits a hull of FOE_HULL (the gun's `own`). */
export const OWN_RING = FOE_HULL * Math.SQRT2;

export interface At {
  x: number;
  z: number;
}

/** What stands to defend the town (life hands it in). */
export interface Defences {
  /** Each Cannon of hers: where it stands. */
  cannons: readonly At[];
  /** Where the longships come from (the `raid` event's `from`); left out, from the sea side of the beach. */
  from?: At | null;
}

/** A ball fired: by which Cannon, by itself or by her hand, when, at whom, where it fell, and whether it hit. */
export interface DefenceShot {
  cannon: number;
  by: 'self' | 'hand';
  /** Fired, and landing (seconds after the bell). */
  at: number;
  lands: number;
  who: RaidWho;
  /** Where it fell (columns). */
  x: number;
  z: number;
  hit: boolean;
}

/** The plan with every stop the defence made, what it did, and what the raid came to. */
export interface Defence {
  plan: RaidPlan;
  shots: readonly DefenceShot[];
  outcome: RaidOutcome;
}

const dist = (a: At, b: At): number => Math.hypot(a.x - b.x, a.z - b.z);
const finite = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const at = (p: unknown): At | null => {
  const q = p as Partial<At> | null | undefined;
  return q && Number.isFinite(q.x) && Number.isFinite(q.z) ? { x: q.x!, z: q.z! } : null;
};
const listOf = (v: unknown): At[] => (Array.isArray(v) ? v.map(at).filter((p): p is At => p !== null) : []);
/** Times are kept on the step, so that adding the steps never drifts (0.1 × 30 is not 3). */
const onStep = (t: number): number => Math.round(t / DEFENCE.step) * DEFENCE.step;

/** Where everybody in a plan is at a time: the longships and the raiders ashore. */
class Where {
  readonly beach: At;
  /** The way out to sea from the beach (a unit vector): longships come in along it and leave by it. */
  private readonly out: At;
  constructor(readonly plan: RaidPlan, from: At | null) {
    const b = plan.input.beach;
    this.beach = { x: finite(b?.x), z: finite(b?.z) };
    let dx = 0, dz = 0;
    if (from && dist(from, this.beach) > 1e-6) {
      dx = from.x - this.beach.x;
      dz = from.z - this.beach.z;
    } else {
      // Away from her buildings near the beach: the sea side.
      const near = (plan.input.buildings ?? []).filter((q) => q && Number.isFinite(q.x) && Number.isFinite(q.z));
      if (near.length > 0) {
        dx = this.beach.x - near.reduce((s, q) => s + q.x, 0) / near.length;
        dz = this.beach.z - near.reduce((s, q) => s + q.z, 0) / near.length;
      }
      if (Math.hypot(dx, dz) < 1e-6) {
        dx = 1;
        dz = 0;
      }
    }
    const l = Math.hypot(dx, dz);
    this.out = { x: dx / l, z: dz / l };
  }

  /** Longship `k` afloat at `t` (coming in, beached, or leaving), or null: sunk, or not yet / no longer anywhere. */
  ship(k: number, t: number): { at: At; phase: 'in' | 'beached' | 'off' } | null {
    const s = this.plan.ships.find((x) => x.ship === k);
    if (!s || (s.sunk !== null && t >= s.sunk)) return null;
    const off = (d: number): At => ({ x: this.beach.x + this.out.x * d, z: this.beach.z + this.out.z * d });
    if (t < s.touches) return { at: off((s.touches - t) * DEFENCE.shipIn), phase: 'in' };
    if (s.pushesOff === null || t < s.pushesOff) return { at: off(0), phase: 'beached' };
    return { at: off((t - s.pushesOff) * DEFENCE.shipIn), phase: 'off' };
  }

  /** Where raider `r`'s party is going (its building or the gold), or null. */
  aimOf(r: PlannedRaider): At | null {
    const aim = this.plan.parties[r.party]?.aim;
    return aim ? ('gold' in aim ? aim.gold : { x: aim.building.x, z: aim.building.z }) : null;
  }

  /** Seconds of walking from the beach to his aim. */
  walkOf(r: PlannedRaider): number {
    const to = this.aimOf(r);
    return to ? (dist(this.beach, to) * RAID.detour) / RAID.walk : 0;
  }

  /** Raider `r` ashore at `t`: where, and seconds of walk left to his aim (Infinity once he has turned for home). */
  raider(r: PlannedRaider, t: number): { at: At; left: number } | null {
    if (r.lands === null || t < r.lands) return null;
    const end = r.aboard ?? r.done;
    if (t >= end) return null;
    const to = this.aimOf(r);
    if (!to) return null;
    const w = this.walkOf(r);
    const turns = r.turns ?? Infinity;
    // Seconds out from the beach: out until he turns (never past his aim), then back the same way.
    const outAtTurn = Math.min(Math.max(0, turns - r.lands), w);
    const o = t <= turns ? Math.min(t - r.lands, w) : Math.max(0, outAtTurn - (t - turns));
    const f = w > 0 ? o / w : 0;
    return { at: { x: this.beach.x + (to.x - this.beach.x) * f, z: this.beach.z + (to.z - this.beach.z) * f }, left: t <= turns ? w - o : Infinity };
  }
}

/** One thing a gun may fire at now, and how much it matters (lower first). */
interface Mark {
  who: RaidWho;
  at: At;
  rank: number;
  near: number;
}

/** What a Cannon at `c` may fire at, at `t`, most pressing first. */
function marksFor(w: Where, c: At, t: number): Mark[] {
  const out: Mark[] = [];
  for (const s of w.plan.ships) {
    const p = w.ship(s.ship, t);
    if (!p || p.phase === 'off' || dist(c, p.at) > DEFENCE.reach) continue;
    out.push({ who: { ship: s.ship }, at: p.at, rank: p.phase === 'in' ? 0 : 2, near: dist(c, p.at) });
  }
  for (const r of w.plan.raiders) {
    const p = w.raider(r, t);
    if (!p || dist(c, p.at) > DEFENCE.reach) continue;
    // A torch-bearer before one going for the gold: the Cannon guards her roofs first.
    const torch = !('gold' in (w.plan.parties[r.party]?.aim ?? {}));
    out.push({ who: { raider: r.raider }, at: p.at, rank: p.left === Infinity ? 3 : torch ? 1 : 1.5, near: p.left });
  }
  return out.sort((a, b) => a.rank - b.rank || a.near - b.near);
}

/** A ball in the air. */
interface Ball {
  shot: DefenceShot;
  aim: At;
}

/** Where ball `n` of a Cannon falls round `aim` in a ring of radius `ring`: any point as likely (the gun's `landing`). */
function fall(seed: number, id: number, cannon: number, n: number, aim: At, ring: number): { x: number; z: number; d: number } {
  const a = rand(seed, 'defence', id, cannon, n, 'a') * Math.PI * 2;
  const d = Math.sqrt(rand(seed, 'defence', id, cannon, n, 'r')) * ring;
  return { x: aim.x + Math.cos(a) * d, z: aim.z + Math.sin(a) * d, d };
}

/** 03a's plan answered by the town's own defence: its stops made, what it did, what the raid came to. */
export function defend(plan: RaidPlan, defences: Defences, seed: number): Defence {
  const cannons = listOf(defences?.cannons);
  const from = at(defences?.from);
  const id = finite(plan.input.id);
  let w = new Where(plan, from);
  const shots: DefenceShot[] = [];
  const air: Ball[] = [];
  const hits = new Map<number, number>();
  const ready = cannons.map(() => 0);
  const fired = cannons.map(() => 0);

  const apply = (who: RaidWho, t: number, how: RaidStopHow) => {
    const next = stop(w.plan, who, t, how);
    if (next !== w.plan) w = new Where(next, from);
  };
  const isOut = (who: RaidWho, t: number): boolean => {
    if ('ship' in who) return w.ship(who.ship, t) === null;
    const r = w.plan.raiders.find((x) => x.raider === who.raider);
    return !r || w.raider(r, t) === null;
  };

  // Never past 400 s: a raid is over within 125 s of its bell.
  for (let i = 0; i < 4000; i++) {
    const t = onStep(i * DEFENCE.step);
    // Balls coming down now.
    for (let b = air.length - 1; b >= 0; b--) {
      const ball = air[b]!;
      if (ball.shot.lands > t + 1e-9) continue;
      air.splice(b, 1);
      if (!ball.shot.hit || isOut(ball.shot.who, t)) continue;
      if ('ship' in ball.shot.who) {
        const n = (hits.get(ball.shot.who.ship) ?? 0) + 1;
        hits.set(ball.shot.who.ship, n);
        if (n >= DEFENCE.sinks) apply(ball.shot.who, t, 'sunk');
      } else apply(ball.shot.who, t, 'sea');
    }
    if (t > Math.max(plan.end, w.plan.end) + DEFENCE.flight + 1e-9 && air.length === 0) break;
    // Each Cannon by itself, loaded, at the most pressing thing in its reach.
    cannons.forEach((c, k) => {
      if (t + 1e-9 < ready[k]!) return;
      const mark = marksFor(w, c, t).find((m) => !air.some((b) => sameWho(b.shot.who, m.who) && 'raider' in m.who));
      if (!mark) return;
      const f = fall(seed, id, k, fired[k]!++, mark.at, OWN_RING);
      const shot: DefenceShot = { cannon: k, by: 'self', at: t, lands: onStep(t + DEFENCE.flight), who: mark.who, x: f.x, z: f.z, hit: f.d <= FOE_HULL };
      shots.push(shot);
      air.push({ shot, aim: mark.at });
      ready[k] = onStep(t + DEFENCE.every);
    });
  }
  return { plan: w.plan, shots, outcome: outcomeOf(w.plan) };
}

function sameWho(a: RaidWho, b: RaidWho): boolean {
  return 'ship' in a ? 'ship' in b && a.ship === b.ship : 'raider' in b && a.raider === b.raider;
}
