// The ground fight (Fighting, order 09a): her squads ashore, and a fort's men. Pure. Drawn and clicked by 09b.
//
// Ashore: a squad set down by a landing (06a's `landed`) or sent over a bridge (`cross`) stands where it was put with
// all its kind's men. (Order 11) Nothing is picked: a squad ashore with nothing to do storms the nearest garrison not
// beaten within GROUND.seek columns by itself (to its way in, over ground and bridges only, by the settlers'
// way-finding handed in with `way(fn)`, else the rules' own over land and bridge squares; GROUND.pace columns a
// second), and looks again every GROUND.look seconds while it finds none it can reach. With none it holds where it
// is and fights what comes within GROUND.meet columns. (`pick`, `marchTo` and `storm` stay for the tests and the
// old fight; no Empire screen calls them.)
//
// A garrison (./garrisons.ts, `ctx.claimGarrison`) stands at its way in: its gate, or its place with no gate. A wall
// stops a squad: at a shut gate the squads storming it break it, one squad in GROUND.gate seconds, two or more in
// half that; a squad with `ladders` goes over a timber wall (never iron) and opens the gate from inside; a Bomb or
// the Big One (GROUND.breakers, asked by name through the powers' rules for the width of their fall) breaks a timber
// gate at once (`blast`). Guns and powers do nothing to iron.
//
// Met (a squad within GROUND.meet columns of an open way in, an archer within its reach), they fight: every
// GROUND.every seconds each man of hers standing fells one of theirs GROUND.fells of the time, then each of theirs
// still standing fells one of hers as often (she comes on: her blow falls first); an archer is not felled while
// another squad of hers is met. A squad down to GROUND.fallBack men falls back to where it landed by itself.
// Every roll is `rand(seed, 'ground', garrison, volley, …)`: the same fight always ends the same.
//
// Nobody is gone for good. Her fallen are back at their barracks; a squad home again (fallen back, or come back
// from a fort it beat) is whole and ready GROUND.mend seconds of play later, free (none, if it lost nobody). A
// garrison's fallen stand again GROUND.stands seconds after they fell; once all are down at once it is beaten and
// stays so. A ship's gun in reach of a garrison with no iron between fells one man a hit (`gunHit`).
//
// Its bag (`state.content.ground`): each squad ashore (men, where, where it landed, its order, its way), what is
// picked. The garrisons' own bag is `@garrisons` (./garrisons.ts).

import { rand } from '@/core/rand';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { landed } from '../fleet/fleet.rules';
import { powerNamed } from '../powers/powers';
import { GUN } from '../../sea/acts/gun.rules';
import type { SquadAshore } from './define';
import { freshGarrison, garrisonsOf, garrisonStates, stateOf, type At, type GarrisonClaim, type GarrisonState } from './garrisons';
import { canTrain, homePieces, kindOf, kindsOf, mendingFor, sendHome, squadNamed, trainSquad } from './squads';

export const GROUND = {
  /** Columns a second, marching. */
  pace: 1.5,
  /** Met within this many columns (and a squad with no order fights what comes this near). */
  meet: 2,
  /** Seconds between volleys; the share of the time a man standing fells one of the other side. */
  every: 3,
  fells: 0.4,
  /** Squad-seconds to break a shut gate (one squad 20 s); at most this many squads work at it at once. */
  gate: 20,
  gangs: 2,
  /** A squad down to this many men falls back. */
  fallBack: 2,
  /** Seconds of play before a squad home again is whole and ready; before a garrison's fallen stand again. */
  mend: 300,
  stands: 600,
  /** The powers that break a timber gate at once, by name: their own fall's width says how near it must fall. */
  breakers: ['bomb', 'big-one'] as readonly string[],
  /** Things to draw stay readable this many seconds. */
  kept: 8,
  /** (Order 11) A squad with nothing to do storms the nearest garrison within this many columns; looks again this often (seconds). */
  seek: 48,
  look: 3,
} as const;

export type GroundOrder = { kind: 'march'; x: number; z: number } | { kind: 'storm'; garrison: string };

/** One of her squads ashore. */
export interface Trooper {
  id: number;
  men: number;
  x: number;
  z: number;
  /** Where it landed (its boat, or the bridge's end): it falls back there. */
  from: At;
  order: GroundOrder | null;
  /** Its way to its order's point, the next step first. */
  way: At[];
  /** Falling back. */
  back: boolean;
}

/** What happened, for the drawing and the lines: a gate down, a squad falling back, a fort beaten. */
export interface GroundTold {
  what: 'gate' | 'back' | 'won';
  at: number;
  garrison?: string;
  squad?: number;
}

/** A fight's world: her squads ashore (each with its kind's `ashore`), the garrisons claimed and their states. */
export interface GroundWorld {
  troops: (Trooper & { kind: SquadAshore })[];
  claims: readonly GarrisonClaim[];
  states: Record<string, GarrisonState>;
}

const dist = (a: At, b: At): number => Math.hypot(a.x - b.x, a.z - b.z);
const fin = (...v: unknown[]): boolean => v.every((x) => typeof x === 'number' && Number.isFinite(x));

/** A garrison's way in: its gate, else its place. */
export const wayIn = (g: GarrisonClaim): At => (g.gate ? { x: g.gate.x, z: g.gate.z } : { x: g.x, z: g.z });

/** Its men standing at `t`: all, less those fallen within GROUND.stands seconds; none once beaten. */
export function standing(g: GarrisonClaim, st: GarrisonState, t: number): number {
  if (st.beaten) return 0;
  return Math.max(0, g.men - st.fell.filter((f) => t - f < GROUND.stands).length);
}

/** No wall between, or its way in open. */
export function isOpen(g: GarrisonClaim, st: GarrisonState): boolean {
  return st.open || g.wall === 'none' || g.gate?.open === true;
}

/** How near a squad of this kind fights from. */
const reachOf = (k: SquadAshore): number => k.shoots?.reach ?? GROUND.meet;

/** Moves a trooper along its way (straight to `to` once its way is spent). True: it is there. */
function walk(tr: Trooper, to: At, stop: number, dt: number): boolean {
  let left = GROUND.pace * dt;
  while (left > 1e-9) {
    const next = tr.way[0] ?? to;
    const d = dist(tr, next);
    const final = tr.way.length === 0;
    const want = final ? Math.max(0, d - stop) : d;
    if (want <= 1e-9) {
      if (final) return true;
      tr.way.shift();
      continue;
    }
    const go = Math.min(want, left);
    tr.x += ((next.x - tr.x) / d) * go;
    tr.z += ((next.z - tr.z) / d) * go;
    left -= go;
    if (go >= want - 1e-9 && !final) tr.way.shift();
  }
  return tr.way.length === 0 && dist(tr, to) <= stop + 1e-6;
}

/**
 * One step of the ground fight at `t` (seconds of play), `dt` seconds long: marching, gates, volleys, falling back.
 * Returns what happened; squads that have reached where they landed while falling back (or come back from a fort
 * they beat) are in `home` (the caller sends them home).
 */
export function groundStep(w: GroundWorld, t: number, dt: number, seed: number): { told: GroundTold[]; home: number[] } {
  const told: GroundTold[] = [];
  const home: number[] = [];
  const claimOf = (id: string) => w.claims.find((g) => g.id === id) ?? null;
  const st = (g: GarrisonClaim): GarrisonState => (w.states[g.id] ??= freshGarrison());

  // Marching.
  for (const tr of w.troops) {
    if (tr.back) {
      if (walk(tr, tr.from, 0, dt)) home.push(tr.id);
      continue;
    }
    const o = tr.order;
    if (!o) continue;
    if (o.kind === 'march') {
      if (walk(tr, o, 0, dt)) {
        tr.order = null;
        tr.way = [];
      }
      continue;
    }
    const g = claimOf(o.garrison);
    if (!g) {
      tr.order = null;
      continue;
    }
    if (st(g).beaten) {
      // The fort is hers: back to where it landed, and home.
      tr.back = true;
      tr.order = null;
      tr.way = [];
      continue;
    }
    walk(tr, wayIn(g), isOpen(g, st(g)) ? reachOf(tr.kind) : GROUND.meet, dt);
  }

  for (const g of w.claims) {
    const s = st(g);
    if (s.beaten) continue;
    const door = wayIn(g);
    const at = (tr: Trooper & { kind: SquadAshore }, r: number) => !tr.back && dist(tr, door) <= r + 1e-6;
    // The gate: broken by those storming it, opened from inside by ladders over a timber wall.
    if (!isOpen(g, s)) {
      const atWall = w.troops.filter((tr) => tr.order?.kind === 'storm' && tr.order.garrison === g.id && at(tr, GROUND.meet));
      const ladders = atWall.filter((tr) => tr.kind.ladders);
      const breakers = atWall.length - (g.wall === 'timber' ? ladders.length : 0);
      if (g.gate) s.work += dt * Math.min(GROUND.gangs, breakers);
      const lad = g.wall === 'timber' ? ladders.reduce((m, tr) => Math.min(m, tr.kind.ladders!.over + tr.kind.ladders!.opens), Infinity) : Infinity;
      if (lad < Infinity) s.climb += dt;
      if ((g.gate && s.work >= GROUND.gate - 1e-6) || s.climb >= lad - 1e-6) {
        s.open = true;
        told.push({ what: 'gate', at: t, garrison: g.id });
      }
      if (!isOpen(g, s)) continue;
    }
    // Met: her squads within reach of the open way in.
    const met = w.troops.filter((tr) => at(tr, reachOf(tr.kind)));
    let theirs = standing(g, s, t);
    if (met.length === 0 || theirs === 0) {
      s.next = null;
      continue;
    }
    if (s.next === null) s.next = t + GROUND.every;
    if (t + 1e-9 < s.next) continue;
    s.next = t + GROUND.every;
    const v = s.volleys++;
    // Hers first.
    let felled = 0;
    for (const tr of met) for (let i = 0; i < tr.men; i++) if (rand(seed, 'ground', g.id, v, 'h', tr.id, i) < GROUND.fells) felled++;
    felled = Math.min(felled, theirs);
    for (let i = 0; i < felled; i++) s.fell.push(t);
    theirs -= felled;
    if (theirs === 0) {
      s.beaten = true;
      s.fell = [];
      s.next = null;
      told.push({ what: 'won', at: t, garrison: g.id });
      continue;
    }
    // Then theirs, at her men in reach; an archer not while another squad of hers is met.
    const close = met.filter((tr) => !tr.kind.shoots);
    const open = close.length > 0 ? close : met;
    for (let i = 0; i < theirs; i++) {
      if (rand(seed, 'ground', g.id, v, 't', i) >= GROUND.fells) continue;
      const total = open.reduce((n, tr) => n + tr.men, 0);
      if (total === 0) break;
      let k = Math.floor(rand(seed, 'ground', g.id, v, 'who', i) * total);
      for (const tr of open) {
        if (k < tr.men) {
          tr.men--;
          break;
        }
        k -= tr.men;
      }
    }
    for (const tr of met)
      if (tr.men <= GROUND.fallBack && !tr.back) {
        tr.back = true;
        tr.order = null;
        tr.way = [];
        told.push({ what: 'back', at: t, squad: tr.id, garrison: g.id });
      }
  }
  return { told, home };
}

// ── The rules ─────────────────────────────────────────────────────────────────────────────────────────────────

export interface GroundBag {
  troops: Record<string, Omit<Trooper, 'id'>>;
  picked: number[];
  /** Garrisons laid by a prepared scene (`lay`), claimed again on every load. */
  laid?: Record<string, GarrisonClaim>;
}

/** One of her squads ashore as the drawing sees it. */
export interface TrooperView {
  squad: number;
  kind: string;
  men: number;
  x: number;
  z: number;
  order: GroundOrder | null;
  back: boolean;
  picked: boolean;
}

/** A garrison as the drawing sees it. */
export interface GarrisonView extends GarrisonClaim {
  standing: number;
  open: boolean;
  beaten: boolean;
  /** Share (0..1) of its gate broken. */
  broken: number;
}

/** Finds a way over ground and bridges from one point to another, the next step first (null: none). */
export type WayFinder = (from: At, to: At) => At[] | null;

export interface Ground {
  /** Her squads ashore, picked or not, as squads are: by id. */
  readonly picked: readonly number[];
  pickable(squad: number): boolean;
  pick(squad: number): boolean;
  add(squad: number): boolean;
  all(): number;
  drop(): void;
  /** The picked march there, over ground and bridges: how many were ordered (0: no way, or none picked). */
  marchTo(x: number, z: number): number;
  /** The picked storm this garrison: how many were ordered. */
  storm(garrison: string): number;
  order(squad: number): GroundOrder | null;
  troops(): TrooperView[];
  garrisons(): GarrisonView[];
  readonly told: readonly GroundTold[];
  /** A ready squad at home sent over a bridge: ashore at (x, z), the bridge's end it will fall back to. */
  cross(squad: number, x: number, z: number): boolean;
  /** A power fell at (x, z): a Bomb or the Big One within its fall's width breaks a timber gate at once. True: one broke. */
  blast(power: string, x: number, z: number): boolean;
  /** A ship's gun at (x, z) hit a garrison: one man falls if it is in reach and no iron is between. */
  gunHit(garrison: string, x: number, z: number): boolean;
  /** Hands in the settlers' way-finding (the shell's). */
  way(fn: WayFinder | null): void;
  /** A prepared scene's garrison: claimed now and again on every load (a lighthouse claims its own in its install). */
  lay(id: string, where: At, men: number, wall: 'none' | 'timber' | 'iron', gate: { x: number; z: number; open?: boolean } | null): void;
  /** Every kind a barracks may train, the first first. */
  kinds(): { name: string; price: number; people: number; seconds: number }[];
  /** May barracks `key` train a squad of this kind now? */
  canTrain(key: string, kind: string): boolean;
  /** Trains a squad of this kind at barracks `key`. */
  train(key: string, kind: string): boolean;
  /** A squad's kind's name. */
  kindOf(squad: number): string;
  /** Seconds of play before a squad sent home is ready again (null: it is not mending). */
  mending(squad: number): number | null;
  /** Her squads at home for the defences' slot (`defencesOf(pieces)`), where `at` says each barracks stands. */
  homePieces(at: (barracks: string) => At | null): { kind: string; x: number; z: number }[];
}

function readOrder(x: unknown): GroundOrder | null {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  if (o.kind === 'march' && fin(o.x, o.z)) return { kind: 'march', x: o.x as number, z: o.z as number };
  if (o.kind === 'storm' && typeof o.garrison === 'string') return { kind: 'storm', garrison: o.garrison };
  return null;
}

const readAt = (x: unknown): At | null => {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  return fin(o.x, o.z) ? { x: o.x as number, z: o.z as number } : null;
};

/** The rules' own way over land and bridge squares (columns, 8 ways), in a box round the two points: next step first. */
function ownWay(ctx: Ctx, from: At, to: At): At[] | null {
  const water = ctx.isWater;
  if (!water) return [{ x: to.x, z: to.z }];
  const walk = (x: number, z: number): boolean => !water(x, z) || ctx.bridgeSquares.has(x | (z << 10));
  const fx = Math.round(from.x), fz = Math.round(from.z), tx = Math.round(to.x), tz = Math.round(to.z);
  if (!walk(tx, tz)) return null;
  const pad = 12;
  const x0 = Math.min(fx, tx) - pad, z0 = Math.min(fz, tz) - pad;
  const W = Math.max(fx, tx) + pad - x0 + 1, H = Math.max(fz, tz) + pad - z0 + 1;
  const prev = new Int32Array(W * H).fill(-2);
  const at = (x: number, z: number) => (z - z0) * W + (x - x0);
  const q: number[] = [at(fx, fz)];
  prev[q[0]!] = -1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h]!;
    const cx = (c % W) + x0, cz = Math.floor(c / W) + z0;
    if (cx === tx && cz === tz) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const nx = cx + dx, nz = cz + dz;
      if (nx < x0 || nz < z0 || nx >= x0 + W || nz >= z0 + H) continue;
      const n = at(nx, nz);
      if (prev[n] !== -2 || !walk(nx, nz)) continue;
      // No corner cut past water.
      if (dx !== 0 && dz !== 0 && (!walk(cx + dx, cz) || !walk(cx, cz + dz))) continue;
      prev[n] = c;
      q.push(n);
    }
  }
  if (prev[at(tx, tz)] === -2) return null;
  const out: At[] = [];
  for (let c = at(tx, tz); c !== -1 && c !== at(fx, fz); c = prev[c]!) out.push({ x: (c % W) + x0, z: Math.floor(c / W) + z0 });
  out.reverse();
  if (out.length > 0) out[out.length - 1] = { x: to.x, z: to.z };
  else out.push({ x: to.x, z: to.z });
  return out;
}

export default defineRules<GroundBag, Ground>({
  name: 'ground',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const troops: GroundBag['troops'] = {};
    const raw = (o.troops && typeof o.troops === 'object' ? o.troops : {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(raw)) {
      const t = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
      const from = readAt(t.from);
      if (!/^\d+$/.test(k) || !fin(t.men, t.x, t.z) || !from) continue;
      const way = Array.isArray(t.way) ? t.way.map(readAt).filter((p): p is At => p !== null) : [];
      troops[k] = { men: Math.max(0, Math.floor(t.men as number)), x: t.x as number, z: t.z as number, from, order: readOrder(t.order), way, back: t.back === true };
    }
    const picked = Array.isArray(o.picked) ? [...new Set(o.picked.filter((x): x is number => Number.isInteger(x) && raw[String(x)] !== undefined))] : [];
    const laid: Record<string, GarrisonClaim> = {};
    const rawLaid = (o.laid && typeof o.laid === 'object' ? o.laid : {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(rawLaid)) {
      const g = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
      const gate = g.gate === null ? null : readAt(g.gate);
      if (!fin(g.x, g.z, g.men) || (g.wall !== 'none' && g.wall !== 'timber' && g.wall !== 'iron')) continue;
      laid[k] = { id: k, x: g.x as number, z: g.z as number, men: g.men as number, wall: g.wall, gate: gate ? { ...gate, ...((g.gate as { open?: unknown }).open === true ? { open: true } : {}) } : null };
    }
    return { troops, picked, ...(Object.keys(laid).length > 0 ? { laid } : {}) };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    for (const g of Object.values(bag.laid ?? {})) ctx.claimGarrison(g.id, g, g.men, g.wall, g.gate);
    const told: GroundTold[] = [];
    let finder: WayFinder | null = null;
    const squadOf = (id: number) => s.squads.find((q) => q.id === id) ?? null;
    const here = (id: number): boolean => bag.troops[String(id)] !== undefined && squadOf(id)?.state === 'ashore';
    const put = (id: number, x: number, z: number): void => {
      bag.troops[String(id)] = { men: kindOf(ctx, id).ashore.men, x, z, from: { x, z }, order: null, way: [], back: false };
    };
    landed(ctx, (l) => {
      if (fin(l.x, l.z)) put(l.squad, l.x, l.z);
    });
    const wayTo = (from: At, to: At): At[] | null => {
      if (finder) {
        try {
          const w = finder(from, to);
          return w ? w.filter((p) => fin(p.x, p.z)).map((p) => ({ x: p.x, z: p.z })) : null;
        } catch {
          return null;
        }
      }
      return ownWay(ctx, from, to);
    };
    const world = (): GroundWorld => ({
      troops: Object.entries(bag.troops)
        .filter(([k]) => here(Number(k)))
        .map(([k, v]) => Object.assign(v, { id: Number(k), kind: kindOf(ctx, Number(k)).ashore }) as Trooper & { kind: SquadAshore }),
      claims: garrisonsOf(ctx),
      states: garrisonStates(ctx, garrisonsOf(ctx).length > 0),
    });
    const strip = (): void => {
      for (const v of Object.values(bag.troops)) {
        delete (v as Partial<Trooper & { kind: unknown }>).id;
        delete (v as Partial<Trooper & { kind: unknown }>).kind;
      }
    };
    const give = (ordered: (id: number, tr: Omit<Trooper, 'id'>) => boolean): number => {
      let n = 0;
      for (const id of bag.picked) {
        const tr = bag.troops[String(id)];
        if (tr && here(id) && !tr.back && ordered(id, tr)) n++;
      }
      return n;
    };
    /** (Order 11) When each squad last looked for a garrison it could reach (not saved). */
    const looked = new Map<number, number>();
    /** A squad with nothing to do storms the nearest garrison not beaten it can reach: true if it set off. */
    const storms = (id: number, tr: Omit<Trooper, 'id'>): boolean => {
      if (tr.order || tr.back || (looked.get(id) ?? -Infinity) > s.played - GROUND.look) return false;
      looked.set(id, s.played);
      const open = garrisonsOf(ctx)
        .filter((g) => !stateOf(ctx, g.id).beaten && dist(wayIn(g), tr) <= GROUND.seek)
        .sort((a, b) => dist(wayIn(a), tr) - dist(wayIn(b), tr) || (a.id < b.id ? -1 : 1));
      for (const g of open) {
        const way = wayTo(tr, wayIn(g));
        if (!way) continue;
        tr.order = { kind: 'storm', garrison: g.id };
        tr.way = way;
        return true;
      }
      return false;
    };
    const api: Ground = {
      get picked() {
        return [...bag.picked];
      },
      pickable: (id) => here(id) && bag.troops[String(id)]?.back === false,
      pick(id) {
        if (!api.pickable(id)) return false;
        bag.picked = [id];
        return true;
      },
      add(id) {
        if (!api.pickable(id)) return false;
        if (!bag.picked.includes(id)) bag.picked.push(id);
        return true;
      },
      all() {
        bag.picked = Object.keys(bag.troops).map(Number).filter(api.pickable);
        return bag.picked.length;
      },
      drop() {
        bag.picked = [];
      },
      marchTo(x, z) {
        if (!fin(x, z)) return 0;
        return give((_id, tr) => {
          const way = wayTo(tr, { x, z });
          if (!way) return false;
          tr.order = { kind: 'march', x, z };
          tr.way = way;
          return true;
        });
      },
      storm(garrison) {
        const g = garrisonsOf(ctx).find((c) => c.id === garrison);
        if (!g || stateOf(ctx, g.id).beaten) return 0;
        return give((_id, tr) => {
          const way = wayTo(tr, wayIn(g));
          if (!way) return false;
          tr.order = { kind: 'storm', garrison };
          tr.way = way;
          return true;
        });
      },
      order: (id) => (here(id) ? (bag.troops[String(id)]?.order ?? null) : null),
      troops() {
        return Object.entries(bag.troops)
          .filter(([k]) => here(Number(k)))
          .map(([k, v]) => ({ squad: Number(k), kind: kindOf(ctx, Number(k)).name, men: v.men, x: v.x, z: v.z, order: v.order, back: v.back, picked: bag.picked.includes(Number(k)) }));
      },
      garrisons() {
        const states = garrisonStates(ctx);
        return garrisonsOf(ctx).map((g) => {
          const st = states[g.id] ?? freshGarrison();
          return { ...g, standing: standing(g, st, s.played), open: isOpen(g, st), beaten: st.beaten, broken: g.gate ? Math.min(1, st.work / GROUND.gate) : 0 };
        });
      },
      get told() {
        return told.filter((x) => s.played - x.at < GROUND.kept);
      },
      cross(id, x, z) {
        const q = squadOf(id);
        if (!q || q.state !== 'ready' || q.ship !== null || !fin(x, z) || mendingFor(ctx, id) !== null) return false;
        q.state = 'ashore';
        put(id, x, z);
        ctx.emit('changed', null);
        return true;
      },
      blast(power, x, z) {
        const p = powerNamed(power);
        if (!p || !GROUND.breakers.includes(p.name) || p.mark.kind !== 'circle' || !fin(x, z)) return false;
        let broke = false;
        for (const g of garrisonsOf(ctx)) {
          if (g.wall !== 'timber' || !g.gate || g.gate.open) continue;
          const st = stateOf(ctx, g.id);
          if (st.open || st.beaten || dist(g.gate, { x, z }) > p.mark.r) continue;
          st.open = true;
          told.push({ what: 'gate', at: s.played, garrison: g.id });
          broke = true;
        }
        return broke;
      },
      gunHit(garrison, x, z) {
        const g = garrisonsOf(ctx).find((c) => c.id === garrison);
        if (!g || g.wall === 'iron' || !fin(x, z) || dist(g, { x, z }) > GUN.reach) return false;
        const st = stateOf(ctx, g.id);
        if (standing(g, st, s.played) === 0) return false;
        st.fell.push(s.played);
        if (standing(g, st, s.played) === 0) {
          st.beaten = true;
          st.fell = [];
          told.push({ what: 'won', at: s.played, garrison: g.id });
        }
        return true;
      },
      lay(id, where, men, wall, gate) {
        ctx.claimGarrison(id, where, men, wall, gate);
        const g = garrisonsOf(ctx).find((c) => c.id === id);
        if (g) (bag.laid ??= {})[id] = { ...g, gate: g.gate ? { ...g.gate } : null };
      },
      way(fn) {
        finder = typeof fn === 'function' ? fn : null;
      },
      kinds: () => kindsOf(),
      canTrain(key, kind) {
        const k = squadNamed(kind);
        return !!k && canTrain(ctx, key, k);
      },
      train: (key, kind) => trainSquad(ctx, key, kind),
      kindOf: (id) => kindOf(ctx, id).name,
      mending: (id) => mendingFor(ctx, id),
      homePieces: (at) => homePieces(ctx, at),
    };
    return {
      api,
      tick(dt) {
        if (!(dt > 0)) return false;
        // Squads no longer ashore (boarded, or gone with an old expedition) are dropped.
        let changed = false;
        for (const k of Object.keys(bag.troops))
          if (squadOf(Number(k))?.state !== 'ashore' || mendingFor(ctx, Number(k)) !== null) {
            delete bag.troops[k];
            changed = true;
          }
        bag.picked = bag.picked.filter((id) => api.pickable(id));
        for (const [k, tr] of Object.entries(bag.troops)) if (here(Number(k)) && storms(Number(k), tr)) changed = true;
        const w = world();
        if (w.troops.length === 0 && w.claims.every((g) => (w.states[g.id]?.fell.length ?? 0) === 0)) {
          strip();
          return changed;
        }
        const r = groundStep(w, s.played, dt, seed);
        // A fallen man stands again: dropped from the count once his time is up.
        for (const g of w.claims) {
          const st = w.states[g.id];
          if (st && st.fell.some((f) => s.played - f >= GROUND.stands)) st.fell = st.fell.filter((f) => s.played - f < GROUND.stands);
        }
        strip();
        told.push(...r.told);
        for (const id of r.home) {
          const tr = bag.troops[String(id)]!;
          const whole = tr.men >= kindOf(ctx, id).ashore.men;
          delete bag.troops[String(id)];
          sendHome(ctx, id, whole ? 0 : GROUND.mend);
        }
        while (told.length > 0 && s.played - told[0]!.at >= GROUND.kept) told.shift();
        return changed || r.told.length > 0 || r.home.length > 0 || w.troops.some((tr) => tr.order !== null || tr.back);
      },
    };
  },
});
