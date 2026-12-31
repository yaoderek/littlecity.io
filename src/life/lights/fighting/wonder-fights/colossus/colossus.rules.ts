// The Colossus's own fight (Fighting 25). Pure. Owner: Fighting. Drawn by ./colossus.show.ts; shared parts: ../fights.ts.
//
// The giant astride the harbour's mouth is chained: by both ankles, to iron posts in the open sea before it, and by its wrist,
// to a great iron ball. It takes her for its jailer and fights her off. Break the three chains and it is free.
//
//   the ball     it swings it at her on its chain while she lies before it. Sweep: a broad curved lane is drawn on the water,
//                then the ball is dragged along it (sail in closer or farther out). Slam: a round under the ball, then it
//                drops (sail on). Either way the ball then lies in the sea a while: shoot it, and its chain gives.
//   the stamp    it lifts a foot and stamps: a tall wave runs out from between its feet, to sea and into the harbour. Met
//                bow on (or stern on) she rides over it; broadside it strikes her and carries her off.
//   the tread    under it, or in its harbour: a foot comes off its stone and down where she lies, its shadow first.
//   the stones   it tears up a handful of its own headland and flings it: a round on the water for each stone, one falling after
//                another. Wherever its ball does not reach, once its ball is gone, and over its shoulder into its harbour.
//   the grab     (Fighting 60: from the first broken chain) it bends down out of the sky, its shadow and its open hand coming
//                over the water at her: sail out from under it. Caught, she is lifted to its face, looked at, and thrown far
//                out: badly hurt, never sunk. Her guns bear on its hand while she is held, and enough hits make it let go.
//                Under it or behind it, from the first: it squats, its hand comes back between its legs, hauls her out and flings her to sea.
//   its rage     each chain broken it is worse: its slams come in threes along her way, its stamp twice, its sweep straight
//                back; with one chain left it roars, and whirls the ball round over its head in a widening circle and lets go.
//   the ankles   their posts stand in the open water before the feet (Derek, 2026-12-30: "make the chains be on the front so ur
//                exposed to its full moveset"): a shot at one is had from within reach of all it does.
//   its harbour  is no place to hide: it is after her there at once, with its foot, its hand, its stones and its waves, and hardly
//                stops between them (`hides`).
//
// An attack she could not sail out of is never made (../../serpent/dodge.ts, asked before each). One at a time, each drawn on the water
// and heard first. Two or three blows in a row sink her, one never does (`takes`; the other wonders' never take over a quarter). Sailing off ends the fight: it sleeps again, and what
// she broke stays broken (the bag). A chain half through is whole again once she has been gone a minute (../fights.ts `Rest`).
//
// It wakes for a ship at the helm that carries a gun, within WAKE of its middle. Won: the chains fall, a hoard floats by her,
// its guard's guns never fired while it stood chained (../fights.ts `quiet`), its light may be lit (../../wonder-guns).
// An old save that had conquered or lit it already has it free.

import { PAY } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import type { FoeClaim } from '@/empire/lights/fighting/foes';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { hullFrom, sailOn, waysOut, type Sailing } from '../../serpent/dodge';
import { leaveWreck } from '../../wreckage/wreckage.rules';
import { shieldWith } from '../../wonder-guns/wonder-guns.rules';
import lines from './colossus.lines';
import { claimFight, clamp01, ease, healthFor, gunsOn, matches, Rest, shipsNow, slowness, strike, Told, toward, Way, wrap, type Ship } from '../fights';
import { hullLeft, hurtShip } from '../../duel/duel.rules';
import { claimDangers, type Danger } from '../../mate/danger';
import { CHAINS, onBody, PLACE, type ChainId } from './place';

export const COLOSSUS = {
  /** It wakes with her this near its middle (columns), sleeps again once she is this far for so many seconds. */
  wake: 30,
  far: 50,
  lost: 2.5,
  /** Hits all three chains take together: against one gun, each further gun, at most. A third each. */
  health: { one: 46, more: 24, most: 500 },
  wakes: 3.4,
  /** Between attacks (seconds): with three chains, with two, with one left: then it is a storm. */
  watch: [1.3, 0.9, 0.5] as readonly [number, number, number],
  /** Under it or in its harbour: hardly any (seconds). */
  hides: 0.35,
  /** What a blow takes of a sound hull: the ball (whole rounds of her hull, never all of it), a wave broadside, a stone. */
  takes: { ball: 0.45, wave: 0.3, stone: 0.35 },
  // ── the ball ──
  /** How far from its shoulder's foot on the water the ball reaches (columns). */
  reach: [8, 33] as readonly [number, number],
  sweepSign: 1.4,
  /** Half the arc it is dragged along (radians), the least it is worth, its pace (columns a second), half the lane's width. */
  arc: 0.95,
  least: 0.5,
  pace: 17,
  wide: 1.75,
  slamSign: 1.25,
  /** Seconds the ball takes to come down, the round it strikes. */
  drops: 0.22,
  round: 2.5,
  /** The ball lies this long: after a miss, after a hit. */
  lies: [4.6, 3.4] as readonly [number, number],
  /** Hauled up again. */
  hauls: 0.7,
  // ── the wave ──
  stampSign: 1.4,
  /** The wave's pace (columns a second), where it begins and is spent (columns from the middle), half its thickness. */
  wave: { pace: 8.4, from: 3.5, to: 34, thick: 0.75, high: 2.1 },
  /** She rides it within this many degrees of end on. */
  endOn: 42,
  /** Broadside: she is carried this fast for so long; end on, a little. */
  carries: { broad: 3.4, ride: 0.7, seconds: 0.9 },
  // ── (Fighting 60) its other moves ──
  /** The share of sweeps that come straight back, by the chains broken; the seconds the ball hangs before it does. */
  backs: [0.35, 0.6, 0.75] as readonly [number, number, number],
  turns: 0.55,
  /** Slams one after another once a chain is broken, and the sign of each after the first. */
  slams: 3,
  slamAgain: 1.0,
  /** Its hand: how near its middle it reaches (columns out to sea, to a side), its round, the seconds it closes in, she is lifted, looked at, and flies. */
  grab: { sign: 1.8, near: 8, out: 21.5, side: 13, round: 2.9, closes: 0.28, lifts: 1.7, looks: 2.3, winds: 0.55, flies: 1.5, high: 35, /** Back between its legs: how far behind its middle, how far to a side. */ back: [2.5, 13], aside: 6.5, hauls: 0.85, hauled: 1.5, low: 6, far: [38, 33, 28, 23], takes: 0.5, drops: 0.8, dropTakes: 0.2, rests: 1.2 },
  /** A foot come down on her: how far from its hip it goes (columns), its round, how long it stands there and is drawn back. */
  tread: { sign: 1.55, reach: 10.2, round: 2.9, falls: 0.2, stands: 0.55, back: 0.7 },
  /** The stones: how many by the chains broken (so many more after a ship behind it), each one's round, seconds apart, in the air; farther than this it throws none. */
  hurl: { sign: 1.9, stones: [3, 4, 5], hidden: 2, round: 1.9, apart: 0.28, flies: 0.75, far: 52, rests: 0.5 },
  roars: 2.4,
  /** The ball whirled overhead: its round is a wide one. */
  whirl: { sign: 2.3, round: 4.3, drops: 0.34 },
  /** The share of stamps that come twice, with one chain left and with two: before it, and under it, where she has less room. */
  twice: { out: [1, 0.65], under: [0.4, 0] },
  /** They come this long apart. */
  again: 2.3,
  /** A chain broken: it reels. */
  reels: 2.1,
  frees: 6.5,
  hoard: PAY.wonders.colossus,
} as const;

export type ColossusPhase = 'asleep' | 'wake' | 'watch' | 'sweep-sign' | 'sweep' | 'slam-sign' | 'slam' | 'lies' | 'haul' | 'stamp-sign' | 'stamp' | 'grab-sign' | 'grab' | 'held' | 'thrown' | 'dropped' | 'tread-sign' | 'tread' | 'hurl-sign' | 'hurl' | 'roar' | 'whirl' | 'reel' | 'free' | 'won';
export type ColossusAttack = 'sweep' | 'slam' | 'stamp' | 'grab' | 'tread' | 'whirl' | 'hurl';

/** Her ship in its hand, or flung out of it: where she is, `y` over the water (world units). */
export interface Held {
  x: number;
  y: number;
  z: number;
}

export interface Wave {
  /** Columns from the middle its crest stands. */
  r: number;
  /** Ships it has met. */
  met: string[];
}

export interface ColossusNow {
  phase: ColossusPhase;
  /** Seconds in the phase; seconds since it woke. */
  pt: number;
  t: number;
  /** Seconds this sign stands. */
  signs: number;
  /** The ball: over the water (its middle's height) or lying in it. */
  ball: { x: number; y: number; z: number };
  /** The sweep's lane: an arc about its shoulder's foot, from and to (radians, ../../serpent's way: sin x, cos z). */
  lane: { r: number; from: number; to: number; hit: string[] } | null;
  slam: { x: number; z: number; r: number } | null;
  /** The sweep comes straight back after this pass. */
  back: boolean;
  /** Slams still to come after this one. */
  more: number;
  /** Where its hand comes down, and where its foot does. */
  grab: { x: number; z: number } | null;
  tread: { x: number; z: number } | null;
  /** Where its stones come down, and when (seconds after they leave its hand); `down`: fallen. */
  stones: { x: number; z: number; lands: number; down: boolean }[];
  held: Held | null;
  /** Taken from under it: hauled out between its legs and flung, not lifted to its face. */
  hauled: boolean;
  /** Hits its hand has taken of those that open it. */
  hand: { taken: number; of: number };
  foot: 'west' | 'east';
  waves: Wave[];
  /** A second stamp follows. */
  twice: boolean;
  attacks: number;
  last: ColossusAttack | null;
  struck: boolean;
  /** Share of each chain gone (0 whole to 1 broken). */
  chains: Record<ChainId, number>;
  hitAt: Record<ChainId, number>;
  /** The chain that broke last. */
  broke: ChainId | null;
}

export interface ColossusTold {
  what: 'wake' | 'sign' | 'swept' | 'slammed' | 'stamped' | 'bite' | 'rode' | 'hit' | 'broke' | 'free' | 'sleeps' | 'caught' | 'thrown' | 'landed' | 'loosed' | 'trod' | 'stone' | 'roar';
  at: number;
  x: number;
  z: number;
  attack?: ColossusAttack;
  chain?: ChainId;
  /** The first time this attack is made: its few words are said. */
  first?: boolean;
  helm?: boolean;
}

interface ColossusBag {
  won: boolean;
  /** Share of each chain gone. */
  chains: Record<ChainId, number>;
  known: ColossusAttack[];
}

export interface Colossus {
  /** How it stands now (asleep too): always there to draw. */
  readonly now: Readonly<ColossusNow>;
  readonly won: boolean;
  /** The Colossus stands on this world's chart (an old world may have none). */
  readonly there: boolean;
  readonly told: readonly ColossusTold[];
  /** Hits each chain takes against her ships now. */
  readonly of: number;
  /** Its waves reach (x, z): open water all the way from between its feet. */
  reaches(x: number, z: number): boolean;
  /** Its foe's id for a chain. */
  foe(c: ChainId): string;
  /** Scenes and tests: the attack it makes next; its chains as they stand. */
  next(a: ColossusAttack): void;
  lay(chains: Partial<Record<ChainId, number>>): void;
}

export const OWNER = 'fight-colossus';
const ATTACKS: readonly ColossusAttack[] = ['sweep', 'slam', 'stamp', 'grab', 'tread', 'whirl', 'hurl'];
const within = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
const share = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : 0);

/** How high the wave stands `r` columns out: up fast, then sinking as it spreads. */
export const crestHigh = (r: number): number => COLOSSUS.wave.high * ease((r - COLOSSUS.wave.from + 1.5) / 3) * (1 - 0.45 * clamp01(r / COLOSSUS.wave.to)) * ease((COLOSSUS.wave.to - r) / 5);

/** How far off end on to the wave her hull lies (degrees, 0 to 90) at (x, z): the wave runs straight out from the middle. */
export function offEndOn(x: number, z: number, heading: number): number {
  const dx = x - PLACE.middle.x, dz = z - PLACE.middle.z, d = Math.hypot(dx, dz);
  // (Between its feet it runs along the channel.)
  const inside = Math.abs(dx) <= PLACE.channel.half && d < PLACE.channel.north;
  const ux = inside ? 0 : dx / (d || 1), uz = inside ? 1 : dz / (d || 1);
  const [fx, fz] = directionOf(heading);
  return (Math.acos(Math.min(1, Math.abs(fx * ux + fz * uz))) * 180) / Math.PI;
}

export default defineRules<ColossusBag, Colossus>({
  name: 'colossus-fight',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const c = (o.chains && typeof o.chains === 'object' ? o.chains : {}) as Record<string, unknown>;
    return {
      won: o.won === true,
      chains: { west: share(c.west), east: share(c.east), wrist: share(c.wrist) },
      known: Array.isArray(o.known) ? ATTACKS.filter((a) => (o.known as unknown[]).includes(a)) : [],
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const M = PLACE.middle, S = PLACE.shoulder;
    const now: ColossusNow = {
      phase: bag.won ? 'won' : 'asleep', pt: 0, t: 0, signs: 0,
      ball: { x: PLACE.rest.x, y: PLACE.rest.y, z: PLACE.rest.z },
      lane: null, slam: null, back: false, more: 0, grab: null, tread: null, stones: [], held: null, hauled: false, hand: { taken: 0, of: 2 }, foot: 'west', waves: [], twice: false, attacks: 0, last: null, struck: false,
      chains: bag.chains, hitAt: { west: -99, east: -99, wrist: -99 }, broke: null,
    };
    const told = new Told<ColossusTold>();
    const way = new Way(), rest = new Rest();
    const push = { x: 0, z: 0 }, carry = { x: 0, z: 0, left: 0 };
    let asked: ColossusAttack | null = null;
    /** What it means to do next, when it can be done fairly: a new move is shown as soon as it may be. */
    let soon: ColossusAttack | null = null;
    /** How her ship goes through the air now: from, to. */
    const air = { x0: 0, y0: 0, z0: 0, x1: 0, z1: 0 };
    let rests = 0;
    /** Her ship, once a stone of this handful has struck it. */
    let stoned = '';
    /** Her ship lies out before it, not under it or in its harbour. */
    let before = false;
    let lost = 0, of = 8;
    /** A foot's wave reaches a point: open water all the way to it from the middle (kept by column). */
    const open = new Map<number, boolean>();
    let openIn: unknown = null;

    const tell = (what: ColossusTold['what'], x: number, z: number, more: Partial<ColossusTold> = {}): void => told.add({ what, at: s.played, x, z, ...more });
    const there = (): boolean => ctx.lighthouseList().some((l) => l.id === 'wonder-colossus');
    const broken = (c: ChainId): boolean => bag.chains[c] >= 1;
    const left = (): number => CHAINS.filter((c) => !broken(c)).length;
    const awake = (): boolean => now.phase !== 'asleep' && now.phase !== 'won' && now.phase !== 'free';
    const go = (p: ColossusPhase): void => {
      now.phase = p;
      now.pt = 0;
    };

    // ── its water ──
    const wet = (x: number, z: number, r = 0): boolean => {
      const w = craftSea(ctx.isWater, ctx.world);
      if (!w) return !ctx.isWater;
      if (!w(Math.floor(x), Math.floor(z))) return false;
      if (r > 0) for (let i = 0; i < 8; i++) if (!w(Math.floor(x + Math.sin((i * Math.PI) / 4) * r), Math.floor(z + Math.cos((i * Math.PI) / 4) * r))) return false;
      return true;
    };
    const reaches = (x: number, z: number): boolean => {
      if (openIn !== ctx.isWater) {
        open.clear();
        openIn = ctx.isWater;
      }
      const k = Math.floor(x) * 4096 + Math.floor(z);
      let is = open.get(k);
      if (is === undefined) {
        const d = Math.hypot(x - M.x, z - M.z);
        is = true;
        for (let q = COLOSSUS.wave.from; q < d && is; q += 0.7) is = wet(M.x + ((x - M.x) * q) / d, M.z + ((z - M.z) * q) / d);
        open.set(k, is);
      }
      return is;
    };
    /** Off a post she is still to break: nothing of its comes down on the iron itself. */
    const offPost = (q: { x: number; z: number }): { x: number; z: number } => {
      for (const c of ['west', 'east'] as const) {
        const p = PLACE.posts[c], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
        if (!broken(c) && d < 2.3) return d > 0.05 ? { x: p.x + (dx / d) * 2.3, z: p.z + (dz / d) * 2.3 } : { x: p.x, z: p.z - 2.3 };
      }
      return q;
    };
    /** Under it, in its harbour, or anywhere behind it. */
    const inHarbour = (o: { x: number; z: number }): boolean => o.z > M.z - PLACE.channel.north && Math.hypot(o.x - M.x, o.z - M.z) < 32 && (Math.abs(o.x - M.x) <= PLACE.channel.half || o.z > M.z + 2) && Math.hypot(o.x - PLACE.basin.x, o.z - PLACE.basin.z) < 26;

    // ── its attacks ──
    /** The sweep's lane through where she is going, trimmed to open water, or null: none fair. */
    const layLane = (her: Ship, signs: number, back: boolean): ColossusNow['lane'] => {
      const kind = her.craft.kind as CraftKind, from = way.sailing(her);
      const side = rand(seed, 'colossus', now.attacks, 'side') < 0.5 ? 1 : -1;
      for (const lead of [1, 0.6, 0.25]) {
        const h = way.ahead(her, (signs + 0.8) * lead);
        const dx = h.x - S.x, dz = h.z - S.z, r = Math.hypot(dx, dz);
        if (r < COLOSSUS.reach[0] || r > COLOSSUS.reach[1]) continue;
        const mid = Math.atan2(dx, dz);
        const on = (a: number): boolean => wet(S.x + Math.sin(a) * r, S.z + Math.cos(a) * r, 1.6) && S.z + Math.cos(a) * r < M.z - 5;
        if (!on(mid)) continue;
        // (As wide an arc as a long lane needs, no longer than she can read.)
        const half = Math.min(COLOSSUS.arc, 15 / r);
        let lo = mid, hi = mid;
        while (mid - lo < half && on(lo - 0.06)) lo -= 0.06;
        while (hi - mid < half && on(hi + 0.06)) hi += 0.06;
        if (hi - lo < COLOSSUS.least || mid - lo < 0.15 || hi - mid < 0.15) continue;
        const [a, b] = side > 0 ? [lo, hi] : [hi, lo];
        const runs = ((hi - lo) * r) / COLOSSUS.pace;
        const hits = (t: number, q: Readonly<Sailing>): boolean => {
          // (Its way back too, if it comes back.)
          const again = signs + runs + COLOSSUS.turns, home = back && t > again, u = (t - (home ? again : signs)) / runs;
          if (u < 0 || u > 1) return false;
          const g = home ? b + (a - b) * u : a + (b - a) * u;
          return hullFrom(kind, q.x, q.z, q.heading, S.x + Math.sin(g) * r, S.z + Math.cos(g) * r) < COLOSSUS.wide + 0.6;
        };
        // (Two of her plain orders must do, so it is no puzzle.)
        if (waysOut(from, kind, signs + (back ? 2 * runs + COLOSSUS.turns : runs) + 0.1, hits) >= (back ? 1 : 2)) return { r, from: a, to: b, hit: [] };
      }
      return null;
    };
    const laySlam = (her: Ship, signs: number, round: number = COLOSSUS.round, drops: number = COLOSSUS.drops): ColossusNow['slam'] => {
      const kind = her.craft.kind as CraftKind, from = way.sailing(her);
      for (const lead of [0.8, 0.4, 0]) {
        const h = offPost(way.ahead(her, signs * lead));
        const d = Math.hypot(h.x - S.x, h.z - S.z);
        if (d < COLOSSUS.reach[0] - 1 || d > COLOSSUS.reach[1] || h.z > M.z - 6.5 || !wet(h.x, h.z, 1.6)) continue;
        const at = signs + drops;
        const hits = (t: number, q: Readonly<Sailing>): boolean => t >= at - 0.1 && hullFrom(kind, q.x, q.z, q.heading, h.x, h.z) < round + 0.4;
        if (waysOut(from, kind, at + 0.1, hits) >= 1) return { x: h.x, z: h.z, r: round };
      }
      return null;
    };
    /** Where its hand comes down on her: before its feet, no farther than it can bend and reach; or back between its legs. */
    const layGrab = (her: Ship, signs: number): ColossusNow['grab'] => {
      const kind = her.craft.kind as CraftKind, from = way.sailing(her), G = COLOSSUS.grab;
      for (const lead of [0.8, 0.45, 0]) {
        const h = way.ahead(her, signs * lead), out = M.z - h.z, side = h.x - (M.x - 3);
        const back = -out >= G.back[0]! && -out <= G.back[1]! && Math.abs(h.x - M.x) <= G.aside;
        if (!back && (out < G.near || out > G.out || Math.abs(side) > G.side || Math.hypot(side, out) > G.out + 1.5)) continue;
        if (!wet(h.x, h.z, back ? 1.2 : 2)) continue;
        const at = signs + G.closes;
        if (waysOut(from, kind, at + 0.1, (t, q) => t >= at - 0.1 && hullFrom(kind, q.x, q.z, q.heading, h.x, h.z) < G.round + 0.4) >= 1) return { x: h.x, z: h.z };
      }
      return null;
    };
    const footFor = (x: number): 'west' | 'east' => (x < M.x ? 'west' : 'east');
    /** Where a foot comes down on her, in the channel or its harbour: as far as that leg goes. */
    const layTread = (her: Ship, signs: number): ColossusNow['tread'] => {
      const kind = her.craft.kind as CraftKind, from = way.sailing(her), T = COLOSSUS.tread;
      for (const lead of [0.8, 0.45, 0]) {
        const h = way.ahead(her, signs * lead), hip = M.x + (footFor(h.x) === 'west' ? -2.9 : 2.9);
        if (Math.hypot(h.x - hip, h.z - M.z) > T.reach || !wet(h.x, h.z, 1.8)) continue;
        const at = signs + T.falls;
        if (waysOut(from, kind, at + 0.1, (t, q) => t >= at - 0.1 && hullFrom(kind, q.x, q.z, q.heading, h.x, h.z) < T.round + 0.4) >= 1) return { x: h.x, z: h.z };
      }
      return null;
    };
    /** A handful of stones where she is going and round about it, as many as leave her a way between them. */
    const layHurl = (her: Ship, signs: number): ColossusNow['stones'] | null => {
      const kind = her.craft.kind as CraftKind, from = way.sailing(her), H = COLOSSUS.hurl;
      const most = (H.stones[3 - left()] ?? H.stones[2]!) + (inHarbour(her) ? H.hidden : 0), a0 = rand(seed, 'colossus', now.attacks, 'stones') * Math.PI * 2;
      for (const lead of [0.85, 0.45, 0]) {
        const h = offPost(way.ahead(her, (signs + H.flies) * lead));
        // (Close in by its stone: on her where she lies.)
        if ((lead > 0 && !wet(h.x, h.z, 0.8)) || Math.hypot(h.x - M.x, h.z - M.z) > H.far) continue;
        const all: ColossusNow['stones'] = [{ x: h.x, z: h.z, lands: H.flies, down: false }];
        for (let i = 1; i < most; i++) {
          const a = a0 + ((i - 1) / (most - 1)) * Math.PI * 2, r = 4.5 + 1.6 * rand(seed, 'colossus', now.attacks, 'stone', i), q = offPost({ x: h.x + Math.sin(a) * r, z: h.z + Math.cos(a) * r });
          if (wet(q.x, q.z)) all.push({ ...q, lands: H.flies + all.length * H.apart, down: false });
        }
        for (; all.length; all.pop()) {
          const last = signs + all[all.length - 1]!.lands;
          const hits = (t: number, q: Readonly<Sailing>): boolean => all.some((o) => Math.abs(t - signs - o.lands) < 0.12 && hullFrom(kind, q.x, q.z, q.heading, o.x, o.z) < H.round + 0.35);
          if (waysOut(from, kind, last + 0.2, hits) >= 1) return all;
        }
      }
      return null;
    };
    /** She can lay herself end on before a wave stamped `signs` from now is on her (or it never reaches her). */
    const rideable = (her: Ship, signs: number): boolean => {
      const kind = her.craft.kind as CraftKind, w = COLOSSUS.wave;
      for (const steer of [1, -1]) for (const sail of [1, 0]) {
        const q = way.sailing(her);
        for (let t = 0; t < signs + 8; t += 0.1) {
          const off = offEndOn(q.x, q.z, q.heading);
          sailOn(q, kind, t < 0.6 ? { steer: 0, sail: q.v > 0.3 ? 1 : 0 } : { steer: off < 12 ? 0 : steer, sail }, 0.1);
          const r = w.from + (t - signs) * w.pace, d = Math.hypot(q.x - M.x, q.z - M.z);
          if (r > w.to) return true;
          if (t > signs && r >= d - w.thick) {
            if (offEndOn(q.x, q.z, q.heading) < COLOSSUS.endOn - 6) return true;
            break;
          }
        }
      }
      return false;
    };
    /** What `lay` gives with a sign this long, or a longer one (a ship lying still is slow to gather way); null: none is fair. */
    const given = <T>(signs: number, lay: (signs: number) => T | null): [T, number] | null => {
      for (const more of [0, 0.25, 0.5, 0.8, 1.2, 1.7]) {
        const got = lay(signs + more);
        if (got !== null) return [got, signs + more];
      }
      return null;
    };
    const begin = (a: ColossusAttack, her: Ship): boolean => {
      const slow = slowness(her.craft.kind);
      if (a === 'sweep') {
        const lays = (back: boolean) => given(COLOSSUS.sweepSign * slow, (signs) => layLane(her, signs, back));
        const back = rand(seed, 'colossus', now.attacks, 'back') < (COLOSSUS.backs[3 - left()] ?? 0) ? lays(true) : null, got = back ?? lays(false);
        if (!got) return false;
        [now.lane, now.signs] = got;
        now.back = back !== null;
        go('sweep-sign');
      } else if (a === 'slam') {
        const got = given(COLOSSUS.slamSign * slow, (signs) => laySlam(her, signs));
        if (!got) return false;
        [now.slam, now.signs] = got;
        now.more = left() < 3 ? COLOSSUS.slams - 1 : 0;
        go('slam-sign');
      } else if (a === 'whirl') {
        const got = given(COLOSSUS.whirl.sign * slow, (signs) => laySlam(her, signs, COLOSSUS.whirl.round, COLOSSUS.whirl.drops));
        if (!got) return false;
        [now.slam, now.signs] = got;
        now.more = 0;
        go('whirl');
      } else if (a === 'grab') {
        const got = her.helm ? given(COLOSSUS.grab.sign * slow, (signs) => layGrab(her, signs)) : null;
        if (!got) return false;
        [now.grab, now.signs] = got;
        now.hand.taken = 0;
        now.hand.of = Math.max(2, 2 * gunsOn(ctx, her.craft));
        go('grab-sign');
      } else if (a === 'tread') {
        const got = given(COLOSSUS.tread.sign * slow, (signs) => layTread(her, signs));
        if (!got) return false;
        [now.tread, now.signs] = got;
        now.foot = footFor(now.tread!.x);
        now.twice = left() === 1;
        go('tread-sign');
      } else if (a === 'hurl') {
        const got = given(COLOSSUS.hurl.sign * slow, (signs) => layHurl(her, signs));
        if (!got) return false;
        [now.stones, now.signs] = got;
        stoned = '';
        go('hurl-sign');
      } else {
        // (A wave that never comes to her is no answer.)
        if (!reaches(her.x, her.z) || Math.hypot(her.x - M.x, her.z - M.z) > COLOSSUS.wave.to - 2) return false;
        const got = given(COLOSSUS.stampSign * slow, (signs) => rideable(her, signs) || null);
        if (!got) return false;
        now.signs = got[1];
        now.foot = now.foot === 'west' ? 'east' : 'west';
        now.twice = left() < 3 && rand(seed, 'colossus', now.attacks, 'twice') < (inHarbour(her) ? COLOSSUS.twice.under : COLOSSUS.twice.out)[left() - 1]!;
        go('stamp-sign');
      }
      now.attacks++;
      now.last = a;
      now.struck = false;
      const first = !bag.known.includes(a);
      if (first) bag.known.push(a);
      if (soon === a) soon = null;
      tell('sign', now.slam?.x ?? her.x, now.slam?.z ?? her.z, { attack: a, first });
      return true;
    };
    const attack = (her: Ship): boolean => {
      if (asked) {
        if (!begin(asked, her)) return false;
        asked = null;
        return true;
      }
      if (soon && soon !== now.last && begin(soon, her)) return true;
      const under = inHarbour(her), far = Math.hypot(her.x - S.x, her.z - S.z), ball = !broken('wrist') && !under && her.z < M.z - 6 && far > COLOSSUS.reach[0] && far < COLOSSUS.reach[1];
      // (Its first three each once, the plainest first; then any of what it can do there, never the same twice running if another will do.)
      const all: ColossusAttack[] = under ? ['tread', 'grab', 'hurl', 'stamp'] : [...(ball ? (['slam', 'sweep'] as const) : (['hurl'] as const)), 'stamp', ...(left() < 3 ? (['grab'] as const) : []), ...(ball && left() === 1 ? (['whirl'] as const) : [])];
      const order = ball && now.attacks < 3 && left() === 3
        ? [(['slam', 'sweep', 'stamp'] as const)[now.attacks]!, 'slam' as const, 'sweep' as const, 'stamp' as const]
        : all.map((a, i) => [a, (a === now.last ? 2 : 0) + (a === 'stamp' ? 0.25 : 0) + rand(seed, 'colossus', now.attacks, 'which', i)] as const).sort((p, q) => p[1] - q[1]).map((p) => p[0]);
      // (Out of reach of all that: its stones find her.)
      return order.some((a) => begin(a, her)) || begin('hurl', her);
    };

    const bite = (o: Ship, a: ColossusAttack): void => {
      if (!strike(ctx, o, o.helm ? COLOSSUS.takes[a === 'stamp' ? 'wave' : a === 'hurl' ? 'stone' : 'ball'] : undefined)) return;
      if (o.helm) now.struck = true;
      tell('bite', o.x, o.z, { attack: a, helm: o.helm });
    };
    /** Carries her ship off (ux, uz) at `v`, dying away. */
    const shove = (ux: number, uz: number, v: number): void => {
      carry.x = ux * v;
      carry.z = uz * v;
      carry.left = COLOSSUS.carries.seconds;
    };

    /** What it was about is over: its blow, its hand, its foot. A ship it held is let go where she is over the water. */
    const still = (): void => {
      now.lane = now.slam = now.grab = now.tread = null;
      now.back = now.twice = false;
      now.more = 0;
      now.stones = [];
      now.held = null;
    };
    /** Its hand is hit while it holds her: enough, and it lets her fall. */
    const sting = (): void => {
      const h = now.held;
      if (now.phase !== 'held' || !h) return;
      now.hand.taken++;
      tell('hit', h.x, h.z + 2.2);
      if (now.hand.taken < now.hand.of) return;
      Object.assign(air, { x0: h.x, y0: h.y, z0: h.z, x1: h.x, z1: h.z });
      tell('loosed', h.x, h.z);
      now.grab = null;
      go('dropped');
    };
    /** Open water far out for a ship flung there, clear of her own fleet. */
    const farOut = (her: Readonly<Ship>, ships: readonly Ship[]): { x: number; z: number } => {
      const a0 = within(Math.atan2(her.x - M.x, M.z - her.z), 0.5);
      for (const d of COLOSSUS.grab.far) for (const off of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) {
        const x = M.x + Math.sin(a0 + off) * d, z = M.z - Math.cos(a0 + off) * d;
        if (wet(x, z, 3) && wet(x, z, 1.5) && !ships.some((o) => !o.helm && Math.hypot(o.x - x, o.z - z) < 6)) return { x, z };
      }
      return { x: her.x, z: her.z };
    };
    /** She comes down out of the air: hurt, never sunk by it. */
    const land = (her: Ship, share: number): void => {
      const h = hullLeft(ctx, her.craft), n = h ? Math.min(h.of - h.hits - 1, Math.max(1, Math.round(h.of * share))) : 0;
      if (n > 0) hurtShip(ctx, her.craft, n);
      tell('landed', her.x, her.z, { attack: 'grab', helm: true });
      now.held = null;
      rests = COLOSSUS.grab.rests;
    };

    // ── its chains ──
    const hurt = (c: ChainId): void => {
      if (broken(c) || !awake()) return;
      bag.chains[c] = bag.chains[c] + 1 / of;
      if (bag.chains[c] > 1 - 1e-6) bag.chains[c] = 1;
      now.hitAt[c] = now.t;
      const at = c === 'wrist' ? now.ball : PLACE.posts[c];
      tell('hit', at.x, at.z, { chain: c });
      ctx.emit('changed', null);
      if (!broken(c)) return;
      tell('broke', at.x, at.z, { chain: c });
      now.broke = c;
      still();
      if (left() === 0) {
        bag.won = true;
        now.waves = [];
        go('free');
        tell('free', M.x, M.z - 10);
        const h = COLOSSUS.hoard;
        const o = shipsNow(ctx)[0];
        for (let i = 0; i < h.pieces; i++) {
          // (By her, where the water is open: round her from her bow, wider until there is room.)
          const a = (i / h.pieces) * Math.PI * 2;
          for (const r of [3.2, 4.4, 5.6, 2.2]) {
            const x = (o?.x ?? M.x) + Math.sin(a) * r, z = (o?.z ?? M.z - 14) + Math.cos(a) * r;
            if (!wet(x, z, 0.8)) continue;
            leaveWreck(ctx, x, z, { gold: h.gold, blocks: h.blocks });
            break;
          }
        }
      } else {
        soon = left() === 2 ? 'grab' : broken('wrist') ? 'hurl' : 'whirl';
        go('reel');
      }
    };

    let list: FoeClaim[] = [];
    const claims = (): void => {
      list = [];
      if (!awake()) return;
      const add = (c: ChainId, x: number, z: number, r: number): void => {
        if (!broken(c)) list.push({ id: `${OWNER}-${c}`, x, z, r, hits: of, taken: Math.min(of - 1, Math.floor(bag.chains[c] * of + 1e-6)), afloat: true, heading: null });
      };
      add('west', PLACE.posts.west.x, PLACE.posts.west.z, 0.95);
      add('east', PLACE.posts.east.x, PLACE.posts.east.z, 0.95);
      const h = now.held;
      // (Her aim anywhere on the hand round her, or on the face over her.)
      if (now.phase === 'held' && h) for (const [id, x, y, z, bulk] of [['hand', h.x, h.y, h.z + 2.4, 2.6], ['face', M.x, 42, M.z - 3, 4]] as const) if (id === 'hand' || !now.hauled) list.push({ id: `${OWNER}-${id}`, x, z, r: 2, hits: now.hand.of, taken: now.hand.taken, afloat: true, heading: null, muzzle: y, bulk, passes: true });
      if (now.phase === 'lies') add('wrist', now.ball.x, now.ball.z, PLACE.ball.r);
    };
    ctx.claimFoes(OWNER, () => list, (id) => (/-(hand|face)$/.test(id) ? sting() : hurt(id.slice(OWNER.length + 1) as ChainId)));
    // Her balls chip its stone, never break it: it is the prize.
    shieldWith(ctx, (x, z) => (onBody(x, z) ? { x, y: 3, z, power: 0.05 } : null));

    // (Fighting 32) Its signs, for her mate when nobody is at a helm.
    claimDangers(ctx, OWNER, () => {
      const out: Danger[] = [], p = now.pt, id = `${OWNER}-${now.attacks}-`;
      if (!awake()) return out;
      if ((now.phase === 'sweep-sign' || now.phase === 'sweep') && now.lane) {
        const l = now.lane, runs = (Math.abs(l.to - l.from) * l.r) / COLOSSUS.pace, at = now.phase === 'sweep-sign' ? now.signs - p : -p;
        out.push({
          id: `${id}sweep`, ends: at + runs + (now.back ? runs + COLOSSUS.turns : 0),
          hits: (t, h, kind) => {
            const back = now.back && t > at + runs + COLOSSUS.turns, u = (t - at - (back ? runs + COLOSSUS.turns : 0)) / runs;
            if (u < 0) return false;
            // (All it is dragged over in the last step.)
            for (let q = Math.max(0, u - 0.2 / runs); q <= Math.min(1, u); q += 0.08 / runs) {
              const g = back ? l.to + (l.from - l.to) * q : l.from + (l.to - l.from) * q;
              if (hullFrom(kind, h.x, h.z, h.heading, S.x + Math.sin(g) * l.r, S.z + Math.cos(g) * l.r) < COLOSSUS.wide + 0.5) return true;
            }
            return false;
          },
        });
      } else {
        const falls = (name: string, q: { x: number; z: number }, round: number, signing: boolean, last: number): void => {
          const at = (signing ? now.signs : 0) + last - p;
          out.push({ id: `${id}${name}`, ends: at + 0.2, hits: (t, h, kind) => t >= at - 0.1 && hullFrom(kind, h.x, h.z, h.heading, q.x, q.z) < round + 0.4 });
        };
        if ((now.phase === 'slam-sign' || now.phase === 'whirl' || now.phase === 'slam') && now.slam) falls('slam', now.slam, now.slam.r, now.phase !== 'slam', now.slam.r > COLOSSUS.round ? COLOSSUS.whirl.drops : COLOSSUS.drops);
        else if ((now.phase === 'grab-sign' || now.phase === 'grab') && now.grab) falls('grab', now.grab, COLOSSUS.grab.round, now.phase === 'grab-sign', COLOSSUS.grab.closes);
        else if ((now.phase === 'tread-sign' || (now.phase === 'tread' && p < COLOSSUS.tread.falls)) && now.tread) falls('tread', now.tread, COLOSSUS.tread.round, now.phase === 'tread-sign', COLOSSUS.tread.falls);
        else if (now.phase === 'hurl-sign' || now.phase === 'hurl') now.stones.forEach((q, i) => {
          const at = (now.phase === 'hurl-sign' ? now.signs : 0) + q.lands - p;
          if (!q.down) out.push({ id: `${id}stone-${i}`, ends: at + 0.2, hits: (t, h, kind) => Math.abs(t - at) < 0.12 && hullFrom(kind, h.x, h.z, h.heading, q.x, q.z) < COLOSSUS.hurl.round + 0.4 });
        });
      }
      const w = COLOSSUS.wave;
      const wave = (name: string, r: (t: number) => number): void => {
        const spent = (w.to - r(0)) / w.pace;
        out.push({
          id: name, ends: Math.min(6, spent),
          hits: (t, h) => {
            const d = Math.hypot(h.x - M.x, h.z - M.z), q = r(t);
            return q >= w.from && Math.abs(q - d) < w.thick + 0.7 && reaches(h.x, h.z) && offEndOn(h.x, h.z, h.heading) > COLOSSUS.endOn - 6;
          },
        });
      };
      now.waves.forEach((v, i) => wave(`${id}wave-${i}`, (t) => v.r + t * w.pace));
      if (now.phase === 'stamp-sign') wave(`${id}stamp`, (t) => w.from + (t - (now.signs - p)) * w.pace);
      return out;
    });

    // (A chain's pin over its post, the ball's over the ball while it lies.)
    const targets = () => list.filter((f) => !f.id.endsWith('-hand')).map((f) => ({ id: f.id, x: f.x, y: f.id.endsWith('-face') ? 49 : f.id.endsWith('wrist') ? 4.4 : 3.6, z: f.z }));
    // (Off its mouth, out beyond the two posts: all three chains bear from there.)
    const stay = () => ({ x: M.x - 3, z: M.z - 19, r: 6 });
    // (Wonders 02) Marked asleep too: its two posts, and the ball where it is.
    const marks = () => CHAINS.filter((c) => !broken(c)).map((c) => (c === 'wrist' ? { id: `${OWNER}-wrist`, x: now.ball.x, y: now.ball.y + 3.2, z: now.ball.z } : { id: `${OWNER}-${c}`, x: PLACE.posts[c].x, y: 3.6, z: PLACE.posts[c].z }));
    // The helm's eye lower while it fights her out before it, so that it stands in the picture; lower still as it bends to her, and level with its face.
    const tall = (): number => (!awake() || !before ? 0 : now.phase === 'held' || now.phase === 'thrown' ? (now.hauled ? 0 : 42) : now.phase === 'grab-sign' || now.phase === 'grab' ? 20 : now.phase === 'whirl' ? 26 : now.phase === 'reel' || now.phase === 'roar' ? 34 : 16);
    const room = (ex: number, ez: number, x: number, z: number): number => (ez > M.z - 7 && ez > z && Math.abs(ex - M.x) < 15 ? Math.max(0.4, Math.min(1, (M.z - 7 - z) / (ez - z))) : 1);
    // (Its kilt and its cloak hang to about ten over the water when it comes down on a foot.)
    // (Hauled out from under it, she is seen from low behind her, under its chin.)
    const under = (ex: number, ez: number, x: number, z: number): number | null => (now.hauled && (now.phase === 'held' || (now.phase === 'thrown' && now.pt < 0.5)) ? 5 : awake() && Math.abs(x - M.x) < 16 && z > M.z - 9 && z < M.z + 26 && Math.abs(ex - M.x) < 17 && ez > M.z - 13 && ez < M.z + 21 ? 9 : null);
    claimFight(ctx, { slot: 'colossus', won: () => bag.won, marks, says: () => lines.line('colossus.mission'), hint: () => lines.line(broken('west') && broken('east') ? 'colossus.hint-ball' : 'colossus.hint-ankles'), count: () => ({ n: CHAINS.filter(broken).length, of: CHAINS.length }), lightsAfter: COLOSSUS.frees, awake, stay, push: () => push, holds: () => now.held, tall, room, under, targets, crests: () => now.waves.map((v) => ({ x: M.x, z: M.z, r: v.r, high: crestHigh(v.r) })) });

    const sleep = (): void => {
      if (now.phase !== 'asleep') tell('sleeps', M.x, M.z);
      still();
      now.waves = [];
      go('asleep');
    };

    // ── its ball, held up while it means nothing with it ──
    const hold = (her: Readonly<Ship> | undefined, dt: number, high = 7.5): void => {
      if (broken('wrist')) return;
      const a = her && her.z < M.z - 4 ? Math.atan2(her.x - S.x, her.z - S.z) : Math.PI + 0.25;
      // (Before it, never over its own feet: from the west round to the north-east.)
      const to = Math.max(-0.9, Math.min(0.75, wrap(a - Math.PI)));
      const g = Math.PI + to, r = 11.5;
      now.ball.x = toward(now.ball.x, S.x + Math.sin(g) * r, 2.2, dt);
      now.ball.z = toward(now.ball.z, S.z + Math.cos(g) * r, 2.2, dt);
      now.ball.y = toward(now.ball.y, high + 0.5 * Math.sin(now.t * 1.3), 2.4, dt);
    };

    const waves = (ships: readonly Ship[], dt: number): void => {
      const w = COLOSSUS.wave;
      for (const v of now.waves) {
        const was = v.r;
        v.r += w.pace * dt;
        for (const o of ships) {
          const dx = o.x - M.x, dz = o.z - M.z, d = Math.hypot(dx, dz);
          if (v.met.includes(o.key) || v.r + w.thick < d || was - w.thick > d || !reaches(o.x, o.z)) continue;
          v.met.push(o.key);
          // (Her fleet's crews turn into it themselves: her hand does not steer them.)
          if (!o.helm || now.held) continue;
          const ux = dx / (d || 1), uz = dz / (d || 1);
          if (offEndOn(o.x, o.z, o.heading) <= COLOSSUS.endOn) {
            shove(ux, uz, COLOSSUS.carries.ride);
            tell('rode', o.x, o.z, { attack: 'stamp', helm: true });
          } else {
            shove(ux, uz, COLOSSUS.carries.broad);
            bite(o, 'stamp');
          }
        }
      }
      if (now.waves.length && now.waves[0]!.r > w.to) now.waves.shift();
    };

    const step = (dt: number): boolean => {
      told.forget(s.played);
      push.x = push.z = 0;
      if (bag.won && list.length) list = [];
      if (bag.won && now.phase !== 'free') {
        if (now.phase !== 'won') go('won');
        now.pt += dt;
        return false;
      }
      const ships = shipsNow(ctx), her = ships[0];
      way.step(her, dt, carry.left > 0 ? { x: carry.x * ease(carry.left / COLOSSUS.carries.seconds), z: carry.z * ease(carry.left / COLOSSUS.carries.seconds) } : push);
      now.pt += dt;
      now.t += dt;
      const p = now.pt;
      if (now.phase === 'free') {
        if (p >= COLOSSUS.frees) go('won');
        return false;
      }
      const d = her ? Math.hypot(her.x - M.x, her.z - M.z) : Infinity;
      before = her !== undefined && her.z < M.z - 5;
      const mends = rest.step(now.phase === 'asleep', dt) && CHAINS.some((c) => !broken(c) && bag.chains[c] > 0);
      if (mends) for (const c of CHAINS) if (!broken(c)) bag.chains[c] = 0;
      if (now.phase === 'asleep') {
        // (Conquered or lit in a save of before it had a fight: free already.)
        if (ctx.lighthouseLit('wonder-colossus') || (s.content.conquest as { won?: string[] } | undefined)?.won?.includes('colossus')) {
          bag.won = true;
          bag.chains.west = bag.chains.east = bag.chains.wrist = 1;
          go('won');
          return true;
        }
        now.ball.x = toward(now.ball.x, PLACE.rest.x, 1.5, dt);
        now.ball.y = toward(now.ball.y, PLACE.rest.y, 2, dt);
        now.ball.z = toward(now.ball.z, PLACE.rest.z, 1.5, dt);
        if (!her || d > COLOSSUS.wake || !there() || !matches(ctx, her.craft)) return mends;
        now.t = 0;
        now.attacks = 0;
        now.last = null;
        // (A move she has not met yet comes first.)
        soon = left() === 1 && !broken('wrist') && !bag.known.includes('whirl') ? 'whirl' : left() < 3 && !bag.known.includes('grab') ? 'grab' : null;
        now.hitAt.west = now.hitAt.east = now.hitAt.wrist = -99;
        lost = 0;
        of = Math.max(3, Math.ceil(healthFor(ctx, ships, COLOSSUS.health) / 3));
        tell('wake', M.x, M.z);
        go('wake');
        claims();
        return false;
      }
      lost = !her || d > COLOSSUS.far ? lost + dt : 0;
      if (lost > COLOSSUS.lost) {
        sleep();
        claims();
        return false;
      }
      waves(ships, dt);
      if (now.held) carry.left = 0;
      // (Nobody at her helm any more: it has only the sea in its hand.)
      if (now.held && !her?.helm) {
        still();
        go('watch');
      }
      if (carry.left > 0) {
        carry.left = Math.max(0, carry.left - dt);
        const k = ease(carry.left / COLOSSUS.carries.seconds);
        push.x = carry.x * k;
        push.z = carry.z * k;
      }
      switch (now.phase) {
        case 'wake':
          hold(her, dt);
          if (p >= COLOSSUS.wakes) go('watch');
          break;
        case 'watch': {
          hold(her, dt);
          const gap = her && inHarbour(her) ? COLOSSUS.hides : (COLOSSUS.watch[3 - left()] ?? COLOSSUS.watch[0]);
          if (rests > 0) rests -= dt;
          else if (her && p >= gap && now.waves.length === 0) attack(her);
          break;
        }
        case 'sweep-sign': {
          // The ball is swung back behind the lane's start, and hangs there.
          const l = now.lane!, back = l.from - Math.sign(l.to - l.from) * 0.22 * ease(p / now.signs);
          now.ball.x = toward(now.ball.x, S.x + Math.sin(back) * l.r, 5, dt);
          now.ball.z = toward(now.ball.z, S.z + Math.cos(back) * l.r, 5, dt);
          now.ball.y = toward(now.ball.y, p > now.signs * 0.8 ? 2 : 4.6, 4, dt);
          if (p >= now.signs) go('sweep');
          break;
        }
        case 'sweep': {
          const l = now.lane!, runs = (Math.abs(l.to - l.from) * l.r) / COLOSSUS.pace, u = clamp01(p / runs);
          const g = l.from + (l.to - l.from) * u;
          now.ball.x = S.x + Math.sin(g) * l.r;
          now.ball.z = S.z + Math.cos(g) * l.r;
          // (Over a post that stands in its way: iron on iron.)
          now.ball.y = 0.75;
          for (const c of ['west', 'east'] as const) if (!broken(c)) now.ball.y = Math.max(now.ball.y, 0.75 + 3.2 * ease(1.6 - Math.hypot(now.ball.x - PLACE.posts[c].x, now.ball.z - PLACE.posts[c].z) / 3.2));
          for (const o of ships) {
            if (l.hit.includes(o.key) || hullFrom(o.craft.kind, o.x, o.z, o.heading, now.ball.x, now.ball.z) >= COLOSSUS.wide) continue;
            l.hit.push(o.key);
            bite(o, 'sweep');
            // (Knocked aside, out of its way.)
            if (o.helm) {
              const out = Math.hypot(o.x - S.x, o.z - S.z) >= l.r ? 1 : -1;
              shove(Math.sin(g) * out, Math.cos(g) * out, COLOSSUS.carries.broad);
            }
          }
          if (u >= 1) {
            tell('swept', now.ball.x, now.ball.z);
            if (now.back) {
              // Straight back the way it came.
              now.back = false;
              now.lane = { r: l.r, from: l.to, to: l.from, hit: [] };
              now.signs = COLOSSUS.turns;
              go('sweep-sign');
            } else go('lies');
          }
          break;
        }
        case 'slam-sign': {
          const q = now.slam!;
          now.ball.x = toward(now.ball.x, q.x, 6.5, dt);
          now.ball.z = toward(now.ball.z, q.z, 6.5, dt);
          now.ball.y = toward(now.ball.y, 11.5, 5, dt);
          if (p >= now.signs) go('slam');
          break;
        }
        case 'whirl': {
          // Round and round over its head, wider and faster, tipped toward the sea: each turn it goes by low before her. At the last it lets it go.
          const q = now.slam!, u = clamp01(p / now.signs), turn = Math.PI * 2 * (0.6 * u + 2.6 * u * u), r = 9 + 10 * u, a0 = Math.atan2(q.x - M.x, q.z - M.z) - Math.PI * 2 * 3.2;
          now.ball.x = toward(now.ball.x, M.x - 4 + Math.sin(a0 + turn) * r, 9, dt);
          now.ball.z = toward(now.ball.z, M.z - 3 + Math.cos(a0 + turn) * r, 9, dt);
          now.ball.y = toward(now.ball.y, 25 + 14 * Math.cos(a0 + turn), 6, dt);
          if (p >= now.signs) {
            Object.assign(air, { x0: now.ball.x, y0: now.ball.y, z0: now.ball.z });
            go('slam');
          }
          break;
        }
        case 'slam': {
          const q = now.slam!, wide = q.r > COLOSSUS.round, u = clamp01(p / (wide ? COLOSSUS.whirl.drops : COLOSSUS.drops));
          now.ball.x = q.x;
          now.ball.z = q.z;
          now.ball.y = 11.5 + (0.3 - 11.5) * u * u;
          if (wide) [now.ball.x, now.ball.y, now.ball.z] = [air.x0 + (q.x - air.x0) * u, air.y0 + (0.3 - air.y0) * u * u, air.z0 + (q.z - air.z0) * u];
          if (u >= 1) {
            for (const o of ships) {
              if (hullFrom(o.craft.kind, o.x, o.z, o.heading, q.x, q.z) >= q.r) continue;
              bite(o, wide ? 'whirl' : 'slam');
              if (o.helm) {
                const dx = o.x - q.x, dz = o.z - q.z, dd = Math.hypot(dx, dz);
                const [fx, fz] = directionOf(o.heading);
                shove(dd > 0.3 ? dx / dd : fz, dd > 0.3 ? dz / dd : -fx, COLOSSUS.carries.broad);
              }
            }
            tell('slammed', q.x, q.z, { attack: wide ? 'whirl' : 'slam' });
            // (One after another along her way, while there is a fair one to make.)
            const next = now.more > 0 && her ? given(COLOSSUS.slamAgain * slowness(her.craft.kind), (signs) => laySlam(her, signs)) : null;
            if (next) {
              now.more--;
              now.attacks++;
              [now.slam, now.signs] = next;
              tell('sign', next[0].x, next[0].z, { attack: 'slam' });
              go('slam-sign');
            } else go('lies');
          }
          break;
        }
        case 'lies':
          // Half sunk, its chain slack: the time to shoot it.
          now.ball.y = toward(now.ball.y, 0.45, 6, dt);
          now.lane = now.slam = null;
          if (p >= COLOSSUS.lies[now.struck ? 1 : 0]) go('haul');
          break;
        case 'haul':
          hold(her, dt, 7.5 * ease(p / COLOSSUS.hauls));
          if (p >= COLOSSUS.hauls) go('watch');
          break;
        case 'stamp-sign':
          hold(her, dt);
          if (p >= now.signs) {
            now.waves.push({ r: COLOSSUS.wave.from, met: [] });
            tell('stamped', PLACE.feet[now.foot].x, PLACE.feet[now.foot].z);
            go('stamp');
          }
          break;
        case 'stamp':
          hold(her, dt);
          if (now.twice && p >= COLOSSUS.again - now.signs * 0.6) {
            now.twice = false;
            now.foot = now.foot === 'west' ? 'east' : 'west';
            now.signs = Math.max(1.2, now.signs * 0.85);
            if (her && rideable(her, now.signs)) go('stamp-sign');
          } else if (!now.twice && p >= 0.8) go('watch');
          break;
        case 'reel':
          hold(her, dt);
          if (p < COLOSSUS.reels) break;
          if (left() === 1) {
            tell('roar', M.x, M.z);
            go('roar');
          } else go('watch');
          break;
        case 'roar':
          hold(her, dt);
          if (p >= COLOSSUS.roars) go('watch');
          break;
        case 'grab-sign':
          hold(her, dt, 3);
          if (p >= now.signs) go('grab');
          break;
        case 'grab': {
          hold(her, dt, 3);
          if (p < COLOSSUS.grab.closes) break;
          const q = now.grab!;
          if (her?.helm && hullFrom(her.craft.kind, her.x, her.z, her.heading, q.x, q.z) < COLOSSUS.grab.round) {
            now.struck = true;
            now.held = { x: her.x, y: 0, z: her.z };
            Object.assign(air, { x0: her.x, y0: 0, z0: her.z, x1: her.z > M.z ? M.x + 0.4 * (her.x - M.x) : M.x - 2.5, z1: M.z - (her.z > M.z ? 19 : 13) });
            now.hauled = her.z > M.z;
            now.waves = [];
            tell('caught', her.x, her.z, { attack: 'grab', helm: true });
            go('held');
          } else {
            tell('trod', q.x, q.z, { attack: 'grab' });
            now.grab = null;
            rests = 0.5;
            go('watch');
          }
          break;
        }
        case 'held': {
          // Up out of the sea to its face; there it looks at her.
          const G = COLOSSUS.grab, u = ease(p / (now.hauled ? G.hauls : G.lifts));
          hold(undefined, dt, 3);
          // (Then its arm goes back, to throw.)
          const back = ease((p - G.lifts - G.looks + G.winds) / G.winds);
          // (From under it: out along the water between its legs, and up only as she comes clear of it.)
          now.held = now.hauled
            ? { x: air.x0 + (air.x1 - air.x0) * u, y: 1.2 * u + (G.low - 1.2) * ease((p / G.hauled - 0.6) / 0.4), z: air.z0 + (air.z1 - air.z0) * u }
            : { x: air.x0 + (air.x1 - air.x0) * u - 8 * back, y: G.high * u + 4 * back, z: air.z0 + (air.z1 - air.z0) * u + 6 * back };
          if (p < (now.hauled ? G.hauled : G.lifts + G.looks)) break;
          const to = farOut(her!, ships);
          Object.assign(air, { x0: now.held.x, y0: now.held.y, z0: now.held.z, x1: to.x, z1: to.z });
          tell('thrown', now.held.x, now.held.z, { attack: 'grab', helm: true });
          now.grab = null;
          go('thrown');
          break;
        }
        case 'thrown':
        case 'dropped': {
          const thrown = now.phase === 'thrown', u = clamp01(p / (thrown ? COLOSSUS.grab.flies : COLOSSUS.grab.drops));
          hold(undefined, dt, 3);
          now.held = { x: air.x0 + (air.x1 - air.x0) * u, y: air.y0 * (1 - u * u) + (thrown ? (now.hauled ? 9 : 5) * Math.sin(u * Math.PI) : 0), z: air.z0 + (air.z1 - air.z0) * u };
          if (u < 1) break;
          land({ ...her!, x: air.x1, z: air.z1 }, thrown ? COLOSSUS.grab.takes : COLOSSUS.grab.dropTakes);
          go(thrown ? 'watch' : 'reel');
          break;
        }
        case 'tread-sign':
          hold(her, dt);
          if (p >= now.signs) go('tread');
          break;
        case 'tread': {
          hold(her, dt);
          const q = now.tread!, T = COLOSSUS.tread;
          if (p >= T.falls && p - dt < T.falls) {
            for (const o of ships) {
              if (hullFrom(o.craft.kind, o.x, o.z, o.heading, q.x, q.z) >= T.round) continue;
              bite(o, 'tread');
              const dx = o.x - q.x, dz = o.z - q.z, dd = Math.hypot(dx, dz) || 1;
              if (o.helm) shove(dx / dd, dz / dd, COLOSSUS.carries.broad);
            }
            tell('trod', q.x, q.z, { attack: 'tread' });
          }
          if (p < T.falls + T.stands + T.back) break;
          const next = now.twice && her ? given(COLOSSUS.tread.sign * 0.85 * slowness(her.craft.kind), (signs) => layTread(her, signs)) : null;
          now.twice = false;
          now.tread = null;
          if (next) {
            now.attacks++;
            [now.tread, now.signs] = next;
            now.foot = footFor(now.tread!.x);
            tell('sign', next[0]!.x, next[0]!.z, { attack: 'tread' });
            go('tread-sign');
          } else go('watch');
          break;
        }
        case 'hurl-sign':
          hold(her, dt);
          if (p >= now.signs) go('hurl');
          break;
        case 'hurl': {
          hold(her, dt);
          for (const q of now.stones) {
            if (q.down || p < q.lands) continue;
            q.down = true;
            tell('stone', q.x, q.z, { attack: 'hurl' });
            for (const o of ships) {
              // (One stone of a handful strikes a ship, no more.)
              if (o.key === stoned || hullFrom(o.craft.kind, o.x, o.z, o.heading, q.x, q.z) >= COLOSSUS.hurl.round) continue;
              bite(o, 'hurl');
              if (!o.helm) continue;
              stoned = o.key;
              const dx = o.x - q.x, dz = o.z - q.z, dd = Math.hypot(dx, dz) || 1;
              shove(dx / dd, dz / dd, COLOSSUS.carries.ride * 2);
            }
          }
          if (now.stones.some((q) => !q.down)) break;
          now.stones = [];
          rests = COLOSSUS.hurl.rests;
          go('watch');
          break;
        }
        default:
          break;
      }
      claims();
      return false;
    };

    return {
      tick: (dt) => (dt > 0 ? step(Math.min(dt, 0.25)) : false),
      api: {
        get now() {
          return now;
        },
        get won() {
          return bag.won;
        },
        get there() {
          return there();
        },
        get told() {
          return told.list;
        },
        get of() {
          return of;
        },
        reaches,
        foe: (c) => `${OWNER}-${c}`,
        next(a) {
          asked = a;
        },
        lay(c) {
          for (const k of CHAINS) if (c[k] !== undefined) bag.chains[k] = clamp01(c[k]);
        },
      },
    };
  },
});
