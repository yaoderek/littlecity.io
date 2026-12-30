// The sea serpent (Fighting 24): the great snake of the deep sea. Met now and then as the sea's deck deals
// things (../../sea/met/deck), it is fought by her ship at the helm and the ships with her. Pure. Drawn by
// ./serpent.show.ts; how its body lies is ./body.ts.
//
// Derek, 2026-12-22: "Adding a serpent that's fun and fair."
//
// The fight is one shape, learned in a round or two:
//
//   it circles     its loops arching in and out of the sea show where it is. A ball on its body does one, on its head
//                  two (its health is counted in those)
//   its sign       it turns on her, the water glows, and what will be struck is drawn on the sea: SERPENT.sign seconds or more
//   its attack     sailed out of:
//     the lunge    straight along a line on the water: turn out of it
//     the coil     it swims a ring round her and draws it in; the ring has one gap: sail out of the gap. Caught, she is
//                  held and squeezed until three balls strike it (or it tires)
//     the dive     it goes under; a dark shadow comes under her, stops, and it bursts up there: keep moving
//     the tail     (from half its health) its tail rises by her and sweeps the water round it: sail away from it
//   its head up    after an attack that missed, it lies with its head high out of the water, slow, SERPENT.up seconds: the
//                  time to hit it. (After one that struck, a shorter while.)
//
// From half its health it is a little quicker. Fair, always: one attack at a time; each has its sign; none is begun that
// she could not still sail out of as she lies (./dodge.ts sails her on and sees), nor a lunge while its head is off her
// screen (`seen`, the drawing's word); a blow never takes over a quarter of a sound hull.
//
// Where: any deep open water (Derek, 2026-12-28: "sea serpent any deep water") far from home, from any pier, town or
// lighthouse (SERPENT.home, .open, .keep), not with
// armed ships near. When: to a ship with a gun and a fleet of FAIR.least (../kraken/fair.ts, whose rest between krakens
// it borrows), its own rest passed, never with the kraken nor soon after one (the deck deals one thing at a time). It
// keeps to its own water: she sails far enough and it goes under and is gone, with nothing won.
//
// Won: its hoard floats, more the first time, and the first one gives the serpent's scale: a figurehead the ship she
// steers wears for good (./scale.ts, her turning a tenth quicker).
//
// Its bag (`state.content.serpent`): how many were met and beaten, when the last ended (seconds of play), the scale, and
// only in a prepared scene's save `prep`. The fight itself is not saved: closing the game, it is gone.

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { keyX, keyZ } from '@/core/grid';
import { rand } from '@/core/rand';
import { craftKey, foesOf, goneOf, leadOf, shipsSeen, type FoeClaim, type FoeCraft } from '@/empire/lights/fighting/foes';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { craftUpKey, gunsWith, levelsOf } from '@/empire/lights/sea/upgrades';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, drawnHullOf, headingOf } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { hullLeft, hurtShip } from '../duel/duel.rules';
import { unarmed } from '../../sea/rescue/early';
import { FAIR, fleetStrength, safeWater, shipsOwned } from '../kraken/fair';
import { leaveWreck } from '../wreckage/wreckage.rules';
import { joinDeck, type Her } from '../../sea/met/deck/deck.rules';
import { claimBattle, claimDangers, type Danger } from '../mate/danger';
import { BODY, girth, halfGap, JOINTS, lieOut, loopsOf, onCoil, pose, Trail, type Coil, type Lie, type Loop } from './body';
import { clears, hullFrom, sailOn, sailTo, waysOut, type Sailing } from './dodge';
import { inSight, unseenSpot } from '@/empire/lights/shared/births';

export const SERPENT = {
  // ── when and where ──
  /** Columns from her home berth its water begins; open water all round; columns kept from piers and lighthouses. */
  home: 130,
  open: 11,
  keep: 30,
  /** (World 28) ... and from a town's middle: a port's harbour and the water its arena fights on (it rose at Marmora's moles). */
  town: 56,
  /** No armed foe within this many columns as it rises. */
  alone: 34,
  /** Seconds of play from one to the next, against a fleet of FAIR.least and of FAIR.strong and above; and after a kraken. */
  rest: [900, 420] as readonly [number, number],
  afterKraken: 180,
  /** A hull of fewer hits than this is no match for it (a blow would take over a quarter). */
  leastHull: 4,
  // ── its size and health ──
  size: { first: 1, dinghy: 1, skiff: 1, cog: 1, pathfinder: 1.05, frigate: 1.12, galleon: 1.2, ironclad: 1.25 } as Readonly<Record<string, number>>,
  /** Its health against one gun, and more for each gun of hers beyond it, at most; a ball on its body, on its head. */
  health: 12,
  gun: 14,
  most: 300,
  body: 1,
  head: 2,
  // ── its shape of fight (seconds) ──
  rises: 3.2,
  circle: [4.2, 3.4] as readonly [number, number],
  /** An attack's sign, at least; the lunge's, the tail's. */
  sign: 1.6,
  lungeSign: 1.9,
  tailSign: 1.9,
  up: 4,
  upHit: 2.4,
  /** It is this much quicker from half its health. */
  angry: 1.15,
  // ── its swimming (columns, columns a second, radians a second) ──
  orbit: 9.2,
  /** From half its health it comes this much closer; and circles this many seconds more, at most, for its tail to come by her. */
  closer: 0.77,
  tailWait: 5,
  swim: 4.4,
  chase: 6.5,
  turn: 2.3,
  slow: 0.9,
  /** Its head keeps this far off her hull. */
  room: 3,
  /** Its head's height: swimming, up, bursting out of the sea. */
  low: 0.55,
  high: 2.7,
  burst: 5.2,
  // ── the lunge ──
  lungeAt: 14,
  /** Columns past her its lane runs, the lane at most, its half width. */
  past: 5.5,
  lane: 16,
  width: 1.15,
  /** It draws near enough to lunge within this many columns of her, and no nearer than. */
  lungeFrom: [6, 13] as readonly [number, number],
  // ── the coil ──
  ring: 7.6,
  /** Seconds it takes to swim round her, to draw the ring in until its gap is shut, then tight. */
  round: 2.6,
  draw: 3.4,
  shut: 0.7,
  /** Held: the ring lies this far past her hull's half length; seconds to the first squeeze, between them, at most held; balls that loose her. */
  tight: 0.95,
  firstSqueeze: 5,
  squeeze: 6.5,
  held: 17,
  loose: 3,
  // ── the dive ──
  sinks: 1.1,
  /** Through a hole in the sea: its first columns (its neck) come with its head, the rest at so many columns a second. */
  holds: 5.5,
  pours: 13,
  shadow: 1.7,
  bursts: 0.85,
  burstR: 1.75,
  // ── the tail ──
  tailReach: 8.0,
  tailArc: 1.15,
  sweep: 0.75,
  /** Its root lies this far from her. */
  tailFrom: [5.4, 7.5] as readonly [number, number],
  // ── its end ──
  /** She is this far from it, this many seconds: it lets her go. */
  flees: 30,
  /** It never follows her within this many columns of land. */
  shore: 6,
  lost: 2.5,
  water: 64,
  dies: 4.2,
  leaves: 2.4,
  hoard: PAY.monsters.serpent,
  firstHoard: PAY.monsters.serpentFirst,
  spread: 2.4,
  kept: 8,
} as const;

export type SerpentPhase = 'rise' | 'circle' | 'aim' | 'lunge' | 'ring' | 'round' | 'draw' | 'shut' | 'hold' | 'dive' | 'shadow' | 'mark' | 'burst' | 'tail' | 'sweep' | 'up' | 'dying' | 'leaving';
/** (Slice 06) Seconds a serpent prepared at its last breath has left. */
const LAST = 3;

export type SerpentAttack = 'lunge' | 'coil' | 'dive' | 'tail';

/** The serpent up now (not saved). */
export interface SerpentNow extends Lie {
  /** Serpents met, this one included (its foes' ids: `serpent-<n>-…`). */
  n: number;
  /** Seconds since it was dealt; its phase, and seconds in it. */
  t: number;
  phase: SerpentPhase;
  pt: number;
  /** Its head's back on the water, and the way it swims (radians). */
  x: number;
  z: number;
  yaw: number;
  v: number;
  taken: number;
  of: number;
  hitAt: number;
  /** Where the last ball struck: its head (−1) or a joint. */
  hitOn: number;
  /** Its joints as they lie now (./body.ts). */
  joints: Float64Array;
  loops: Loop[];
  outs: number;
  /** Where it rose: its own water. */
  home: { x: number; z: number };
  /** The way round her it circles. */
  dir: 1 | -1;
  attacks: number;
  attack: SerpentAttack | null;
  last: SerpentAttack | null;
  /** Seconds this sign stands. */
  signs: number;
  /** The lunge's lane. */
  lane: { x0: number; z0: number; x1: number; z1: number; hit: string[] } | null;
  /** The coil's ring as it is swum; balls that struck it since it held her; when it squeezes next. */
  coiling: { x: number; z: number; r0: number; gap: number; dir: 1 | -1; from: { x: number; z: number; yaw: number }; hits: number; next: number; squeezes: number; free: boolean } | null;
  /** The dive's shadow: where it lies, and set once it has stopped. */
  shade: { x: number; z: number; set: boolean } | null;
  /** The tail's sweep: about where, from and to (radians), and whom it struck. */
  sweeping: { x: number; z: number; from: number; to: number; hit: string[] } | null;
  /** How long its head stays up this time; the last attack struck her. */
  upFor: number;
  struck: boolean;
  /** Its end: beaten, or left behind; when (seconds of the fight). */
  ending: 'won' | 'fled' | null;
  endAt: number;
}

export interface SerpentTold {
  what: 'up' | 'sign' | 'bite' | 'miss' | 'caught' | 'squeeze' | 'loose' | 'burst' | 'swept' | 'hit' | 'half' | 'won' | 'scale' | 'fled';
  at: number;
  x: number;
  z: number;
  attack?: SerpentAttack;
  /** A ball on its head. */
  head?: boolean;
  /** The first time it makes this attack (its few words are said). */
  first?: boolean;
}

interface SerpentBag {
  met: number;
  won: number;
  last: number | null;
  /** The serpent's scale is hers. */
  scale: boolean;
  /** Attacks she has seen, so each is told once. */
  known: SerpentAttack[];
  prep?: 'coil' | 'won' | 'half' | 'last';
}

export interface Serpent {
  readonly now: Readonly<SerpentNow> | null;
  readonly met: number;
  readonly won: number;
  readonly last: number | null;
  readonly told: readonly SerpentTold[];
  /** The serpent's scale is hers: the ship she steers wears it, and turns SCALE.turn times as fast. */
  readonly scale: boolean;
  may(her: Readonly<Her>, prepared?: boolean): boolean;
  /** The drawing says whether its head is on her screen now (left unsaid: it is). */
  seen(on: boolean): void;
  /** Prepared scenes: the next dealt is closing its coil round her; at its last breath; half beaten. */
  prepare(what: 'coil' | 'won' | 'half' | 'last'): void;
  /** (Slice 06) Its end has been shown (its film): one that is ending is gone at once. */
  over(): void;
  /** Scenes and tests: the attack it makes next. */
  next(a: SerpentAttack): void;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const ALL: readonly SerpentAttack[] = ['lunge', 'coil', 'dive', 'tail'];
const TAU = Math.PI * 2;
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const ease = (t: number): number => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
/** `a` eased toward `b` at `rate` a second. */
const toward = (a: number, b: number, rate: number, dt: number): number => a + (b - a) * (1 - Math.exp(-rate * dt));

export const serpentHead = (n: number): string => `serpent-${n}-head`;
export const isSerpent = (id: string): boolean => id.startsWith('serpent-');

/** Signs last longer for a ship that turns slower than a cog. */
export const slowness = (kind: string): number => Math.max(1, Math.min(1.35, CRAFT.cog.turn / (CRAFT[kind as CraftKind]?.turn ?? CRAFT.cog.turn)));

/** Its phases in which its head may be struck: out of the water. */
const headOut = (k: Readonly<SerpentNow>): boolean => k.sunk < 0.35 && k.phase !== 'dying' && k.phase !== 'leaving';

export default defineRules<SerpentBag, Serpent>({
  name: 'serpent',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const whole = (v: unknown): number => Math.max(0, Math.floor(num(v, 0)));
    return {
      met: whole(o.met),
      won: whole(o.won),
      last: typeof o.last === 'number' && Number.isFinite(o.last) ? o.last : null,
      scale: o.scale === true,
      known: Array.isArray(o.known) ? ALL.filter((a) => (o.known as unknown[]).includes(a)) : [],
      ...(o.prep === 'coil' || o.prep === 'won' || o.prep === 'half' || o.prep === 'last' ? { prep: o.prep } : {}),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let now: SerpentNow | null = null;
    let told: SerpentTold[] = [];
    let inView = true, unseen = 0;
    /** Who it was stepped against last (where her home lies). */
    let lately: Readonly<Her> | null = null;
    /** Seconds she has been too far from it. */
    let lost = 0;
    let asked: SerpentAttack | null = null;
    const was = { x: 0, z: 0, seen: false };
    /** Her way as seen (columns a second, smoothed), and along her bow. */
    const way = { x: 0, z: 0 };
    const set = { x: 0, z: 0 };
    const NO_SET = { x: 0, z: 0 };
    const P = { x: 0, z: 0 };
    let claims: FoeClaim[] = [];

    const tell = (what: SerpentTold['what'], x: number, z: number, more: Partial<SerpentTold> = {}): void => {
      told.push({ what, at: s.played, x, z, ...more });
    };
    const forget = (): void => {
      if (told.length && told[0]!.at < s.played - SERPENT.kept) told = told.filter((t) => t.at >= s.played - SERPENT.kept);
    };
    const herCraft = (her: Readonly<Her>): FoeCraft => leadOf(ctx)?.craft ?? { kind: her.kind, ship: null };
    const gunsOn = (c: FoeCraft): number => {
      const g = s.content.gun as { fitted?: boolean; fits?: Record<string, unknown> } | undefined;
      const base = c.kind === 'first' ? (g?.fitted === true ? 1 : 0) : ((SHIP_WAR.guns as Record<string, number>)[c.kind] ?? 0);
      const all = gunsWith(base, levelsOf(s.sea?.up, craftUpKey(c)));
      const fits = g?.fits?.[craftKey(c)];
      return Math.max(Array.isArray(fits) && fits.length ? 1 : 0, all > 1 ? Math.ceil(all / 2) : all);
    };
    type Ship = { craft: FoeCraft; key: string; x: number; z: number; heading: number; helm: boolean };
    const ships = (her: Readonly<Her>): Ship[] => {
      const mine = herCraft(her);
      const out: Ship[] = [{ craft: mine, key: craftKey(mine), x: her.x, z: her.z, heading: her.heading, helm: true }];
      for (const o of shipsSeen(ctx)) if (o.key !== out[0]!.key && !goneOf(ctx, o.craft)) out.push({ craft: o.craft, key: o.key, x: o.x, z: o.z, heading: o.heading, helm: false });
      return out;
    };
    const sizeFor = (kind: string): number => SERPENT.size[kind] ?? 1;

    let helmKind: string = 'cog';
    /** Her ships' hulls near it, which its body slips under. */
    const keelsOf = (k: SerpentNow, all: readonly Ship[]): void => {
      k.over = 0;
      for (const o of all) {
        if (Math.hypot(o.x - k.x, o.z - k.z) > BODY.long * k.size + 6) continue;
        const [long, beam] = drawnHullOf(o.craft.kind as CraftKind), [fx, fz] = directionOf(o.heading);
        const q = (k.keels[k.over++] ??= { x: 0, z: 0, fx: 0, fz: 0, half: 0, beam: 0 });
        Object.assign(q, { x: o.x, z: o.z, fx, fz, half: long / 2, beam: beam / 2 });
      }
    };

    /** Its health against her ships as they are. */
    const healthFor = (her: Readonly<Her>): number => {
      let guns = 0;
      for (const o of ships(her)) guns += gunsOn(o.craft);
      return Math.min(SERPENT.most, SERPENT.health + SERPENT.gun * Math.max(0, guns - 1));
    };

    // ── its water ──
    /** Open water at a point and `r` columns round it (sampled). */
    const wet = (x: number, z: number, r: number): boolean => {
      const w = craftSea(ctx.isWater, ctx.world);
      if (!w) return !ctx.isWater;
      const n = r <= 1 ? 4 : 12;
      if (!w(Math.floor(x), Math.floor(z))) return false;
      for (let q = r; q > 0.5; q -= 3) for (let i = 0; i < n; i++) if (!w(Math.floor(x + Math.sin((i / n) * TAU) * q), Math.floor(z + Math.cos((i / n) * TAU) * q))) return false;
      return true;
    };
    const safe = (x: number, z: number, her: Readonly<Her>): boolean => unarmed(ctx) || safeWater(x, z, her.home, her.bay, ctx.yardList.map((y) => ({ x: keyX(y.at) + 0.5, z: keyZ(y.at) + 0.5 })));
    /** The deep far from home, clear of any pier, town's shore or lighthouse. */
    const itsWater = (x: number, z: number, her: Readonly<Her>): boolean => {
      if (Math.hypot(x - her.home.x, z - her.home.z) < SERPENT.home || safe(x, z, her)) return false;
      for (const l of ctx.lighthouseList?.() ?? []) if (Math.hypot(x - l.x, z - l.z) < SERPENT.keep) return false;
      return wet(x, z, SERPENT.open);
    };
    /** Seconds between one and the next against her fleet (Infinity: none come). */
    const rest = (): number => {
      const n = fleetStrength(shipsOwned(s));
      if (n < FAIR.least) return Infinity;
      const e = Math.min(1, (n - FAIR.least) / (FAIR.strong - FAIR.least));
      return SERPENT.rest[0] * Math.pow(SERPENT.rest[1] / SERPENT.rest[0], e);
    };
    const mayHere = (at: { x: number; z: number }, her: Readonly<Her>, prepared: boolean): boolean => {
      if (her.kind === 'dinghy') return false;
      const mine = herCraft(her);
      if (gunsOn(mine) < 1) return false;
      if ((hullLeft(ctx, mine)?.of ?? SERPENT.leastHull) < SERPENT.leastHull) return false;
      if (!itsWater(at.x, at.z, her) || !wet(her.x, her.z, SERPENT.open - 3)) return false;
      if (prepared) return true;
      if (ctx.townList.some((t) => Math.hypot(at.x - t.x, at.z - t.z) < SERPENT.town)) return false;
      const r = rest();
      if (!Number.isFinite(r) || (bag.last !== null && s.played - bag.last < r)) return false;
      const kr = (s.content.kraken as { last?: unknown } | undefined)?.last;
      if (typeof kr === 'number' && s.played - kr < SERPENT.afterKraken) return false;
      return !foesOf(ctx).some((f) => f.armed && f.afloat && Math.hypot(f.x - her.x, f.z - her.z) < SERPENT.alone);
    };

    // ── its blows ──
    /** Its blow on a ship: never over a quarter of her sound hull. */
    const blow = (o: Ship): void => {
      const of = hullLeft(ctx, o.craft)?.of ?? 4;
      hurtShip(ctx, o.craft, Math.max(of >= 8 ? 2 : 1, Math.floor(of / 5)));
      if (o.helm) now!.struck = true;
    };
    const sailing = (her: Readonly<Her>): Sailing => {
      const [fx, fz] = directionOf(her.heading);
      return { x: her.x, z: her.z, heading: her.heading, v: way.x * fx + way.z * fz };
    };
    const mad = (k: SerpentNow): number => (k.taken * 2 >= k.of ? SERPENT.angry : 1);
    const go = (k: SerpentNow, phase: SerpentPhase): void => {
      k.phase = phase;
      k.pt = 0;
    };
    /** Its head up and slow: the time to hit it. */
    const rest4 = (k: SerpentNow): void => {
      k.upFor = k.struck ? SERPENT.upHit : SERPENT.up;
      if (!k.struck) tell('miss', k.x, k.z, { attack: k.attack ?? undefined });
      k.last = k.attack;
      k.attack = null;
      k.lane = null;
      k.shade = null;
      go(k, 'up');
    };
    /** Its head swum `v` columns a second toward a point, turning no faster than it can, round any land. */
    const swim = (k: SerpentNow, tx: number, tz: number, v: number, dt: number, turn: number = SERPENT.turn): void => {
      const want = Math.atan2(tx - k.x, tz - k.z);
      const d = wrap(want - k.yaw), most = turn * dt;
      k.yaw = wrap(k.yaw + Math.max(-most, Math.min(most, d)));
      k.v = toward(k.v, v, 4, dt);
      for (const off of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.6, -2.6]) {
        const a = k.yaw + off;
        const nx = k.x + Math.sin(a) * k.v * dt, nz = k.z + Math.cos(a) * k.v * dt;
        if (!wet(nx + Math.sin(a) * 1.5, nz + Math.cos(a) * 1.5, 1)) continue;
        if (off) k.yaw = wrap(k.yaw + Math.sign(off) * Math.min(Math.abs(off), most * 1.5));
        put(k, nx, nz);
        return;
      }
    };
    const put = (k: SerpentNow, x: number, z: number): void => {
      k.trail.move(x, z);
      k.x = x;
      k.z = z;
    };

    /** Its head is never up against her hull: it draws it off as she comes. */
    const drawOff = (k: SerpentNow, her: Readonly<Her>, dt: number): void => {
      const room = SERPENT.room * k.size, near = hullFrom(her.kind, her.x, her.z, her.heading, k.x, k.z);
      if (near >= room) return;
      const a = Math.atan2(k.x - her.x, k.z - her.z), v = Math.min(3.4, (room - near) * 3) * dt;
      if (wet(k.x + Math.sin(a), k.z + Math.cos(a), 1)) put(k, k.x + Math.sin(a) * v, k.z + Math.cos(a) * v);
    };

    // ── choosing ──
    /** The lunge's lane from its head, laid where she will be if she sails on (`lead` of the way), or null: no fair one. */
    const layLane = (k: SerpentNow, her: Readonly<Her>, signs: number): SerpentNow['lane'] => {
      const from = sailing(her), kind = her.kind;
      const speed = SERPENT.lungeAt * mad(k);
      for (const lead of [1, 0.6, 0.25]) {
        const s0 = { ...from };
        const until = signs + Math.hypot(her.x - k.x, her.z - k.z) / speed;
        for (let t = 0; t < until * lead; t += 0.1) sailOn(s0, kind, { steer: 0, sail: from.v > 0.3 ? 1 : 0 }, 0.1);
        const dx = s0.x - k.x, dz = s0.z - k.z, d = Math.hypot(dx, dz) || 1;
        const long = Math.min(SERPENT.lane * k.size, d + SERPENT.past);
        const ux = dx / d, uz = dz / d;
        const lane = { x0: k.x, z0: k.z, x1: k.x + ux * long, z1: k.z + uz * long, hit: [] as string[] };
        let open = true;
        for (let q = 0; q <= long && open; q += 1) open = wet(k.x + ux * q, k.z + uz * q, 1);
        if (!open) continue;
        const wide = SERPENT.width * k.size;
        const hits = (t: number, h: Readonly<Sailing>): boolean => {
          const q = (t - signs) * speed;
          return q >= 0 && q <= long + 1 && hullFrom(kind, h.x, h.z, h.heading, k.x + ux * q, k.z + uz * q) < wide + 0.85;
        };
        // (The plain answer must do: out of the lane on the side her bow is on already. And another besides, so it is no puzzle.)
        const [fx, fz] = directionOf(from.heading);
        const lies = (her.x - k.x) * -uz + (her.z - k.z) * ux + (fx * -uz + fz * ux) * 3, side = lies < 0 ? -1 : 1;
        const over = signs + long / speed + 0.1;
        // (And where her bow tells no side, either will do.)
        if (Math.abs(lies) < 1 && !clears(from, kind, uz * side, -ux * side, over, hits)) continue;
        if (clears(from, kind, -uz * side, ux * side, over, hits) && waysOut(from, kind, over, hits) >= 2) return lane;
      }
      return null;
    };
    /** The ring laid round where she is going, its gap where she can reach it before it shuts, or null. */
    const layRing = (k: SerpentNow, her: Readonly<Her>, signs: number, slow: number): SerpentNow['coiling'] => {
      const from = sailing(her), kind = her.kind, r0 = SERPENT.ring * k.size;
      const lead = Math.min(1.6, Math.max(0, from.v) > 0.3 ? 1.6 : 0);
      const cx = her.x + way.x * lead, cz = her.z + way.z * lead;
      if (!wet(cx, cz, r0 + 1.5)) return null;
      const [fx, fz] = directionOf(her.heading);
      const bow = Math.atan2(fx, fz);
      const flip = rand(seed, 'serpent', k.n, k.attacks, 'gap') < 0.5 ? 1 : -1;
      const near = Math.atan2(k.x - cx, k.z - cz);
      const shutAt = signs + (SERPENT.round + SERPENT.draw * 0.72) * slow;
      for (const off of [0.8, -0.8, 0.45, -0.45, 1.1, -1.1, 0]) {
        const gap = wrap(bow + off * flip);
        const gx = cx + Math.sin(gap) * (r0 + 4), gz = cz + Math.cos(gap) * (r0 + 4);
        if (!wet(gx, gz, 2)) continue;
        if (sailTo(from, kind, { x: gx, z: gz }, shutAt, (_t, h) => Math.hypot(h.x - cx, h.z - cz) > r0 + 0.6) === null) continue;
        // (Swum the way that begins at the gap's edge nearer its head.)
        const half = halfGap(BODY.long * k.size, r0);
        const dir = Math.abs(wrap(gap + half - near)) <= Math.abs(wrap(gap - half - near)) ? 1 : -1;
        return { x: cx, z: cz, r0, gap, dir, from: { x: k.x, z: k.z, yaw: k.yaw }, hits: 0, next: 0, squeezes: 0, free: false };
      }
      return null;
    };
    /** The tail's sweep about a point of its body near her, or null: none near, or no way out of it. */
    const layTail = (k: SerpentNow, her: Readonly<Her>, signs: number): SerpentNow['sweeping'] => {
      const j = JOINTS - 1 - Math.round(BODY.tail / BODY.gap);
      const x = k.joints[j * 3]!, z = k.joints[j * 3 + 2]!;
      const dx = her.x - x, dz = her.z - z, d = Math.hypot(dx, dz);
      if (d < SERPENT.tailFrom[0] * k.size || d > SERPENT.tailFrom[1] * k.size) return null;
      const mid = Math.atan2(dx, dz);
      const reach = SERPENT.tailReach * k.size;
      // (The plain answer, sailing straight away from it, must do.)
      if (!clears(sailing(her), her.kind, dx / d, dz / d, signs + SERPENT.sweep, (t, h) => t > signs && hullFrom(her.kind, h.x, h.z, h.heading, x, z) < reach + 0.2)) return null;
      const side = k.dir;
      return { x, z, from: mid - side * SERPENT.tailArc, to: mid + side * SERPENT.tailArc, hit: [] };
    };
    /** Its next attack begun, if one is fair now. */
    const attack = (k: SerpentNow, her: Readonly<Her>): boolean => {
      const slow = slowness(her.kind);
      const angry = k.taken * 2 >= k.of;
      // (The first three each once, the plainest first; then by the seed, never one twice running.)
      const order: SerpentAttack[] = ['lunge', 'dive', 'coil'];
      let list: SerpentAttack[];
      if (asked) list = [asked];
      else if (k.attacks < 3) list = [order[k.attacks]!, ...order.filter((_, i) => i !== k.attacks)];
      else {
        const r = Math.floor(rand(seed, 'serpent', k.n, k.attacks, 'which') * 3);
        list = [order[r]!, order[(r + 1) % 3]!, order[(r + 2) % 3]!];
      }
      if (!asked) list = list.filter((a) => a !== k.last);
      if (angry && !asked && k.last !== 'tail') {
        list.unshift('tail');
        // (Half the time it means its tail, and circles on a little for it to come by her.)
        if (k.pt < SERPENT.circle[1] + SERPENT.tailWait && rand(seed, 'serpent', k.n, k.attacks, 'tail') < 0.5) list.length = 1;
      }
      for (const a of list) {
        if (a === 'lunge') {
          // (Never from off her screen; kept off it a while, it does something else.)
          if (!inView) continue;
          const d = Math.hypot(k.x - her.x, k.z - her.z);
          if (d < SERPENT.lungeFrom[0] || d > SERPENT.lungeFrom[1] * k.size) continue;
          const signs = SERPENT.lungeSign * slow;
          const lane = layLane(k, her, signs);
          if (!lane) continue;
          k.lane = lane;
          k.signs = signs;
          go(k, 'aim');
        } else if (a === 'coil') {
          const signs = SERPENT.sign * slow;
          const c = layRing(k, her, signs, slow);
          if (!c) continue;
          k.coiling = c;
          k.signs = signs;
          go(k, 'ring');
        } else if (a === 'dive') {
          if (!wet(her.x, her.z, 5)) continue;
          k.signs = SERPENT.sign * slow;
          k.shade = { x: k.x, z: k.z, set: false };
          go(k, 'dive');
        } else {
          const signs = SERPENT.tailSign * slow;
          const sw = layTail(k, her, signs);
          if (!sw) continue;
          k.sweeping = sw;
          k.signs = signs;
          go(k, 'tail');
        }
        asked = null;
        k.attack = a;
        k.attacks++;
        k.struck = false;
        const first = !bag.known.includes(a);
        if (first) bag.known.push(a);
        // (The dive's sign is its shadow: told as that comes.)
        tell('sign', k.x, k.z, { attack: a, first });
        return true;
      }
      return false;
    };

    // ── its coil held and let go ──
    const letGo = (k: SerpentNow, hit: boolean): void => {
      const c = k.coil;
      if (c) {
        // Its way is laid anew along the turns it lay in, and it swims off out of them.
        const keep: Coil = { ...c }, long = BODY.long * k.size;
        k.trail.relay((q, out) => void onCoil(keep, long, q, out));
        const a = onCoil(keep, long, 0, P);
        [k.x, k.z] = [P.x, P.z];
        k.yaw = wrap(a + (Math.PI / 2) * keep.dir);
      }
      k.coil = null;
      k.coiling = null;
      set.x = set.z = 0;
      k.struck = hit;
    };

    const end = (): void => {
      now = null;
      bag.last = s.played;
      claims = [];
      set.x = set.z = 0;
    };
    /** (Slice 06) A prepared scene's last hit, in so many seconds (Infinity: none). */
    let lastIn = Infinity;
    const won = (): void => {
      lastIn = Infinity;
      const k = now!;
      const first = bag.won === 0;
      bag.won++;
      if (k.coil) letGo(k, false);
      k.ending = 'won';
      k.endAt = k.t;
      k.attack = null;
      k.lane = k.shade = k.sweeping = null;
      k.tail = null;
      go(k, 'dying');
      const hoard = first ? SERPENT.firstHoard : SERPENT.hoard;
      for (let i = 0; i < hoard.pieces; i++) {
        const a = rand(seed, 'serpent', k.n, i, 'hoard') + (i * TAU) / hoard.pieces;
        let x = k.x + Math.sin(a) * SERPENT.spread, z = k.z + Math.cos(a) * SERPENT.spread;
        if (!wet(x, z, 1)) [x, z] = [k.x, k.z];
        leaveWreck(ctx, x, z, { gold: at(hoard.gold, stageOf(ctx.s, x, z)), blocks: hoard.blocks });
      }
      tell('won', k.x, k.z);
      if (!bag.scale) {
        bag.scale = true;
        tell('scale', k.x, k.z);
      }
      ctx.emit('changed', null);
    };
    const leave = (k: SerpentNow): void => {
      if (k.coil) letGo(k, false);
      k.ending = 'fled';
      k.endAt = k.t;
      k.attack = null;
      k.lane = k.shade = k.sweeping = null;
      k.tail = null;
      k.coiling = null;
      go(k, 'leaving');
      tell('fled', k.x, k.z);
    };

    /** The part of it that is a wall (joints from its head): the ring it lays and draws in round her. The rest gives way under a keel. */
    const wall = (k: SerpentNow): number => {
      if (k.phase === 'round') return Math.floor(BODY.joints * clamp01(k.pt / (SERPENT.round * slowness(helmKind))));
      return k.phase === 'draw' || k.phase === 'shut' || k.phase === 'hold' ? JOINTS : 0;
    };
    /** What a ball may strike now: its head, and each loop out of the water. */
    const reclaim = (k: SerpentNow): void => {
      lieOut(k, k.joints);
      k.outs = loopsOf(k, k.joints, k.loops);
      claims = [];
      if (k.ending || k.sunk > 0.6) return;
      const solid = wall(k);
      const p = k.joints, more = { hits: k.of, taken: Math.min(k.taken, k.of - 1), afloat: true } as const;
      if (headOut(k) && p[1]! > -0.2) claims.push({ id: serpentHead(k.n), x: k.x + Math.sin(k.yaw) * 0.5 * k.size, z: k.z + Math.cos(k.yaw) * 0.5 * k.size, r: 1.05 * k.size, ...(solid ? {} : { passes: true }), ...more });
      for (let i = 0; i < k.outs; i++) {
        const o = k.loops[i]!, a = o.from * 3, b = o.to * 3;
        const dx = p[a]! - p[b]!, dz = p[a + 2]! - p[b + 2]!;
        const beam = girth((o.from + o.to) / 2 / BODY.joints) * 2 * k.size;
        claims.push({ id: `serpent-${k.n}-loop-${o.n}`, x: (p[a]! + p[b]!) / 2, z: (p[a + 2]! + p[b + 2]!) / 2, r: beam / 2, heading: headingOf(dx, dz), long: Math.max(beam, Math.hypot(dx, dz)), beam, ...(o.to > solid ? { passes: true } : {}), ...more });
      }
    };

    const struck = (id: string, blow?: number): void => {
      const k = now;
      if (!k || k.ending) return;
      const head = id === serpentHead(k.n);
      if (head && !headOut(k)) return;
      const before = k.taken * 2 >= k.of;
      k.taken = Math.min(k.of, k.taken + (blow ?? (head ? SERPENT.head : SERPENT.body)));
      k.hitAt = k.t;
      const c = claims.find((f) => f.id === id);
      const loop = head ? null : k.loops.find((o, i) => i < k.outs && id.endsWith(`-loop-${o.n}`));
      k.hitOn = loop ? (loop.from + loop.to) >> 1 : -1;
      tell('hit', c?.x ?? k.x, c?.z ?? k.z, { head });
      if (k.taken >= k.of) return won();
      if (!before && k.taken * 2 >= k.of) tell('half', k.x, k.z);
      // Held in its coil, her third ball looses her.
      if (k.phase === 'hold' && k.coiling && ++k.coiling.hits >= SERPENT.loose) {
        tell('loose', k.x, k.z);
        letGo(k, false);
        k.last = 'coil';
        k.attack = null;
        k.upFor = SERPENT.up;
        go(k, 'up');
      }
      reclaim(k);
      ctx.emit('changed', null);
    };
    ctx.claimFoes('serpent', () => claims, (id) => struck(id), { blow: struck });

    /** One step of it. False: it is over. */
    const step = (dt: number, her: Readonly<Her>): boolean => {
      const k = now;
      if (!k) return false;
      k.t += dt;
      k.pt += dt;
      // Her way as she sails it (without what its coil drags her).
      if (dt > 0) {
        if (was.seen && Math.hypot(her.x - was.x, her.z - was.z) < 3) {
          way.x = toward(way.x, (her.x - was.x) / dt - set.x, 6, dt);
          way.z = toward(way.z, (her.z - was.z) / dt - set.z, 6, dt);
        }
        [was.x, was.z, was.seen] = [her.x, her.z, true];
      }
      set.x = set.z = 0;
      unseen = inView ? 0 : unseen + dt;
      const p = k.pt, z = k.size, fast = mad(k), slow = slowness(her.kind);
      const all = ships(her);
      const down = goneOf(ctx, herCraft(her));
      helmKind = her.kind;
      lately = her;
      keelsOf(k, all);
      k.give = toward(k.give, k.phase === 'round' || k.phase === 'draw' || k.phase === 'shut' || k.phase === 'hold' ? 0 : 1, 5, dt);

      if (k.ending) {
        k.rise = toward(k.rise, k.ending === 'won' && p < 1.2 ? SERPENT.high * 1.25 : -0.4, 3, dt);
        k.arch = toward(k.arch, 0.5, 1.5, dt);
        if (k.ending !== 'won') k.gone += SERPENT.pours * dt;
        const over = k.ending === 'won' ? SERPENT.dies : SERPENT.leaves;
        k.sunk = ease((p - (k.ending === 'won' ? 1.4 : 0.1)) / (over - (k.ending === 'won' ? 1.6 : 0.4)));
        const a = k.yaw, v = k.ending === 'won' ? 0.7 : SERPENT.swim;
        k.v = toward(k.v, v, 3, dt);
        if (wet(k.x + Math.sin(a) * 2, k.z + Math.cos(a) * 2, 1)) put(k, k.x + Math.sin(a) * k.v * dt, k.z + Math.cos(a) * k.v * dt);
        reclaim(k);
        if (p >= over) {
          end();
          return false;
        }
        return true;
      }
      if ((lastIn -= dt) <= 0) {
        won();
        reclaim(k);
        return true;
      }
      // Left behind: she sailed out of its water, or into a harbour's.
      // (Or close in by a shore: it is a beast of the deep, and never comes up to a town's quay.)
      lost = Math.hypot(her.x - k.x, her.z - k.z) > SERPENT.flees * z || !wet(her.x, her.z, SERPENT.shore) ? lost + dt : 0;
      if (k.phase !== 'hold' && (Math.hypot(her.x - k.home.x, her.z - k.home.z) > SERPENT.water || lost > SERPENT.lost || safe(her.x, her.z, her))) {
        leave(k);
        reclaim(k);
        return true;
      }

      let rise: number = SERPENT.low, arch = 1, sunk = 0, turnUp = 5;
      switch (k.phase) {
        case 'rise': {
          // It breaches: up out of the sea ahead of her, over, and down into its circle.
          rise = p < 0.35 ? 0 : p < 1.7 ? SERPENT.burst * 0.86 : SERPENT.low;
          sunk = p < 0.35 ? 1 : 0;
          turnUp = 4;
          swim(k, k.x + Math.sin(k.yaw) * 6, k.z + Math.cos(k.yaw) * 6, p < 1.7 ? 1.4 : SERPENT.swim, dt);
          if (p < SERPENT.rises) break;
          // (Its health against her ships as they are now: on the helm's first frame hers is not told yet.)
          if (k.taken === 0) k.of = healthFor(her);
          go(k, 'circle');
          break;
        }
        case 'circle': {
          const a = Math.atan2(k.x - her.x, k.z - her.z), d = Math.hypot(k.x - her.x, k.z - her.z);
          const r = SERPENT.orbit * z * (k.taken * 2 >= k.of ? SERPENT.closer : 1);
          const on = a + k.dir * 0.75;
          const far = d > r + 3;
          drawOff(k, her, dt);
          swim(k, her.x + way.x * 0.7 + Math.sin(on) * r, her.z + way.z * 0.7 + Math.cos(on) * r, (far ? SERPENT.chase : SERPENT.swim) * fast, dt);
          if (!down && p >= SERPENT.circle[k.taken * 2 >= k.of ? 1 : 0] && (inView || unseen > 5) && attack(k, her)) break;
          break;
        }
        case 'aim': {
          // It turns on her, its head drawn back and low, and waits: the lane is drawn.
          const l = k.lane!;
          const want = Math.atan2(l.x1 - l.x0, l.z1 - l.z0);
          const e = clamp01(p / (k.signs * 0.6));
          k.yaw = wrap(k.yaw + wrap(want - k.yaw) * Math.min(1, dt * (2 + 9 * e)));
          k.v = 0;
          rise = SERPENT.high * 0.62;
          arch = 0.7;
          if (p >= k.signs) {
            k.yaw = want;
            go(k, 'lunge');
          }
          break;
        }
        case 'lunge': {
          const l = k.lane!, long = Math.hypot(l.x1 - l.x0, l.z1 - l.z0), v = SERPENT.lungeAt * fast;
          const q = Math.min(long, v * p);
          const ux = (l.x1 - l.x0) / long, uz = (l.z1 - l.z0) / long;
          // (Its jaws are tried all along the way it went this step.)
          const from = Math.max(0, q - v * dt);
          for (const o of all) {
            if (l.hit.includes(o.key)) continue;
            for (let w = from; w <= q + 1e-6; w += 0.4) {
              if (hullFrom(o.craft.kind, o.x, o.z, o.heading, l.x0 + ux * w, l.z0 + uz * w) >= SERPENT.width * z) continue;
              l.hit.push(o.key);
              blow(o);
              tell('bite', o.x, o.z, { attack: 'lunge' });
              break;
            }
          }
          put(k, l.x0 + ux * q, l.z0 + uz * q);
          k.v = v;
          rise = 0.7;
          arch = 0.55;
          turnUp = 9;
          if (q >= long) rest4(k);
          break;
        }
        case 'ring': {
          // It darts low to the gap's edge, along a curve that meets the ring as the ring runs; the ring is drawn.
          const c = k.coiling!, long = BODY.long * z;
          const a0 = c.gap + c.dir * halfGap(long, c.r0);
          const ex = c.x + Math.sin(a0) * c.r0, ez = c.z + Math.cos(a0) * c.r0;
          const yaw1 = a0 + (Math.PI / 2) * c.dir;
          const u = ease(clamp01(p / k.signs) * 0.5) * 2 - 0; // (it gathers way, and keeps it into the ring)
          const e = Math.min(1, u);
          const d = Math.hypot(ex - c.from.x, ez - c.from.z), pull = Math.max(3, d * 0.9);
          const h1 = 2 * e ** 3 - 3 * e ** 2 + 1, h2 = e ** 3 - 2 * e ** 2 + e, h3 = -2 * e ** 3 + 3 * e ** 2, h4 = e ** 3 - e ** 2;
          const nx = h1 * c.from.x + h2 * Math.sin(c.from.yaw) * pull + h3 * ex + h4 * Math.sin(yaw1) * pull;
          const nz = h1 * c.from.z + h2 * Math.cos(c.from.yaw) * pull + h3 * ez + h4 * Math.cos(yaw1) * pull;
          if (Math.hypot(nx - k.x, nz - k.z) > 1e-4) k.yaw = Math.atan2(nx - k.x, nz - k.z);
          k.v = dt > 0 ? Math.hypot(nx - k.x, nz - k.z) / dt : k.v;
          put(k, nx, nz);
          rise = 0.3;
          arch = 0;
          if (p >= k.signs) {
            k.yaw = yaw1;
            go(k, 'round');
          }
          break;
        }
        case 'round': {
          const c = k.coiling!, long = BODY.long * z;
          const e = clamp01(p / (SERPENT.round * slow));
          const a = c.gap + c.dir * (halfGap(long, c.r0) + (long / c.r0) * e);
          // (Sampled, so its way stays on the ring however long the frame.)
          const before = Math.atan2(k.x - c.x, k.z - c.z);
          const turn = wrap(a - before), n = Math.max(1, Math.ceil(Math.abs(turn) / 0.06));
          for (let i = 1; i <= n; i++) put(k, c.x + Math.sin(before + (turn * i) / n) * c.r0, c.z + Math.cos(before + (turn * i) / n) * c.r0);
          k.yaw = wrap(a + (Math.PI / 2) * c.dir);
          k.v = long / (SERPENT.round * slow);
          rise = 0.75;
          arch = 0;
          if (Math.hypot(her.x - c.x, her.z - c.z) > c.r0 + 0.4) c.free = true;
          if (e >= 1) {
            k.coil = { x: c.x, z: c.z, r: c.r0, gap: c.gap, dir: c.dir };
            go(k, 'draw');
          }
          break;
        }
        case 'draw': {
          // The ring drawn in: its length stays the same, so its gap closes.
          const c = k.coiling!, q = k.coil!, long = BODY.long * z;
          const shut = long / TAU;
          const e = clamp01(p / (SERPENT.draw * slow));
          q.r = c.r0 + (shut - c.r0) * e;
          rise = 0.8 + 0.7 * e;
          arch = 0;
          const d = Math.hypot(her.x - c.x, her.z - c.z);
          if (d > q.r + 0.3) c.free = true;
          onRing(k);
          if (e < 1) break;
          if (c.free || down) {
            letGo(k, false);
            rest4(k);
          } else {
            go(k, 'shut');
            tell('caught', her.x, her.z);
          }
          break;
        }
        case 'shut': {
          // Shut: it slides over itself, down round her.
          const c = k.coiling!, q = k.coil!, long = BODY.long * z;
          const tight = drawnHullOf(her.kind)[0] / 2 + SERPENT.tight * z;
          const e = ease(p / SERPENT.shut);
          q.r = long / TAU + (tight - long / TAU) * e;
          q.x = toward(q.x, her.x, 6, dt);
          q.z = toward(q.z, her.z, 6, dt);
          rise = 1.6;
          arch = 0;
          turnUp = 7;
          onRing(k);
          if (p >= SERPENT.shut) {
            c.next = SERPENT.firstSqueeze;
            go(k, 'hold');
          }
          break;
        }
        case 'hold': {
          const c = k.coiling!, q = k.coil!;
          if (down) {
            letGo(k, true);
            rest4(k);
            break;
          }
          // She is held: what way she makes is taken off her again.
          const d = Math.hypot(q.x - her.x, q.z - her.z);
          set.x = -way.x * 0.86 + (q.x - her.x) * Math.min(1.6, d);
          set.z = -way.z * 0.86 + (q.z - her.z) * Math.min(1.6, d);
          q.x = toward(q.x, her.x, 1.2, dt);
          q.z = toward(q.z, her.z, 1.2, dt);
          q.gap = wrap(q.gap + 0.12 * q.dir * dt);
          const till = c.next - p;
          const tight = drawnHullOf(her.kind)[0] / 2 + SERPENT.tight * z;
          q.r = toward(q.r, tight * (till < 0.8 && till > 0 ? 1.09 : 1) * (till > SERPENT.squeeze - 0.35 && c.squeezes ? 0.9 : 1), 9, dt);
          rise = 1.7 + 0.15 * Math.sin(p * 1.7);
          arch = 0;
          onRing(k);
          if (p >= SERPENT.held) {
            tell('loose', k.x, k.z);
            letGo(k, true);
            rest4(k);
          } else if (p >= c.next) {
            c.next = p + SERPENT.squeeze;
            c.squeezes++;
            blow(all[0]!);
            tell('squeeze', her.x, her.z);
          }
          break;
        }
        case 'dive': {
          rise = p < 0.35 ? SERPENT.high * 0.6 : -0.6;
          // Head first, the rest of it after it through the same hole.
          k.gone += SERPENT.pours * 1.7 * dt;
          sunk = p < SERPENT.sinks * 0.75 ? 0 : 1;
          arch = 0.8;
          swim(k, k.x + Math.sin(k.yaw) * 6, k.z + Math.cos(k.yaw) * 6, SERPENT.swim, dt);
          if (k.shade) [k.shade.x, k.shade.z] = [k.x, k.z];
          if (p >= SERPENT.sinks) go(k, 'shadow');
          break;
        }
        case 'shadow': {
          // All under; its shadow comes in under her and keeps with her.
          const sh = k.shade!;
          sunk = 1;
          rise = 0;
          if (k.sunk > 0.99) [k.out, k.gone] = [SERPENT.holds, 0];
          const e = clamp01(p / SERPENT.shadow);
          sh.x = toward(sh.x, her.x, 1.5 + 9 * e * e, dt);
          sh.z = toward(sh.z, her.z, 1.5 + 9 * e * e, dt);
          k.v = SERPENT.swim;
          if (p < SERPENT.shadow) break;
          // It stops: there it will come up. (Not on land, nor where she could not sail out of it any more.)
          // (A ship lying still is slow to gather way: the water glows as long as she needs.)
          const r = SERPENT.burstR * z + 0.2;
          let signs = 0;
          if (wet(sh.x, sh.z, 2)) for (const more of [0, 0.5, 1, 1.5, 2]) {
            const at = k.signs + more;
            if (waysOut(sailing(her), her.kind, at + 0.4, (t, h) => t > at && hullFrom(her.kind, h.x, h.z, h.heading, sh.x, sh.z) < r) === 0) continue;
            signs = at;
            break;
          }
          if (signs) {
            k.signs = signs;
            sh.set = true;
            go(k, 'mark');
          } else if (p > SERPENT.shadow + 2.5) {
            rest4(k);
          }
          break;
        }
        case 'mark': {
          sunk = 1;
          rise = 0;
          const sh = k.shade!;
          if (p >= k.signs) {
            // Up: under where its shadow stopped, its back away from her.
            const yaw = Math.atan2(her.x - sh.x, her.z - sh.z);
            k.trail.reset(sh.x, sh.z, yaw);
            [k.x, k.z, k.yaw, k.v] = [sh.x, sh.z, yaw, 0];
            k.sunk = 0.55;
            k.rise = 0;
            k.out = SERPENT.holds;
            k.gone = 0;
            for (const o of all) if (hullFrom(o.craft.kind, o.x, o.z, o.heading, sh.x, sh.z) < SERPENT.burstR * z) {
              blow(o);
              tell('bite', o.x, o.z, { attack: 'dive' });
            }
            tell('burst', sh.x, sh.z);
            go(k, 'burst');
          }
          break;
        }
        case 'burst': {
          rise = SERPENT.burst;
          turnUp = 9;
          sunk = 0;
          arch = 0.5;
          if (p >= SERPENT.bursts) rest4(k);
          break;
        }
        case 'tail':
        case 'sweep': {
          // Its tail lifts out of the sea by her and hangs over the arc it will sweep, then sweeps it.
          const w = k.sweeping!;
          const tl = (k.tail ??= { x: w.x, z: w.z, ang: w.from, up: 1.25, k: 0 });
          k.v = toward(k.v, 0, 4, dt);
          drawOff(k, her, dt);
          rise = SERPENT.high * 0.75;
          arch = 0.8;
          if (k.phase === 'tail') {
            tl.k = ease(p / (k.signs * 0.45));
            tl.up = 1.25 - 0.25 * ease((p - k.signs * 0.7) / (k.signs * 0.3));
            tl.ang = w.from - Math.sign(w.to - w.from) * 0.35 * ease((p - k.signs * 0.5) / (k.signs * 0.5));
            if (p >= k.signs) go(k, 'sweep');
            break;
          }
          const e = clamp01(p / SERPENT.sweep), g = e * e * (3 - 2 * e);
          tl.up = 0.12 + 0.88 * Math.max(0, 1 - e * 5);
          tl.ang = w.from + (w.to - w.from) * g;
          if (e > 0.12) {
            for (const o of all) {
              if (w.hit.includes(o.key)) continue;
              const reach = SERPENT.tailReach * z;
              if (hullFrom(o.craft.kind, o.x, o.z, o.heading, w.x, w.z) >= reach) continue;
              const at = wrap(Math.atan2(o.x - w.x, o.z - w.z) - w.from) * Math.sign(w.to - w.from), done = Math.abs(w.to - w.from) * g;
              if (at < -0.2 || at > done) continue;
              w.hit.push(o.key);
              blow(o);
              tell('bite', o.x, o.z, { attack: 'tail' });
            }
          }
          if (p >= SERPENT.sweep) {
            tell('swept', w.x, w.z);
            k.sweeping = null;
            rest4(k);
          }
          break;
        }
        case 'up': {
          rise = SERPENT.high + 0.12 * Math.sin(k.t * 2.1);
          turnUp = 3.5;
          // Slow, coming about toward her circle again.
          const a = Math.atan2(k.x - her.x, k.z - her.z) + k.dir * 0.9;
          swim(k, her.x + Math.sin(a) * SERPENT.orbit * z, her.z + Math.cos(a) * SERPENT.orbit * z, SERPENT.slow, dt, 0.7);
          drawOff(k, her, dt);
          if (p >= k.upFor) {
            // (It goes round the way it lies.)
            const side = Math.cos(k.yaw) * (k.x - her.x) - Math.sin(k.yaw) * (k.z - her.z);
            if (Math.abs(side) > 0.5) k.dir = side > 0 ? -1 : 1;
            go(k, 'circle');
          }
          break;
        }
        default:
          break;
      }
      if (now !== k) return false;
      // (Its way drawn round where it turned sharply. Laid in a ring, it lies as the ring does.)
      if (!k.coil) for (let i = 0; i < 6; i++) k.trail.ease(k.phase === 'round' ? 0.5 : 16, 0.5);
      if (k.tail && k.phase !== 'tail' && k.phase !== 'sweep') {
        k.tail.k = Math.max(0, k.tail.k - dt / 0.9);
        k.tail.up = toward(k.tail.up, 0, 3, dt);
        if (k.tail.k <= 0) k.tail = null;
      }
      // (Out of the one hole it broke in the sea, length after length.)
      if (k.sunk < 0.5) k.out = Math.min(BODY.long + BODY.hole, k.out + SERPENT.pours * dt);
      k.rise = toward(k.rise, rise, turnUp, dt);
      k.arch = toward(k.arch, arch, arch < k.arch ? 3.2 : 1.1, dt);
      k.sunk = k.sunk + Math.max(-dt * 2.4, Math.min(dt * 1.7, sunk - k.sunk));
      reclaim(k);
      return true;
    };
    /** Its head, lying in a ring: at its end of it. */
    const onRing = (k: SerpentNow): void => {
      const a = onCoil(k.coil!, BODY.long * k.size, 0, P);
      k.x = P.x;
      k.z = P.z;
      k.yaw = wrap(a + (Math.PI / 2) * k.coil!.dir);
      k.v = 0;
    };

    // (Fighting 32) Its signs, for her mate when nobody is at a helm.
    claimBattle(ctx, 'serpent', () => (now && !now.ending ? { at: { x: now.x, z: now.z, r: 9 }, water: { x: now.home.x, z: now.home.z, r: SERPENT.water }, shuns: (x, z) => !wet(x, z, SERPENT.shore) || (!!lately && safe(x, z, lately)) } : null));
    claimDangers(ctx, 'serpent', () => {
      const k = now, out: Danger[] = [];
      if (!k || k.ending) return out;
      const id = (a: string): string => `serpent-${k.n}-${k.attacks}-${a}`, p = k.pt, slow = slowness(helmKind);
      if ((k.phase === 'aim' || k.phase === 'lunge') && k.lane) {
        const l = k.lane, long = Math.hypot(l.x1 - l.x0, l.z1 - l.z0) || 1, v = SERPENT.lungeAt * mad(k), from = k.phase === 'aim' ? k.signs - p : -p;
        out.push({
          id: id('lunge'),
          ends: from + long / v,
          hits: (t, h, kind) => {
            // (All it sweeps in the last step.)
            for (let q = Math.max(0, (t - from - 0.2) * v); q <= Math.min(long, (t - from) * v); q += 0.8) if (hullFrom(kind, h.x, h.z, h.heading, l.x0 + ((l.x1 - l.x0) * q) / long, l.z0 + ((l.z1 - l.z0) * q) / long) < SERPENT.width * k.size + 0.3) return true;
            return false;
          },
        });
      } else if ((k.phase === 'ring' || k.phase === 'round' || k.phase === 'draw') && k.coiling && !k.coiling.free) {
        const c = k.coiling;
        const ends = (k.phase === 'ring' ? k.signs + (SERPENT.round + SERPENT.draw) * slow : k.phase === 'round' ? (SERPENT.round + SERPENT.draw) * slow : SERPENT.draw * slow) - p;
        out.push({ id: id('coil'), ends, hits: (t, h) => t > ends - 0.5 && Math.hypot(h.x - c.x, h.z - c.z) < c.r0 + 0.6, to: { x: c.x + Math.sin(c.gap) * (c.r0 + 4), z: c.z + Math.cos(c.gap) * (c.r0 + 4) } });
      } else if (k.phase === 'mark' && k.shade) {
        const q = k.shade, at = k.signs - p;
        out.push({ id: id('dive'), ends: at + 0.3, hits: (t, h, kind) => t > at - 0.2 && hullFrom(kind, h.x, h.z, h.heading, q.x, q.z) < SERPENT.burstR * k.size + 0.2 });
      } else if ((k.phase === 'tail' || k.phase === 'sweep') && k.sweeping) {
        const q = k.sweeping, at = k.phase === 'tail' ? k.signs - p : -p;
        out.push({ id: id('tail'), ends: at + SERPENT.sweep, hits: (t, h, kind) => t > at && hullFrom(kind, h.x, h.z, h.heading, q.x, q.z) < SERPENT.tailReach * k.size + 0.2 });
      }
      return out;
    });

    joinDeck(ctx, {
      name: 'serpent',
      fight: true,
      may: (at, her, prepared) => mayHere(at, her, prepared === true),
      begin(at, her) {
        bag.met++;
        const size = sizeFor(her.kind);
        // (It rises ahead of her and a little to one side, looking across her bow.)
        const [fx, fz] = directionOf(her.heading);
        const side0: 1 | -1 = rand(seed, 'serpent', bag.met, 'dir') < 0.5 ? 1 : -1;
        let x = at.x, z = at.z;
        for (const [d, side] of [[13, 3.5], [13, -3.5], [11, 0], [13, 8], [13, -8]] as const) {
          const px = her.x + fx * d - fz * side * side0, pz = her.z + fz * d + fx * side * side0;
          if (!wet(px, pz, 4)) continue;
          [x, z] = [px, pz];
          break;
        }
        // (Fighting 48: where she is looking it never breaks out of the sea: up out of her sight, it swims to her, its loops showing.)
        const hid = !bag.prep && inSight(ctx, x, z, 2, 4) ? (unseenSpot(ctx, { x: her.x, z: her.z, near: 15, far: 28, way: Math.atan2(fz, fx) + side0 * 1.3, luck: rand(seed, 'serpent', bag.met, 'far'), tall: 2, wide: 4, ok: (px, pz) => wet(px, pz, 4) }) ?? at) : null;
        if (hid) [x, z] = [hid.x, hid.z];
        // (Along the clearer water of the two ways across her bow.)
        const out = Math.atan2(x - her.x, z - her.z);
        const clear = (d: 1 | -1): number => {
          const a = out + (Math.PI / 2) * d;
          let q = 0;
          while (q < 24 && wet(x + Math.sin(a) * (q + 2), z + Math.cos(a) * (q + 2), 2)) q += 2;
          return q;
        };
        const dir: 1 | -1 = clear(side0) >= clear(side0 === 1 ? -1 : 1) ? side0 : side0 === 1 ? -1 : 1;
        const yaw = hid ? wrap(out + Math.PI) : wrap(out + (Math.PI / 2) * dir);
        const trail = new Trail(BODY.long * size * 1.05);
        trail.reset(x, z, yaw);
        const k: SerpentNow = {
          n: bag.met, t: 0, phase: 'rise', pt: 0, x, z, yaw, v: 0, taken: 0, of: healthFor(her),
          hitAt: -Infinity, hitOn: -1, size, trail, rise: 0, sunk: 1, out: SERPENT.holds, gone: 0, arch: 1, coil: null, tail: null, keels: [], over: 0, give: 1, joints: pose(), loops: [], outs: 0,
          home: { x: her.x, z: her.z }, dir, attacks: 0, attack: null, last: null, signs: SERPENT.sign, lane: null, coiling: null, shade: null, sweeping: null,
          upFor: SERPENT.up, struck: false, ending: null, endAt: 0,
        };
        now = k;
        [was.x, was.z, was.seen] = [her.x, her.z, true];
        way.x = way.z = set.x = set.z = 0;
        inView = true;
        unseen = lost = 0;
        asked = null;
        const prep = bag.prep;
        delete bag.prep;
        if (prep === 'coil') {
          // (A prepared scene: up already and coming round, its coil the next thing it does.)
          asked = 'coil';
          k.sunk = 0;
          k.out = BODY.long + BODY.hole;
          k.rise = SERPENT.low;
          k.pt = SERPENT.circle[0] - 1;
          k.phase = 'circle';
        } else if (prep === 'won' || prep === 'last') {
          if (prep === 'last') lastIn = LAST;
          k.taken = k.of - 1;
          k.sunk = 0;
          k.out = BODY.long + BODY.hole;
          k.rise = SERPENT.high;
          k.upFor = 60;
          k.phase = 'up';
        } else if (prep === 'half') {
          k.taken = Math.ceil(k.of / 2);
          k.attacks = 3;
          k.sunk = 0;
          k.out = BODY.long + BODY.hole;
          k.phase = 'circle';
        }
        reclaim(k);
        tell('up', x, z);
      },
      step,
      cut() {
        if (now) end();
      },
      effect: () => (now && (set.x !== 0 || set.z !== 0) ? { set } : { set: NO_SET }),
    });

    return {
      tick() {
        forget();
        return false;
      },
      api: {
        get now() {
          return now;
        },
        get met() {
          return bag.met;
        },
        get won() {
          return bag.won;
        },
        get last() {
          return bag.last;
        },
        get told() {
          return told;
        },
        get scale() {
          return bag.scale;
        },
        may: (her, prepared) => mayHere(her, her, prepared === true),
        seen(on) {
          inView = on;
        },
        over() {
          if (now?.ending) end();
        },
        prepare(what) {
          bag.prep = what;
        },
        next(a) {
          asked = a;
        },
      },
    };
  },
});
