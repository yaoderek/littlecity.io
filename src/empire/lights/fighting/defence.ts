// The town's own defence against a raid (Fighting 04a). Owner: Fighting. Pure: no clock, no chance but
// `rand(seed, …)`, no DOM.
//
// `defend(plan, defences, seed)` answers 03a's plan (./raid-plan.ts) with the stops the town's defence makes,
// and what it did, for the screen to keep to (04b draws it). Life hands in what stands:
//
//   cannons  each Cannon (where it stands). Reach DEFENCE.reach (18) columns, over her own roofs. By itself
//            it fires at the gun's own pace, a ball every DEFENCE.reload seconds, from the moment a longship is
//            in reach, each a hit DEFENCE.hits of the time (the ring OWN_RING round its mark): at a longship
//            while she comes in (three hits sink her: nobody lands from her), then at the raiders ashore, the
//            one nearest his building first, then at a beached longship, then at raiders going home. Its balls
//            never hit a building of hers.
//            A ball (by itself or in her hand) that hits a man ashore breaks his party: he is in the sea (he
//            swims to his ship and is out of it), and every other man of his party drops his torch and runs
//            for the ship (driven back, counted with the parties a troop drives back). A man thrown by her
//            hand in the town (a tap, not a ball) is not this: his partner fires the building alone.
//   troops   each castle's troop (Free build's keep, or a yard walled with a gatehouse or turret: the base
//            game's garrison), where its yard is; squads, each squad at home (ready, not aboard), where its
//            barracks is. One within DEFENCE.forms (20) columns of the beach forms up at the bell and marches
//            at the first keel's touch, DEFENCE.march (1.5) columns a second, for the party it reaches first
//            (each marcher another party). Within DEFENCE.meet columns of one of its men it drives them back:
//            every raider of that longship not yet at his building turns for the ship, and a torch at the eaves
//            is put out if it is there before the building catches (the troop goes on to each of that
//            longship's torches in turn).
//   hand     a Cannon she has taken (from `from` until `to`): it fires when she says, by the ship's gun's ring
//            and reload (DEFENCE.reload, 3.6 s), at a longship or a raider in its reach; a tight shot (ring
//            DEFENCE.tight or less) always hits, a wider one lands anywhere in its ring. While she holds it, it
//            does not fire by itself. A shot she asks for too soon, out of reach or at nobody is not fired.
//   powers   a power used on the raid: everything of theirs in its circle is stopped (raiders in the sea,
//            longships sunk); her buildings in it are `wrecked` (a ruin, as the power makes them today).
//
// Every time answered is in seconds after the bell, on DEFENCE.step. The same plan, defences and seed always
// give the same answer.

import { rand } from '@/core/rand';
import { FOE_HULL } from './foes';
import { defineRules, type ContentRules } from '../shared/content';
import { outcomeOf, replan, shapeOf, stop, type RaidBuilding, type RaidOutcome, type RaidPlan, type RaidStopHow, type RaidWho, type PlannedRaider } from './raid-plan';
import { DEFENCE, RAID } from './tuning';

/** The Cannon's reach (columns), for 04b's drawing. */
export const CANNON_REACH = DEFENCE.reach;
/** The ring a gun nobody's hand is on fires at: a ball falls anywhere in it, so it hits a hull of FOE_HULL DEFENCE.hits of the time. */
export const OWN_RING = FOE_HULL / Math.sqrt(DEFENCE.hits);

export interface At {
  x: number;
  z: number;
}

/** What stands to defend the town (life hands it in). */
export interface Defences {
  /** Each Cannon of hers: where it stands. */
  cannons: readonly At[];
  /** Each castle's troop: where its yard is. */
  troops?: readonly At[];
  /** Each squad at home (ready, not aboard): where its barracks is. */
  squads?: readonly At[];
  /** A Cannon she has taken: which, from when until when (null: still), and the shots she asked for. */
  hand?: DefenceHand | null;
  /** Powers used on the raid: when, where and how wide (columns). */
  powers?: readonly { at: number; x: number; z: number; r: number }[];
  /** Where the longships come from (the `raid` event's `from`); left out, from the sea side of the beach. */
  from?: At | null;
  /** Her pieces a defence may stand on (Fighting 07a), each by its kind's name: see `DefenceKind.rides`. */
  pieces?: readonly DefencePiece[];
  /** The defences known (the defences' slot): which pieces each stands on and what it does. Left out: none. */
  kinds?: readonly DefenceKind[];
}

// ── The defences' slot (Fighting 07a) ─────────────────────────────────────────────────────────────────────────
// A defence is one folder, src/life/lights/fighting/defences/<name>/, whose `<name>.rules.ts` default-exports
// `defineDefence({...})`: the pieces it stands on, its reach from the beach, and what it does: it stands with the
// guns or the marchers `defend` has always known (`joins`), or it changes the plan at the bell (`bell`). `defend`
// gathers them from `pieces` and `kinds` and names none. With none, it is as it was.

/** One piece of hers a defence may stand on: its kind (as life names it: 'cannon', 'castle', 'barracks', 'tower', 'fountain', …) and where. */
export interface DefencePiece {
  kind: string;
  x: number;
  z: number;
}

/** What a defence does to the plan at the bell. Two of a kind do not add up: the most of each counts. */
export interface DefenceBell {
  /** The bell rings this many seconds sooner. */
  sooner?: number;
  /** The first this many balls of every Cannon in reach of the beach (DEFENCE.reach) hit. */
  sure?: number;
  /** Columns round the piece that `torch` and `putOut` reach. */
  around?: number;
  /** A building within `around` takes this many seconds to catch (the torch at the eaves; RAID.torch without). */
  torch?: number;
  /** The first building within `around` to catch is put out before it is a ruin. */
  putOut?: boolean;
  /** Every this many seconds from the bell, the nearest raider ashore within `around` of the piece is thrown in the sea (his party not broken). Each piece throws for itself. */
  throws?: number;
}

/** One defence (a defences/<name>/ folder's numbers). */
export interface DefenceKind {
  /** Its folder's name. */
  name: string;
  /** The kinds of her pieces it stands on. */
  rides: readonly string[];
  /** Columns from the beach within which a piece of it acts (Infinity: anywhere; a gun or a marcher keeps its own reach as well). */
  reach: number;
  /** It stands with the Cannons, the castles' troops or the squads at home. */
  joins?: 'cannons' | 'troops' | 'squads';
  /** What it does to the plan at the bell. */
  bell?: DefenceBell;
}

export type DefenceRules = ContentRules<object, { readonly kind: DefenceKind }> & { readonly kind: DefenceKind; readonly $defence: true };

export function defineDefence(kind: DefenceKind): DefenceRules {
  const rules = defineRules<object, { readonly kind: DefenceKind }>({ name: kind.name, read: () => ({}), install: () => ({ api: { kind } }) });
  return Object.freeze({ ...rules, kind, $defence: true as const });
}

export function isDefenceRules(x: unknown): x is DefenceRules {
  return typeof x === 'object' && x !== null && (x as { $defence?: unknown }).$defence === true;
}

/** Her pieces as the defences known stand on them: the guns and marchers added, and each bell with where it stands. */
function gather(d: Defences | null | undefined, beach: At): { cannons: At[]; troops: At[]; squads: At[]; bells: { at: At; bell: DefenceBell }[] } {
  const out = { cannons: [] as At[], troops: [] as At[], squads: [] as At[], bells: [] as { at: At; bell: DefenceBell }[] };
  const kinds: readonly DefenceKind[] = Array.isArray(d?.kinds) ? (d.kinds as readonly DefenceKind[]).filter((k) => k && Array.isArray(k.rides)) : [];
  const pieces: readonly DefencePiece[] = Array.isArray(d?.pieces) ? (d.pieces as readonly DefencePiece[]) : [];
  for (const piece of pieces) {
    const p = at(piece);
    if (!p || typeof piece.kind !== 'string') continue;
    for (const k of kinds) {
      if (!k.rides.includes(piece.kind) || !(dist(p, beach) <= (typeof k.reach === 'number' ? k.reach : -1))) continue;
      if (k.joins === 'cannons' || k.joins === 'troops' || k.joins === 'squads') out[k.joins].push(p);
      if (k.bell) out.bells.push({ at: p, bell: k.bell });
    }
  }
  return out;
}

const most = (bells: readonly { bell: DefenceBell }[], f: (b: DefenceBell) => unknown): number =>
  bells.reduce((m, { bell }) => {
    const v = f(bell);
    return typeof v === 'number' && Number.isFinite(v) && v > m ? v : m;
  }, 0);

/** The plan as the bells change it: sooner, and each building in a bucket chain's reach slower to catch and in its chain. */
function atBell(plan: RaidPlan, bells: readonly { at: At; bell: DefenceBell }[]): RaidPlan {
  if (bells.length === 0) return plan;
  const sooner = most(bells, (b) => b.sooner);
  let changed = sooner > 0;
  const buildings = (plan.input.buildings ?? []).map((b): RaidBuilding => {
    if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.z)) return b;
    const near = bells.map((x, i) => ({ ...x, i, d: dist(x.at, b) })).filter((x) => x.d <= finite(x.bell.around, -1));
    if (near.length === 0) return b;
    const torch = most(near, (x) => x.torch);
    const chain = near.filter((x) => x.bell.putOut === true).sort((p, q) => p.d - q.d)[0];
    if (torch <= 0 && !chain) return b;
    changed = true;
    return { ...b, ...(torch > 0 ? { torch: Math.max(torch, b.torch ?? 0) } : {}), ...(chain ? { chain: `chain${chain.i}` } : {}) };
  });
  return changed ? replan(plan, { ...plan.input, ...(sooner > 0 ? { sooner } : {}), buildings }) : plan;
}

/** Her hand on a Cannon (seconds after the bell). */
export interface DefenceHand {
  cannon: number;
  from: number;
  to?: number | null;
  /** Each click: when, at whom, and the ring's radius then (the gun's `ring`). */
  shots: readonly { at: number; who: RaidWho; ring: number }[];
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

/** A troop or squad out against the raid: whence, when it set out, whom it met, when and where. */
export interface DefenceMarch {
  by: 'troop' | 'squad';
  /** Its place in `troops` or `squads`. */
  i: number;
  from: At;
  /** When it marched (the first keel's touch), or null: too far from the beach, it stayed at home. */
  sets: number | null;
  /** The party it went for, and that party's longship (null: none). */
  party: number | null;
  ship: number | null;
  /** When and where it met them and drove them back (null: it never did). */
  meets: number | null;
  at: At | null;
}

/** The plan with every stop the defence made, what it did, and what the raid came to. */
export interface Defence {
  plan: RaidPlan;
  shots: readonly DefenceShot[];
  marches: readonly DefenceMarch[];
  /** Raiders thrown in the sea by a bell's `throws` (seconds after the bell); none when no defence throws. */
  thrown?: readonly { at: number; raider: number; by: At }[];
  /** Her buildings in a power's circle (structure ids): ruins, as today. */
  wrecked: readonly string[];
  /** When the Cannon in her hand is loaded again (null: none in her hand). */
  hand: { ready: number } | null;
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

/**
 * What Cannon `cannon` would fire at by itself at `t` in this plan (null: nothing in its reach): the most pressing
 * mark. For her hand (the screen may offer it) and for the tests' hand that fires every reload.
 */
export function markFor(plan: RaidPlan, defences: Defences, cannon: number, t: number): RaidWho | null {
  const c = listOf(defences?.cannons)[cannon];
  return c && Number.isFinite(t) ? (marksFor(new Where(plan, at(defences?.from)), c, t)[0]?.who ?? null) : null;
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
export function defend(given: RaidPlan, defences: Defences, seed: number): Defence {
  const beach = { x: finite(given.input.beach?.x), z: finite(given.input.beach?.z) };
  const kept = gather(defences, beach);
  const plan = atBell(given, kept.bells);
  const cannons = [...listOf(defences?.cannons), ...kept.cannons];
  // A watch: the first balls of every Cannon in reach of the beach hit.
  const sureOf = cannons.map((c) => (dist(c, beach) <= DEFENCE.reach ? Math.floor(most(kept.bells, (b) => b.sure)) : 0));
  const from = at(defences?.from);
  const id = finite(plan.input.id);
  let w = new Where(plan, from);
  const shots: DefenceShot[] = [];
  const air: Ball[] = [];
  const hits = new Map<number, number>();
  const ready = cannons.map(() => 0);
  const fired = cannons.map(() => 0);
  const hand = handOf(defences?.hand, cannons.length);
  let handReady = hand ? hand.from : 0;
  let handFired = 0;
  const handShots = hand ? [...hand.shots].sort((a, b) => a.at - b.at) : [];
  const powers = (Array.isArray(defences?.powers) ? defences.powers : []).filter((p) => p && [p.at, p.x, p.z, p.r].every(Number.isFinite)).map((p) => ({ ...p, at: onStep(p.at) }));
  const wrecked: string[] = [];
  const held = (k: number, t: number) => !!hand && hand.cannon === k && t + 1e-9 >= hand.from && (hand.to === null || t + 1e-9 < hand.to);
  const placeOf = (who: RaidWho, t: number): At | null => {
    if ('ship' in who) return w.ship(who.ship, t)?.at ?? null;
    const r = w.plan.raiders.find((x) => x.raider === who.raider);
    return r ? (w.raider(r, t)?.at ?? null) : null;
  };
  const marchers: Marcher[] = [
    ...[...listOf(defences?.troops), ...kept.troops].map((p, i) => ({ by: 'troop' as const, i, p })),
    ...[...listOf(defences?.squads), ...kept.squads].map((p, i) => ({ by: 'squad' as const, i, p })),
  ].map(({ by, i, p }) => ({
    m: { by, i, from: p, sets: null, party: null, ship: null, meets: null, at: null },
    pos: { ...p },
    home: dist(p, { x: finite(plan.input.beach?.x), z: finite(plan.input.beach?.z) }) > DEFENCE.forms,
    torches: [],
    done: false,
  }));

  const apply = (who: RaidWho, t: number, how: RaidStopHow) => {
    const next = stop(w.plan, who, t, how);
    if (next !== w.plan) w = new Where(next, from);
  };
  const throwers = kept.bells.filter((b) => finite(b.bell.throws) > 0 && finite(b.bell.around) > 0);
  const thrown: { at: number; raider: number; by: At }[] = [];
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
        if (n >= (w.plan.hull ?? DEFENCE.sinks)) apply(ball.shot.who, t, 'sunk');
      } else {
        // A hit breaks the party: he is in the sea, the rest of his party drop their torches and run.
        const who = ball.shot.who;
        const r = w.plan.raiders.find((x) => x.raider === who.raider);
        apply(who, t, 'sea');
        for (const m of w.plan.parties[r?.party ?? -1]?.men ?? []) {
          const o = w.plan.raiders.find((x) => x.raider === m);
          // Ashore or still to land (one landing a moment later runs straight back); not one already gone.
          if (m !== who.raider && o && o.lands !== null && t < (o.aboard ?? o.done)) apply({ raider: m }, t, 'back');
        }
      }
    }
    if (t > Math.max(plan.end, w.plan.end) + DEFENCE.flight + 1e-9 && air.length === 0) break;
    // Powers: everything of theirs in the circle stopped; hers in it wrecked.
    for (const pw of powers) {
      if (Math.abs(pw.at - t) > 1e-6) continue;
      const c = { x: pw.x, z: pw.z };
      for (const sh of w.plan.ships) {
        const p = w.ship(sh.ship, t);
        if (p && dist(p.at, c) <= pw.r) apply({ ship: sh.ship }, t, 'sunk');
      }
      for (const r of w.plan.raiders) {
        const p = w.raider(r, t);
        if (p && dist(p.at, c) <= pw.r) apply({ raider: r.raider }, t, 'sea');
      }
      for (const b of plan.input.buildings ?? []) if (b && dist(b, c) <= pw.r && !wrecked.includes(b.id)) wrecked.push(b.id);
    }
    // Throwers (archers at home): the nearest raider ashore within reach, into the sea, on each of their beats.
    for (const th of throwers) {
      const every = finite(th.bell.throws);
      if (t < every - 1e-9 || Math.abs(t / every - Math.round(t / every)) > 1e-6) continue;
      let best: { raider: number; d: number } | null = null;
      for (const r of w.plan.raiders) {
        const p = w.raider(r, t);
        const d = p ? dist(p.at, th.at) : Infinity;
        if (p && d <= finite(th.bell.around) && (!best || d < best.d)) best = { raider: r.raider, d };
      }
      if (!best) continue;
      apply({ raider: best.raider }, t, 'sea');
      thrown.push({ at: t, raider: best.raider, by: th.at });
    }
    // Her hand: each click on this step, if the gun is loaded and the foe in its reach.
    while (hand && handShots.length > 0 && onStep(handShots[0]!.at) <= t + 1e-9) {
      const ask = handShots.shift()!;
      const c = cannons[hand.cannon]!;
      const to = placeOf(ask.who, t);
      if (!held(hand.cannon, t) || t + 1e-6 < handReady || !to || dist(c, to) > DEFENCE.reach) continue;
      const ring = Math.max(0, finite(ask.ring, OWN_RING));
      const f = fall(seed, id, -1 - hand.cannon, handFired++, to, ring);
      const shot: DefenceShot = { cannon: hand.cannon, by: 'hand', at: t, lands: onStep(t + DEFENCE.flight), who: ask.who, x: f.x, z: f.z, hit: ring <= DEFENCE.tight + 1e-9 || f.d <= FOE_HULL };
      shots.push(shot);
      air.push({ shot, aim: to });
      handReady = onStep(t + DEFENCE.reload);
    }
    // The troops and squads: out at the first keel's touch, for the party each reaches first.
    for (const g of marchers) march(g, t);
    // Each Cannon by itself, loaded, at the most pressing thing in its reach.
    cannons.forEach((c, k) => {
      if (t + 1e-9 < ready[k]! || held(k, t)) return;
      const mark = marksFor(w, c, t).find((m) => !air.some((b) => sameWho(b.shot.who, m.who) && 'raider' in m.who));
      if (!mark) return;
      const n = fired[k]!++;
      const f = fall(seed, id, k, n, mark.at, OWN_RING);
      const shot: DefenceShot = { cannon: k, by: 'self', at: t, lands: onStep(t + DEFENCE.flight), who: mark.who, x: f.x, z: f.z, hit: n < sureOf[k]! || f.d <= FOE_HULL };
      shots.push(shot);
      air.push({ shot, aim: mark.at });
      ready[k] = onStep(t + DEFENCE.reload);
    });
  }
  return { plan: w.plan, shots, marches: marchers.map((g) => g.m), wrecked, hand: hand ? { ready: handReady } : null, outcome: outcomeOf(w.plan), ...(throwers.length > 0 ? { thrown } : {}) };

  /**
   * A party still to be feared at `t`: some man of it ashore or yet to land, its building not yet caught, its gold
   * not yet taken (or, when it can be taken back, not yet carried aboard).
   */
  function live(p: number, t: number): boolean {
    const party = w.plan.parties[p];
    if (!party || !party.aim) return false;
    const deed = party.catches ?? party.takes;
    const carrying = party.takes !== null && party.takes <= t && (party.returned ?? null) === null && shapeOf(w.plan.input).takenBack;
    if (!carrying && (deed === null || deed <= t)) return false;
    return party.men.some((m) => {
      const r = w.plan.raiders.find((x) => x.raider === m);
      return !!r && r.lands !== null && t < (r.aboard ?? r.done);
    });
  }

  /** Where marcher `g` is heading at `t` for its party: its nearest man ashore, else the beach. */
  function goal(g: Marcher, t: number): At {
    const party = w.plan.parties[g.m.party!]!;
    let best: At | null = null;
    for (const m of party.men) {
      const r = w.plan.raiders.find((x) => x.raider === m);
      const p = r ? w.raider(r, t) : null;
      if (p && (!best || dist(g.pos, p.at) < dist(g.pos, best))) best = p.at;
    }
    return best ?? w.beach;
  }

  function march(g: Marcher, t: number): void {
    if (g.home || g.done || t + 1e-9 < plan.lands) return;
    if (g.m.sets === null) g.m.sets = t;
    if (g.torches.length > 0) {
      // On to that longship's torches at the eaves, one by one.
      const p = g.torches[0]!;
      const party = w.plan.parties[p]!;
      const aim = party.aim && !('gold' in party.aim) ? { x: party.aim.building.x, z: party.aim.building.z } : null;
      if (!aim || !live(p, t)) {
        g.torches.shift();
        if (g.torches.length === 0) g.done = true;
        return;
      }
      if (dist(g.pos, aim) <= DEFENCE.meet) {
        for (const m of party.men) apply({ raider: m }, t, 'back');
        g.torches.shift();
        if (g.torches.length === 0) g.done = true;
        return;
      }
      step(g, aim);
      return;
    }
    if (g.m.party === null || !live(g.m.party, t)) {
      if (g.m.meets !== null) {
        g.done = true;
        return;
      }
      // The party it reaches first: the nearest building (or gold) of a party nobody else is out for.
      const claimed = new Set(marchers.filter((o) => o !== g && o.m.party !== null).map((o) => o.m.party!));
      let best: { p: number; d: number } | null = null;
      for (const party of w.plan.parties) {
        if (claimed.has(party.party) || !live(party.party, t) || !party.aim) continue;
        const to = 'gold' in party.aim ? party.aim.gold : party.aim.building;
        const d = dist(g.pos, to);
        if (!best || d < best.d) best = { p: party.party, d };
      }
      g.m.party = best ? best.p : null;
      g.m.ship = best ? w.plan.parties[best.p]!.ship : null;
      if (!best) return;
    }
    const to = goal(g, t);
    if (dist(g.pos, to) > DEFENCE.meet) {
      step(g, to);
      return;
    }
    // Met: every raider of that longship not yet at his building turns for the ship; this party's torch is out.
    g.m.meets = t;
    g.m.at = { ...g.pos };
    const party = w.plan.parties[g.m.party!]!;
    for (const r of w.plan.raiders) {
      if (r.ship !== party.ship) continue;
      if (r.party === party.party || r.reach === null || r.reach > t) apply({ raider: r.raider }, t, 'back');
    }
    // Torches of that longship's other parties already at the eaves: the troop goes on to them.
    g.torches = w.plan.parties.filter((p) => p.ship === party.ship && p.party !== party.party && live(p.party, t)).map((p) => p.party);
    if (g.torches.length === 0) g.done = true;
  }
}

/** A troop or squad on the march (`m` is what the answer shows). */
interface Marcher {
  m: DefenceMarch;
  pos: At;
  /** Too far from the beach: it stays at home. */
  home: boolean;
  /** Its longship's other parties at the eaves, still to be put out. */
  torches: number[];
  done: boolean;
}

/** One step of marching towards `to`. */
function step(g: Marcher, to: At): void {
  const d = dist(g.pos, to);
  const go = Math.min(d, DEFENCE.march * DEFENCE.step);
  if (d > 1e-9) {
    g.pos.x += ((to.x - g.pos.x) / d) * go;
    g.pos.z += ((to.z - g.pos.z) / d) * go;
  }
}

/** Her hand, read so that a broken one is none: a Cannon that stands, finite times. */
function handOf(h: DefenceHand | null | undefined, cannons: number): (DefenceHand & { to: number | null }) | null {
  if (!h || typeof h !== 'object' || !Number.isInteger(h.cannon) || h.cannon < 0 || h.cannon >= cannons || !Number.isFinite(h.from)) return null;
  const shots = (Array.isArray(h.shots) ? h.shots : []).filter((x) => x && Number.isFinite(x.at) && x.who && typeof x.who === 'object' && ('ship' in x.who || 'raider' in x.who));
  return { cannon: h.cannon, from: h.from, to: typeof h.to === 'number' && Number.isFinite(h.to) ? h.to : null, shots };
}

function sameWho(a: RaidWho, b: RaidWho): boolean {
  return 'ship' in a ? 'ship' in b && a.ship === b.ship : 'raider' in b && a.raider === b.raider;
}
