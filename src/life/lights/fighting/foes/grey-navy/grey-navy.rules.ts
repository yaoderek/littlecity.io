// The Grey Court's navy (Fighting 15): the third tier of enemy at sea, after the raiders' longships and the Red Sails'
// sloops. Three-masted warships drawn like hers (./grey-navy.show.ts): frigates, and a ship of the line, a
// three-decker, sailing as one fleet. Pure.
//
// Patrols. Each patrol is a ship of the line and two or three frigate escorts, sailing a route round the Grey Court's
// waters (or a sea lane by them) in formation: the big ship leads, a frigate ahead and the others on its quarters, at
// the slowest ship's pace and a share of it. Every one of its ships is a foe (`claimFoes`) that the duel fires for
// (../../duel/duel.rules.ts: its ring round her, its broadside down its side, `armed.volley`), but that it moves
// itself (`moves: 'drift'`): the duel's one-on-one chase is not a fleet's.
//
// A fight. A patrol sees her when a ship of hers (`shipsSeen`: hers at the helm, her fleet) comes within NAVY.sight of
// one of its ships inside its waters (`water`). Then every ship takes its station round the weakest ship of hers it
// sees (fewest hits left, the duel's `hullLeft`), and lays its guns on her (`prefer`): the ship of the line well back
// at its long reach, the frigates nearer, fanned out between her and it (they screen it), each turning its side to
// her and firing its broadside when it bears. Their guns reach further than hers (frigate 17, the line 19; hers 15),
// so she must close to hit back, and a lone small ship must run: its pace is above theirs. The fight is over when no
// ship of hers is within NAVY.lose of any of its ships, or she is out of its waters.
//
// Damage stays. Each ship's hits are saved; with NAVY.masts of its hits taken it loses its mizzen, then its foremast
// (drawn shot away, and it sails slower). At NAVY.withdraw of its hull left it leaves the fight and limps to its
// harbour, where it lies and mends a hit every NAVY.mend seconds of play, its masts standing again as it mends;
// mended, it sails back to its patrol. At its last hit it sinks for good, its wreckage floats (the pickup:
// ../../wreckage, gold and Blocks), and a patrol whose ships are all sunk is gone. So a patrol is chiselled down over
// several sorties: drive off a frigate, sink a limping one before it is home, come back for the rest.
//
// What it gives. The first patrol she sees is her mission (`mission`: sink its frigates, then its ship of the line).
// The first frigate she sinks teaches her the Court's gunnery: every ship of hers in that fight takes NAVY.gunnery
// level of Guns, free, to the top at most (Sea's upgrades, `s.sea.up`).
//
// Lookouts (World 11) call the nearest patrol to a spot: a Grey Court tower that sees her calls it to where she is
// (`answerTowerCalls`), and any rules may (`callPatrol`). It leaves its route and sails there, and takes it up again
// NAVY.called seconds later or on arrival, unless it has found her on the way.
//
// Where they sail: laid once, on the first tick with the Empire's own world (NAVY.patrols, columns of the chart:
// World 10's Grey Court, the high fjord island in the east, and the sea lane north of it), each point moved to the
// nearest open water. A prepared scene lays its own (`lay`).
//
// Its bag (`state.content['grey-navy']`): the patrols (route, harbour, waters, the leg it is on, a lookout's call),
// each ship (its kind, patrol, where, its bow, hits taken, sunk, what it is about), whether the world's were laid,
// the mission's patrol, and whether the gunnery was taught. A broken bag reads empty; a broken ship is dropped.

import { PAY } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { goneOf, shipsSeen, type FoeArms, type FoeClaim, type SeenShip } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { craftUpKey, levelsOf, UPGRADE_TOP } from '@/empire/lights/sea/upgrades';
import { directionOf, headingOf, turnFrom } from '@/empire/voyage/sailing';
import { SEA_Y } from '@/core/grid';
import { GREY_LOOK, rigOf } from '@/parts/actors/ships/rig';
import { hullLeft, liesStill } from '../../duel/duel.rules';
import { aroundHer, helmsman, nearestTo } from '../helmsman';
import { MUSTER, moreFor, strengthOf } from '../muster';
import { answerTowerCalls } from '../../towers/towers.rules';
import { breaksOff, outOf, provoked, staysOut } from '../../siege/siege.rules';
import { leaveWreck } from '../../wreckage/wreckage.rules';
import { mayBeLaid, pageOpens } from '../unseen';

export type NavyKind = 'frigate' | 'line';
export const NAVY_KINDS: readonly NavyKind[] = ['frigate', 'line'];

/** A kind's numbers: hits, its broadside (reach, balls, seconds to lay, at most between shots, reload), pace, turn, drawing. */
interface KindDef {
  hits: number;
  arms: Required<FoeArms>;
  speed: number;
  turn: number;
  /** Its drawing: the frigate's part in this look, at this scale. */
  look: number;
  scale: number;
  /** Columns short of its reach it lies in a fight. */
  stand: number;
  /** Its wreckage: pieces, each worth. */
  wreck: { pieces: number; gold: number; blocks: number };
}

export const NAVY = {
  kinds: {
    frigate: { hits: 76, arms: { reach: 21.25, volley: 5, lay: 2, wait: 9.5, reload: 9, drilled: true }, speed: 2.25, turn: 32, look: GREY_LOOK.frigate, scale: 1, stand: 3, wreck: PAY.foes.frigate },
    line: { hits: 171, arms: { reach: 23.75, volley: 7, lay: 2.4, wait: 12, reload: 11, drilled: true }, speed: 1.8, turn: 20, look: GREY_LOOK.line, scale: 1.08, stand: 2.5, wreck: PAY.foes.line },
  } as Record<NavyKind, KindDef>,
  /** A ship of hers within this many columns of one of its ships (inside its waters): the patrol has seen her. */
  sight: 37,
  /** No ship of hers within this many columns of any of its ships in the fight: the fight is over. */
  lose: 51,
  /** Columns past the furthest point of its route its waters reach (it chases her no further; the duel's home). */
  water: 40,
  /** Share of its slowest ship's pace a patrol cruises at. */
  cruise: 0.7,
  /** Share of its hull left at which a ship leaves the fight for its harbour. */
  withdraw: 0.25,
  /** Seconds of play in harbour for a hit mended. */
  mend: 4,
  /** Shares of its hits taken at which a mast is shot away (the mizzen, then the foremast), and the pace each costs. */
  masts: [0.4, 0.7],
  mastPace: 0.18,
  /** Levels of Guns the first frigate sunk teaches every ship of hers in the fight. */
  gunnery: 1,
  /** Seconds a patrol a lookout called keeps on toward the spot (or till it is within `arrive`). */
  called: 150,
  arrive: 10,
  /** Water kept between hulls (edge to edge). */
  room: 1.2,
  /** Within this many columns of its station a ship holds it (turns its side, eases its pace). */
  station: 3,
  /**
   * Its ships' stations in a fight: degrees round her from the line toward its first ship, by slot. (Fighting 29) The line
   * holds her in front while the next two sail wide round her flanks, one a side: whichever way she turns, one of them
   * has its side to her.
   */
  fan: [0, -72, 72, 34, -34, 108],
  /** (Fighting 29) Seconds its mates turn on the ship of hers nearest one that limps away, so it gets clear. */
  cover: 14,
  /** Formation while patrolling: [across, along] the leader's bow (columns), by escort slot. */
  formation: [[0, 10], [-6, -6], [6, -6], [0, -14], [-6, -19], [6, -19]] as readonly (readonly [number, number])[],
  /** The world's patrols (World 10's chart): a route of points (a loop), a harbour, ships by kind. */
  patrols: [
    { id: 'court', route: [[810, 525], [800, 625], [805, 720], [775, 770], [758, 640], [772, 522]], harbour: [826, 632], ships: ['line', 'frigate', 'frigate', 'frigate'] },
    { id: 'lane', route: [[660, 508], [990, 508]], harbour: [826, 632], ships: ['line', 'frigate', 'frigate'] },
  ] as readonly { id: string; route: readonly (readonly [number, number])[]; harbour: readonly [number, number]; ships: readonly NavyKind[] }[],
} as const;

export type NavyMode = 'line' | 'home' | 'mend' | 'rejoin';

export interface NavyShip {
  kind: NavyKind;
  patrol: string;
  /** Its place in the patrol: 0 the first (its leader while it sails), escorts after. */
  slot: number;
  x: number;
  z: number;
  heading: number;
  taken: number;
  sunk: boolean;
  mode: NavyMode;
}

export interface Patrol {
  route: { x: number; z: number }[];
  harbour: { x: number; z: number };
  /** Its waters: it chases her no further, and the duel fires at her only inside them. */
  water: { x: number; z: number; r: number };
  /** The point of its route it sails for. */
  leg: number;
  /** A lookout's call: where, when (seconds of play). */
  called: { x: number; z: number; at: number } | null;
  /** In a fight now (not saved across a load: a fight begins again when she is seen). */
  fight: boolean;
  /** (Fighting 29) The ship of its own it covers as it limps away, till when (seconds of play). Not saved. */
  cover?: { ship: string; till: number } | null;
}

export interface NavyBag {
  laid: boolean;
  patrols: Record<string, Patrol>;
  ships: Record<string, NavyShip>;
  /** The first patrol she saw: her mission's. */
  mission: string | null;
  /** The Court's gunnery taught (the first frigate she sank). */
  gunnery: boolean;
}

/** What the drawing says. */
export interface NavyTold {
  what: 'seen' | 'first-seen' | 'withdraws' | 'mended' | 'sunk' | 'gunnery' | 'called';
  at: number;
  ship: string | null;
  patrol: string | null;
  x: number;
  z: number;
  /** Gunnery: ships taught. */
  n?: number;
}

/** A ship as the drawing and the card read it. */
export interface NavyView extends Readonly<NavyShip> {
  id: string;
  /** Hits it takes. */
  of: number;
  /** Masts shot away (0 to 2: the mizzen, then the foremast). */
  masts: number;
  /** Its way now (columns a second). */
  way: number;
}

export interface Navy {
  /** Every ship (sunk ones too, for their going down). */
  ships(): NavyView[];
  ship(id: string): NavyView | null;
  readonly patrols: Readonly<Record<string, Readonly<Patrol>>>;
  /** The ships of the patrol in sight of (x, z) (within NAVY.sight + 14 of one of its ships), the nearest patrol first; none: []. */
  inSight(x: number, z: number): NavyView[];
  /** What happened in the last NAVY.kept seconds. */
  readonly told: readonly NavyTold[];
  /** Her mission: its patrol, frigates afloat and in all, its ship of the line afloat; null: none (not seen, or done). */
  mission(): { patrol: string; frigates: number; of: number; line: boolean; at: { x: number; z: number } } | null;
  /** A prepared scene (and the tests): lays a patrol, its ships at their places (hits taken, what each is about). */
  lay(id: string, o: { route: { x: number; z: number }[]; harbour: { x: number; z: number }; water?: { x: number; z: number; r: number }; ships: { kind: NavyKind; x: number; z: number; heading: number; taken?: number; mode?: NavyMode }[] }): void;
  /** (Fighting 52) This patrol makes for (x, z) now, wherever it is. */
  chase(id: string, x: number, z: number): void;
  /** (Fighting 52) It is gone, its ships with it. */
  clear(id: string): void;
  /** A lookout calls the nearest patrol to (x, z): false if none is free to come. */
  call(x: number, z: number): boolean;
  /** For tests and scenes: the world's patrols laid now if the world is the Empire's. */
  readonly laid: boolean;
}

const KEPT = 8;
/**
 * (Fighting 52) A patrol sent out by the last battle (../../last-battle), by its name: of the siege, not kept out of it; none of its ships
 * limps home; it steams faster till it has found her; it is nobody's mission and teaches nothing.
 */
export const SENT = 'last-ring';
const isSent = (patrol: string): boolean => patrol.startsWith(SENT);
export const NAVY_PREFIX = 'grey-navy-';
export const isNavy = (fid: string): boolean => fid.startsWith(NAVY_PREFIX);

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const pt = (x: unknown): { x: number; z: number } | null => {
  const o = rec(x);
  return Number.isFinite(o.x) && Number.isFinite(o.z) ? { x: o.x as number, z: o.z as number } : null;
};
const MODES: readonly NavyMode[] = ['line', 'home', 'mend', 'rejoin'];

/** A kind's hull as drawn (columns): length, beam, and how far ahead of its drawing's origin its middle lies. */
export function hullOfKind(kind: NavyKind): { long: number; beam: number; mid: number } {
  const k = NAVY.kinds[kind], rig = rigOf('frigate', k.look);
  // (As sailing.ts's PAST_RIG for the frigate: its rudder astern, its beak ahead, its wales abeam.)
  const bow = (rig.bow + 0.1) * k.scale, stern = (rig.stern - 0.17) * k.scale;
  return { long: bow - stern, beam: (2 * rig.halfBeam + 0.06) * k.scale, mid: (bow + stern) / 2 };
}

/** Masts shot away with `taken` of `of` hits. */
export const mastsLost = (taken: number, of: number): number => NAVY.masts.filter((m) => taken >= of * m).length;

/** Callers (World 11's lookouts): the navy on this context. */
const navies = new WeakMap<Ctx, Navy>();
export const navyOf = (ctx: Ctx): Navy | null => navies.get(ctx) ?? null;
/** A lookout at (x, z) calls the nearest Grey Court patrol there. False: no navy, or none free to come. */
export const callPatrol = (ctx: Ctx, x: number, z: number): boolean => navies.get(ctx)?.call(x, z) ?? false;

function readShip(v: unknown): NavyShip | null {
  const o = rec(v);
  const kind = o.kind === 'line' ? 'line' : o.kind === 'frigate' ? 'frigate' : null;
  if (!kind || typeof o.patrol !== 'string' || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return null;
  const sunk = o.sunk === true, of = NAVY.kinds[kind].hits;
  return {
    kind,
    patrol: o.patrol,
    slot: Math.max(0, Math.floor(num(o.slot, 0))),
    x: o.x as number,
    z: o.z as number,
    heading: num(o.heading, 0),
    taken: sunk ? of : Math.max(0, Math.min(of - 1, Math.floor(num(o.taken, 0)))),
    sunk,
    mode: MODES.includes(o.mode as NavyMode) ? (o.mode as NavyMode) : 'line',
  };
}

function readPatrol(v: unknown): Patrol | null {
  const o = rec(v);
  const route = (Array.isArray(o.route) ? o.route : []).map(pt).filter((p): p is { x: number; z: number } => !!p);
  const harbour = pt(o.harbour), w = rec(o.water), c = rec(o.called);
  if (!route.length || !harbour || !Number.isFinite(w.x) || !Number.isFinite(w.z)) return null;
  return {
    route,
    harbour,
    water: { x: w.x as number, z: w.z as number, r: Math.max(10, num(w.r, 100)) },
    leg: Math.max(0, Math.floor(num(o.leg, 0))) % route.length,
    called: Number.isFinite(c.x) && Number.isFinite(c.z) ? { x: c.x as number, z: c.z as number, at: num(c.at, 0) } : null,
    fight: false,
  };
}

/** A route's waters: round the middle of its points, past the furthest by NAVY.water. */
function watersOf(route: readonly { x: number; z: number }[], harbour: { x: number; z: number }): { x: number; z: number; r: number } {
  const all = [...route, harbour];
  const x = all.reduce((a, p) => a + p.x, 0) / all.length, z = all.reduce((a, p) => a + p.z, 0) / all.length;
  return { x, z, r: Math.max(...all.map((p) => Math.hypot(p.x - x, p.z - z))) + NAVY.water };
}

export default defineRules<NavyBag, Navy>({
  name: 'grey-navy',
  read(saved) {
    const o = rec(saved);
    const patrols: Record<string, Patrol> = {};
    for (const [id, p] of Object.entries(rec(o.patrols))) {
      const r = readPatrol(p);
      if (r) patrols[id] = r;
    }
    const ships: Record<string, NavyShip> = {};
    for (const [id, s] of Object.entries(rec(o.ships))) {
      const r = readShip(s);
      if (r && patrols[r.patrol]) ships[id] = r;
    }
    return { laid: o.laid === true, patrols, ships, mission: typeof o.mission === 'string' && patrols[o.mission] ? o.mission : null, gunnery: o.gunnery === true };
  },
  install({ ctx, bag, seed }) {
    pageOpens(ctx);
    const s = ctx.s;
    let told: NavyTold[] = [];
    /** Not saved: each ship's way and the side it last veered to round land; each patrol's ships seen last tick. */
    let claims: FoeClaim[] = [];
    let mends = 0, mustered = -Infinity;
    const tell = (what: NavyTold['what'], ship: string | null, patrol: string | null, x: number, z: number, n?: number): void => {
      told.push({ what, at: s.played, ship, patrol, x, z, ...(n === undefined ? {} : { n }) });
    };
    const dims = { frigate: hullOfKind('frigate'), line: hullOfKind('line') };
    const ofHits = (sh: NavyShip): number => NAVY.kinds[sh.kind].hits;
    const all = (patrol: string): NavyShip[] => Object.values(bag.ships).filter((sh) => sh.patrol === patrol);
    const afloat = (): [string, NavyShip][] => Object.entries(bag.ships).filter(([, sh]) => !sh.sunk);

    // ── the water and the helm (../helmsman.ts) ──
    const helm = helmsman<NavyKind>(ctx, dims, NAVY.room, (id) => NAVY_PREFIX + id);
    const { wet, fits, openNear, ways } = helm;
    /** Lays a patrol and its ships. */
    const layPatrol = (id: string, route: { x: number; z: number }[], harbour: { x: number; z: number }, water: { x: number; z: number; r: number } | null, ships: { kind: NavyKind; x: number; z: number; heading: number; taken?: number; mode?: NavyMode }[]): void => {
      for (const k of Object.keys(bag.ships)) if (bag.ships[k]!.patrol === id) delete bag.ships[k];
      bag.patrols[id] = { route, harbour, water: water ?? watersOf(route, harbour), leg: route.length > 1 ? 1 : 0, called: null, fight: false };
      ships.forEach((sh, slot) => {
        const of = NAVY.kinds[sh.kind].hits;
        bag.ships[`${id}-${slot}`] = { kind: sh.kind, patrol: id, slot, x: sh.x, z: sh.z, heading: sh.heading, taken: Math.max(0, Math.min(of - 1, Math.floor(sh.taken ?? 0))), sunk: false, mode: sh.mode ?? 'line' };
      });
      ctx.emit('changed', null);
    };

    /** The world's patrols, once, when its water is the chart's (each point moved to open water). */
    const layWorld = (): void => {
      if (bag.laid || !helm.known()) return;
      const p0 = NAVY.patrols[0]!;
      if (!wet(p0.route[0]![0], p0.route[0]![1]) || !wet(p0.harbour[0] - 30, p0.harbour[1])) return;
      // (Fighting 48) Never before her eyes: they wait.
      if (NAVY.patrols.some((p) => !mayBeLaid(ctx, p.route[0]![0], p.route[0]![1], 8))) return;
      bag.laid = true;
      for (const p of NAVY.patrols) {
        if (bag.patrols[p.id]) continue;
        const route = p.route.map(([x, z]) => openNear(x, z)).filter((q): q is { x: number; z: number } => !!q);
        const harbour = openNear(p.harbour[0], p.harbour[1], 3);
        if (!route.length || !harbour) continue;
        const lead = route[0]!, next = route[1 % route.length]!;
        const h = headingOf(next.x - lead.x, next.z - lead.z);
        layPatrol(p.id, route, harbour, null, p.ships.map((kind, slot) => {
          const at = slot === 0 ? lead : stationOf(lead, h, slot);
          const q = fits(kind, at.x, at.z, h) ? at : (openNear(at.x, at.z, 3) ?? lead);
          return { kind, x: q.x, z: q.z, heading: h };
        }));
      }
      ctx.emit('changed', null);
    };

    /** An escort's place in formation round its leader at (x, z), bow `h`. */
    const stationOf = (lead: { x: number; z: number }, h: number, slot: number): { x: number; z: number } => {
      const [ac, al] = NAVY.formation[Math.min(NAVY.formation.length, Math.max(1, slot)) - 1]!;
      const [fx, fz] = directionOf(h);
      return { x: lead.x + fx * al - fz * ac, z: lead.z + fz * al + fx * ac };
    };

    // ── a ship's way ──
    /** Its pace now: its kind's, less a share for each mast shot away. */
    const paceOf = (sh: NavyShip): number => NAVY.kinds[sh.kind].speed * (1 - NAVY.mastPace * mastsLost(sh.taken, ofHits(sh)));
    const steer = (id: string, sh: NavyShip, want: number, pace: number, dt: number): void => helm.steer(id, sh, want, pace, NAVY.kinds[sh.kind].turn, dt);
    const sailTo = (id: string, sh: NavyShip, to: { x: number; z: number }, pace: number, dt: number): number => helm.sailTo(id, sh, to, pace, NAVY.kinds[sh.kind].turn, dt);

    /** Her weakest ship it sees within `r` of (x, z): fewest hits left, then nearest. */
    const weakest = (ships: readonly SeenShip[], x: number, z: number, r: number): SeenShip | null => {
      let best: SeenShip | null = null, left = Infinity, d = Infinity;
      for (const o of ships) {
        const dd = Math.hypot(o.x - x, o.z - z);
        if (dd > r) continue;
        const h = hullLeft(ctx, o.craft);
        // (Fighting 29) Her ship staying in one place is everybody's mark before any other.
        const l = (h ? h.of - h.hits : 1) - (liesStill(ctx, o.key) ? 1000 : 0);
        if (l < left - 1e-9 || (Math.abs(l - left) < 1e-9 && dd < d)) [best, left, d] = [o, l, dd];
      }
      return best;
    };
    const inWater = (p: Patrol, x: number, z: number): boolean => Math.hypot(x - p.water.x, z - p.water.z) <= p.water.r;

    /** Its fight: each ship in the line at its station round her weakest, its side to her. */
    const fightStation = (id: string, sh: NavyShip, target: SeenShip, from: { x: number; z: number }, n: number, dt: number): void => {
      const k = NAVY.kinds[sh.kind];
      const stand = k.arms.reach - k.stand;
      const base = headingOf(from.x - target.x, from.z - target.z);
      const fan = NAVY.fan[n % NAVY.fan.length]!;
      const [dx, dz] = directionOf(base + fan);
      const at = { x: target.x + dx * stand, z: target.z + dz * stand };
      const d = Math.hypot(at.x - sh.x, at.z - sh.z);
      const pace = paceOf(sh);
      // (Fighting 29) The first of the line never backs away: come in under its guns and it stands there, its side to her.
      const stands = n === 0 && Math.hypot(target.x - sh.x, target.z - sh.z) <= stand + NAVY.station;
      if (d > NAVY.station && !stands) {
        steer(id, sh, aroundHer(sh, target, at, stand), pace, dt);
        return;
      }
      // At its station: its side to her, bent toward her or away to keep its distance, under easy sail.
      const b = headingOf(target.x - sh.x, target.z - sh.z);
      const a = (b + 90) % 360, c = (b + 270) % 360;
      const side = Math.abs(turnFrom(sh.heading, a)) <= Math.abs(turnFrom(sh.heading, c)) ? a : c;
      const off = Math.hypot(target.x - sh.x, target.z - sh.z) - stand;
      const bend = Math.max(stands ? 0 : -30, Math.min(30, off * 15));
      steer(id, sh, (side + Math.sign(turnFrom(side, b)) * bend + 360) % 360, pace * 0.4, dt);
    };

    /** The Court's gunnery, the first frigate she sinks: every ship of hers near it takes a level of Guns. */
    const teach = (x: number, z: number, seen: readonly SeenShip[]): void => {
      bag.gunnery = true;
      let n = 0;
      const up = s.sea?.up;
      if (up) {
        for (const o of seen) {
          if (Math.hypot(o.x - x, o.z - z) > NAVY.lose) continue;
          const key = craftUpKey(o.craft);
          if (key === null) continue;
          const l = levelsOf(up, key);
          if (l.guns >= UPGRADE_TOP) continue;
          up[key] = { ...l, guns: Math.min(UPGRADE_TOP, l.guns + NAVY.gunnery) };
          n++;
        }
      }
      tell('gunnery', null, null, x, z, n);
    };

    /** One of its ships is struck by a ball of hers. */
    const struck = (fid: string): void => {
      const id = fid.slice(NAVY_PREFIX.length), sh = bag.ships[id];
      if (!sh || sh.sunk) return;
      sh.taken++;
      // (Fighting 46) Struck while it keeps out of a siege, its patrol answers.
      if (bag.patrols[sh.patrol]?.fight === false && provoked(ctx, sh.patrol, sh.x, sh.z)) bag.patrols[sh.patrol]!.fight = true;
      // (Her first blow on the Court is her mission too, if no patrol has seen her yet: a limping ship caught alone.)
      if (bag.mission === null && !isSent(sh.patrol)) bag.mission = sh.patrol;
      if (sh.taken >= ofHits(sh)) {
        sh.sunk = true;
        sh.taken = ofHits(sh);
        const w = NAVY.kinds[sh.kind].wreck;
        for (let i = 0; i < w.pieces; i++) {
          const a = rand(seed, 'grey-navy', id, i) * Math.PI * 2 + (i * Math.PI * 2) / w.pieces;
          let x = sh.x + Math.cos(a) * (i === 0 ? 0.4 : 1.6), z = sh.z + Math.sin(a) * (i === 0 ? 0.4 : 1.6);
          if (!wet(x, z)) [x, z] = [sh.x, sh.z];
          leaveWreck(ctx, x, z, { gold: w.gold, blocks: w.blocks }, 'foe', i === 0 && sh.kind === 'line' ? 'warship' : undefined);
        }
        tell('sunk', id, sh.patrol, sh.x, sh.z);
        if (sh.kind === 'frigate' && !bag.gunnery && !isSent(sh.patrol)) teach(sh.x, sh.z, shipsSeen(ctx).filter((o) => !goneOf(ctx, o.craft)));
      }
      ctx.emit('changed', null);
    };

    const view = (id: string, sh: NavyShip): NavyView => ({ ...sh, id, of: ofHits(sh), masts: mastsLost(sh.taken, ofHits(sh)), way: ways.get(id) ?? 0 });

    const claimOf = (id: string, sh: NavyShip, prefer: string | null): FoeClaim => {
      const k = NAVY.kinds[sh.kind], p = bag.patrols[sh.patrol];
      return {
        id: NAVY_PREFIX + id,
        x: sh.x,
        z: sh.z,
        heading: sh.heading,
        r: dims[sh.kind].beam * 0.75,
        long: dims[sh.kind].long,
        beam: dims[sh.kind].beam,
        hits: ofHits(sh),
        taken: sh.taken,
        afloat: true,
        ...(p && !p.fight && !isSent(sh.patrol) && staysOut(ctx, sh.x, sh.z) ? {} : { armed: k.arms }),
        moves: 'drift',
        home: p?.water ?? null,
        muzzle: SEA_Y + 0.55 * k.scale,
        prefer,
      };
    };
    /** Who each patrol's guns are laid on this tick (her weakest), by patrol. */
    const targets = new Map<string, string | null>();
    const rebuild = (): void => {
      claims = afloat().map(([id, sh]) => claimOf(id, sh, sh.mode === 'line' ? (targets.get(sh.patrol) ?? null) : null));
    };

    ctx.claimFoes('grey-navy', () => claims, struck, {
      moved(fid, x, z, heading) {
        const sh = bag.ships[fid.slice(NAVY_PREFIX.length)];
        if (sh && !sh.sunk) Object.assign(sh, { x, z, heading });
      },
    });
    rebuild();

    const api: Navy = {
      ships: () => Object.entries(bag.ships).map(([id, sh]) => view(id, sh)),
      ship: (id) => (bag.ships[id] ? view(id, bag.ships[id]!) : null),
      get patrols() {
        return bag.patrols;
      },
      inSight(x, z) {
        let best: string | null = null, d = Infinity;
        for (const [, sh] of afloat()) {
          const dd = Math.hypot(sh.x - x, sh.z - z);
          if (dd <= NAVY.sight + 14 && dd < d) [best, d] = [sh.patrol, dd];
        }
        return best === null ? [] : Object.entries(bag.ships).filter(([, sh]) => sh.patrol === best).sort((a, b) => a[1].slot - b[1].slot).map(([id, sh]) => view(id, sh));
      },
      get told() {
        return told;
      },
      mission() {
        const id = bag.mission;
        if (!id) return null;
        const mine = Object.values(bag.ships).filter((sh) => sh.patrol === id);
        const frigates = mine.filter((sh) => sh.kind === 'frigate');
        const left = frigates.filter((sh) => !sh.sunk).length, line = mine.some((sh) => sh.kind === 'line' && !sh.sunk);
        if (!left && !line) return null;
        const lead = mine.filter((sh) => !sh.sunk).sort((a, b) => a.slot - b.slot)[0]!;
        return { patrol: id, frigates: left, of: frigates.length, line, at: { x: lead.x, z: lead.z } };
      },
      lay(id, o) {
        layPatrol(id, o.route.map((p) => ({ x: p.x, z: p.z })), { ...o.harbour }, o.water ?? null, o.ships);
        rebuild();
      },
      chase(id, x, z) {
        const p = bag.patrols[id];
        if (p && !p.fight) p.called = { x, z, at: s.played };
      },
      clear(id) {
        if (!bag.patrols[id]) return;
        delete bag.patrols[id];
        for (const k of Object.keys(bag.ships)) if (bag.ships[k]!.patrol === id) delete bag.ships[k];
        rebuild();
        ctx.emit('changed', null);
      },
      call(x, z) {
        let best: Patrol | null = null, bestId = '', d = Infinity;
        for (const [pid, p] of Object.entries(bag.patrols)) {
          if (p.fight || isSent(pid)) continue;
          const lead = afloat().filter(([, sh]) => sh.patrol === pid && sh.mode === 'line').sort((a, b) => a[1].slot - b[1].slot)[0]?.[1];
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
    navies.set(ctx, api);
    // A Grey Court lookout that sees her calls its nearest patrol to where she is.
    answerTowerCalls(ctx, (call) => {
      if (call.people === 'grey-court') api.call(call.her.x, call.her.z);
    });

    return {
      api,
      tick(dt) {
        const t = s.played;
        let changed = false;
        if (!bag.laid) layWorld();
        if (told.length && told[0]!.at < t - KEPT) told = told.filter((x) => x.at >= t - KEPT);
        const ships = afloat();
        if (!ships.length) {
          if (claims.length) rebuild();
          return false;
        }
        const seen = shipsSeen(ctx).filter((o) => !goneOf(ctx, o.craft));
        mends += dt;
        const mendNow = mends >= NAVY.mend;
        if (mendNow) mends -= NAVY.mend;
        targets.clear();
        // (Fighting 29) A patrol at peace is as strong as her fleet asks for: a frigate more puts out of its harbour.
        const muster = t - mustered >= MUSTER.every ? moreFor(MUSTER.court, strengthOf(ctx)) : 0;
        if (t - mustered >= MUSTER.every) mustered = t;
        for (const [pid, p] of Object.entries(bag.patrols)) {
          const mine = ships.filter(([, sh]) => sh.patrol === pid).sort((a, b) => a[1].slot - b[1].slot);
          if (!mine.length) continue;
          const inLine = mine.filter(([, sh]) => sh.mode === 'line');
          const near = (r: number): SeenShip[] => seen.filter((o) => inWater(p, o.x, o.z) && inLine.some(([, sh]) => Math.hypot(o.x - sh.x, o.z - sh.z) <= r));
          // A fight begins when she is seen, and is over when she is gone from it.
          if (p.fight && !isSent(pid) && breaksOff(ctx, inLine.map(([, sh]) => sh), NAVY.kinds.line.arms.reach)) p.fight = false;
          const lead0 = (inLine[0] ?? mine[0]!)[1], out = !p.fight && !isSent(pid) && staysOut(ctx, lead0.x, lead0.z);
          if (!p.fight && !out && inLine.length && near(NAVY.sight).length) {
            p.fight = true;
            p.called = null;
            const lead = inLine[0]![1];
            tell('seen', null, pid, lead.x, lead.z);
            if (bag.mission === null && !isSent(pid)) {
              bag.mission = pid;
              tell('first-seen', null, pid, lead.x, lead.z);
            }
            changed = true;
          } else if (p.fight && (!inLine.length || !near(NAVY.lose).length)) {
            p.fight = false;
            // Back to its route: the nearest point of it.
            const lead = (inLine[0] ?? mine[0]!)[1];
            let best = 0, bd = Infinity;
            p.route.forEach((q, i) => {
              const dd = Math.hypot(q.x - lead.x, q.z - lead.z);
              if (dd < bd) [best, bd] = [i, dd];
            });
            p.leg = best;
          }
          const centre = inLine.length ? { x: inLine.reduce((a, [, sh]) => a + sh.x, 0) / inLine.length, z: inLine.reduce((a, [, sh]) => a + sh.z, 0) / inLine.length } : mine[0]![1];
          // (Fighting 29) A ship of its own limping away is covered: their guns turn on the ship of hers nearest it.
          const hurt = p.fight && p.cover && t < p.cover.till ? bag.ships[p.cover.ship] : undefined;
          const target = !p.fight ? null : ((hurt && !hurt.sunk ? nearestTo(near(NAVY.lose), hurt) : null) ?? weakest(near(NAVY.lose), centre.x, centre.z, Infinity));
          targets.set(pid, target?.key ?? null);
          if (muster > 0 && !p.fight && NAVY.patrols.some((q) => q.id === pid && all(pid).length < q.ships.length + muster) && all(pid).every((sh) => !sh.sunk) && !near(MUSTER.off).length) {
            const slot = all(pid).length, out = openNear(p.harbour.x, p.harbour.z, 3);
            // (Fighting 48: and never before her eyes.)
            if (out && mayBeLaid(ctx, out.x, out.z, 4) && !seen.some((o) => Math.hypot(o.x - out.x, o.z - out.z) < MUSTER.off)) {
              const l = inLine[0]?.[1] ?? out;
              bag.ships[`${pid}-${slot}`] = { kind: 'frigate', patrol: pid, slot, x: out.x, z: out.z, heading: headingOf(l.x - out.x, l.z - out.z), taken: 0, sunk: false, mode: 'rejoin' };
              changed = true;
            }
          }
          // Its leader: the first in the line (the ship of the line while it sails).
          const lead = inLine[0];
          const cruise = Math.min(...inLine.map(([, sh]) => paceOf(sh))) * (isSent(pid) ? 1.6 : NAVY.cruise);
          let escort = 0;
          for (const [id, sh] of mine) {
            const of = ofHits(sh);
            // What it is about.
            if (sh.mode === 'line' && !isSent(pid) && of - sh.taken <= of * NAVY.withdraw) {
              sh.mode = 'home';
              p.cover = { ship: id, till: t + NAVY.cover };
              tell('withdraws', id, pid, sh.x, sh.z);
              changed = true;
            } else if (sh.mode === 'home' && Math.hypot(p.harbour.x - sh.x, p.harbour.z - sh.z) <= 4 + sh.slot * 4) {
              sh.mode = 'mend';
              changed = true;
            } else if (sh.mode === 'mend' && mendNow) {
              sh.taken = Math.max(0, sh.taken - 1);
              if (sh.taken === 0) {
                sh.mode = 'rejoin';
                tell('mended', id, pid, sh.x, sh.z);
              }
              changed = true;
            } else if (sh.mode === 'rejoin') {
              const l = lead && lead[0] !== id ? lead[1] : null;
              if (!l || Math.hypot(l.x - sh.x, l.z - sh.z) <= 12) {
                sh.mode = 'line';
                changed = true;
              }
            }
            // Where it goes.
            if (sh.mode === 'mend') {
              ways.set(id, 0);
              continue;
            }
            if (sh.mode === 'home') {
              // Its berth in harbour, a little apart from the others'.
              const [hx, hz] = directionOf(sh.slot * 90);
              const berth = { x: p.harbour.x + hx * sh.slot * 4, z: p.harbour.z + hz * sh.slot * 4 };
              sailTo(id, sh, wet(berth.x, berth.z) ? berth : p.harbour, paceOf(sh), dt);
              continue;
            }
            if (sh.mode === 'rejoin') {
              const l = lead && lead[0] !== id ? lead[1] : null;
              sailTo(id, sh, l ?? p.route[p.leg]!, paceOf(sh), dt);
              continue;
            }
            if (target) {
              fightStation(id, sh, target, lead![1], lead![0] === id ? 0 : ++escort, dt);
              continue;
            }
            if (lead && lead[0] !== id) {
              // An escort holds its place in formation round its leader.
              escort++;
              const at = stationOf(lead[1], lead[1].heading, escort);
              const d = Math.hypot(at.x - sh.x, at.z - sh.z);
              if (d > NAVY.station) sailTo(id, sh, at, Math.min(paceOf(sh), cruise + d * 0.25), dt);
              else steer(id, sh, lead[1].heading, Math.min(paceOf(sh), cruise + d * 0.25), dt);
              continue;
            }
            // The leader: its route, or where a lookout called it.
            if (p.called && (t - p.called.at > NAVY.called || Math.hypot(p.called.x - sh.x, p.called.z - sh.z) <= NAVY.arrive)) p.called = null;
            // (Fighting 46) A siege of a great place has begun there: it keeps out of it.
            const goal = out ? outOf(ctx, [p.harbour, ...p.route]) : (p.called ?? p.route[p.leg]!);
            const d = sailTo(id, sh, goal, isSent(pid) ? cruise : out || p.called ? paceOf(sh) : cruise, dt);
            if (!out && !p.called && d <= 6) p.leg = (p.leg + 1) % p.route.length;
          }
        }
        rebuild();
        return changed;
      },
    };
  },
});
