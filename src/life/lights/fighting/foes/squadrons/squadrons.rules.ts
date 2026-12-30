// The enemy's squadrons of every size (Fighting 47): darts, gunboats, a ship of the line, a cruiser, a battleship. Pure.
// Owner: Fighting. What each does and who sails together: ./plan.ts. Drawn by ./squadrons.show.ts.
//
//   come    smoke or red sails far off, crossing her sea. They see her within MEET.notice columns with no land between
//   fight   each sails as its kind does (./plan.ts). A blow lies on the water before it falls: a round where every ball comes
//           down, set where she will be if she sails on. One blow at a time on any ship of hers, whoever's, and on hers at the
//           helm never one she could not sail out of (../../serpent/dodge.ts), nor from a ship off her screen (`seen`)
//   places  a turret, a bridge, a funnel, a mast each take hits of their own (`passes`: a ball on it strikes the hull with it),
//           and go: a turret is silent, without its bridge a ship lays its guns slower, without a funnel or a mast it sails slower
//   run     she sailed off without a shot that told (MEET.water), into a harbour or out of their sight: they turn for home. Turning
//           away early always works
//   sunk    it leaves its gold (PAY.warships)
//
// Solid as every raider is: steered by ../helmsman round land and every hull. Its turrets turn at the drawing's own speed
// (plan `turns`), so what she sees them do is what they do.
//
// When: the deck (../../../sea/met/deck) deals one thing at a time; these keep a clock of their own of open sea sailed
// (`bag.clock`, MEET.every), far from home. Whose: the Iron Fleet's in its own waters, else mostly the Red Sails'.
//
// Its bag (`state.content.warships`): squadrons met and won, the clock, what she was told once. A fight is not saved.

import { rand } from '@/core/rand';
import { atHelmOf, goneOf, type FoeClaim, type FoeCraft } from '@/empire/lights/fighting/foes';
import { claimWrecks } from '@/empire/lights/fighting/hulls';
import { reloadOf } from '@/empire/lights/fighting/tuning';
import { PAY } from '@/empire/lights/sea/pay';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf, headingOf, type HullBox } from '@/empire/voyage/sailing';
import { WARSHIPS, type WarGun, type WarshipKind, type WarshipSide } from '@/parts/actors/ships/warships/plan';
import { SLOTS } from '@/world/big/chart';
import { dealNow, joinDeck, type Her } from '../../../sea/met/deck/deck.rules';
import { bagOf, fightNear, gunsAboard, harbour, num, TAU, toward, whole, wildWater } from '../../../sea/met/kit/beast';
import { boxOfShip, hullLeft, hurtShip } from '../../duel/duel.rules';
import { roundOn } from '../../harpooners/blows';
import { seaTaken } from '../../mate/danger';
import { hullFrom, waysOut } from '../../serpent/dodge';
import { gunsOn, shipsNow, slowness, Told, Way, wrap, type Ship } from '../../wonder-fights/fights';
import { leaveWreck } from '../../wreckage/wreckage.rules';
import { joinSiege } from '../../siege/siege.rules';
import { helmsman, type Steered } from '../helmsman';
import { strengthOf } from '../muster';
import { BIG, hitsOf, KINDS, partShare, squadronFor, type Fires } from './plan';
import { mayGo, unseenSpot } from '@/empire/lights/shared/births';

export const MEET = {
  /** Seconds of open sea sailed between two squadrons (by the seed), and what a save that has met none has already. */
  every: [560, 780] as readonly [number, number],
  begun: 260,
  /** Seconds of play before the first. */
  hour: 2400,
  /** Columns from home: the small ones', the great ones'. */
  home: 110,
  homeBig: 170,
  /** From her as they appear; it is seen by them this near; how long they sail by. */
  from: [38, 64] as readonly [number, number],
  /** (Fighting 48) Off her bow, degrees, the way they are looked for first: past the edge of her picture, before her beam. */
  bow: 75,
  notice: 46,
  passes: 45,
  /** Columns from where she last struck one of them past which they let her go; from her, at which they do at once. */
  water: 48,
  lost: 60,
  /** Gone past this, or this long after turning for home and well off. */
  gone: 62,
  /** Seconds within which her guns are counted. */
  counts: 4,
  /** Seconds of calm on a ship after a blow, before the next is laid on it. */
  calm: 0.9,
  /** Seconds a ball is in the air. */
  flies: 1.2,
  room: 0.6,
  kept: 8,
  /** Columns from the Iron City within which the sea is its fleet's. */
  iron: 330,
} as const;

export type WarPhase = 'come' | 'fight' | 'run' | 'sunk';
export interface WarFall {
  x: number;
  z: number;
  r: number;
  /** Seconds after the rounds were laid it falls. */
  at: number;
  /** The gun of the plan, and which of its barrels (−1: all of them). */
  gun: number;
  barrel: number;
  fired: boolean;
  down: boolean;
}
export interface WarBlow {
  pt: number;
  on: string;
  fires: Fires;
  falls: WarFall[];
  struck: Record<string, number>;
}
export interface WarTurret {
  /** From its own bow toward port (radians), and how high. */
  yaw: number;
  raise: number;
}
export interface War extends Steered<WarshipKind> {
  id: string;
  i: number;
  side: WarshipSide;
  phase: WarPhase;
  pt: number;
  way: number;
  taken: number;
  of: number;
  hitAt: number;
  guns: WarTurret[];
  parts: Record<string, { taken: number; of: number }>;
  gone: string[];
  blow: WarBlow | null;
  light: WarBlow | null;
  /** Seconds of play at which its guns, and its small ones, are loaded. */
  ready: number;
  lightReady: number;
  /** Which way round her it goes, and when it turns about; a dart's run in or out. */
  round: 1 | -1;
  aboutAt: number;
  out: number;
  after: string | null;
  /** (Fighting 54, 55) Its name in the save of the battle it is of: the berth it lay asleep at, its place in the fleet sent. */
  berth?: string;
  /** (Fighting 55) Those it lies asleep with: struck, it wakes them all. */
  with?: string;
}
/** (Fighting 54) A warship lying asleep at a place's own pier: which berth, its middle and its bow. */
export interface Berth {
  id: string;
  kind: WarshipKind;
  side: WarshipSide;
  x: number;
  z: number;
  heading: number;
  /** (Fighting 55) Those of one water wake together (left out: all that lie asleep). */
  with?: string;
}
export interface Squadron {
  n: number;
  t: number;
  side: WarshipSide;
  at: { x: number; z: number };
  roused: boolean;
  /** A prepared scene's: laid before her, they sail by. */
  met: boolean;
  ships: War[];
  ending: 'won' | 'fled' | null;
  endAt: number;
  /** (Fighting 52) Sent out by a great battle: it comes on round the place, and lets her go only past its water. */
  sent: Sent | null;
}
/** (Fighting 52) A squadron sent out: whose, which ships, where the first lies and its course (the rest astern of it), and what it sails round. */
export interface Sent {
  side: WarshipSide;
  ships: readonly WarshipKind[];
  x: number;
  z: number;
  heading: number;
  /** The place it is of: its middle, the way round it (columns from the middle), and how far from the middle it follows her. */
  round: {
    x: number; z: number; r: number; water: number;
    /** (Fighting 55) The way to her through the place's own water, for one of theirs at `p`: where it steers now; 'shut': there is none, it keeps to its way round; null: straight at her. */
    lane?(p: Readonly<War>): { x: number; z: number } | 'shut' | null;
  };
  /** (Fighting 55) Each ship's name in the save (its `berth`), in their order. */
  names?: readonly string[];
}
export interface WarTold {
  what: 'sail' | 'horn' | 'blow' | 'gun' | 'ball' | 'splash' | 'part' | 'hit' | 'sunk' | 'won' | 'fled';
  at: number;
  x: number;
  z: number;
  id?: string;
  kind?: WarshipKind;
  part?: string;
  gun?: number;
  barrel?: number;
  her?: boolean;
  first?: boolean;
}
export type WarPrep = 'darts' | 'gunboats' | 'firstrate' | 'cruiser' | 'battleship';
const PREPS: Readonly<Record<WarPrep, readonly [WarshipSide, readonly WarshipKind[]]>> = {
  darts: ['red', ['dart', 'dart', 'dart']],
  gunboats: ['iron', ['gunboat', 'gunboat']],
  firstrate: ['red', ['firstrate', 'gunboat', 'dart', 'dart']],
  cruiser: ['iron', ['cruiser', 'gunboat', 'gunboat']],
  battleship: ['iron', ['battleship', 'gunboat', 'gunboat']],
};
interface Bag {
  met: number;
  won: number;
  clock: number;
  known: string[];
  prep?: WarPrep;
}

export interface Warships {
  readonly now: Readonly<Squadron> | null;
  readonly met: number;
  readonly won: number;
  readonly told: readonly WarTold[];
  once(what: string): boolean;
  /** The drawing says whether a ship is on her screen now (left unsaid: it is). */
  seen(id: string, on: boolean): void;
  /** (Scripts.) The next comes now, as it comes at sea. */
  soon(): void;
  prepare(what: WarPrep): void;
  /** (Fighting 52) This squadron comes as soon as nothing else is on; null: not any more. */
  send(what: Sent | null): void;
  /** (Fighting 52) These join the squadron sent out that is on now, or come as one of its own. False: something else is on. */
  join(what: Sent): boolean;
  /** (Fighting 52) The squadron sent out is let go of, none of it in her sight. False: some of it is, or none is out. */
  recall(): boolean;
  /** (Fighting 54) These lie asleep at their berths till one of them is struck or they are woken (`wake`): then they fight as ships sent out, beside any that are out already. In place of any that lay there. */
  berth(list: readonly Berth[], round: Sent['round']): void;
  /** (Fighting 55) `who`: those of that water alone (Berth.with). */
  wake(who?: string): void;
  /** (Fighting 55) One more lies asleep at its berth, with those that do. */
  moor(b: Berth): void;
  /** (Fighting 55) The squadron sent out has lost what it fought for: what is left of it turns away. */
  yields(): void;
  /** Those that lie there still. */
  readonly asleep: readonly War[];
}

const fleets = new WeakMap<Ctx, Warships>();
/** (Fighting 52) The squadrons on this context, for another's rules. */
export const warshipsOf = (ctx: Ctx): Warships | null => fleets.get(ctx) ?? null;
export const WAR_PREFIX = 'warships-';
/** A gun of her fleet's counts this many of one she fires by hand. */
const FLEET_GUNS = 1.4;
/** Armed, so her fleet engages it; the duel never fires for it. */
/** (Fighting 55) In a city's canals: how much of its length must lie on water. */
const keelOf = (p: { kind: WarshipKind }): number => (BIG.has(p.kind) ? 0.55 : 1);
const ARMS = { reach: 0.01, lay: 99, wait: 1e9, reload: 99 } as const;

interface Mark extends Pick<Ship, 'x' | 'z' | 'heading' | 'key'> {
  craft: FoeCraft;
  helm: boolean;
  box: HullBox;
  vx: number;
  vz: number;
}

/** A point of a ship's own frame (x to port, z ahead) on the water. */
export function onShip(p: { x: number; z: number; heading: number }, x: number, z: number): { x: number; z: number } {
  const [fx, fz] = directionOf(p.heading);
  return { x: p.x + fx * z + fz * x, z: p.z + fz * z - fx * x };
}
export const yawOf = (heading: number): number => {
  const [fx, fz] = directionOf(heading);
  return Math.atan2(fx, fz);
};

export default defineRules<Bag, Warships>({
  name: 'warships',
  read(saved) {
    const o = bagOf(saved), met = whole(o.met);
    return {
      met, won: whole(o.won), clock: Math.max(0, num(o.clock, met ? 0 : MEET.begun)),
      known: Array.isArray(o.known) ? o.known.filter((k): k is string => typeof k === 'string') : [],
      ...(typeof o.prep === 'string' && o.prep in PREPS ? { prep: o.prep as WarPrep } : {}),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const told = new Told<WarTold>();
    const tell = (what: WarTold['what'], at: { x: number; z: number }, more: Partial<WarTold> = {}): void => {
      told.add({ what, at: s.played, x: at.x, z: at.z, ...more });
      told.forget(s.played, MEET.kept);
    };
    const once = (what: string): boolean => {
      if (bag.known.includes(what)) return false;
      bag.known.push(what);
      return true;
    };
    let now: Squadron | null = null, sent: Sent | null = null, joins = 20;
    /** Those asleep at their berths, what they are of, and whether they are to cast off. */
    let asleep: War[] = [], home: Sent['round'] | null = null;
    const stirred = new Set<string>();
    let claims: FoeClaim[] = [];
    let marks: Mark[] = [];
    /** Nothing more is laid on a ship before this (seconds of play), by its key. */
    const free = new Map<string, number>();
    const off = new Set<string>();
    const way = new Way();
    const ways = new Map<string, { x: number; z: number }>();
    const dims = Object.fromEntries((Object.keys(WARSHIPS) as WarshipKind[]).map((k) => [k, { long: WARSHIPS[k].long, beam: WARSHIPS[k].beam }])) as Record<WarshipKind, { long: number; beam: number }>;
    const helm = helmsman<WarshipKind>(ctx, dims, MEET.room);
    const afloat = (): War[] => (now ? now.ships.filter((p) => p.phase !== 'sunk') : []);
    const herMark = (): Mark | undefined => marks.find((m) => m.helm);

    const landBetween = (a: { x: number; z: number }, b: { x: number; z: number }): boolean => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1.5);
      for (let i = 1; i < n; i++) if (!helm.wet(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return true;
      return false;
    };
    const look = (dt: number, her: Readonly<Her>): void => {
      const ships = shipsNow(ctx);
      way.step(ships.find((o) => o.helm), Math.max(dt, 1e-3), { x: 0, z: 0 });
      marks = [];
      for (const o of ships) {
        if (o.craft.kind === 'dinghy') continue;
        const w = ways.get(o.key), vx = o.helm ? way.vx : w && dt > 0 ? (o.x - w.x) / dt : 0, vz = o.helm ? way.vz : w && dt > 0 ? (o.z - w.z) / dt : 0;
        ways.set(o.key, { x: o.x, z: o.z });
        const at = o.helm ? { x: her.x, z: her.z, heading: her.heading } : { x: o.x, z: o.z, heading: o.heading }, sound = Math.hypot(vx, vz) < 8;
        marks.push({ ...at, key: o.key, craft: o.craft, helm: o.helm, box: boxOfShip({ ...at, craft: o.craft }), vx: sound ? vx : 0, vz: sound ? vz : 0 });
      }
    };
    /** The guns that meet them, as balls to her long gun's reload: her fleet fires by itself, and sooner. */
    const ballsOf = (): number => {
      let n = 0;
      for (const o of marks) n += (gunsOn(ctx, o.craft) * (o.helm ? 1 : FLEET_GUNS)) / (reloadOf(o.craft.kind, 7) / 7);
      return Math.max(1, n);
    };
    const partsOf = (kind: WarshipKind, of: number): War['parts'] => {
      const out: War['parts'] = {};
      for (const h of WARSHIPS[kind].hits) {
        const k = partShare(kind, h.part);
        if (k > 0) out[h.part] = { taken: 0, of: Math.max(2, Math.round(of * k)) };
      }
      return out;
    };
    const set = (p: War, phase: WarPhase): void => {
      p.phase = phase;
      p.pt = 0;
    };
    /** A ball's blow: it may sink her ship at the helm, which her hand steers; never one of her fleet. */
    const hurt = (m: Mark, n: number): void => {
      const h = hullLeft(ctx, m.craft), most = m.helm ? n : h ? h.of - h.hits - 1 : 0;
      if (most > 0) hurtShip(ctx, m.craft, Math.min(n, most));
    };

    // ── its guns ──

    const has = (p: War, part: string): boolean => p.gone.includes(part);
    /** How far off its rest a gun would stand to bear on a point (radians), and that it can. */
    const bears = (p: War, g: WarGun, to: { x: number; z: number }): { rel: number; can: boolean } => {
      const a = onShip(p, g.at[0], g.at[2]), rel = wrap(Math.atan2(to.x - a.x, to.z - a.z) - yawOf(p.heading));
      return { rel, can: Math.abs(wrap(rel - g.faces)) <= (g.arc || (p.kind === 'dart' ? 0.3 : 0.62)) };
    };
    const small = (p: War, g: WarGun): boolean => p.kind === 'battleship' && g.at[0] !== 0;
    /** Its turrets follow whom it fights, or the round each has laid, as fast as they turn. */
    const turnGuns = (p: War, m: Mark | undefined, dt: number): void => {
      WARSHIPS[p.kind].guns.forEach((g, i) => {
        if (!g.arc || has(p, g.part)) return;
        const q = p.guns[i]!, own = (small(p, g) ? p.light : p.blow)?.falls.find((f) => f.gun === i && !f.down), to = own ?? (p.phase === 'fight' ? m : undefined);
        const want = to ? Math.max(-g.arc, Math.min(g.arc, wrap(bears(p, g, to).rel - g.faces))) : 0;
        // (Turned about its rest, never through its own bridge.)
        const at = wrap(q.yaw - g.faces);
        q.yaw = wrap(g.faces + at + Math.sign(want - at) * Math.min(Math.abs(want - at), g.turns * dt));
        q.raise = toward(q.raise, to ? Math.min(g.raise[1], 0.04 + Math.hypot(to.x - p.x, to.z - p.z) * 0.012) : 0.05, 2, dt);
      });
    };
    /** The guns that lie on a point now and may fire this blow. */
    const laid = (p: War, light: boolean, to: { x: number; z: number }): number[] => {
      const out: number[] = [];
      WARSHIPS[p.kind].guns.forEach((g, i) => {
        if (has(p, g.part) || small(p, g) !== light) return;
        const b = bears(p, g, to);
        if (b.can && (!g.arc || Math.abs(wrap(p.guns[i]!.yaw - b.rel)) < 0.4)) out.push(i);
      });
      return out;
    };
    /** Its rounds about where she will be. */
    const fallsAt = (p: War, f: Fires, guns: readonly number[], to: { x: number; z: number; heading: number }, sign: number): WarFall[] => {
      const [fx, fz] = directionOf(to.heading), one = { r: f.r, fired: false, down: false };
      if (p.kind === 'firstrate') return Array.from({ length: 9 }, (_, i) => ({ ...one, x: to.x + fx * (i - 4) * f.apart, z: to.z + fz * (i - 4) * f.apart, at: sign + i * f.ripple, gun: guns[0]!, barrel: i }));
      // (The first on her, one ahead of her and one behind, each a little to a side.)
      const along = [0, 1, -1, 2], side = [0, 0.35, -0.35, 0];
      return guns.slice(0, 4).map((gun, i) => ({ ...one, x: to.x + (fx * along[i]! - fz * side[i]!) * f.apart, z: to.z + (fz * along[i]! + fx * side[i]!) * f.apart, at: sign + i * f.ripple, gun, barrel: -1 }));
    };
    const lay = (p: War, m: Mark, light = false): boolean => {
      const k = KINDS[p.kind], f = light ? k.light! : k.fires, D = Math.hypot(m.x - p.x, m.z - p.z);
      if (D > f.reach || D < f.least || off.has(p.id) || s.played < (free.get(m.key) ?? -Infinity)) return false;
      const guns = laid(p, light, m);
      if (!guns.length || landBetween(p, m)) return false;
      // (A great ship's salvo waits till every turret that can bear on her has come round.)
      if (!light && BIG.has(p.kind) && WARSHIPS[p.kind].guns.some((g, i) => g.arc > 0 && !small(p, g) && !has(p, g.part) && !guns.includes(i) && bears(p, g, m).can)) return false;
      const kind = m.craft.kind as CraftKind;
      let sign = f.sign * slowness(kind) * (has(p, 'bridge') ? 1.3 : 1);
      for (let i = 0; i < 3; i++, sign += 0.4) {
        const to = m.helm ? way.ahead(m, sign) : { x: m.x + m.vx * sign, z: m.z + m.vz * sign, heading: m.heading };
        const falls = fallsAt(p, f, guns, to, sign), end = falls[falls.length - 1]!.at;
        if (m.helm) {
          const out = waysOut(way.sailing(m), kind, end + 0.1, (q, o) => falls.some((c) => Math.abs(q - c.at) <= 0.06 && hullFrom(kind, o.x, o.z, o.heading, c.x, c.z) < c.r + m.box.beam / 2));
          // (Two ways out, or it is told longer; one, at the longest.)
          if (out < (i < 2 ? 2 : 1)) continue;
        }
        free.set(m.key, s.played + end + MEET.calm);
        const b: WarBlow = { pt: 0, on: m.key, fires: f, falls, struck: {} };
        if (light) p.light = b;
        else p.blow = b;
        tell('blow', p, { id: p.id, kind: p.kind, her: m.helm, ...(m.helm && !light && BIG.has(p.kind) ? { first: once(`blow-${p.kind}`) } : {}) });
        return true;
      }
      return false;
    };
    const stepBlow = (p: War, b: WarBlow, dt: number): boolean => {
      b.pt += dt;
      for (const f of b.falls) {
        // (Its turret shot away, or itself sunk, before it fired: that round never comes.)
        if (!f.fired && (p.phase === 'sunk' || has(p, WARSHIPS[p.kind].guns[f.gun]!.part))) {
          f.down = true;
          continue;
        }
        if (!f.fired && b.pt >= f.at - MEET.flies) {
          f.fired = true;
          tell('gun', f, { id: p.id, kind: p.kind, gun: f.gun, barrel: f.barrel });
        }
        if (f.down || b.pt < f.at) continue;
        f.down = true;
        const m = marks.find((o) => !goneOf(ctx, o.craft) && roundOn(o.box, f.x, f.z, f.r * 0.85));
        if (m) {
          const of = hullLeft(ctx, m.craft)?.of ?? 4, n = Math.max(1, Math.round(of * b.fires.share)), had = b.struck[m.key] ?? 0;
          if (had === 0 || had + n <= of * b.fires.most) {
            b.struck[m.key] = had + n;
            hurt(m, n);
          }
        }
        tell(m ? 'ball' : 'splash', f, { id: p.id, kind: p.kind, her: m?.helm === true });
      }
      return b.falls.every((f) => f.down);
    };

    // ── its way ──

    const choose = (p: War): Mark | undefined => {
      let best: Mark | undefined, bd = Infinity;
      for (const m of marks) {
        if (goneOf(ctx, m.craft)) continue;
        const d = Math.hypot(m.x - p.x, m.z - p.z) * (m.helm ? 0.7 : 1) * (p.after === m.key ? 0.85 : 1);
        if (d < bd) [best, bd] = [m, d];
      }
      p.after = best?.key ?? null;
      return best;
    };
    const paceNow = (p: War): number => KINDS[p.kind].pace * p.gone.reduce((k, g) => (g.startsWith('funnel') ? k * 0.72 : g.startsWith('mast') ? k * 0.82 : k), 1);
    /** (Fighting 52) Sent out from the far side of a great place, it steams round it till she is on its own side. */
    const comesRound = (p: War, to: { x: number; z: number }, by: Sent, pace: number, dt: number): boolean => {
      const c = by.round, a = Math.atan2(p.z - c.z, p.x - c.x), swing = wrap(Math.atan2(to.z - c.z, to.x - c.x) - a), d = Math.hypot(p.x - c.x, p.z - c.z);
      if (Math.abs(swing) < 0.3 || Math.hypot(to.x - c.x, to.z - c.z) < c.r - 12 || d < c.r - 12) return false;
      const s = Math.sign(swing), out = Math.max(-0.7, Math.min(0.7, (c.r - d) * 0.09));
      helm.steer(p.id, p, headingOf(-Math.sin(a) * s + Math.cos(a) * out, Math.cos(a) * s + Math.sin(a) * out), pace * (BIG.has(p.kind) ? 1.9 : 1.3), KINDS[p.kind].turn, dt);
      return true;
    };
    const sail = (p: War, m: Mark | undefined, dt: number, her: Readonly<Her>): void => {
      const k = KINDS[p.kind], pace = paceNow(p);
      // (Fighting 48: come upon from out of her sight, they make for her.)
      if (now?.sent && p.phase !== 'run' && comesRound(p, m ?? her, now.sent, pace, dt)) return void (p.way = toward(p.way, helm.ways.get(p.id) ?? 0, 3, dt));
      // (Fighting 55: down the place's own water, round its walls; no way in yet, it keeps on round it outside.)
      const lane = p.phase !== 'run' && now?.sent?.round.lane?.(p);
      if (lane) {
        const c = now!.sent!.round, a = Math.atan2(p.z - c.z, p.x - c.x) + p.round * 0.12, d = Math.hypot(p.x - c.x, p.z - c.z);
        if (lane !== 'shut') helm.steer(p.id, p, headingOf(lane.x - p.x, lane.z - p.z), pace * (BIG.has(p.kind) ? 1.5 : 1.15), k.turn * (BIG.has(p.kind) ? 2 : 1.3), dt, keelOf(p));
        else if (d > c.r - 12) helm.steer(p.id, p, headingOf(c.x + Math.cos(a) * c.r - p.x, c.z + Math.sin(a) * c.r - p.z), pace, k.turn, dt);
        else helm.steer(p.id, p, p.heading, 0.2, k.turn, dt, keelOf(p));
        return void (p.way = toward(p.way, helm.ways.get(p.id) ?? 0, 3, dt));
      }
      if (p.phase === 'come') helm.steer(p.id, p, now?.met ? p.heading : headingOf(her.x - p.x, her.z - p.z), now?.met ? pace * 0.7 : pace, k.turn, dt);
      else if (!m) helm.steer(p.id, p, p.heading, pace * 0.7, k.turn, dt);
      else if (p.phase === 'run') helm.steer(p.id, p, headingOf(p.x - her.x, p.z - her.z), pace, k.turn, dt);
      else {
        const to = headingOf(m.x - p.x, m.z - p.z), D = Math.hypot(m.x - p.x, m.z - p.z), swing = Math.sin((s.played * TAU) / k.beat + p.i * 2.1) * k.weaves;
        let want: number;
        if (p.kind === 'dart') {
          // In on her swinging, past her, and out again: never two breaths on one course.
          if (p.out > 0) {
            p.out -= dt;
            want = to + 180 + p.round * 42 + swing;
            if (D > 17) p.out = 0;
          } else {
            const t = Math.min(1.5, D / pace), ahead = headingOf(m.x + m.vx * t - p.x, m.z + m.vz * t - p.z);
            want = ahead + (D > 6.5 ? swing : 0) + (D < 5 ? p.round * 60 : 0);
            if (D < 4.2) [p.out, p.round] = [3.4, p.round === 1 ? -1 : 1];
          }
        } else {
          if (s.played >= p.aboutAt) {
            if (p.aboutAt > 0) p.round = p.round === 1 ? -1 : 1;
            p.aboutAt = s.played + (p.kind === 'gunboat' ? 5 : 26) + rand(seed, p.id, Math.floor(s.played)) * (p.kind === 'gunboat' ? 5 : 14);
          }
          // Round her at its own distance: nearer it opens out, farther it closes.
          want = to + p.round * Math.max(18, Math.min(150, 90 - (D - k.stands) * (BIG.has(p.kind) ? 9 : 13))) + swing;
        }
        helm.steer(p.id, p, want, pace, k.turn, dt, now?.sent?.round.lane ? keelOf(p) : 1);
      }
      p.way = toward(p.way, helm.ways.get(p.id) ?? 0, 3, dt);
    };

    const reclaim = (): void => {
      // (Her fleet leaves the sleeping be till she has struck one.)
      claims = asleep.map((p) => ({ id: p.id, x: p.x, z: p.z, r: Math.max(0.5, dims[p.kind].beam / 2), hits: p.of, taken: p.taken, afloat: true, heading: p.heading, long: dims[p.kind].long, beam: dims[p.kind].beam, moves: 'drift', waits: true }));
      const h = now;
      if (!h) return;
      for (const p of h.ships) {
        if (p.phase === 'sunk') continue;
        const d = dims[p.kind];
        claims.push({ id: p.id, x: p.x, z: p.z, r: Math.max(0.5, d.beam / 2), hits: p.of, taken: p.taken, afloat: true, heading: p.heading, long: d.long, beam: d.beam, moves: 'drift', ...(h.roused ? { armed: ARMS } : {}) });
        for (const q of WARSHIPS[p.kind].hits) {
          const part = p.parts[q.part];
          if (!part || has(p, q.part)) continue;
          claims.push({ id: `${p.id}-${q.part}`, ...onShip(p, q.at[0], q.at[2]), r: q.r * 0.75, hits: part.of, taken: part.taken, afloat: true, heading: p.heading, passes: true });
        }
      }
    };
    const rouse = (p: War): void => {
      const h = now!;
      if (h.roused) return;
      h.roused = true;
      h.at = { x: p.x, z: p.z };
      const her = herMark();
      if (her) h.at = { x: her.x, z: her.z };
      for (const q of h.ships) if (q.phase === 'come') set(q, 'fight');
      tell('horn', p, { id: p.id, kind: p.kind });
    };
    /** They cast off: into the squadron that is out, or as one of their own. False: something else is on yet. */
    const castOff = (): boolean => {
      const h = now, go = asleep.filter((p) => stirred.has(p.with ?? ''));
      if (!go.length) {
        stirred.clear();
        return false;
      }
      if (!h) {
        const p = go[0]!;
        sent ??= { side: p.side, ships: [], x: p.x, z: p.z, heading: p.heading, round: home! };
        return false;
      }
      // (The last of one just sunk: its reckoning is made first.)
      if (!h.sent || h.ending === 'fled' || (h.ending && h.t - h.endAt < 3)) return false;
      h.ending = null;
      for (const p of go) {
        const of = hitsOf(p.kind, ballsOf());
        [p.of, p.parts, p.taken] = [of, partsOf(p.kind, of), Math.min(p.taken, of - 1)];
        if (h.roused) set(p, 'fight');
        h.ships.push(p);
      }
      const p = go[0]!;
      if (h.roused) tell('horn', p, { id: p.id, kind: p.kind });
      h.ships = h.ships.filter((q) => q.phase !== 'sunk' || q.pt < 14);
      asleep = asleep.filter((q) => !go.includes(q));
      stirred.clear();
      joinSiege(ctx, h.ships.map((q) => q.id));
      reclaim();
      return true;
    };
    const struck = (id: string): void => {
      const lying = asleep.find((q) => q.id === id);
      if (lying) {
        stirred.add(lying.with ?? '');
        if (!castOff()) {
          lying.taken = Math.min(lying.taken + 1, lying.of - 1);
          lying.hitAt = s.played;
          tell('hit', lying, { id, kind: lying.kind });
          return reclaim();
        }
      }
      const h = now, p = h?.ships.find((q) => id === q.id || id.startsWith(`${q.id}-`));
      if (!h || !p || p.phase === 'sunk') return;
      rouse(p);
      const part = id.slice(p.id.length + 1);
      if (part) {
        const q = p.parts[part];
        if (!q || has(p, part)) return;
        if (++q.taken >= q.of) {
          p.gone.push(part);
          tell('part', onShip(p, WARSHIPS[p.kind].hits.find((x) => x.part === part)!.at[0], WARSHIPS[p.kind].hits.find((x) => x.part === part)!.at[2]), { id: p.id, kind: p.kind, part });
        }
        ctx.emit('changed', null);
        return;
      }
      p.taken++;
      p.hitAt = s.played;
      // (While she fights them it is where she is: it is her running they tire of.)
      const mine = herMark();
      if (mine) h.at = { x: mine.x, z: mine.z };
      tell('hit', p, { id: p.id, kind: p.kind });
      if (p.taken >= p.of) {
        const over = h.ships.every((q) => q === p || q.phase === 'sunk'), pay = PAY.warships[p.kind];
        set(p, 'sunk');
        for (let i = 0; i < pay.pieces; i++) {
          const at = onShip(p, (rand(seed, p.id, i, 'side') - 0.5) * (dims[p.kind].beam + 1), pay.pieces > 1 ? (i / (pay.pieces - 1) - 0.5) * dims[p.kind].long * 0.9 : 0);
          leaveWreck(ctx, helm.wet(at.x, at.z) ? at.x : p.x, helm.wet(at.x, at.z) ? at.z : p.z, { gold: pay.gold, blocks: pay.blocks });
        }
        tell('sunk', p, { id: p.id, kind: p.kind });
        if (over) {
          bag.won++;
          h.ending = 'won';
          h.endAt = h.t;
          tell('won', p, { kind: h.ships[0]!.kind });
        }
      }
      ctx.emit('changed', null);
    };
    ctx.claimFoes('warships', () => claims, struck, {
      moved(id, x, z, heading) {
        const p = now?.ships.find((q) => q.id === id);
        if (p && p.phase !== 'sunk') Object.assign(p, { x, z, heading });
      },
    });

    // (The great ones take 8 to 11 seconds to go under: nobody sails through one meanwhile.)
    claimWrecks(ctx, 'warships', () => (now?.ships ?? []).filter((p) => p.phase === 'sunk' && BIG.has(p.kind) && p.pt < WARSHIPS[p.kind].down * 0.9).map((p) => ({ what: `wreck:${p.id}`, x: p.x, z: p.z, heading: p.heading, long: dims[p.kind].long, beam: dims[p.kind].beam })));

    const end = (): void => {
      now = null;
      reclaim();
      free.clear();
      off.clear();
      ways.clear();
      bag.clock = 0;
    };
    const giveUp = (): void => {
      const h = now!;
      if (h.ending) return;
      h.ending = 'fled';
      h.endAt = h.t;
      for (const p of afloat()) set(p, 'run');
      const p = afloat()[0];
      if (p && h.roused) tell('fled', p, { id: p.id, kind: p.kind });
    };
    const make = (n: number, i: number, kind: WarshipKind, side: WarshipSide, x: number, z: number, heading: number): War => {
      const of = hitsOf(kind, ballsOf());
      return {
        id: `${WAR_PREFIX}${kind}-${n}-${i}`, i, kind, side, x, z, heading: ((heading % 360) + 360) % 360, phase: 'come', pt: 0, way: KINDS[kind].pace * 0.7, taken: 0, of, hitAt: -99,
        guns: WARSHIPS[kind].guns.map((g) => ({ yaw: g.faces, raise: 0.05 })), parts: partsOf(kind, of), gone: [], blow: null, light: null, ready: 0, lightReady: 0,
        round: i % 2 ? 1 : -1, aboutAt: 0, out: 0, after: null,
      };
    };
    const step = (dt: number, her: Readonly<Her>): boolean => {
      const h = now;
      if (!h) return false;
      if (h.sent && !h.ships.length) {
        end();
        return false;
      }
      h.t += dt;
      look(dt, her);
      if (h.t < MEET.counts)
        for (const p of h.ships) {
          const of = hitsOf(p.kind, ballsOf());
          if (p.taken === 0 && of > p.of) [p.of, p.parts] = [of, partsOf(p.kind, of)];
        }
      const near = afloat().reduce((d, p) => Math.min(d, Math.hypot(p.x - her.x, p.z - her.z)), Infinity), safe = harbour(ctx, her.x, her.z, her) || her.docked;
      if (!h.roused && !h.ending) {
        const p = afloat().find((q) => Math.hypot(q.x - her.x, q.z - her.z) < MEET.notice && !landBetween(q, her));
        if ((p || h.sent) && !safe) rouse(p ?? h.ships[0]!);
        else if (h.t > MEET.passes) giveUp();
      }
      if (h.sent) {
        if (!h.ending && Math.hypot(her.x - h.sent.round.x, her.z - h.sent.round.z) > h.sent.round.water) giveUp();
      } else if (h.roused && !h.ending && (safe || near > MEET.lost || Math.hypot(her.x - h.at.x, her.z - h.at.z) > MEET.water)) giveUp();
      for (const p of h.ships) {
        p.pt += dt;
        // (What is in the air comes down though its ship is sunk.)
        if (p.blow && stepBlow(p, p.blow, dt)) [p.blow, p.ready] = [null, s.played + KINDS[p.kind].fires.load * (has(p, 'bridge') ? 1.25 : 1)];
        if (p.light && stepBlow(p, p.light, dt)) [p.light, p.lightReady] = [null, s.played + KINDS[p.kind].light!.load];
        if (p.phase === 'sunk') continue;
        const m = p.phase === 'fight' ? choose(p) : undefined;
        turnGuns(p, m, dt);
        sail(p, m, dt, her);
        reclaim();
        if (p.phase !== 'fight' || !m) continue;
        // (Laid on hers at the helm, or, that one not free, on the nearest of her fleet in its reach.)
        const by = [m, ...marks.filter((o) => o !== m && !goneOf(ctx, o.craft)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))];
        if (!p.blow && s.played >= p.ready && by.some((o) => lay(p, o)) && p.kind === 'dart') [p.out, p.round] = [3.2, p.round === 1 ? -1 : 1];
        if (KINDS[p.kind].light && !p.light && s.played >= p.lightReady) by.some((o) => lay(p, o, true));
      }
      if (h.ending) {
        for (const p of afloat()) if (Math.hypot(p.x - her.x, p.z - her.z) > MEET.gone && mayGo(ctx, p.x, p.z, 5)) h.ships.splice(h.ships.indexOf(p), 1);
        const over = h.t - h.endAt;
        if ((h.ending === 'won' && over > 12) || (h.ending === 'fled' && (!afloat().length || (over > 70 && near > 34 && afloat().every((p) => mayGo(ctx, p.x, p.z, 5)))))) {
          end();
          return false;
        }
      }
      reclaim();
      return true;
    };

    const ironHome = SLOTS.find((q) => q.id === 'iron-city');
    /** Whose ships, and which: by where she is, her strength and the seed. */
    const comes = (her: Readonly<Her>): { side: WarshipSide; ships: readonly WarshipKind[] } | null => {
      const strength = strengthOf(ctx), theirs = !!ironHome && Math.hypot(her.x - ironHome.x, her.z - ironHome.z) < MEET.iron;
      const side: WarshipSide = strength >= 12 && rand(seed, 'warships', bag.met, 'side') < (theirs ? 0.85 : 0.25) ? 'iron' : 'red';
      const ships = squadronFor(side, strength, rand(seed, 'warships', bag.met, 'lighter') < 0.35 ? 1 : 0);
      if (!ships) return null;
      const far = Math.hypot(her.x - her.home.x, her.z - her.home.z);
      return far < MEET.homeBig && ships.some((k) => BIG.has(k)) ? { side: 'red', ships: squadronFor('red', Math.min(strength, 12))! } : { side, ships };
    };
    const openAt = (x: number, z: number, r: number): boolean => {
      for (let dz = -r; dz <= r; dz += 2) for (let dx = -r; dx <= r; dx += 2) if (dx * dx + dz * dz <= r * r && !helm.wet(x + dx, z + dz)) return false;
      return true;
    };
    const spot = (her: Readonly<Her>): { x: number; z: number } | null => {
      // (Never in her picture: the one rule, src/empire/lights/shared/births.ts. Near, for the great ones are slow: seen as she turns.)
      const [fx, fz] = directionOf(her.heading), side = rand(seed, 'warships', bag.met, 'from') < 0.5 ? -1 : 1;
      return unseenSpot(ctx, { x: her.x, z: her.z, near: MEET.from[0], far: MEET.from[1], way: Math.atan2(fz, fx) + (side * MEET.bow * Math.PI) / 180, luck: rand(seed, 'warships', bag.met, 'far'), tall: 5, wide: 16, ok: (x, z) => openAt(x, z, 14) && wildWater(ctx, x, z, her, MEET.home) });
    };
    const begin = (at: { x: number; z: number }, her: Readonly<Her>): void => {
      const prep = bag.prep;
      delete bag.prep;
      bag.met++;
      look(0, her);
      const by = sent;
      sent = null;
      const who = by ? by : prep ? { side: PREPS[prep][0], ships: PREPS[prep][1] } : (comes(her) ?? { side: 'red' as const, ships: ['dart'] as const });
      const h: Squadron = (now = { n: bag.met, t: 0, side: who.side, at: { x: her.x, z: her.z }, roused: false, met: !!prep, ships: [], ending: null, endAt: 0, sent: by });
      const [fx, fz] = directionOf(her.heading), from = prep === 'battleship' ? 32 : prep === 'darts' ? 30 : 26;
      const place = prep ? (helm.openNear(her.x + fx * from * 0.86 - fz * from * 0.5, her.z + fz * from * 0.86 + fx * from * 0.5, 6) ?? at) : at;
      const course = by ? by.heading : headingOf(her.x - place.x, her.z - place.z) + (rand(seed, 'warships', bag.met, 'course') < 0.5 ? -1 : 1) * (prep ? 60 : 24), [cx, cz] = directionOf(course);
      let back = 0, last = 0;
      who.ships.forEach((kind, i) => {
        // (The great ones in a line; the small ones on either side of the first.)
        const quick = !BIG.has(kind), side = quick ? (i % 2 ? 1 : -1) * (3 + dims[who.ships[0]!].beam + Math.floor(i / 2) * 2.6) : 0;
        if (!quick) back += i ? (last + dims[kind].long) / 2 + 4 : 0;
        if (!quick) last = dims[kind].long;
        const lead = quick ? 2 - Math.floor(i / 2) * 3 : -back;
        const own = by && i === 0 && helm.fits(kind, place.x, place.z, course);
        const q = own ? place : (helm.openNear(place.x - cz * side + cx * lead, place.z + cx * side + cz * lead, quick ? 2 : 6) ?? place);
        h.ships.push(Object.assign(make(h.n, i, kind, who.side, q.x, q.z, course), by?.names?.[i] ? { berth: by.names[i] } : {}));
      });
      if (stirred.size) castOff();
      if (by) joinSiege(ctx, h.ships.map((p) => p.id));
      if (!prep && !by) tell('sail', h.ships[0]!, { id: h.ships[0]!.id, kind: h.ships[0]!.kind });
      reclaim();
    };
    const clearNow = (her: Readonly<Her>): boolean => {
      const craft = atHelmOf(ctx)?.craft ?? { kind: her.kind, ship: null };
      return her.kind !== 'dinghy' && gunsAboard(ctx, craft) > 0 && !seaTaken(ctx) && !fightNear(ctx, her) && !goneOf(ctx, craft);
    };
    let tryIn = 0;
    /** (Scripts.) The next comes now, as it comes at sea. */
    let hurry = false;
    joinDeck(ctx, {
      name: 'warships',
      fight: true,
      own: true,
      may: () => true,
      begin,
      step,
      cut: end,
      always(dt, her) {
        if (stirred.size) castOff();
        if (sent && !now && her.helm) return void dealNow(ctx, 'warships', sent, her);
        if (now || !her.helm || !(dt > 0) || !wildWater(ctx, her.x, her.z, her, MEET.home)) return;
        bag.clock += dt;
        tryIn -= dt;
        if (tryIn > 0) return;
        tryIn = 2;
        const due = MEET.every[0] + rand(seed, 'warships', bag.met, 'due') * (MEET.every[1] - MEET.every[0]);
        if ((!hurry && (bag.clock < due || s.played < MEET.hour)) || !clearNow(her) || !comes(her)) return;
        const at = spot(her);
        if (at && dealNow(ctx, 'warships', at, her, hurry ? 0 : 12)) hurry = false;
      },
    });

    // (Of one berth, one after another: each its own ship.)
    const moored = (b: Berth, i: number): War => Object.assign(make(0, i, b.kind, b.side, b.x, b.z, b.heading), { id: `${WAR_PREFIX}${b.kind}-${b.id}${i > 20 ? `~${i}` : ''}`, berth: b.id, way: 0, ...(b.with ? { with: b.with } : {}) });
    const api: Warships = {
      get now() {
        return now;
      },
      get met() {
        return bag.met;
      },
      get won() {
        return bag.won;
      },
      get told() {
        return told.list;
      },
      once,
      seen(id, on) {
        if (on) off.delete(id);
        else off.add(id);
      },
      soon() {
        hurry = true;
      },
      prepare(what) {
        bag.prep = what;
      },
      send(what) {
        sent = what;
      },
      join(what) {
        const h = now;
        if (!h) {
          if (sent) return false;
          sent = what;
          return true;
        }
        // (Fighting 55: the last of it just sunk, once its reckoning is made, these are its next.)
        if (!h.sent || h.ending === 'fled' || (h.ending && h.t - h.endAt < 3)) return false;
        h.ending = null;
        h.ships = h.ships.filter((p) => p.phase !== 'sunk' || p.pt < 14);
        const [cx, cz] = directionOf(what.heading);
        let back = 0;
        what.ships.forEach((kind, i) => {
          // (One astern of another.)
          back += i ? (dims[what.ships[i - 1]!].long + dims[kind].long) / 2 + 3 : 0;
          const x = what.x - cx * back, z = what.z - cz * back, q = helm.fits(kind, x, z, what.heading) ? { x, z } : (helm.openNear(x, z, BIG.has(kind) ? 5 : 2) ?? what);
          const p = make(h.n, ++joins, kind, what.side, q.x, q.z, what.heading);
          if (what.names?.[i]) p.berth = what.names[i];
          if (h.roused) set(p, 'fight');
          h.ships.push(p);
        });
        joinSiege(ctx, h.ships.map((p) => p.id));
        reclaim();
        return true;
      },
      recall() {
        if (!now?.sent || !now.ships.every((p) => p.phase === 'sunk' || mayGo(ctx, p.x, p.z, 5))) return false;
        end();
        return true;
      },
      berth(list, round) {
        [asleep, home] = [list.map(moored), round];
        stirred.clear();
        reclaim();
      },
      wake(who) {
        for (const p of asleep) if (who === undefined || p.with === who) stirred.add(p.with ?? '');
      },
      moor(b) {
        asleep = [...asleep, moored(b, ++joins)];
        reclaim();
      },
      yields() {
        if (now?.sent && afloat().length) giveUp();
        sent = null;
      },
      get asleep() {
        return asleep;
      },
    };
    fleets.set(ctx, api);
    return { api };
  },
});
