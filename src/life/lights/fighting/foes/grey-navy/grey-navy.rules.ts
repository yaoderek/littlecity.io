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

import { rand } from '@/core/rand';
import { goneOf, shipsSeen, type FoeArms, type FoeClaim, type SeenShip } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { craftUpKey, levelsOf, UPGRADE_TOP } from '@/empire/lights/sea/upgrades';
import { directionOf, headingOf, hullGap, turnFrom, type HullBox } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { SEA_Y } from '@/core/grid';
import { GREY_LOOK, rigOf } from '@/parts/actors/ships/rig';
import { boxOfShip, hullLeft } from '../../duel/duel.rules';
import { answerTowerCalls } from '../../towers/towers.rules';
import { leaveWreck } from '../../wreckage/wreckage.rules';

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
    frigate: { hits: 60, arms: { reach: 17, volley: 4, lay: 2, wait: 11, reload: 10 }, speed: 2.25, turn: 32, look: GREY_LOOK.frigate, scale: 1, stand: 2.5, wreck: { pieces: 3, gold: 80, blocks: 6 } },
    line: { hits: 140, arms: { reach: 19, volley: 6, lay: 2.4, wait: 13, reload: 12 }, speed: 1.8, turn: 20, look: GREY_LOOK.line, scale: 1.08, stand: 2, wreck: { pieces: 5, gold: 120, blocks: 10 } },
  } as Record<NavyKind, KindDef>,
  /** A ship of hers within this many columns of one of its ships (inside its waters): the patrol has seen her. */
  sight: 32,
  /** No ship of hers within this many columns of any of its ships in the fight: the fight is over. */
  lose: 46,
  /** Columns past the furthest point of its route its waters reach (it chases her no further; the duel's home). */
  water: 40,
  /** Share of its slowest ship's pace a patrol cruises at. */
  cruise: 0.7,
  /** Share of its hull left at which a ship leaves the fight for its harbour. */
  withdraw: 0.4,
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
  /** Its fleet's stations in a fight: degrees round her from the line toward the patrol's middle, by slot. */
  fan: [0, -32, 32, 62],
  /** Formation while patrolling: [across, along] the leader's bow (columns), by escort slot. */
  formation: [[0, 10], [-6, -6], [6, -6], [0, -14]] as readonly (readonly [number, number])[],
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
  /** A lookout calls the nearest patrol to (x, z): false if none is free to come. */
  call(x: number, z: number): boolean;
  /** For tests and scenes: the world's patrols laid now if the world is the Empire's. */
  readonly laid: boolean;
}

const KEPT = 8;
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
    const s = ctx.s;
    let told: NavyTold[] = [];
    /** Not saved: each ship's way and the side it last veered to round land; each patrol's ships seen last tick. */
    const ways = new Map<string, number>();
    const veers = new Map<string, number>();
    let claims: FoeClaim[] = [];
    let mends = 0;
    const tell = (what: NavyTold['what'], ship: string | null, patrol: string | null, x: number, z: number, n?: number): void => {
      told.push({ what, at: s.played, ship, patrol, x, z, ...(n === undefined ? {} : { n }) });
    };
    const dims = { frigate: hullOfKind('frigate'), line: hullOfKind('line') };
    const boxOf = (sh: Pick<NavyShip, 'kind' | 'x' | 'z' | 'heading'>, x = sh.x, z = sh.z, heading = sh.heading): HullBox => ({ x, z, heading, long: dims[sh.kind].long, beam: dims[sh.kind].beam });
    const ofHits = (sh: NavyShip): number => NAVY.kinds[sh.kind].hits;
    const afloat = (): [string, NavyShip][] => Object.entries(bag.ships).filter(([, sh]) => !sh.sunk);

    // ── the water ──
    const sea = (): ((x: number, z: number) => boolean) | null => craftSea(ctx.isWater, ctx.world);
    const wet = (x: number, z: number): boolean => {
      const w = sea();
      return !!w && w(Math.floor(x), Math.floor(z));
    };
    /** Its whole hull on water at (x, z), bow `h`. */
    const fits = (kind: NavyKind, x: number, z: number, h: number): boolean => {
      const { long, beam } = dims[kind];
      const [fx, fz] = directionOf(h);
      for (const a of [-0.5, -0.25, 0, 0.25, 0.5])
        for (const b of [-0.5, 0, 0.5]) {
          const px = x + fx * a * long - fz * b * beam, pz = z + fz * a * long + fx * b * beam;
          if (!wet(px, pz)) return false;
        }
      return true;
    };
    /** Open water (no land within `r`) nearest (x, z), within 40 columns; null: none. */
    const openNear = (x: number, z: number, r = 5): { x: number; z: number } | null => {
      const open = (px: number, pz: number): boolean => {
        for (let dz = -r; dz <= r; dz += 1) for (let dx = -r; dx <= r; dx += 1) if (dx * dx + dz * dz <= r * r && !wet(px + dx, pz + dz)) return false;
        return true;
      };
      for (let d = 0; d <= 40; d += 2) {
        const n = d ? Math.ceil((d * Math.PI) / 2) : 1;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const px = Math.floor(x + d * Math.cos(a)) + 0.5, pz = Math.floor(z + d * Math.sin(a)) + 0.5;
          if (open(px, pz)) return { x: px, z: pz };
        }
      }
      return null;
    };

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
      if (bag.laid || !sea()) return;
      const p0 = NAVY.patrols[0]!;
      if (!wet(p0.route[0]![0], p0.route[0]![1]) || !wet(p0.harbour[0] - 30, p0.harbour[1])) return;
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
    /** Room for its hull at `next` from every other hull afloat (its own fleet's, hers), or no nearer than now. */
    const roomy = (id: string, sh: NavyShip, next: HullBox, seen: readonly SeenShip[]): boolean => {
      const now = boxOf(sh);
      const ok = (b: HullBox): boolean => {
        if (Math.abs(b.x - next.x) > 14 || Math.abs(b.z - next.z) > 14) return true;
        const g = hullGap(next, b);
        return g >= NAVY.room || g >= hullGap(now, b) - 1e-9;
      };
      for (const [oid, o] of afloat()) if (oid !== id && !ok(boxOf(o))) return false;
      for (const o of seen) if (!ok(boxOfShip(o))) return false;
      return true;
    };
    /**
     * Steers it toward `want` (a heading), round land: the first heading near it (veering the way it last veered)
     * with its hull on water three and six columns on; turns at its rate and makes `pace` if its hull fits there.
     */
    const steer = (id: string, sh: NavyShip, want: number, pace: number, dt: number, seen: readonly SeenShip[]): void => {
      const k = NAVY.kinds[sh.kind];
      const v = veers.get(id) ?? 1;
      let go = want;
      for (const off of [0, 20, 40, 60, 90, 120, 150, 180]) {
        const hs = off === 0 ? [want] : [want + off * v, want - off * v];
        const h = hs.find((c) => {
          const [dx, dz] = directionOf(c);
          return fits(sh.kind, sh.x + dx * 3, sh.z + dz * 3, c) && fits(sh.kind, sh.x + dx * 6, sh.z + dz * 6, c);
        });
        if (h !== undefined) {
          go = (h + 360) % 360;
          if (off) veers.set(id, Math.sign(turnFrom(want, go)) || v);
          break;
        }
      }
      const turn = turnFrom(sh.heading, go);
      const h = (sh.heading + Math.sign(turn) * Math.min(Math.abs(turn), k.turn * dt) + 360) % 360;
      if (fits(sh.kind, sh.x, sh.z, h) || !fits(sh.kind, sh.x, sh.z, sh.heading)) sh.heading = h;
      let way = 0;
      if (pace > 0) {
        const [dx, dz] = directionOf(sh.heading);
        const nx = sh.x + dx * pace * dt, nz = sh.z + dz * pace * dt;
        if (fits(sh.kind, nx, nz, sh.heading) && roomy(id, sh, boxOf(sh, nx, nz), seen)) {
          sh.x = nx;
          sh.z = nz;
          way = pace;
        }
      }
      ways.set(id, way);
    };
    /** Toward a point: full `pace` till near, then easing in. */
    const sailTo = (id: string, sh: NavyShip, to: { x: number; z: number }, pace: number, dt: number, seen: readonly SeenShip[]): number => {
      const d = Math.hypot(to.x - sh.x, to.z - sh.z);
      if (d < 0.6) {
        ways.set(id, 0);
        return d;
      }
      steer(id, sh, headingOf(to.x - sh.x, to.z - sh.z), Math.min(pace, 0.4 + d * 0.6), dt, seen);
      return d;
    };

    /** Her weakest ship it sees within `r` of (x, z): fewest hits left, then nearest. */
    const weakest = (ships: readonly SeenShip[], x: number, z: number, r: number): SeenShip | null => {
      let best: SeenShip | null = null, left = Infinity, d = Infinity;
      for (const o of ships) {
        const dd = Math.hypot(o.x - x, o.z - z);
        if (dd > r) continue;
        const h = hullLeft(ctx, o.craft);
        const l = h ? h.of - h.hits : 1;
        if (l < left - 1e-9 || (Math.abs(l - left) < 1e-9 && dd < d)) [best, left, d] = [o, l, dd];
      }
      return best;
    };
    const inWater = (p: Patrol, x: number, z: number): boolean => Math.hypot(x - p.water.x, z - p.water.z) <= p.water.r;

    /** Its fight: each ship in the line at its station round her weakest, its side to her. */
    const fightStation = (id: string, sh: NavyShip, target: SeenShip, centre: { x: number; z: number }, n: number, dt: number, seen: readonly SeenShip[]): void => {
      const k = NAVY.kinds[sh.kind];
      const stand = k.arms.reach - k.stand;
      const base = headingOf(centre.x - target.x, centre.z - target.z);
      const fan = sh.kind === 'line' ? 0 : NAVY.fan[Math.min(NAVY.fan.length - 1, 1 + (n % (NAVY.fan.length - 1)))]!;
      const [dx, dz] = directionOf(base + fan);
      const at = { x: target.x + dx * stand, z: target.z + dz * stand };
      const d = Math.hypot(at.x - sh.x, at.z - sh.z);
      const pace = paceOf(sh);
      if (d > NAVY.station) {
        steer(id, sh, headingOf(at.x - sh.x, at.z - sh.z), pace, dt, seen);
        return;
      }
      // At its station: its side to her, bent toward her or away to keep its distance, under easy sail.
      const b = headingOf(target.x - sh.x, target.z - sh.z);
      const a = (b + 90) % 360, c = (b + 270) % 360;
      const side = Math.abs(turnFrom(sh.heading, a)) <= Math.abs(turnFrom(sh.heading, c)) ? a : c;
      const off = Math.hypot(target.x - sh.x, target.z - sh.z) - stand;
      const bend = Math.max(-30, Math.min(30, off * 15));
      steer(id, sh, (side + Math.sign(turnFrom(side, b)) * bend + 360) % 360, pace * 0.4, dt, seen);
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
      // (Her first blow on the Court is her mission too, if no patrol has seen her yet: a limping ship caught alone.)
      if (bag.mission === null) bag.mission = sh.patrol;
      if (sh.taken >= ofHits(sh)) {
        sh.sunk = true;
        sh.taken = ofHits(sh);
        const w = NAVY.kinds[sh.kind].wreck;
        for (let i = 0; i < w.pieces; i++) {
          const a = rand(seed, 'grey-navy', id, i) * Math.PI * 2 + (i * Math.PI * 2) / w.pieces;
          let x = sh.x + Math.cos(a) * (i === 0 ? 0.4 : 1.6), z = sh.z + Math.sin(a) * (i === 0 ? 0.4 : 1.6);
          if (!wet(x, z)) [x, z] = [sh.x, sh.z];
          leaveWreck(ctx, x, z, { gold: w.gold, blocks: w.blocks });
        }
        tell('sunk', id, sh.patrol, sh.x, sh.z);
        if (sh.kind === 'frigate' && !bag.gunnery) teach(sh.x, sh.z, shipsSeen(ctx).filter((o) => !goneOf(ctx, o.craft)));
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
        armed: k.arms,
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
      call(x, z) {
        let best: Patrol | null = null, bestId = '', d = Infinity;
        for (const [pid, p] of Object.entries(bag.patrols)) {
          if (p.fight) continue;
          const lead = afloat().filter(([, sh]) => sh.patrol === pid && sh.mode === 'line').sort((a, b) => a[1].slot - b[1].slot)[0]?.[1];
          if (!lead) continue;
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
        for (const [pid, p] of Object.entries(bag.patrols)) {
          const mine = ships.filter(([, sh]) => sh.patrol === pid).sort((a, b) => a[1].slot - b[1].slot);
          if (!mine.length) continue;
          const inLine = mine.filter(([, sh]) => sh.mode === 'line');
          const near = (r: number): SeenShip[] => seen.filter((o) => inWater(p, o.x, o.z) && inLine.some(([, sh]) => Math.hypot(o.x - sh.x, o.z - sh.z) <= r));
          // A fight begins when she is seen, and is over when she is gone from it.
          if (!p.fight && inLine.length && near(NAVY.sight).length) {
            p.fight = true;
            p.called = null;
            const lead = inLine[0]![1];
            tell('seen', null, pid, lead.x, lead.z);
            if (bag.mission === null) {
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
          const target = p.fight ? weakest(near(NAVY.lose), centre.x, centre.z, Infinity) : null;
          targets.set(pid, target?.key ?? null);
          // Its leader: the first in the line (the ship of the line while it sails).
          const lead = inLine[0];
          const cruise = Math.min(...inLine.map(([, sh]) => paceOf(sh))) * NAVY.cruise;
          let escort = 0;
          for (const [id, sh] of mine) {
            const of = ofHits(sh);
            // What it is about.
            if (sh.mode === 'line' && of - sh.taken <= of * NAVY.withdraw) {
              sh.mode = 'home';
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
              sailTo(id, sh, wet(berth.x, berth.z) ? berth : p.harbour, paceOf(sh), dt, seen);
              continue;
            }
            if (sh.mode === 'rejoin') {
              const l = lead && lead[0] !== id ? lead[1] : null;
              sailTo(id, sh, l ?? p.route[p.leg]!, paceOf(sh), dt, seen);
              continue;
            }
            if (target) {
              fightStation(id, sh, target, centre, sh.kind === 'line' ? 0 : escort++, dt, seen);
              continue;
            }
            if (lead && lead[0] !== id) {
              // An escort holds its place in formation round its leader.
              escort++;
              const at = stationOf(lead[1], lead[1].heading, escort);
              const d = Math.hypot(at.x - sh.x, at.z - sh.z);
              if (d > NAVY.station) sailTo(id, sh, at, Math.min(paceOf(sh), cruise + d * 0.25), dt, seen);
              else steer(id, sh, lead[1].heading, Math.min(paceOf(sh), cruise + d * 0.25), dt, seen);
              continue;
            }
            // The leader: its route, or where a lookout called it.
            if (p.called && (t - p.called.at > NAVY.called || Math.hypot(p.called.x - sh.x, p.called.z - sh.z) <= NAVY.arrive)) p.called = null;
            const goal = p.called ?? p.route[p.leg]!;
            const d = sailTo(id, sh, goal, p.called ? paceOf(sh) : cruise, dt, seen);
            if (!p.called && d <= 6) p.leg = (p.leg + 1) % p.route.length;
          }
        }
        rebuild();
        return changed;
      },
    };
  },
});
