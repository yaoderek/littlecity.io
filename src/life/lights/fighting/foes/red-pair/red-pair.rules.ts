// The Red Sails' raiders (Fighting 16): the second tier of enemy at sea, between the raiders' longships and the Grey
// Court's navy (../grey-navy). Fast two-masted brigs in the Red Sails' red and cream (./red-pair.show.ts), hunting in
// pairs. Pure.
//
// Pairs. Each pair is two brigs sailing a route through its own waters: the Red Sails' waters, the south, and (once she
// has a shipyard: `yard`) the lanes round the near sea, east, south and west. The leader sails the route at a share of
// its pace, its mate on its quarter. Every brig is a foe (`claimFoes`) that the duel fires for (its ring round her,
// its broadside down its side, `armed.volley`), but that it moves itself (`moves: 'drift'`).
//
// A fight. A pair sees her when a ship of hers (`shipsSeen`) comes within PAIRS.sight of one of its brigs inside its
// waters. Its quarry is her ship at the helm if it sees it, else the nearest; (Fighting 17) the second brig in the hunt
// takes the nearest other ship of hers it sees, if she has one there (so her fleet is raked too, and can be sunk), else
// the same as its leader. Then they close fast (their pace is
// above every early ship of hers) and RAKE HER STERN: each takes a station off one of her quarters, PAIRS.quarter
// degrees either side of dead astern, a little inside its reach, where her guns (off her sides) do not bear, and keeps
// it, running along with her, its own side to her and its guns laid (`prefer`). She must turn to bring her side to
// bear (or bring ships of her own whose sides do). Hurt to PAIRS.run of its hull it RUNS: away from her at full pace
// for PAIRS.runFor seconds, patching PAIRS.patch hits as it goes, then COMES BACK. Hurt to PAIRS.home it loses its
// mainmast (sails slower: she can catch it) and limps to its cove, where it mends a hit every PAIRS.mend seconds of
// play, then sails back to its mate. The fight is over when no ship of hers is within PAIRS.lose of a brig in the
// hunt, or she is out of its waters.
//
// Damage stays (as the Court's): each brig's hits are saved; it sinks for good at its last, its wreckage floats (the
// pickup: ../../wreckage). A pair with both brigs sunk is BEATEN: its prize chest floats where the last went down
// (PAIRS.chest), and the first pair she beats teaches her the Red Sails' canvas: every ship of hers in the fight takes
// PAIRS.canvas level of Sails, free, to the top at most (Sea's upgrades, `s.sea.up`). A beaten pair's cove fits out a
// new pair PAIRS.refit seconds of play later: their lanes are never quiet for long.
//
// What it gives. The first pair she sees is her mission (`mission`: sink the pair), its hint the helm's Missions'.
//
// Lookouts (World 11). A Red Sails tower that sees her calls the nearest pair within PAIRS.callReach to where she is
// (`answerTowerCalls`): it leaves its route and sails there for PAIRS.called seconds or until it arrives, unless it
// finds her first.
//
// Her home water (Home 41). Four ships of a new player's went down to the near pairs off her own harbour. So the chart's pairs
// leave her first water alone till she has sunk something smaller (`bold`) or has a frigate; further out they are met as
// ever. The first time one comes near her it is told while it is still PAIRS.tell columns off, and it leaves her be for
// PAIRS.heed seconds.
//
// Its bag (`state.content['red-pair']`): the pairs (route, cove, waters, the leg it is on, a lookout's call, when it
// was beaten), each brig (its pair, slot, where, its bow, hits taken, sunk, what it is about, when its run began and
// hits patched), the pairs laid, the mission's pair, and whether the canvas was taught. A broken bag reads empty.

import { PAY, stageOf, stageWith } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { SEA_Y } from '@/core/grid';
import { goneOf, onFell, shipsSeen, type FoeArms, type FoeClaim, type SeenShip } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { craftUpKey, levelsOf, UPGRADE_TOP } from '@/empire/lights/sea/upgrades';
import { directionOf, headingOf, turnFrom } from '@/empire/voyage/sailing';
import { RED_LOOK, rigOf } from '@/parts/actors/ships/rig';
import { answerTowerCalls } from '../../towers/towers.rules';
import { breaksOff, outOf, provoked, staysOut } from '../../siege/siege.rules';
import { leaveWreck } from '../../wreckage/wreckage.rules';
import { helmsman } from '../helmsman';
import { mayBeLaid, nowAndThen, pageOpens } from '../unseen';

/** A brig's numbers: hits, its broadside, pace, turn, drawing, wreckage. */
export const BRIG = {
  hits: 31,
  arms: { reach: 16.25, volley: 4, lay: 2.0, wait: 7, reload: 6.5, drilled: true } as Required<FoeArms>,
  /** Columns a second: above her first boat's 2.6, her frigate's 2.4 and her cog's 2.2. */
  speed: 3.0,
  turn: 55,
  look: RED_LOOK.brig,
  scale: 1,
  wreck: PAY.foes.brig,
} as const;

export const PAIRS = {
  /** A ship of hers within this many columns of one of its brigs (inside its waters): the pair has seen her. */
  sight: 34,
  /** No ship of hers within this many columns of a brig in the hunt: the fight is over. */
  lose: 48,
  /** Columns past the furthest point of its route its waters reach. */
  water: 36,
  /** Share of its pace a pair cruises its route at. */
  cruise: 0.6,
  /** Degrees off her dead astern each brig's station lies (one each side). */
  quarter: 38,
  /** Columns inside its reach it keeps from her. */
  stand: 3,
  /** Within this many columns of its station a brig holds it (runs along with her, its side to her). */
  station: 2.5,
  /** Share of its hull left at which it runs; seconds it runs; hits it patches as it runs. */
  run: 0.5,
  runFor: 14,
  patch: 2,
  /** Share of its hull left at which it loses its mainmast and limps home; the pace that costs. */
  home: 0.25,
  mastPace: 0.4,
  /** Seconds of play at its cove for a hit mended. */
  mend: 5,
  /** Seconds of play after a pair is beaten before its cove sends out a new one. */
  refit: 1200,
  /** A beaten pair's prize chest, floating out where its last brig sank. */
  chest: PAY.pairChest,
  /** Levels of Sails the first pair beaten teaches every ship of hers in the fight. */
  canvas: 1,
  /** A lookout calls the nearest pair within this many columns; it keeps on toward the spot this long, or till within `arrive`. */
  callReach: 320,
  called: 120,
  arrive: 10,
  /** (Home 41) Its first coming is told while it is this far off, and it leaves her be so many seconds after. */
  tell: 60,
  heed: 12,
  /** (Home 41) She fired on a pair from her home water: it fights her there this long. */
  angry: 60,
  /** Water kept between hulls (edge to edge). */
  room: 1.2,
  /** The mate's place on its leader's quarter while they sail: [across, along] the leader's bow (columns). */
  mate: [5, -7] as readonly [number, number],
  /**
   * The chart's pairs: a route of points (a loop), a cove, and whether it sails only once she has a shipyard. Columns of
   * the chart: the near sea's outer lanes east and south (World 15: the seeded near world fills 256 to 512), the lane
   * down its west side and on west between the West Shallows and the Banks, the Red Sails' own waters round their
   * fortress, and the long lane of the south. (World 15) The lanes round the near sea, home's own waters, sail only once
   * she has a shipyard: the west lane now runs a hundred columns off home.
   */
  pairs: [
    { id: 'near', route: [[500, 296], [502, 406], [496, 500], [396, 506], [296, 508]], cove: [506, 508], yard: true },
    { id: 'west', route: [[256, 280], [258, 400], [252, 505], [130, 512], [20, 512]], cove: [8, 400], yard: true },
    { id: 'south', route: [[320, 590], [430, 605], [470, 690], [380, 745], [300, 700]], cove: [440, 590], yard: false },
    { id: 'deep', route: [[80, 776], [300, 776], [560, 780], [300, 770]], cove: [560, 760], yard: false },
  ] as readonly { id: string; route: readonly (readonly [number, number])[]; cove: readonly [number, number]; yard: boolean }[],
} as const;

export type BrigMode = 'hunt' | 'run' | 'home' | 'mend' | 'rejoin';

export interface Brig {
  pair: string;
  /** 0 the leader while it sails, 1 its mate. */
  slot: number;
  x: number;
  z: number;
  heading: number;
  taken: number;
  sunk: boolean;
  mode: BrigMode;
  /** Its run: when it began (seconds of play), and hits patched so far. */
  ranAt: number;
  patched: number;
  /** (Fighting 29) It has run once to patch its hull: it does not run again, till mended at its cove. */
  ran?: true;
}

export interface Pair {
  route: { x: number; z: number }[];
  cove: { x: number; z: number };
  water: { x: number; z: number; r: number };
  leg: number;
  called: { x: number; z: number; at: number } | null;
  /** When it was beaten (seconds of play): its cove fits out a new pair PAIRS.refit later. Null: afloat. */
  beaten: number | null;
  /** In a fight now (not saved). */
  fight: boolean;
}

export interface PairBag {
  /** The chart's pairs laid (by id). */
  laid: string[];
  pairs: Record<string, Pair>;
  brigs: Record<string, Brig>;
  /** The first pair she saw: her mission's. */
  mission: string | null;
  /** Pairs she has beaten, in all; the canvas taught (the first). */
  beaten: number;
  canvas: boolean;
  /** (Home 41) She has sunk something smaller: her home water is theirs too. */
  bold: boolean;
  /** (Home 41) When their first coming was told (seconds of play); null: not yet. */
  said: number | null;
}

/** What the drawing says. */
export interface PairTold {
  what: 'coming' | 'seen' | 'first-seen' | 'runs' | 'back' | 'limps' | 'mended' | 'sunk' | 'beaten' | 'canvas' | 'called';
  at: number;
  brig: string | null;
  pair: string | null;
  x: number;
  z: number;
  /** Canvas: ships taught. */
  n?: number;
}

/** A brig as the drawing and the card read it. */
export interface BrigView extends Readonly<Brig> {
  id: string;
  of: number;
  /** Its mainmast shot away. */
  mast: boolean;
  way: number;
}

export interface RedPairs {
  brigs(): BrigView[];
  brig(id: string): BrigView | null;
  readonly pairs: Readonly<Record<string, Readonly<Pair>>>;
  /** The brigs of the pair in sight of (x, z) (within PAIRS.sight + 14 of one of them), the nearest pair first; none: []. */
  inSight(x: number, z: number): BrigView[];
  readonly told: readonly PairTold[];
  /** Her mission: its pair, brigs afloat of two, and where its first afloat lies; null: none (not seen, or beaten). */
  mission(): { pair: string; afloat: number; of: number; at: { x: number; z: number } } | null;
  /** A prepared scene (and the tests): lays a pair, its brigs at their places. */
  lay(id: string, o: { route: { x: number; z: number }[]; cove: { x: number; z: number }; water?: { x: number; z: number; r: number }; brigs: { x: number; z: number; heading: number; taken?: number; mode?: BrigMode }[] }): void;
  /** A lookout calls the nearest free pair to (x, z): false if none is near enough or free. */
  call(x: number, z: number): boolean;
  readonly laid: readonly string[];
}

const KEPT = 8;
export const PAIR_PREFIX = 'red-pair-';
export const isRedPair = (fid: string): boolean => fid.startsWith(PAIR_PREFIX);

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const pt = (x: unknown): { x: number; z: number } | null => {
  const o = rec(x);
  return Number.isFinite(o.x) && Number.isFinite(o.z) ? { x: o.x as number, z: o.z as number } : null;
};
const MODES: readonly BrigMode[] = ['hunt', 'run', 'home', 'mend', 'rejoin'];

/** The brig's hull as drawn (columns): length, beam, and how far ahead of its drawing's origin its middle lies. */
export function hullOfBrig(): { long: number; beam: number; mid: number } {
  const rig = rigOf('frigate', BRIG.look);
  const bow = (rig.bow + 0.1) * BRIG.scale, stern = (rig.stern - 0.17) * BRIG.scale;
  return { long: bow - stern, beam: (2 * rig.halfBeam + 0.06) * BRIG.scale, mid: (bow + stern) / 2 };
}

/** Its mainmast is shot away (hurt to PAIRS.home of its hull, till mended past it). */
export const mastLost = (taken: number): boolean => BRIG.hits - taken <= BRIG.hits * PAIRS.home;

/** Callers: the pairs on this context. */
const byCtx = new WeakMap<Ctx, RedPairs>();
/** A lookout (or any rules) calls the nearest Red Sails pair to (x, z). */
export const callPair = (ctx: Ctx, x: number, z: number): boolean => byCtx.get(ctx)?.call(x, z) ?? false;

function readBrig(v: unknown): Brig | null {
  const o = rec(v);
  if (typeof o.pair !== 'string' || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return null;
  const sunk = o.sunk === true;
  return {
    pair: o.pair,
    slot: Math.max(0, Math.min(1, Math.floor(num(o.slot, 0)))),
    x: o.x as number,
    z: o.z as number,
    heading: num(o.heading, 0),
    taken: sunk ? BRIG.hits : Math.max(0, Math.min(BRIG.hits - 1, Math.floor(num(o.taken, 0)))),
    sunk,
    mode: MODES.includes(o.mode as BrigMode) ? (o.mode as BrigMode) : 'hunt',
    ranAt: num(o.ranAt, 0),
    patched: Math.max(0, Math.floor(num(o.patched, 0))),
    ...(o.ran === true ? { ran: true as const } : {}),
  };
}

function readPair(v: unknown): Pair | null {
  const o = rec(v);
  const route = (Array.isArray(o.route) ? o.route : []).map(pt).filter((p): p is { x: number; z: number } => !!p);
  const cove = pt(o.cove), w = rec(o.water), c = rec(o.called);
  if (!route.length || !cove || !Number.isFinite(w.x) || !Number.isFinite(w.z)) return null;
  return {
    route,
    cove,
    water: { x: w.x as number, z: w.z as number, r: Math.max(10, num(w.r, 100)) },
    leg: Math.max(0, Math.floor(num(o.leg, 0))) % route.length,
    called: Number.isFinite(c.x) && Number.isFinite(c.z) ? { x: c.x as number, z: c.z as number, at: num(c.at, 0) } : null,
    beaten: Number.isFinite(o.beaten) ? (o.beaten as number) : null,
    fight: false,
  };
}

/** A route's waters: round the middle of its points and cove, past the furthest by PAIRS.water. */
function watersOf(route: readonly { x: number; z: number }[], cove: { x: number; z: number }): { x: number; z: number; r: number } {
  const all = [...route, cove];
  const x = all.reduce((a, p) => a + p.x, 0) / all.length, z = all.reduce((a, p) => a + p.z, 0) / all.length;
  return { x, z, r: Math.max(...all.map((p) => Math.hypot(p.x - x, p.z - z))) + PAIRS.water };
}

export default defineRules<PairBag, RedPairs>({
  name: 'red-pair',
  read(saved) {
    const o = rec(saved);
    const pairs: Record<string, Pair> = {};
    for (const [id, p] of Object.entries(rec(o.pairs))) {
      const r = readPair(p);
      if (r) pairs[id] = r;
    }
    const brigs: Record<string, Brig> = {};
    for (const [id, s] of Object.entries(rec(o.brigs))) {
      const r = readBrig(s);
      if (r && pairs[r.pair]) brigs[id] = r;
    }
    const laid = Array.isArray(o.laid) ? [...new Set(o.laid.filter((x): x is string => typeof x === 'string'))] : [];
    return { laid, pairs, brigs, mission: typeof o.mission === 'string' && pairs[o.mission] ? o.mission : null, beaten: Math.max(0, Math.floor(num(o.beaten, 0))), canvas: o.canvas === true, bold: o.bold === true, said: Number.isFinite(o.said) ? (o.said as number) : null };
  },
  install({ ctx, bag, seed }) {
    pageOpens(ctx);
    const looks = nowAndThen(ctx), looksFor = nowAndThen(ctx);
    const s = ctx.s;
    let told: PairTold[] = [];
    let claims: FoeClaim[] = [];
    let mends = 0;
    /** Her ships' last places and their way (columns a second), by key: a brig at its station runs along with her. */
    const lastAt = new Map<string, { x: number; z: number; t: number; way: number }>();
    const tell = (what: PairTold['what'], brig: string | null, pair: string | null, x: number, z: number, n?: number): void => {
      told.push({ what, at: s.played, brig, pair, x, z, ...(n === undefined ? {} : { n }) });
    };
    const dims = hullOfBrig();
    const afloat = (): [string, Brig][] => Object.entries(bag.brigs).filter(([, b]) => !b.sunk);
    const helm = helmsman<'brig'>(ctx, { brig: dims }, PAIRS.room, (id) => PAIR_PREFIX + id);
    const { wet, fits, openNear, ways } = helm;
    const steered = (b: Brig): { kind: 'brig'; x: number; z: number; heading: number } => ({ kind: 'brig', x: b.x, z: b.z, heading: b.heading });
    /** Steers a brig (through a copy the helmsman moves, then kept). */
    const steer = (id: string, b: Brig, want: number, pace: number, dt: number): void => {
      const c = steered(b);
      helm.steer(id, c, want, pace, BRIG.turn, dt);
      Object.assign(b, { x: c.x, z: c.z, heading: c.heading });
    };
    const sailTo = (id: string, b: Brig, to: { x: number; z: number }, pace: number, dt: number): number => {
      const c = steered(b);
      const d = helm.sailTo(id, c, to, pace, BRIG.turn, dt);
      Object.assign(b, { x: c.x, z: c.z, heading: c.heading });
      return d;
    };
    const paceOf = (b: Brig): number => BRIG.speed * (mastLost(b.taken) ? 1 - PAIRS.mastPace : 1);
    // (Home 41) Her home water (the first: WATER in ../../../../../empire/lights/sea/pay.ts) is left alone till she has sunk
    // something smaller or has a frigate. The chart's own pairs only, and not while she fires on them from it.
    const angry = new Map<string, number>();
    const charted = (pid: string): boolean => PAIRS.pairs.some((q) => q.id === pid);
    const spared = (): boolean => !bag.bold && bag.beaten === 0 && stageWith(s.ships) < 3;
    const inHome = (o: { x: number; z: number }): boolean => s.fire.x !== null && stageOf(s, o.x, o.z) === 1;
    const heeding = (): boolean => bag.said !== null && s.played - bag.said < PAIRS.heed;
    /** Her ships this pair may go for. */
    const preyOf = (pid: string, seen: readonly SeenShip[]): readonly SeenShip[] => {
      if (!charted(pid) || (angry.get(pid) ?? 0) > s.played) return seen;
      if (heeding()) return [];
      return spared() ? seen.filter((o) => !inHome(o)) : seen;
    };
    onFell(ctx, (f) => {
      if (bag.bold || !f.afloat || !f.armed || !f.long || f.passes || f.town || f.hits > BRIG.hits || isRedPair(f.id)) return;
      bag.bold = true;
      ctx.emit('changed', null);
    });
    const inWater = (p: Pair, x: number, z: number): boolean => Math.hypot(x - p.water.x, z - p.water.z) <= p.water.r;

    /** Lays a pair and its brigs. */
    const layPair = (id: string, route: { x: number; z: number }[], cove: { x: number; z: number }, water: { x: number; z: number; r: number } | null, brigs: { x: number; z: number; heading: number; taken?: number; mode?: BrigMode }[]): void => {
      for (const k of Object.keys(bag.brigs)) if (bag.brigs[k]!.pair === id) delete bag.brigs[k];
      bag.pairs[id] = { route, cove, water: water ?? watersOf(route, cove), leg: route.length > 1 ? 1 : 0, called: null, beaten: null, fight: false };
      brigs.slice(0, 2).forEach((b, slot) => {
        bag.brigs[`${id}-${slot}`] = { pair: id, slot, x: b.x, z: b.z, heading: b.heading, taken: Math.max(0, Math.min(BRIG.hits - 1, Math.floor(b.taken ?? 0))), sunk: false, mode: b.mode ?? 'hunt', ranAt: 0, patched: 0 };
      });
      ctx.emit('changed', null);
    };
    /** The mate's place on its leader's quarter. */
    const mateOf = (lead: { x: number; z: number; heading: number }): { x: number; z: number } => {
      const [ac, al] = PAIRS.mate;
      const [fx, fz] = directionOf(lead.heading);
      return { x: lead.x + fx * al - fz * ac, z: lead.z + fz * al + fx * ac };
    };
    /** Lays the chart's pair `p` fresh at its route's start (its brigs on open water), or (Fighting 48) at the first of its points out of her sight. Null: all of it is in her sight now. */
    const layFresh = (p: (typeof PAIRS.pairs)[number]): boolean | null => {
      const route = p.route.map(([x, z]) => openNear(x, z)).filter((q): q is { x: number; z: number } => !!q);
      const cove = openNear(p.cove[0], p.cove[1], 3);
      if (!route.length || !cove) return false;
      const own = spared() && route.some((q) => !inHome(q)), from = route.findIndex((q) => !(own && inHome(q)) && mayBeLaid(ctx, q.x, q.z, 6));
      if (from < 0) return null;
      const lead = route[from]!, next = route[(from + 1) % route.length]!;
      const h = headingOf(next.x - lead.x, next.z - lead.z);
      const m = mateOf({ ...lead, heading: h });
      const mate = fits('brig', m.x, m.z, h) ? m : (openNear(m.x, m.z, 3) ?? lead);
      layPair(p.id, route, cove, null, [{ ...lead, heading: h }, { ...mate, heading: h }]);
      bag.pairs[p.id]!.leg = (from + 1) % route.length;
      return true;
    };
    /** The chart's pairs, each once, when its water is the chart's (the near lanes' once she has a shipyard). */
    const layWorld = (): void => {
      if (!helm.known()) return;
      const p0 = PAIRS.pairs[1]!;
      if (!wet(p0.route[0]![0], p0.route[0]![1])) return;
      for (const p of PAIRS.pairs) {
        if (bag.laid.includes(p.id) || bag.pairs[p.id]) continue;
        if (p.yard && !ctx.yardList.length) continue;
        // (Home 41) A lane that is nearly all her home water waits.
        if (spared() && p.route.filter(([x, z]) => !inHome({ x, z })).length < 2) continue;
        if (layFresh(p) !== null) bag.laid.push(p.id);
      }
    };

    /** Her ship it hunts: hers at the helm if it sees it within `r`, else the nearest within `r`. */
    const quarry = (ships: readonly SeenShip[], x: number, z: number, r: number): SeenShip | null => {
      let best: SeenShip | null = null, d = Infinity;
      for (const o of ships) {
        const dd = Math.hypot(o.x - x, o.z - z);
        if (dd > r) continue;
        if (o.helm) return o;
        if (dd < d) [best, d] = [o, dd];
      }
      return best;
    };

    /** In the hunt: its station off her quarter (its slot's side), its side to her, running along with her. */
    const rake = (id: string, b: Brig, target: SeenShip, side: number, dt: number): void => {
      const stand = BRIG.arms.reach - PAIRS.stand;
      const [dx, dz] = directionOf(target.heading + 180 + side * PAIRS.quarter);
      const at = { x: target.x + dx * stand, z: target.z + dz * stand };
      const d = Math.hypot(at.x - b.x, at.z - b.z);
      const pace = paceOf(b);
      const herWay = lastAt.get(target.key)?.way ?? 0;
      if (d > PAIRS.station) {
        steer(id, b, headingOf(at.x - b.x, at.z - b.z), Math.min(pace, herWay + 0.6 + d * 0.5), dt);
        return;
      }
      // At its station: her 60° off its bow on the side toward her, the way nearer her own course (it runs along with
      // her), bent to keep its distance; at her pace and a little more.
      const bear = headingOf(target.x - b.x, target.z - b.z);
      const a = (bear + 60) % 360, c = (bear + 300) % 360;
      const along = Math.abs(turnFrom(target.heading, a)) <= Math.abs(turnFrom(target.heading, c)) ? a : c;
      const off = Math.hypot(target.x - b.x, target.z - b.z) - stand;
      const bend = Math.max(-25, Math.min(25, off * 12));
      steer(id, b, (along + Math.sign(turnFrom(along, bear)) * bend + 360) % 360, Math.max(0.4, Math.min(pace, herWay * 1.2 + 0.2)), dt);
    };

    /** The Red Sails' canvas, the first pair beaten: every ship of hers near it takes a level of Sails. */
    const teach = (x: number, z: number, seen: readonly SeenShip[]): void => {
      bag.canvas = true;
      let n = 0;
      const up = s.sea?.up;
      if (up) {
        for (const o of seen) {
          if (Math.hypot(o.x - x, o.z - z) > PAIRS.lose) continue;
          const key = craftUpKey(o.craft);
          if (key === null) continue;
          const l = levelsOf(up, key);
          if (l.sails >= UPGRADE_TOP) continue;
          up[key] = { ...l, sails: Math.min(UPGRADE_TOP, l.sails + PAIRS.canvas) };
          n++;
        }
      }
      tell('canvas', null, null, x, z, n);
    };

    /** One of its brigs is struck by a ball of hers. */
    const struck = (fid: string): void => {
      const id = fid.slice(PAIR_PREFIX.length), b = bag.brigs[id];
      if (!b || b.sunk) return;
      b.taken++;
      angry.set(b.pair, s.played + PAIRS.angry);
      // (Fighting 46) Struck while it keeps out of a siege, the pair answers.
      if (bag.pairs[b.pair]?.fight === false && provoked(ctx, b.pair, b.x, b.z)) bag.pairs[b.pair]!.fight = true;
      if (bag.mission === null) bag.mission = b.pair;
      if (b.taken >= BRIG.hits) {
        b.sunk = true;
        b.taken = BRIG.hits;
        const w = BRIG.wreck;
        for (let i = 0; i < w.pieces; i++) {
          const a = rand(seed, 'red-pair', id, bag.beaten, i) * Math.PI * 2 + (i * Math.PI * 2) / w.pieces;
          let x = b.x + Math.cos(a) * (i === 0 ? 0.4 : 1.5), z = b.z + Math.sin(a) * (i === 0 ? 0.4 : 1.5);
          if (!wet(x, z)) [x, z] = [b.x, b.z];
          leaveWreck(ctx, x, z, { gold: w.gold, blocks: w.blocks });
        }
        tell('sunk', id, b.pair, b.x, b.z);
        const p = bag.pairs[b.pair];
        if (p && !Object.values(bag.brigs).some((o) => o.pair === b.pair && !o.sunk)) {
          // Both sunk: the pair is beaten, its prize chest floats out.
          p.beaten = s.played;
          p.fight = false;
          bag.beaten++;
          leaveWreck(ctx, b.x, b.z, { ...PAIRS.chest }, 'foe', 'warship');
          tell('beaten', id, b.pair, b.x, b.z);
          if (!bag.canvas) teach(b.x, b.z, shipsSeen(ctx).filter((o) => !goneOf(ctx, o.craft)));
          if (bag.mission === b.pair) bag.mission = null;
        }
      }
      ctx.emit('changed', null);
    };

    const view = (id: string, b: Brig): BrigView => ({ ...b, id, of: BRIG.hits, mast: mastLost(b.taken), way: ways.get(id) ?? 0 });
    const claimOf = (id: string, b: Brig, prefer: string | null): FoeClaim => ({
      id: PAIR_PREFIX + id,
      x: b.x,
      z: b.z,
      heading: b.heading,
      r: dims.beam * 0.75,
      long: dims.long,
      beam: dims.beam,
      hits: BRIG.hits,
      taken: b.taken,
      afloat: true,
      ...(bag.pairs[b.pair]?.fight === false && staysOut(ctx, b.x, b.z) ? {} : { armed: BRIG.arms }),
      moves: 'drift',
      home: bag.pairs[b.pair]?.water ?? null,
      muzzle: SEA_Y + 0.45,
      prefer,
    });
    const targets = new Map<string, string | null>();
    const calm = (b: Brig): boolean => charted(b.pair) && !bag.pairs[b.pair]?.fight && (angry.get(b.pair) ?? 0) <= s.played;
    const rebuild = (): void => {
      claims = afloat().map(([id, b]) => claimOf(id, b, b.mode === 'hunt' ? (targets.get(id) ?? null) : null));
      // (Home 41) A pair that leaves her be lays no gun on her as she passes.
      if (heeding() || spared()) claims = claims.map((c) => (calm(bag.brigs[c.id.slice(PAIR_PREFIX.length)]!) ? { ...c, armed: null } : c));
    };
    ctx.claimFoes('red-pair', () => claims, struck, {
      moved(fid, x, z, heading) {
        const b = bag.brigs[fid.slice(PAIR_PREFIX.length)];
        if (b && !b.sunk) Object.assign(b, { x, z, heading });
      },
    });
    rebuild();

    const api: RedPairs = {
      brigs: () => Object.entries(bag.brigs).map(([id, b]) => view(id, b)),
      brig: (id) => (bag.brigs[id] ? view(id, bag.brigs[id]!) : null),
      get pairs() {
        return bag.pairs;
      },
      inSight(x, z) {
        let best: string | null = null, d = Infinity;
        for (const [, b] of afloat()) {
          const dd = Math.hypot(b.x - x, b.z - z);
          if (dd <= PAIRS.sight + 14 && dd < d) [best, d] = [b.pair, dd];
        }
        return best === null ? [] : Object.entries(bag.brigs).filter(([, b]) => b.pair === best).sort((a, b) => a[1].slot - b[1].slot).map(([id, b]) => view(id, b));
      },
      get told() {
        return told;
      },
      mission() {
        const id = bag.mission;
        if (!id) return null;
        const mine = Object.values(bag.brigs).filter((b) => b.pair === id);
        const up = mine.filter((b) => !b.sunk).sort((a, b) => a.slot - b.slot);
        if (!up.length) return null;
        return { pair: id, afloat: up.length, of: mine.length, at: { x: up[0]!.x, z: up[0]!.z } };
      },
      lay(id, o) {
        layPair(id, o.route.map((p) => ({ x: p.x, z: p.z })), { ...o.cove }, o.water ?? null, o.brigs);
        if (!bag.laid.includes(id)) bag.laid.push(id);
        // (A prepared scene's is on her at once.)
        bag.bold = true;
        bag.said ??= s.played - PAIRS.heed;
        rebuild();
      },
      call(x, z) {
        if (spared() && inHome({ x, z })) return false;
        let best: Pair | null = null, bestId = '', d: number = PAIRS.callReach;
        for (const [pid, p] of Object.entries(bag.pairs)) {
          if (p.fight || p.beaten !== null) continue;
          const lead = afloat().filter(([, b]) => b.pair === pid && b.mode === 'hunt').sort((a, b) => a[1].slot - b[1].slot)[0]?.[1];
          if (!lead || staysOut(ctx, x, z)) continue;
          const dd = Math.hypot(lead.x - x, lead.z - z);
          if (dd < d) [best, bestId, d] = [p, pid, dd];
        }
        if (!best) return false;
        best.called = { x, z, at: s.played };
        tell('called', null, bestId, x, z);
        ctx.emit('changed', null);
        return true;
      },
      get laid() {
        return bag.laid;
      },
    };
    byCtx.set(ctx, api);
    // A Red Sails lookout that sees her calls the nearest pair to where she is.
    answerTowerCalls(ctx, (call) => {
      if (call.people === 'red-sails') api.call(call.her.x, call.her.z);
    });

    return {
      api,
      tick(dt) {
        const t = s.played;
        let changed = false;
        if (looks()) layWorld();
        if (told.length && told[0]!.at < t - KEPT) told = told.filter((x) => x.at >= t - KEPT);
        // A beaten pair's cove sends out a new pair, PAIRS.refit later (the chart's own pairs).
        if (looksFor()) for (const [pid, p] of Object.entries(bag.pairs)) {
          if (p.beaten === null || t - p.beaten < PAIRS.refit) continue;
          const def = PAIRS.pairs.find((q) => q.id === pid), laid = def ? layFresh(def) : false;
          // (No water for it now: its cove tries again a refit later. In her sight: a moment later.)
          if (laid) changed = true;
          else if (laid === false) p.beaten = t;
        }
        const brigs = afloat();
        if (!brigs.length) {
          if (claims.length) rebuild();
          return changed;
        }
        const seen = shipsSeen(ctx).filter((o) => !goneOf(ctx, o.craft));
        // Her ships' way, from where they lay a moment ago.
        for (const o of seen) {
          const l = lastAt.get(o.key);
          if (!l) lastAt.set(o.key, { x: o.x, z: o.z, t, way: 0 });
          else if (t - l.t >= 0.5) lastAt.set(o.key, { x: o.x, z: o.z, t, way: Math.hypot(o.x - l.x, o.z - l.z) / (t - l.t) });
        }
        mends += dt;
        const mendNow = mends >= PAIRS.mend;
        if (mendNow) mends -= PAIRS.mend;
        targets.clear();
        for (const [pid, p] of Object.entries(bag.pairs)) {
          const mine = brigs.filter(([, b]) => b.pair === pid).sort((a, b) => a[1].slot - b[1].slot);
          if (!mine.length) continue;
          const hunting = mine.filter(([, b]) => b.mode === 'hunt' || b.mode === 'run');
          // (Home 41) Their first coming: told while they are far off, and she has a moment to turn.
          if (bag.said === null && charted(pid) && bag.mission === null && bag.beaten === 0) {
            const at = preyOf(pid, seen).find((o) => o.helm && inWater(p, o.x, o.z) && hunting.some(([, b]) => Math.hypot(o.x - b.x, o.z - b.z) <= PAIRS.tell));
            if (at) {
              bag.said = t;
              tell('coming', null, pid, hunting[0]![1].x, hunting[0]![1].z);
              changed = true;
            }
          }
          const prey = preyOf(pid, seen);
          const near = (r: number): SeenShip[] => prey.filter((o) => inWater(p, o.x, o.z) && hunting.some(([, b]) => Math.hypot(o.x - b.x, o.z - b.z) <= r));
          if (p.fight && breaksOff(ctx, hunting.map(([, b]) => b), BRIG.arms.reach)) p.fight = false;
          const lead0 = (hunting[0] ?? mine[0]!)[1], out = !p.fight && staysOut(ctx, lead0.x, lead0.z);
          if (!p.fight && !out && hunting.length && near(PAIRS.sight).length) {
            p.fight = true;
            p.called = null;
            const lead = hunting[0]![1];
            tell('seen', null, pid, lead.x, lead.z);
            if (bag.mission === null) {
              bag.mission = pid;
              tell('first-seen', null, pid, lead.x, lead.z);
            }
            changed = true;
          } else if (p.fight && (!hunting.length || !near(PAIRS.lose).length)) {
            p.fight = false;
            const lead = (hunting[0] ?? mine[0]!)[1];
            let best = 0, bd = Infinity;
            p.route.forEach((q, i) => {
              const dd = Math.hypot(q.x - lead.x, q.z - lead.z);
              if (dd < bd) [best, bd] = [i, dd];
            });
            p.leg = best;
          }
          const lead = mine.find(([, b]) => b.mode === 'hunt');
          const target = p.fight && lead ? quarry(near(PAIRS.lose), lead[1].x, lead[1].z, Infinity) : null;
          let side = 0;
          for (const [id, b] of mine) {
            const left = BRIG.hits - b.taken;
            // What it is about.
            if ((b.mode === 'hunt' || b.mode === 'run') && left <= BRIG.hits * PAIRS.home) {
              b.mode = 'home';
              tell('limps', id, pid, b.x, b.z);
              changed = true;
            } else if (b.mode === 'hunt' && !b.ran && p.fight && left <= BRIG.hits * PAIRS.run) {
              Object.assign(b, { mode: 'run', ranAt: t, patched: 0, ran: true });
              tell('runs', id, pid, b.x, b.z);
              changed = true;
            } else if (b.mode === 'run') {
              const due = Math.floor(((t - b.ranAt) / PAIRS.runFor) * PAIRS.patch);
              if (b.patched < Math.min(PAIRS.patch, due)) {
                b.patched++;
                b.taken = Math.max(0, b.taken - 1);
                changed = true;
              }
              if (t - b.ranAt >= PAIRS.runFor) {
                b.mode = 'hunt';
                if (p.fight) tell('back', id, pid, b.x, b.z);
                changed = true;
              }
            } else if (b.mode === 'home' && Math.hypot(p.cove.x - b.x, p.cove.z - b.z) <= 4 + b.slot * 4) {
              b.mode = 'mend';
              changed = true;
            } else if (b.mode === 'mend' && mendNow) {
              b.taken = Math.max(0, b.taken - 1);
              if (b.taken === 0) {
                delete b.ran;
                b.mode = 'rejoin';
                tell('mended', id, pid, b.x, b.z);
              }
              changed = true;
            } else if (b.mode === 'rejoin') {
              const l = mine.find(([oid, o]) => oid !== id && o.mode === 'hunt')?.[1];
              if (!l || Math.hypot(l.x - b.x, l.z - b.z) <= 12) {
                b.mode = 'hunt';
                changed = true;
              }
            }
            // Where it goes.
            if (b.mode === 'mend') {
              ways.set(id, 0);
              continue;
            }
            if (b.mode === 'home') {
              const [hx, hz] = directionOf(b.slot * 120);
              const berth = { x: p.cove.x + hx * b.slot * 4, z: p.cove.z + hz * b.slot * 4 };
              sailTo(id, b, wet(berth.x, berth.z) ? berth : p.cove, paceOf(b), dt);
              continue;
            }
            if (b.mode === 'run') {
              const from = target ?? quarry(seen, b.x, b.z, PAIRS.lose);
              if (from) steer(id, b, headingOf(b.x - from.x, b.z - from.z), paceOf(b), dt);
              else sailTo(id, b, p.cove, paceOf(b), dt);
              continue;
            }
            if (b.mode === 'rejoin') {
              const l = mine.find(([oid, o]) => oid !== id && o.mode === 'hunt')?.[1];
              sailTo(id, b, l ?? p.route[p.leg]!, paceOf(b), dt);
              continue;
            }
            if (target) {
              // (Fighting 17) The leader rakes her; its mate the nearest other ship of hers it sees, if any.
              const first = side++ === 0;
              const own = first ? target : (quarry(near(PAIRS.lose).filter((o) => o.key !== target.key && !o.helm), b.x, b.z, PAIRS.lose) ?? target);
              targets.set(id, own.key);
              rake(id, b, own, first ? 1 : -1, dt);
              continue;
            }
            const leader = mine.find(([, o]) => o.mode === 'hunt');
            if (leader && leader[0] !== id) {
              // The mate on its leader's quarter.
              const at = mateOf(leader[1]);
              const d = Math.hypot(at.x - b.x, at.z - b.z);
              const cruise = paceOf(leader[1]) * PAIRS.cruise;
              if (d > PAIRS.station) sailTo(id, b, at, Math.min(paceOf(b), cruise + d * 0.3), dt);
              else steer(id, b, leader[1].heading, Math.min(paceOf(b), cruise + d * 0.3), dt);
              continue;
            }
            // The leader: its route, or where a lookout called it.
            if (p.called && (t - p.called.at > PAIRS.called || Math.hypot(p.called.x - b.x, p.called.z - b.z) <= PAIRS.arrive)) p.called = null;
            // (Home 41) The legs through her home water are passed over while they leave it alone.
            if (charted(pid) && spared()) for (let i = 0; i < p.route.length && inHome(p.route[p.leg]!); i++) p.leg = (p.leg + 1) % p.route.length;
            // (Fighting 46) A siege of a great place has begun there: it keeps out of it.
            const goal = out ? outOf(ctx, [p.cove, ...p.route]) : (p.called ?? p.route[p.leg]!);
            const d = sailTo(id, b, goal, out || p.called ? paceOf(b) : paceOf(b) * PAIRS.cruise, dt);
            if (!out && !p.called && d <= 6) p.leg = (p.leg + 1) % p.route.length;
          }
        }
        rebuild();
        return changed;
      },
    };
  },
});
