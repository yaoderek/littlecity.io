// The Angler (Fighting 50). Pure. Drawn by ./angler.show.ts; how it holds itself is ./angler.hold.ts.
//
// Derek, 2026-12-28: "The angler would be super fucking funny. Make it genuinely look basically exactly like loot and a free
// lighthouse, and then the ANGLER COMES and it's genuinely a hard, scary boss fight."
//
// The bait    a small lighthouse on a rock, lit, unclaimed, gold and crates afloat about it: laid beyond her sight, in the mist
//             or toward evening, to a frigate's fleet and up (BAIT.least), on its own clock, never near a real light, a wonder
//             or anything a mission leads to (the drawing tells where those are: `tell`), and never within LURES.apart of
//             another of the sea's deceivers. What floats at its rim is really hers. After the first it comes seldom, and in
//             other shapes (SHAPES)
// The turn    she claims it (E), and nothing else does it: fired on, run into, its gold picked up, it is a lighthouse on a rock. Its
//             lamp goes out. `out`, `loom`, `roar`, `stand`: it comes up, all of it, stands over her, and goes down again; only
//             then the first bite. The film (../../films/angler) only watches: it is this one, held as it is held here
// The fight   four attacks, each seen coming for what it is, and none made that her ship could not get out of (../serpent/dodge.ts):
//     the bite     its dark comes under her and stops; its teeth rise round it; it shuts. Out of the ring in time, it is up
//                  and spent. In it: chewed, and spat out
//     the dark     every light goes out but one: its lamp, low over the water, coming for her, its eyes under it. Shot, it is
//                  dragged up, stunned; else out of its way, and it bites on nothing
//     the suck     it comes up before her, opens, and the sea runs in, ships and wreckage with it. What goes off in its mouth
//                  (a mine, a shell, a whole broadside) makes it gag
//     the charge   from half its health on, when all of it stays up: it opens, and comes down its lane at her
//   It rises and dives as slowly as a thing its size does; only its bite is quick. Few attacks, each worth fearing.
//   Weak: its lamp, its eyes, its open mouth; its hide takes one.
// Won         a hoard, and (../wonder-gifts/angler) its lamp for her bow. Lost: the ordinary rules
//
// Its bag (`state.content.angler`): turned on her so many times, beaten so many, its clock, the last shape and when the last ended.
// A bait lying or a fight going on is not saved.

import { rand } from '@/core/rand';
import { goneOf, leadOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { inSight, mayGo, unseenSpot } from '@/empire/lights/shared/births';
import { claimWrecks } from '@/empire/lights/fighting/hulls';
import { defineRules } from '@/empire/lights/shared/content';
import { lureFree, lureOut, lureOver } from '@/empire/lights/shared/lures';
import { directionOf, drawnHullOf } from '@/empire/voyage/sailing';
import { slotBox, SLOTS } from '@/world/big/chart';
import { sirensAt } from '../../sea/sirens/sirens.rules';
import { WHIRLPOOLS } from '../../sea/hostile/whirlpool/whirlpool.rules';
import { layAfloat, type AfloatKind, type Piece } from '../../sea/afloat/afloat.rules';
import { bagOf, clamp01, fightNear, num, TAU, wet, whole, wildWater, wrap } from '../../sea/met/kit/beast';
import { dealNow, joinDeck, type Her } from '../../sea/met/deck/deck.rules';
import { hullLeft, hurtShip } from '../duel/duel.rules';
import { strengthOf } from '../foes/muster';
import { gripShip, letGoAll } from '../kraken/held';
import { claimBattle, claimDangers, type Danger } from '../mate/danger';
import { hullFrom, waysOut, type Sailing } from '../serpent/dodge';
import { gunsOn, shipsNow, slowness, Told, Way, type Ship } from '../wonder-fights/fights';
import { leaveWreck, wrecksAfloat } from '../wreckage/wreckage.rules';
import { openMouth } from './mouth';
import { go, HOLD, holdStep, inIntro, introStep, lying, type Hold } from './angler.hold';

/** What the bait is: a light the first time; after that each in its turn. */
export const SHAPES = ['light', 'chest', 'bell', 'boat'] as const;
export type Shape = (typeof SHAPES)[number];

export const BAIT = {
  /** Ships it is laid for: one of these at the helm, in a fleet of so much strength (../kraken/fair.ts). */
  kinds: ['frigate', 'galleon', 'ironclad'] as readonly string[],
  least: 7,
  /** Seconds of sailing in wild water till the first, and till the next ones (between). */
  first: 200,
  rest: [1700, 2600] as readonly [number, number],
  /** Columns from her it is laid, beyond what she sees; from home. */
  near: 70,
  far: 150,
  home: 150,
  /** Open water all round it; columns kept from a light, a wonder, whatever a mission leads to. */
  open: 24,
  light: 80,
  wonder: 50,
  keep: 60,
  /** From the Sirens' rocks: their song is heard far out. */
  sirens: 125,
  /** From a whirlpool's rim. */
  pool: 60,
  /** So dark (columns from lit water) is the mist; so light (0 to 1) or less is evening. */
  mist: 6,
  dusk: 0.62,
  /** She may claim it from here: the word is on it well before she must lose way. Its rock is so wide a hull to her ships. */
  reach: 21,
  rock: 6.4,
  /** Pieces afloat round it, the last the one nearest the rock. */
  afloat: 7,
  /** Never come to: it goes, unseen, once it is this far from her, or after so many seconds. */
  gone: 210,
  lasts: 540,
} as const;

export const ANGLER = {
  // ── health ──
  one: 84,
  more: 36,
  most: 1350,
  /** And so much more of it for each ship with her: they aim by themselves, and never stop. */
  each: 0.3,
  /** What a ball does to its hide, its eyes, its lamp, its open mouth; in its mouth as it sucks. */
  hide: 1,
  eye: 2,
  lamp: 2,
  maw: 2,
  deep: 3,
  /** This share of all her guns' balls in its open mouth within so many seconds makes it gag (no fewer than, no more than); what they are worth then. */
  gag: [0.7, 3, 12] as readonly [number, number, number],
  gagIn: 0.6,
  gagTimes: 2,
  /** A blast it has swallowed: at least this share of all its health. */
  gulp: 0.12,
  /** A blow of its takes this share (one in so many) of a hull. */
  blow: 2.5,
  /** And of a ship of her fleet not at her helm: they cannot dodge by her hand. */
  others: 4.5,
  // ── the bite: half the ring across and along, its sign at least, and longer at most ──
  across: 14,
  along: 8.6,
  biteSign: 5.2,
  first: 6,
  longer: 3.5,
  thrown: 11,
  // ── the dark: from how far its lamp comes, how fast, how quickly it bears round to her; nearer than `sure` it holds its way ──
  lampFrom: 40,
  comes: 4.6,
  bears: 0.3,
  sure: 21,
  /** Its jaws under its lamp (columns to a hull): what it is dodged by, and what they shut on. */
  under: 7,
  lit: 2.2,
  /** Balls in its lamp that drag it up: a share of her guns, no fewer than, no more than. */
  found: [0.8, 3, 9] as readonly [number, number, number],
  // ── the suck ──
  from: 31,
  pull: 0.6,
  reach: 46,
  cone: 1.25,
  lips: 15,
  // ── the charge ──
  charge: 10.5,
  wide: 10.5,
  past: 24,
  // ── going about ──
  prowl: [2.6, 3] as readonly [number, number],
  round: 21,
  swims: 3.4,
  off: 27,
  /** Its face is never nearer her hull than this at the surface. */
  room: 17.5,
  // ── its end ──
  water: 95,
  flees: 62,
  lost: 6,
  kept: 8,
} as const;

export type Attack = 'bite' | 'dark' | 'suck' | 'charge';

export interface Ring {
  x: number;
  z: number;
  yaw: number;
  a: number;
  b: number;
}
export interface AnglerNow extends Hold {
  n: number;
  shape: Shape;
  taken: number;
  of: number;
  /** Her guns as it began. */
  guns: number;
  hitAt: number;
  hitOn: Part;
  ring: Ring | null;
  lane: { x0: number; z0: number; x1: number; z1: number; hit: string[] } | null;
  /** In the dark: it bears round to her no more. */
  sure: boolean;
  /** Balls in its lamp this time it is dark. */
  found: number;
  attacks: number;
  attack: Attack | null;
  last: Attack | null;
  struck: boolean;
  /** This is the second of two attacks: it lies up after it. */
  twice: boolean;
  upFor: number;
  home: { x: number; z: number };
  dir: 1 | -1;
  ending: 'won' | 'fled' | null;
  endAt: number;
}
export type Part = 'hide' | 'eye' | 'lamp' | 'maw';

/** The bait as it lies. */
export interface Lying {
  n: number;
  shape: Shape;
  x: number;
  z: number;
  yaw: number;
  at: number;
  pieces: readonly Piece[];
  taken: number;
  /** She is known to have seen it (its row, its mark on the map). */
  seen: boolean;
}

export interface AnglerTold {
  what: 'turn' | 'roar' | 'sign' | 'snap' | 'miss' | 'bite' | 'spat' | 'rear' | 'suck' | 'gag' | 'charge' | 'sink' | 'dark' | 'found' | 'hit' | 'half' | 'won' | 'fled';
  at: number;
  x: number;
  z: number;
  attack?: Attack;
  part?: Part;
}

interface AnglerBag {
  met: number;
  won: number;
  /** Seconds of play its last one ended. */
  last: number | null;
  clock: number;
  prep?: Prep;
}
/** Prepared scenes: the bait before her; the turn just begun; half beaten, about to come up; its last breath. */
export type Prep = 'bait' | 'turn' | 'late' | 'last';

export interface Angler {
  readonly now: Readonly<AnglerNow> | null;
  readonly bait: Readonly<Lying> | null;
  readonly met: number;
  readonly won: number;
  readonly told: readonly AnglerTold[];
  /** How a bait that is gone was gone: she found out, or it was let be. */
  readonly was: 'turned' | 'let-be' | null;
  /** What is promised for claiming it, by its water: what it truly pays, beaten. */
  readonly pays: number;
  /** The drawing tells the light of the hour (0 night to 1 day), and where nothing false may stand. */
  tell(light: number, keep: readonly { x: number; z: number }[]): void;
  /** She can claim it from where she is. */
  near(x: number, z: number): boolean;
  claim(): boolean;
  /** How it is held, for the film of its coming, which moves it on while the world stands still. */
  readonly held: Hold | null;
  /** `shape`: what the bait is. */
  prepare(what: Prep, shape?: Shape): void;
  /** Scenes and tests: the attack it makes next. */
  next(a: Attack): void;
}

const PHASES_UNDER: ReadonlySet<string> = new Set(['out', 'loom', 'roar', 'hunt', 'dark', 'dying', 'leaving']);

/** A point is within the ring grown by `more`. */
export function inRing(r: Readonly<Ring>, x: number, z: number, more = 0): boolean {
  const dx = x - r.x, dz = z - r.z, s = Math.sin(r.yaw), c = Math.cos(r.yaw), a = (dx * c - dz * s) / (r.a + more), b = (dx * s + dz * c) / (r.b + more);
  return a * a + b * b < 1;
}
/** Any of a hull's middle line is. */
export function hullIn(r: Readonly<Ring>, kind: string, x: number, z: number, heading: number, more = 0): boolean {
  const half = (drawnHullOf(kind as CraftKind)[0] / 2) * 0.6, [fx, fz] = directionOf(heading);
  for (const q of [-half, 0, half]) if (inRing(r, x + fx * q, z + fz * q, more)) return true;
  return false;
}

export default defineRules<AnglerBag, Angler>({
  name: 'angler',
  read(saved) {
    const o = bagOf(saved);
    return {
      met: whole(o.met),
      won: whole(o.won),
      last: typeof o.last === 'number' && Number.isFinite(o.last) ? o.last : null,
      clock: Math.max(0, num(o.clock, 0)),
      ...(o.prep === 'bait' || o.prep === 'turn' || o.prep === 'late' || o.prep === 'last' ? { prep: o.prep } : {}),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let now: AnglerNow | null = null, bait: Lying | null = null, was: Angler['was'] = null;
    const told = new Told<AnglerTold>();
    let light = 1, keep: readonly { x: number; z: number }[] = [];
    let claims: FoeClaim[] = [], asked: Attack | null = null, tryIn = 0, lost = 0, lastIn = Infinity, gulped = 0, gulpAt = -Infinity, blownAt = -Infinity;
    /** She has found out, and the deck has not dealt it yet. */
    let turning = false;
    const way = new Way(), set = { x: 0, z: 0 }, thrown = new Map<string, { x: number; z: number; till: number }>();
    const r = (...q: (string | number)[]): number => rand(seed, 'angler', bag.met, ...q);
    const tell = (what: AnglerTold['what'], x: number, z: number, more: Partial<AnglerTold> = {}): void => told.add({ what, at: s.played, x, z, ...more });

    // ── the bait ──
    const kindNow = (her: Readonly<Her>): string => leadOf(ctx)?.craft?.kind ?? her.kind;
    const worthy = (her: Readonly<Her>): boolean => BAIT.kinds.includes(kindNow(her)) && strengthOf(ctx) >= BAIT.least;
    /** Never where something true stands. */
    const clear = (x: number, z: number): boolean => {
      for (const l of ctx.lighthouseList?.() ?? []) if (Math.hypot(x - l.x, z - l.z) < BAIT.light) return false;
      for (const w of SLOTS) {
        const [x0, z0, x1, z1] = slotBox(w);
        if (Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) < BAIT.wonder) return false;
      }
      for (const w of WHIRLPOOLS) if (Math.hypot(x - w.x, z - w.z) < w.r + BAIT.pool) return false;
      const rocks = sirensAt(ctx);
      if (rocks && Math.hypot(x - rocks.x, z - rocks.z) < BAIT.sirens) return false;
      return !keep.some((k) => Math.hypot(x - k.x, z - k.z) < BAIT.keep);
    };
    const mayLie = (x: number, z: number, her: Readonly<Her>): boolean => (light <= BAIT.dusk || her.dark(x, z) >= BAIT.mist) && wildWater(ctx, x, z, her, BAIT.home) && clear(x, z) && wet(ctx, x, z, BAIT.open);
    const lay = (x: number, z: number, her: Readonly<Her>): void => {
      // (The landing toward her; what floats leads in from her side to the rock.)
      const yaw = Math.atan2(her.x - x, her.z - z), shape = SHAPES[bag.met % SHAPES.length]!;
      const what: readonly AfloatKind[] = ['coin', 'crates', 'coin', 'barrels', 'coin', 'coin', 'crates'];
      const pieces = Array.from({ length: BAIT.afloat }, (_, i): Piece => {
        const last = i === BAIT.afloat - 1, a = yaw + (last ? 0.5 : (r('piece', i) - 0.5) * 3.4 + (i - 2.5) * 0.35), d = last ? 7.4 : 10.5 + 1.7 * ((i * 5) % 6) + r('off', i);
        return { what: what[i]!, x: x + Math.sin(a) * d, z: z + Math.cos(a) * d };
      });
      bait = { n: bag.met + 1, shape, x, z, yaw, at: s.played, pieces, taken: 0, seen: false };
      was = null;
      turning = false;
      lureOut(ctx, 'angler');
      ctx.emit('changed', null);
    };
    const letBe = (): void => {
      bait = null;
      was = 'let-be';
      bag.clock = -BAIT.first;
      lureOver(ctx, 'angler');
      ctx.emit('changed', null);
    };
    const turn = (): boolean => {
      if (!bait || turning) return false;
      turning = true;
      was = 'turned';
      tell('turn', bait.x, bait.z);
      ctx.emit('changed', null);
      return true;
    };
    const paysAt = (x: number, z: number): number => {
      const h = bag.won ? PAY.monsters.angler : PAY.monsters.anglerFirst;
      return h.pieces * at(h.gold, stageOf(s, x, z));
    };
    layAfloat(ctx, 'angler', () => (bait && !now ? bait.pieces.flatMap((piece, n) => (bait!.taken & (1 << n) ? [] : [{ n, piece }])) : []), (n) => {
      if (bait) bait.taken |= 1 << n;
    });
    claimWrecks(ctx, 'angler-bait', () => (bait && !now ? [{ what: 'angler-bait', x: bait.x, z: bait.z, heading: 0, long: BAIT.rock, beam: BAIT.rock }] : []));

    // ── her ships ──
    const ships = (): Ship[] => shipsNow(ctx);
    const gunsIn = (all: readonly Ship[]): number => all.reduce((n, o) => n + gunsOn(ctx, o.craft), 0);
    const share = (n: number, of: readonly [number, number, number]): number => Math.max(of[1], Math.min(of[2], Math.round(n * of[0])));
    const healthFor = (all: readonly Ship[]): number => {
      const n = gunsIn(all);
      return Math.round(Math.min(ANGLER.most, (ANGLER.one + ANGLER.more * Math.max(0, n - 1)) * (1 + ANGLER.each * Math.max(0, all.length - 1))));
    };
    /** Its blow: dear to the ship at her helm, lighter to the rest. It may sink any left in its way. */
    const blow = (o: Ship, share: number = o.helm ? ANGLER.blow : ANGLER.others): void => {
      const of = hullLeft(ctx, o.craft)?.of ?? 4;
      if (o.helm) now!.struck = true;
      hurtShip(ctx, o.craft, Math.max(of >= 8 ? 2 : 1, Math.round(of / share)));
    };
    const mad = (k: AnglerNow): number => (k.late ? 0.82 : 1);
    const hurtOf = (part: Part, k: AnglerNow): number => (part === 'eye' ? ANGLER.eye : part === 'lamp' ? ANGLER.lamp : part === 'maw' ? (k.phase === 'suck' ? ANGLER.deep : ANGLER.maw) : ANGLER.hide);

    // ── where it goes ──
    const put = (k: AnglerNow, x: number, z: number): void => {
      if (!wet(ctx, x, z, 9)) return;
      k.x = x;
      k.z = z;
    };
    const face = (k: AnglerNow, x: number, z: number, rate: number, dt: number): void => {
      const d = wrap(Math.atan2(x - k.x, z - k.z) - k.yaw);
      // (Slower and slower as it comes round: no more than it can stop.)
      k.yaw = wrap(k.yaw + Math.max(-rate, Math.min(rate, d * 0.9)) * dt);
    };
    /** Its face draws off as a hull comes against it. */
    const drawOff = (k: AnglerNow, all: readonly Ship[], dt: number, room: number = ANGLER.room): void => {
      for (const o of all) {
        const near = hullFrom(o.craft.kind, o.x, o.z, o.heading, k.x, k.z);
        if (near >= room) continue;
        const a = Math.atan2(k.x - o.x, k.z - o.z), v = Math.min(9, (room - near) * 2.2) * dt;
        put(k, k.x + Math.sin(a) * v, k.z + Math.cos(a) * v);
      }
    };
    const swimBy = (k: AnglerNow, dx: number, dz: number): void => put(k, k.x + dx, k.z + dz);
    const swimTo = (k: AnglerNow, x: number, z: number, v: number, dt: number): void => {
      const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz) || 1, q = Math.min(d, v * dt);
      put(k, k.x + (dx / d) * q, k.z + (dz / d) * q);
    };

    // ── its attacks ──
    /** The ring laid where she will be, its short way lying along hers; its sign as long as she needs to be out. Null: no fair one. */
    const layRing = (k: AnglerNow, o: Ship, sign: number): { ring: Ring; signs: number } | null => {
      const [fx, fz] = directionOf(o.heading), kind = o.craft.kind as CraftKind;
      for (const lead of [1.1, 0.5, 0]) {
        const x = o.x + way.vx * lead, z = o.z + way.vz * lead;
        if (!wet(ctx, x, z, 13)) continue;
        const ring: Ring = { x, z, yaw: Math.atan2(fx, fz) + (r(k.attacks, 'ring') - 0.5) * 0.9, a: ANGLER.across, b: ANGLER.along };
        for (let more = 0; more <= ANGLER.longer; more += 0.5) {
          const signs = sign + more;
          if (waysOut(way.sailing(o), kind, signs + 0.3, (t, h) => t > signs - 0.15 && hullIn(ring, kind, h.x, h.z, h.heading, 0.8)) > 0) return { ring, signs };
        }
      }
      return null;
    };
    const setRing = (k: AnglerNow, q: { ring: Ring; signs: number }): void => {
      k.ring = q.ring;
      k.signs = q.signs;
      k.x = q.ring.x;
      k.z = q.ring.z;
      k.yaw = q.ring.yaw;
      go(k, 'bite');
    };
    /** The way its lamp will go past her from where it is: its jaws under it, a hull in them. */
    const lampLane = (x: number, z: number, yaw: number) => (t: number, h: Readonly<Sailing>, kind: string): boolean => hullFrom(kind, h.x, h.z, h.heading, x + Math.sin(yaw) * ANGLER.comes * t, z + Math.cos(yaw) * ANGLER.comes * t) < ANGLER.under + 0.8;
    /** Every light out, and its lamp far off before her, itself under it. */
    const darken = (k: AnglerNow, her: Ship): boolean => {
      const q = spotBy(k, her, ANGLER.lampFrom, 0);
      if (!q) return false;
      [k.x, k.z, k.yaw] = [q.x - Math.sin(q.yaw) * HOLD.lead, q.z - Math.cos(q.yaw) * HOLD.lead, q.yaw];
      k.up = HOLD.shade;
      k.found = 0;
      k.sure = false;
      go(k, 'dark');
      tell('dark', her.x, her.z);
      return true;
    };
    /** It comes up `d` columns before her bow (else to a side), facing her. */
    const spotBy = (k: AnglerNow, her: Ship, d: number, side: number): { x: number; z: number; yaw: number } | null => {
      const [fx, fz] = directionOf(her.heading), a0 = Math.atan2(fx, fz) + side;
      for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
        const x = her.x + Math.sin(a0 + off) * d, z = her.z + Math.cos(a0 + off) * d;
        if (!wet(ctx, x, z, 12) || ships().some((o) => hullFrom(o.craft.kind, o.x, o.z, o.heading, x, z) < ANGLER.room)) continue;
        return { x, z, yaw: wrap(a0 + off + Math.PI) };
      }
      return null;
    };
    const surface = (k: AnglerNow, her: Ship, d: number, side: number): boolean => {
      const q = spotBy(k, her, d, side);
      if (!q) return false;
      [k.x, k.z, k.yaw] = [q.x, q.z, q.yaw];
      Object.assign(k.lure, { x: q.x, z: q.z, y: k.up + HOLD.high });
      return true;
    };
    const attack = (k: AnglerNow, her: Ship): boolean => {
      const slow = slowness(her.craft.kind), under = k.phase === 'prowl';
      let list: Attack[] = k.late ? ['charge', 'bite', 'dark', 'suck'] : ['bite', 'dark', 'suck'];
      // (Each once in that order the first time, then by the seed; never one twice running.)
      if (asked) list = [asked];
      else {
        const n = list.length, i = k.attacks < n ? k.attacks : Math.floor(r(k.attacks, 'which') * n);
        list = [...list.slice(i), ...list.slice(0, i)].filter((a) => a !== k.last);
      }
      for (const a of list) {
        if (a !== 'charge' && !under) {
          // (Those come from under the sea: it goes down first.)
          asked = a;
          go(k, 'sink');
          tell('sink', k.x, k.z);
          return true;
        }
        if (a === 'bite') go(k, 'hunt');
        else if (a === 'dark') {
          if (!darken(k, her)) continue;
        } else if (a === 'suck') {
          if (!surface(k, her, ANGLER.from, 0)) continue;
          go(k, 'rear');
        } else {
          const q = under ? null : layLane(k, her, HOLD.aimc * slow);
          if (!q) continue;
          [k.lane, k.signs] = [q.lane, q.signs];
          go(k, 'aimc');
        }
        asked = null;
        k.attack = a;
        k.attacks++;
        k.struck = false;
        tell('sign', k.x, k.z, { attack: a });
        return true;
      }
      asked = null;
      return false;
    };
    /** The lane it will come down: at her, a little to one side if need be, its sign as long as it takes her to sail out of it. */
    const layLane = (k: AnglerNow, her: Ship, least: number): { lane: NonNullable<AnglerNow['lane']>; signs: number } | null => {
      const kind = her.craft.kind as CraftKind, from = way.sailing(her), open: { ux: number; uz: number; long: number }[] = [];
      for (const aside of [0, 5, -5]) for (const past of [ANGLER.past, ANGLER.past / 2]) {
        const a = Math.atan2(her.x + way.vx * 1.5 - k.x, her.z + way.vz * 1.5 - k.z), d = Math.hypot(her.x - k.x, her.z - k.z), turn = a + Math.atan2(aside, d), ux = Math.sin(turn), uz = Math.cos(turn), long = d + past;
        let clear = true;
        for (let q = 6; q <= long && clear; q += 5) clear = wet(ctx, k.x + ux * q, k.z + uz * q, 6);
        if (!clear) continue;
        open.push({ ux, uz, long });
        break;
      }
      for (let signs = least; signs <= least + ANGLER.longer; signs += 0.5) for (const { ux, uz, long } of open) {
        const hits = (t: number, h: Readonly<Sailing>): boolean => {
          const q = (t - signs) * ANGLER.charge;
          return q >= 0 && q <= long && hullFrom(kind, h.x, h.z, h.heading, k.x + ux * q, k.z + uz * q) < ANGLER.wide + 0.6;
        };
        if (waysOut(from, kind, signs + long / ANGLER.charge + 0.1, hits) > 0) return { signs, lane: { x0: k.x, z0: k.z, x1: k.x + ux * long, z1: k.z + uz * long, hit: [] } };
      }
      return null;
    };
    /** Up and spent, where it is: she has its face, its eyes and its lamp before her as it comes round. */
    const spent = (k: AnglerNow, long: number): void => {
      k.upFor = long;
      k.last = k.attack;
      k.attack = null;
      k.ring = k.lane = null;
      if (!k.struck) tell('miss', k.x, k.z);
      // (Not spent yet: its bite comes twice; enraged, it always has a second attack in it.)
      if (!k.twice && (k.late || k.last === 'bite')) {
        k.twice = true;
        if (k.late) return go(k, 'swim');
        asked = 'bite';
        go(k, 'sink');
        return tell('sink', k.x, k.z);
      }
      go(k, 'up');
    };
    /** After it was up: under again, or (late) round her. */
    const on = (k: AnglerNow): void => {
      k.twice = false;
      if (!k.late && k.taken * 2 >= k.of) {
        k.late = true;
        go(k, 'rage');
        tell('half', k.x, k.z);
        return;
      }
      if (k.late) go(k, 'swim');
      else {
        go(k, 'sink');
        tell('sink', k.x, k.z);
      }
    };
    const throwOut = (o: Ship, k: AnglerNow): void => {
      // (Over the lip on the side her bow is on.)
      const [fx, fz] = directionOf(o.heading), s0 = Math.sin(k.yaw), c0 = Math.cos(k.yaw), side = fx * s0 + fz * c0 < 0 ? -1 : 1;
      let x = o.x + s0 * side * ANGLER.thrown, z = o.z + c0 * side * ANGLER.thrown;
      if (!wet(ctx, x, z, 3)) [x, z] = [o.x - s0 * side * ANGLER.thrown, o.z - c0 * side * ANGLER.thrown];
      thrown.set(o.key, { x, z, till: s.played + 1.1 });
      if (!o.helm) gripShip(ctx, o.key, { x, z, spin: 40 * side });
    };

    // ── what a ball may strike ──
    const id = (part: string): string => `angler-${now!.n}-${part}`;
    const reclaim = (k: AnglerNow): void => {
      claims = [];
      openMouth(ctx, k.phase === 'suck' && !k.ending ? { foe: id('maw'), x: k.x + Math.sin(k.yaw) * 9, z: k.z + Math.cos(k.yaw) * 9, r: 7, reach: ANGLER.reach, pull: 6 } : null);
      if (k.ending) return;
      const more = { hits: k.of, taken: Math.min(k.taken, k.of - 1), afloat: true } as const, s0 = Math.sin(k.yaw), c0 = Math.cos(k.yaw);
      if (!PHASES_UNDER.has(k.phase) && k.up > -9 && k.phase !== 'bite') {
        const maw = k.jaw > 0.3 && k.pitch < 0.9, front = 12.5 * Math.cos(k.pitch);
        // (Its mouth and its eyes stand before its hide: a ball that comes down on two is the greater one's.)
        if (maw) claims.push({ id: id('maw'), x: k.x + s0 * front, z: k.z + c0 * front, r: 5.2, passes: true, ...more });
        else claims.push({ id: id('eye'), x: k.x + s0 * front * 0.86, z: k.z + c0 * front * 0.86, r: 4.4, passes: true, ...more });
        claims.push({ id: id('hide'), x: k.x, z: k.z, r: k.phase === 'charge' ? 11 : 12, ...(k.phase === 'charge' || k.phase === 'snap' || k.phase === 'spit' ? { passes: true } : {}), ...more });
        claims.push({ id: id('back'), x: k.x - s0 * 16, z: k.z - c0 * 16, r: 9.5, passes: true, ...more });
      }
      // (In the dark it is hers to choose: her fleet holds its fire till she has.)
      const dark = k.phase === 'dark';
      if (dark ? k.pt > ANGLER.lit : !inIntro(k) && k.lure.lit > 0.3 && k.phase !== 'bite' && k.phase !== 'hunt' && k.lure.y > -2) claims.push({ id: id('lamp'), x: k.lure.x, z: k.lure.z, r: dark ? 3.4 : 2.6, muzzle: Math.max(3, k.lure.y + 5), passes: true, ...(dark ? { waits: true } : { bulk: 2.4 }), ...more });
    };
    const struck = (which: string, hits?: number, blast = false): void => {
      const k = now;
      if (!k || k.ending) return;
      // (One blast finds many parts of it: the first of them has it all.)
      if (blast) {
        if (s.played - blownAt < 0.4) return;
        blownAt = s.played;
      }
      const c = claims.find((f) => f.id === which);
      if (!c) return;
      const name = which.slice(`angler-${k.n}-`.length), part: Part = name === 'lamp' || name === 'maw' || name === 'eye' ? name : 'hide';
      if (k.phase === 'dark') k.found += blast ? k.guns : (hits ?? 1);
      let n = (hits ?? 1) * hurtOf(part, k);
      if (part === 'maw' && k.phase === 'suck') {
        // What goes off in there together it cannot keep down.
        if (s.played - gulpAt > ANGLER.gagIn) [gulped, gulpAt] = [0, s.played];
        gulped += hits ?? 1;
        // (And whatever is made to go off, a bomb, a mine, a shell, at once and dearly.)
        if (blast || gulped >= share(k.guns, ANGLER.gag)) {
          n = Math.max(n * ANGLER.gagTimes, blast ? k.of * ANGLER.gulp : 0);
          k.struck = true;
          k.upFor = HOLD.gag;
          k.last = 'suck';
          k.attack = null;
          go(k, 'gag');
          tell('gag', c.x, c.z);
        }
      }
      k.taken = Math.min(k.of, k.taken + n);
      k.hitAt = k.t;
      k.hitOn = part;
      tell('hit', c.x, c.z, { part });
      if (k.taken >= k.of) return won(k);
      if (k.phase === 'dark' && k.found >= share(k.guns, ANGLER.found)) {
        // Dragged up by its own lamp, and lies there stunned.
        tell('found', k.x, k.z);
        k.struck = true;
        k.upFor = HOLD.gag;
        k.last = 'dark';
        k.attack = null;
        go(k, 'gag');
      }
      reclaim(k);
      ctx.emit('changed', null);
    };
    ctx.claimFoes('angler', () => claims, (q) => struck(q), { blow: (q, n) => struck(q, n, true) });

    // ── its end ──
    const end = (): void => {
      now = null;
      openMouth(ctx, null);
      claims = [];
      thrown.clear();
      letGoAll(ctx);
      set.x = set.z = 0;
      bag.last = s.played;
      bag.clock = 0;
      lureOver(ctx, 'angler');
    };
    const won = (k: AnglerNow): void => {
      lastIn = Infinity;
      const hoard = bag.won ? PAY.monsters.angler : PAY.monsters.anglerFirst;
      bag.won++;
      k.ending = 'won';
      k.endAt = k.t;
      k.attack = null;
      k.ring = k.lane = null;
      go(k, 'dying');
      for (let i = 0; i < hoard.pieces; i++) {
        const a = k.yaw + (i / hoard.pieces) * TAU + r('hoard', i), d = 13 + 4 * r('far', i);
        let x = k.x + Math.sin(a) * d, z = k.z + Math.cos(a) * d;
        if (!wet(ctx, x, z, 1)) [x, z] = [k.x, k.z];
        leaveWreck(ctx, x, z, { gold: at(hoard.gold, stageOf(s, x, z)), blocks: hoard.blocks });
      }
      tell('won', k.x, k.z);
      reclaim(k);
      ctx.emit('changed', null);
    };
    const leave = (k: AnglerNow): void => {
      k.ending = 'fled';
      k.endAt = k.t;
      k.attack = null;
      k.ring = k.lane = null;
      go(k, 'leaving');
      tell('fled', k.x, k.z);
      reclaim(k);
    };

    const step = (dt: number, her: Readonly<Her>): boolean => {
      const k = now;
      if (!k) return false;
      lureOut(ctx, 'angler');
      const all = ships(), h: Ship = all.find((o) => o.helm) ?? all[0] ?? { craft: { kind: her.kind, ship: null }, key: her.kind, x: her.x, z: her.z, heading: her.heading, helm: true };
      way.step(h, Math.max(1e-3, dt), set);
      set.x = set.z = 0;
      holdStep(k, dt);
      const p = k.pt, down = goneOf(ctx, h.craft), fast = mad(k);
      // Those it threw are carried out.
      for (const [key, q] of thrown) {
        const o = all.find((x) => x.key === key);
        if (!o || s.played >= q.till) {
          thrown.delete(key);
          gripShip(ctx, key, null);
        } else if (o.helm) {
          const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz) || 1, v = Math.min(13, d * 5);
          set.x = (dx / d) * v;
          set.z = (dz / d) * v;
        }
      }
      if (k.ending) {
        reclaim(k);
        if (p < (k.ending === 'won' ? HOLD.dying : HOLD.leaving)) return true;
        end();
        return false;
      }
      // (More of her ships come up: the more there is of it, hurt as much as it was.)
      const of = healthFor(all);
      if (of > k.of) {
        k.taken = Math.min(of - 1, (k.taken / k.of) * of);
        [k.guns, k.of] = [gunsIn(all), of];
      }
      if ((lastIn -= dt) <= 0) {
        won(k);
        return true;
      }
      const far = Math.hypot(h.x - k.x, h.z - k.z), gone = Math.hypot(h.x - k.home.x, h.z - k.home.z) > ANGLER.water;
      lost = far > ANGLER.flees || !wet(ctx, h.x, h.z, 7) ? lost + dt : 0;
      if (!inIntro(k) && k.phase !== 'stand' && (gone || lost > ANGLER.lost)) {
        leave(k);
        return true;
      }
      switch (k.phase) {
        case 'out':
        case 'loom':
          if (introStep(k) && (k.phase as string) === 'roar') tell('roar', k.x, k.z);
          break;
        case 'roar':
          if (p < HOLD.roar) break;
          go(k, k.late ? 'swim' : 'stand');
          break;
        case 'stand':
          // (It looks at her, she at it.)
          if (p < HOLD.stand) break;
          go(k, 'sink');
          tell('sink', k.x, k.z);
          break;
        case 'sink':
          drawOff(k, all, dt);
          if (p >= HOLD.sink && k.up < HOLD.swims) go(k, 'prowl');
          break;
        case 'prowl': {
          const a = Math.atan2(k.x - h.x, k.z - h.z) + k.dir * 0.5;
          swimTo(k, h.x + Math.sin(a) * ANGLER.round, h.z + Math.cos(a) * ANGLER.round, ANGLER.swims * 1.6, dt);
          face(k, k.x + Math.cos(a) * k.dir * 9, k.z - Math.sin(a) * k.dir * 9, 0.8, dt);
          if (!down && p >= ANGLER.prowl[0]) attack(k, h);
          break;
        }
        case 'hunt': {
          // (It glides in, no faster than so great a dark may.)
          swimTo(k, h.x + way.vx * 0.6, h.z + way.vz * 0.6, 10 * clamp01(p / 0.9), dt);
          if (p < HOLD.hunt * fast) break;
          const q = layRing(k, h, ANGLER.biteSign * slowness(h.craft.kind) * (k.late ? 0.9 : 1));
          if (q) setRing(k, q);
          else if (p > HOLD.hunt + 2.5) go(k, 'sink');
          break;
        }
        case 'bite': {
          if (p < k.signs) break;
          const ring = k.ring!, held = all.filter((o) => hullIn(ring, o.craft.kind, o.x, o.z, o.heading));
          for (const o of held) {
            blow(o);
            throwOut(o, k);
            tell('bite', o.x, o.z, { attack: 'bite' });
          }
          tell('snap', k.x, k.z);
          go(k, held.length ? 'spit' : 'snap');
          break;
        }
        case 'snap':
          if (p >= HOLD.snap) spent(k, HOLD.up);
          break;
        case 'spit':
          if (p > 1.3 && p - dt <= 1.3) tell('spat', k.x, k.z);
          if (p >= HOLD.spit) spent(k, k.struck ? HOLD.upHit : HOLD.up);
          break;
        case 'up':
        case 'gag':
          face(k, h.x, h.z, k.phase === 'gag' ? 0.12 : 0.42, dt);
          drawOff(k, all, dt);
          if (p >= k.upFor) on(k);
          break;
        case 'dark': {
          // It bears round to her, ever nearer, and from `sure` on holds its way: what she does then is hers to live by.
          const l = k.lure, near = Math.hypot(h.x - l.x, h.z - l.z);
          if (p > ANGLER.lit * 0.7) swimBy(k, Math.sin(k.yaw) * ANGLER.comes * dt, Math.cos(k.yaw) * ANGLER.comes * dt);
          if (!k.sure) {
            const eta = near / ANGLER.comes, d = wrap(Math.atan2(h.x + way.vx * eta * 0.6 - l.x, h.z + way.vz * eta * 0.6 - l.z) - k.yaw);
            k.yaw = wrap(k.yaw + Math.max(-ANGLER.bears, Math.min(ANGLER.bears, d * 1.2)) * dt);
            if (near < ANGLER.sure) {
              k.sure = true;
              // (Never one she could not be out of the way of: it passes the wider, the less room she has.)
              const kind = h.craft.kind as CraftKind, from = way.sailing(h), side = d < 0 ? -1 : 1;
              for (const off of [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3, 0.4]) {
                const hits = lampLane(l.x, l.z, k.yaw + off * side);
                if (waysOut(from, kind, (near + 12) / ANGLER.comes, (t, q) => hits(t, q, kind)) === 0) continue;
                k.yaw = wrap(k.yaw + off * side);
                break;
              }
            }
          }
          const under = all.filter((o) => hullFrom(o.craft.kind, o.x, o.z, o.heading, l.x, l.z) < ANGLER.under * 0.62), past = (h.x - l.x) * Math.sin(k.yaw) + (h.z - l.z) * Math.cos(k.yaw) < -7;
          // (Land before it: it comes up short.)
          const shoal = p > ANGLER.lit && !wet(ctx, l.x + Math.sin(k.yaw) * 2, l.z + Math.cos(k.yaw) * 2, 6);
          if (!under.length && !past && !shoal && p < 18) break;
          // Its jaws come up where its lamp is.
          if (!shoal) [k.x, k.z] = [l.x, l.z];
          const held = all.filter((o) => hullFrom(o.craft.kind, o.x, o.z, o.heading, k.x, k.z) < ANGLER.under);
          for (const o of held) {
            blow(o);
            throwOut(o, k);
            tell('bite', o.x, o.z, { attack: 'dark' });
          }
          k.up = -14;
          k.jaw = 1;
          tell('snap', k.x, k.z);
          go(k, held.length ? 'spit' : 'snap');
          break;
        }
        case 'rear':
          face(k, h.x, h.z, 0.4, dt);
          drawOff(k, all, dt);
          if (p < HOLD.rear * slowness(h.craft.kind)) break;
          go(k, 'suck');
          tell('suck', k.x, k.z);
          break;
        case 'suck': {
          face(k, h.x, h.z, 0.16, dt);
          const pull = clamp01(p / 0.8) * clamp01((HOLD.suck - p) / 0.5), sx = Math.sin(k.yaw), sz = Math.cos(k.yaw);
          for (const o of all) {
            const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz) || 1, on1 = Math.acos(Math.max(-1, Math.min(1, -(dx * sx + dz * sz) / d)));
            if (d > ANGLER.reach || on1 > ANGLER.cone) continue;
            const v = CRAFT[o.craft.kind as CraftKind].top * ANGLER.pull * pull * (0.6 + 0.4 * clamp01(1.4 - d / ANGLER.reach));
            if (o.helm) {
              set.x += (dx / d) * v;
              set.z += (dz / d) * v;
            } else if (!thrown.has(o.key)) gripShip(ctx, o.key, pull > 0.3 && d > ANGLER.lips + 5 ? { x: o.x + (dx / d) * v * 0.35, z: o.z + (dz / d) * v * 0.35, spin: 3 } : null);
            if (hullFrom(o.craft.kind, o.x, o.z, o.heading, k.x, k.z) < ANGLER.lips && !thrown.has(o.key)) {
              blow(o);
              const x = o.x + sx * 13, z = o.z + sz * 13;
              thrown.set(o.key, { x, z, till: s.played + 1.1 });
              if (!o.helm) gripShip(ctx, o.key, { x, z, spin: 50 });
              tell('bite', o.x, o.z, { attack: 'suck' });
              k.jaw = 0.1;
            }
          }
          for (const w of wrecksAfloat(ctx)) {
            const dx = k.x - w.x, dz = k.z - w.z, d = Math.hypot(dx, dz) || 1;
            if (d > ANGLER.reach || d < ANGLER.lips) continue;
            const x = w.x + (dx / d) * 5 * pull * dt, z = w.z + (dz / d) * 5 * pull * dt;
            if (wet(ctx, x, z, 1)) [w.x, w.z] = [x, z];
          }
          if (p < HOLD.suck) break;
          for (const o of all) if (!thrown.has(o.key)) gripShip(ctx, o.key, null);
          spent(k, k.struck ? HOLD.upHit : HOLD.up);
          break;
        }
        case 'rage':
          // Half beaten: up to its greatest again, and it roars, and it goes under no more but to come for her.
          face(k, h.x, h.z, 0.35, dt);
          drawOff(k, all, dt, ANGLER.room + 5);
          if (p < HOLD.rage) break;
          k.attacks = Math.max(k.attacks, 4);
          k.last = null;
          asked = 'charge';
          go(k, 'roar');
          tell('roar', k.x, k.z);
          break;
        case 'swim': {
          const a = Math.atan2(k.x - h.x, k.z - h.z) + k.dir * 0.45;
          swimTo(k, h.x + Math.sin(a) * ANGLER.off, h.z + Math.cos(a) * ANGLER.off, ANGLER.swims, dt);
          face(k, h.x + Math.cos(a) * k.dir * 6, h.z - Math.sin(a) * k.dir * 6, 0.4, dt);
          drawOff(k, all, dt);
          if (!down && p >= ANGLER.prowl[1]) {
            const want = asked;
            if (!attack(k, h)) {
              // (Not to be made from here. It goes on round her till it is; at last it goes under and comes up elsewhere.)
              asked = p > 7 ? 'bite' : want;
              if (p > 7) attack(k, h);
            }
          }
          break;
        }
        case 'aimc': {
          const l = k.lane!, want = Math.atan2(l.x1 - l.x0, l.z1 - l.z0);
          k.yaw = wrap(k.yaw + wrap(want - k.yaw) * Math.min(1, dt * 1.6));
          if (p < k.signs) break;
          k.yaw = want;
          go(k, 'charge');
          tell('charge', k.x, k.z);
          break;
        }
        case 'charge': {
          const l = k.lane!, long = Math.hypot(l.x1 - l.x0, l.z1 - l.z0), ux = (l.x1 - l.x0) / long, uz = (l.z1 - l.z0) / long, q = Math.min(long, p * ANGLER.charge);
          k.x = l.x0 + ux * q;
          k.z = l.z0 + uz * q;
          for (const o of all) {
            if (l.hit.includes(o.key) || hullFrom(o.craft.kind, o.x, o.z, o.heading, k.x, k.z) >= ANGLER.wide) continue;
            l.hit.push(o.key);
            blow(o);
            // (Shouldered aside, to the side she was on.)
            const across = (o.x - l.x0) * uz - (o.z - l.z0) * ux, side = across < 0 ? -1 : 1, by = ANGLER.wide + 4 - Math.abs(across);
            let x = o.x + uz * side * by, z = o.z - ux * side * by;
            if (!wet(ctx, x, z, 3)) [x, z] = [o.x, o.z];
            thrown.set(o.key, { x, z, till: s.played + 1.1 });
            if (!o.helm) gripShip(ctx, o.key, { x, z, spin: 45 * side });
            tell('bite', o.x, o.z, { attack: 'charge' });
          }
          if (q >= long) spent(k, k.struck ? HOLD.upHit : HOLD.up);
          break;
        }
        default:
          break;
      }
      if (now !== k) return false;
      reclaim(k);
      return true;
    };

    // (Fighting 32) Its signs, for her mate when nobody is at a helm.
    claimBattle(ctx, 'angler', () => (now && !now.ending ? { at: { x: now.x, z: now.z, r: 24 }, water: { x: now.home.x, z: now.home.z, r: ANGLER.water } } : null));
    claimDangers(ctx, 'angler', () => {
      const k = now, out: Danger[] = [];
      if (!k || k.ending) return out;
      const name = `angler-${k.n}-${k.attacks}-${k.phase}`, p = k.pt;
      if (k.phase === 'bite' && k.ring) {
        const q = k.ring, till = k.signs - p;
        out.push({ id: name, ends: till + 0.2, hits: (t, h, kind) => t > till - 0.3 && hullIn(q, kind, h.x, h.z, h.heading, 1) });
      } else if ((k.phase === 'aimc' || k.phase === 'charge') && k.lane) {
        const l = k.lane, long = Math.hypot(l.x1 - l.x0, l.z1 - l.z0) || 1, from = k.phase === 'aimc' ? k.signs - p : -p;
        out.push({ id: name, ends: from + long / ANGLER.charge, hits: (t, h, kind) => {
          const q = Math.max(0, Math.min(long, (t - from) * ANGLER.charge));
          return t >= from && hullFrom(kind, h.x, h.z, h.heading, l.x0 + ((l.x1 - l.x0) * q) / long, l.z0 + ((l.z1 - l.z0) * q) / long) < ANGLER.wide + 1;
        } });
      } else if (k.phase === 'dark' && k.sure) {
        const hits = lampLane(k.lure.x, k.lure.z, k.yaw);
        out.push({ id: name, ends: 5, hits: (t, h, kind) => hits(t, h, kind) });
      } else if (k.phase === 'suck' || k.phase === 'rear') {
        const ends = (k.phase === 'rear' ? HOLD.rear + HOLD.suck : HOLD.suck) - p;
        out.push({ id: name, ends, hits: (t, h, kind) => t > 1 && hullFrom(kind, h.x, h.z, h.heading, k.x, k.z) < ANGLER.lips + 6 });
      }
      return out;
    });

    joinDeck(ctx, {
      name: 'angler',
      fight: true,
      own: true,
      tall: 12,
      wide: 16,
      begin(spot, her) {
        bag.met++;
        const b = bait, x = b?.x ?? spot.x, z = b?.z ?? spot.z, all = ships(), yaw = Math.atan2(her.x - x, her.z - z);
        now = {
          ...lying(x, z, yaw, HOLD.ahead), n: bag.met, shape: b?.shape ?? 'light', taken: 0, of: healthFor(all), guns: gunsIn(all), hitAt: -Infinity, hitOn: 'hide', ring: null, lane: null, sure: false, found: 0,
          attacks: 0, attack: null, last: null, struck: false, twice: false, upFor: HOLD.up, home: { x: her.x, z: her.z }, dir: r('dir') < 0.5 ? 1 : -1, ending: null, endAt: 0,
        };
        now.lure.yaw = b?.yaw ?? yaw;
        bait = null;
        turning = false;
        was = 'turned';
        lost = 0;
        lastIn = Infinity;
        asked = null;
        thrown.clear();
        const prep = bag.prep;
        delete bag.prep;
        if (prep === 'late' || prep === 'last') {
          const k = now;
          surface(k, all[0] ?? { craft: { kind: her.kind, ship: null }, key: '', x: her.x, z: her.z, heading: her.heading, helm: true }, 28, 0);
          k.taken = prep === 'late' ? Math.ceil(k.of * 0.52) : k.of - 1;
          k.up = -4;
          k.lure.lit = 1;
          k.attacks = 4;
          if (prep === 'last') {
            lastIn = 3;
            k.late = true;
            k.upFor = 60;
            go(k, 'up');
          } else on(k);
        }
        reclaim(now);
      },
      step,
      cut() {
        if (now) end();
      },
      effect: () => ({ set: { x: set.x, z: set.z } }),
      always(dt, her) {
        if (now) return;
        if (bait) {
          lureOut(ctx, 'angler');
          const d = Math.hypot(her.x - bait.x, her.z - bait.z);
          if (turning) {
            // (While another thing of the sea's is not over, the light is out and nothing comes.)
            if (her.helm) dealNow(ctx, 'angler', bait, her);
            return;
          }
          if (!bait.seen && d < 88 && her.helm && (inSight(ctx, bait.x, bait.z, 7) || d < 45)) {
            bait.seen = true;
            ctx.emit('changed', null);
          }
          if ((d > BAIT.gone || s.played - bait.at > BAIT.lasts) && d > 30 && mayGo(ctx, bait.x, bait.z, 7)) letBe();
          return;
        }
        if (!her.helm || !(dt > 0)) return;
        if (bag.prep === 'late' || bag.prep === 'last') {
          dealNow(ctx, 'angler', { x: her.x, z: her.z }, her);
          return;
        }
        if (bag.prep) {
          const [fx, fz] = directionOf(her.heading), at0 = bag.prep === 'bait' ? 20 : 14;
          lay(her.x + fx * at0 + fz, her.z + fz * at0 - fx, her);
          bait!.seen = true;
          if (bag.prep === 'turn') turn();
          delete bag.prep;
          return;
        }
        if (!worthy(her) || !wildWater(ctx, her.x, her.z, her, BAIT.home)) return;
        bag.clock += dt;
        if ((tryIn -= dt) > 0) return;
        tryIn = 3;
        const due = bag.met ? BAIT.rest[0] + r('due') * (BAIT.rest[1] - BAIT.rest[0]) : BAIT.first;
        if (bag.clock < due || !lureFree(ctx, 'angler') || fightNear(ctx, her)) return;
        const [fx, fz] = directionOf(her.heading);
        const spot = unseenSpot(ctx, { x: her.x, z: her.z, near: BAIT.near, far: BAIT.far, way: Math.atan2(fz, fx), luck: r('spot', Math.floor(s.played)), tall: 7, wide: 6, ok: (x, z) => mayLie(x, z, her) });
        if (spot) lay(spot.x, spot.z, her);
      },
    });

    return {
      tick() {
        told.forget(s.played, ANGLER.kept);
        return false;
      },
      api: {
        get now() {
          return now;
        },
        get bait() {
          return bait;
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
        get was() {
          return was;
        },
        get pays() {
          const q = bait ?? now;
          return q ? paysAt(q.x, q.z) : 0;
        },
        tell(l, places) {
          light = l;
          keep = places;
        },
        near: (x, z) => !!bait && !turning && Math.hypot(x - bait.x, z - bait.z) < BAIT.reach + 4 && !fightNear(ctx, { x, z }),
        claim: () => turn(),
        get held() {
          return now;
        },
        prepare(what, shape) {
          bag.prep = what;
          if (shape) bag.met = SHAPES.indexOf(shape);
        },
        next(a) {
          asked = a;
        },
      },
    };
  },
});
export const isAngler = (q: string): boolean => q.startsWith('angler-');
