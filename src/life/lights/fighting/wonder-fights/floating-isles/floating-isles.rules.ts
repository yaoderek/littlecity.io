// The Floating Isles' own fight (Fighting 25). Pure. Owner: Fighting. Drawn by ./floating-isles-fight.show.ts; shared parts: ../fights.ts.
//
// Six isles hang over the sea, and what holds each up is its chain, which stands in the sea where she can shoot it.
//
//   the chains   break one and its isle shudders, then comes down: its point goes into the sea and a tall wave runs out
//                from it. She knows it is coming: she did it. Met bow on she rides over it, broadside it strikes her.
//   the gliders  fly off the isles still up. A run: a row of bombs along a lane across her way. A ring: bombs round her but
//                for one gap, then one in its middle. Every round is drawn on the water before its bomb falls.
//                After it they come round her low and slow: one ball brings one down, and the next raid is longer in coming.
//
// Three isles down, the rest give in, and those that fell rise up again on new chains: the wonder stands as it stood.
// A raid she could not sail out of is never flown (../../serpent/dodge.ts). Sailing off ends it; what is down stays down,
// and a chain half through is whole again once she has been gone a minute (../fights.ts `Rest`).
// The highest isle, with the light, hangs in the middle of them and is never shot down.

import { PAY } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import type { FoeClaim } from '@/empire/lights/fighting/foes';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { hullFrom, sailOn, waysOut, type Sailing } from '../../serpent/dodge';
import { shieldWith } from '../../wonder-guns/wonder-guns.rules';
import { leaveWreck } from '../../wreckage/wreckage.rules';
import lines from './floating-isles.lines';
import { claimFight, clamp01, ease, healthFor, matches, Rest, shipsNow, slowness, strike, Told, Way, type Ship } from '../fights';
import { claimDangers, type Danger } from '../../mate/danger';
import { between, pose, round, type Pose } from './flight';
import { HUNG, LIT, MIDDLE, onFoot, RING } from './place';

export const ISLE_FIGHT = {
  wake: 42,
  far: 58,
  lost: 2.5,
  /** Isles to bring down. */
  need: 3,
  /** Hits all three chains take together, as the Colossus's. */
  health: { one: 24, more: 13, most: 270 },
  wakes: 3,
  /** Between raids (seconds): with none down, and with two; so much longer for each glider she shot down. */
  watch: [3.4, 2.2] as readonly [number, number],
  calm: 2.5,
  // ── a raid ──
  sign: 2,
  /** A row: so many bombs, this far apart, this long between them; the round each strikes. */
  row: { n: 6, apart: 2.9, every: 0.3, r: 1.7 },
  /** A second glider's row beside it once an isle is down. */
  beside: { off: 5.6, later: 0.9 },
  /** A ring: its radius, its places (two left open), how fast they fall, each one's round; then the middle one. */
  ring: { r: 5.2, places: 9, open: 2, every: 0.2, each: 1.6, then: 1.3, big: 3 },
  /** After a raid they come round her: how long, how far out, how fast (columns a second), how high. */
  low: { seconds: 5, r: 7.5, pace: 1.9, y: 2.5 },
  climbs: 2.6,
  // ── an isle comes down ──
  creaks: 2.2,
  drops: 1.1,
  settles: 2.4,
  /** (`from`: out from under its own rim.) */
  wave: { pace: 6, from: 6.6, to: 30, thick: 0.75, high: 2.1 },
  endOn: 42,
  carries: { broad: 3.4, ride: 0.7, seconds: 0.9 },
  /** Its rock at the water turns ships aside: within this many columns of its middle, this fast at most. */
  shoal: { r: 8.4, pace: 5 },
  rises: 7,
  hoard: PAY.wonders['floating-isles'],
  prize: PAY.wonders.glider,
} as const;

export type IslesPhase = 'asleep' | 'wake' | 'watch' | 'raid' | 'low' | 'climb' | 'creak' | 'crash' | 'rise' | 'won';
export type Raid = 'row' | 'ring';

/** One bomb of a raid: where, how wide, and when (seconds into the raid) it strikes; which glider drops it. */
export interface Drop {
  x: number;
  z: number;
  r: number;
  at: number;
  by: number;
  fell: boolean;
}
export interface Glider extends Pose {
  /** The isle it flies from. */
  home: number;
  /** Shot down: when (fight's seconds), else 0. */
  shot: number;
  from: Pose;
}
export interface IslesNow {
  phase: IslesPhase;
  pt: number;
  t: number;
  raid: Raid | null;
  /** Seconds the raid's sign stands before the first bomb. */
  signs: number;
  drops: Drop[];
  /** When the last of them strikes. */
  ends: number;
  /** A row's lanes, from end to end; a ring's middle and the way out of it. */
  lanes: { x0: number; z0: number; x1: number; z1: number; by: number }[];
  gap: { x: number; z: number; a: number } | null;
  gliders: Glider[];
  /** Share of each chain gone (the ring's isles, by number). */
  chains: number[];
  hitAt: number[];
  down: number[];
  /** The isle coming down now. */
  falling: number | null;
  waves: { x: number; z: number; r: number; met: string[] }[];
  raids: number;
}
export interface IslesTold {
  what: 'wake' | 'sign' | 'bomb' | 'bite' | 'rode' | 'hit' | 'broke' | 'crash' | 'shot' | 'rise' | 'sleeps';
  at: number;
  x: number;
  z: number;
  raid?: Raid;
  isle?: number;
  first?: boolean;
  r?: number;
  helm?: boolean;
}
interface IslesBag {
  won: boolean;
  chains: number[];
  known: Raid[];
}
export interface Isles {
  readonly now: Readonly<IslesNow>;
  readonly won: boolean;
  readonly told: readonly IslesTold[];
  readonly of: number;
  readonly there: boolean;
  foe(isle: number): string;
  /** Scenes and tests. */
  next(r: Raid): void;
  lay(chains: Readonly<Record<number, number>>): void;
}

export const OWNER = 'fight-floating-isles';
const RAIDS: readonly Raid[] = ['row', 'ring'];
const LIGHT = 'wonder-floating-isles';
const share = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : 0);

/** A wave's height `r` columns out. */
export const crestOf = (r: number): number => ISLE_FIGHT.wave.high * ease((r - ISLE_FIGHT.wave.from + 1.5) / 3) * (1 - 0.45 * clamp01(r / ISLE_FIGHT.wave.to)) * ease((ISLE_FIGHT.wave.to - r) / 5);
/** Degrees off end on to a wave from (cx, cz). */
export function offEnd(cx: number, cz: number, x: number, z: number, heading: number): number {
  const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz) || 1, [fx, fz] = directionOf(heading);
  return (Math.acos(Math.min(1, Math.abs((fx * dx + fz * dz) / d))) * 180) / Math.PI;
}

export default defineRules<IslesBag, Isles>({
  name: 'floating-isles-fight',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const c = Array.isArray(o.chains) ? (o.chains as unknown[]) : [];
    return { won: o.won === true, chains: RING.map((_, i) => share(c[i])), known: Array.isArray(o.known) ? RAIDS.filter((r) => (o.known as unknown[]).includes(r)) : [] };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s, F = ISLE_FIGHT;
    const now: IslesNow = {
      phase: bag.won ? 'won' : 'asleep', pt: 0, t: 0, raid: null, signs: 0, drops: [], ends: 0, lanes: [], gap: null,
      gliders: [], chains: bag.chains, hitAt: RING.map(() => -99), down: [], falling: null, waves: [], raids: 0,
    };
    const told = new Told<IslesTold>(), way = new Way(), rest = new Rest();
    const push = { x: 0, z: 0 }, carry = { x: 0, z: 0, left: 0 };
    let asked: Raid | null = null, lost = 0, of = 8, calm = 0;
    let low = { x: 0, z: 0, a: 0 };

    const tell = (what: IslesTold['what'], x: number, z: number, more: Partial<IslesTold> = {}): void => told.add({ what, at: s.played, x, z, ...more });
    const there = (): boolean => ctx.lighthouseList().some((l) => l.id === LIGHT);
    const broken = (i: number): boolean => bag.chains[i]! >= 1;
    const downs = (): number[] => RING.filter((h) => broken(h.i)).map((h) => h.i);
    if (!bag.won) now.down = downs();
    const awake = (): boolean => now.phase !== 'asleep' && now.phase !== 'won' && now.phase !== 'rise';
    const go = (p: IslesPhase): void => {
      now.phase = p;
      now.pt = 0;
    };
    const wet = (x: number, z: number): boolean => {
      const w = craftSea(ctx.isWater, ctx.world);
      return w ? w(Math.floor(x), Math.floor(z)) : true;
    };

    // ── its gliders ──
    /** Round its own isle, over the roofs. */
    const atHome = (g: Glider, out: Pose): Pose => {
      const h = HUNG[g.home]!;
      return round(h.x, h.green + 3.4, h.z, h.r * 0.9, now.t * 0.5 + g.home * 2.1, 0.5, out);
    };
    const put = (g: Glider, p: Readonly<Pose>): void => void Object.assign(g, { x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz });
    const hold = (g: Glider): void => void (g.from = pose(g.x, g.y, g.z, g.vx, g.vy, g.vz));
    /** A glider for each pair of hands up there: two, from isles that still hang. */
    const man = (): void => {
      const up = HUNG.filter((h) => h.i === LIT || !now.down.includes(h.i)).map((h) => h.i);
      now.gliders = now.gliders.filter((g) => !g.shot || now.t - g.shot < 4);
      const flying = now.gliders.filter((g) => !g.shot);
      for (const g of flying) if (!up.includes(g.home)) g.home = up[0]!;
      for (const i of up) {
        if (now.gliders.filter((g) => !g.shot).length >= 2) break;
        if (flying.some((g) => g.home === i)) continue;
        const g = { home: i, shot: 0, from: pose(0, 0, 0, 0, 0, 0) } as Glider;
        put(g, atHome(g, pose(0, 0, 0, 0, 0, 0)));
        hold(g);
        now.gliders.push(g);
      }
    };
    const T = pose(0, 0, 0, 0, 0, 0), P = pose(0, 0, 0, 0, 0, 0);

    // ── its raids ──
    const fair = (her: Ship, drops: readonly Drop[], ends: number, least: number): boolean => {
      const kind = her.craft.kind as CraftKind;
      const hits = (t: number, q: Readonly<Sailing>): boolean => drops.some((d) => Math.abs(t - d.at) <= 0.11 && hullFrom(kind, q.x, q.z, q.heading, d.x, d.z) < d.r + 0.35);
      return waysOut(way.sailing(her), kind, ends + 0.15, hits) >= least;
    };
    type Laid = Pick<IslesNow, 'drops' | 'ends' | 'lanes' | 'gap'>;
    const layRow = (her: Ship, signs: number): Laid | null => {
      const R = F.row, two = now.down.length > 0 && now.gliders.filter((g) => !g.shot).length > 1;
      const a0 = rand(seed, 'isles', now.raids, 'row') * Math.PI * 2;
      const h = way.ahead(her, signs + 0.6);
      for (let q = 0; q < 8; q++) {
        const a = a0 + (q * Math.PI) / 4, ux = Math.sin(a), uz = Math.cos(a), half = ((R.n - 1) * R.apart) / 2;
        const drops: Drop[] = [], lanes: IslesNow['lanes'] = [];
        for (let k = 0; k < (two ? 2 : 1); k++) {
          const ox = uz * F.beside.off * k, oz = -ux * F.beside.off * k;
          const x0 = h.x - ux * half + ox, z0 = h.z - uz * half + oz;
          lanes.push({ x0, z0, x1: x0 + ux * half * 2, z1: z0 + uz * half * 2, by: k });
          for (let i = 0; i < R.n; i++) drops.push({ x: x0 + ux * R.apart * i, z: z0 + uz * R.apart * i, r: R.r, at: signs + i * R.every + k * F.beside.later, by: k, fell: false });
        }
        if (drops.some((d) => onFoot(d.x, d.z))) continue;
        const ends = Math.max(...drops.map((d) => d.at));
        if (fair(her, drops, ends, 1)) return { drops, ends, lanes, gap: null };
      }
      return null;
    };
    const layRing = (her: Ship, signs: number): Laid | null => {
      const R = F.ring, h = way.ahead(her, signs * 0.35), bow = (() => {
        const [fx, fz] = directionOf(h.heading);
        return Math.atan2(fx, fz);
      })();
      // (The gap where her bow is, or a little to a side: the nearest that is fair.)
      const side = rand(seed, 'isles', now.raids, 'gap') < 0.5 ? 1 : -1;
      for (const off of [0.7 * side, -0.7 * side, 0, 1.2 * side, -1.2 * side]) {
        const a = bow + off, step = (Math.PI * 2) / R.places, drops: Drop[] = [];
        const n = R.places - R.open;
        for (let i = 0; i < n; i++) {
          const g = a + (R.open / 2 + 0.5 + i) * step;
          drops.push({ x: h.x + Math.sin(g) * R.r, z: h.z + Math.cos(g) * R.r, r: R.each, at: signs + i * R.every, by: 0, fell: false });
        }
        const last = signs + (n - 1) * R.every + R.then;
        drops.push({ x: h.x, z: h.z, r: R.big, at: last, by: now.gliders.filter((g) => !g.shot).length > 1 ? 1 : 0, fell: false });
        if (fair(her, drops, last, 1)) return { drops, ends: last, lanes: [], gap: { x: h.x, z: h.z, a } };
      }
      return null;
    };
    const begin = (r: Raid, her: Ship): boolean => {
      const slow = slowness(her.craft.kind);
      for (const more of [0, 0.5, 1, 1.5, 2]) {
        const signs = F.sign * slow + more, laid = r === 'row' ? layRow(her, signs) : layRing(her, signs);
        if (!laid) continue;
        Object.assign(now, laid, { raid: r, signs });
        for (const g of now.gliders) hold(g);
        now.raids++;
        go('raid');
        const first = !bag.known.includes(r);
        if (first) bag.known.push(r);
        tell('sign', her.x, her.z, { raid: r, first });
        return true;
      }
      return false;
    };

    /** Where a raid's glider is wanted at `t` seconds into it. */
    const inRaid = (g: Glider, k: number, t: number): void => {
      const lane = now.lanes.find((l) => l.by === k), mine = now.drops.filter((d) => d.by === k);
      if (!mine.length) return void put(g, atHome(g, P));
      const t0 = mine[0]!.at - 0.45, t1 = mine[mine.length - 1]!.at;
      if (lane) {
        const l = Math.hypot(lane.x1 - lane.x0, lane.z1 - lane.z0), ux = (lane.x1 - lane.x0) / l, uz = (lane.z1 - lane.z0) / l, v = F.row.apart / F.row.every;
        const on = (q: number): Pose => pose(lane.x0 + ux * v * (q - t0), 5.4, lane.z0 + uz * v * (q - t0), ux * v, 0, uz * v);
        put(g, t < t0 ? between(g.from, on(t0), t0, t, P) : on(t));
        return;
      }
      const c = now.gap!, R = F.ring;
      if (mine.length > 1) {
        const w = (Math.PI * 2) / R.places / R.every, a0 = c.a + ((R.open / 2 + 0.5) * Math.PI * 2) / R.places;
        const on = (q: number, out: Pose): Pose => round(c.x, 5.4, c.z, R.r, a0 + w * (q - t0), w, out);
        if (t < t0) put(g, between(g.from, on(t0, T), t0, t, P));
        else if (t < t1) put(g, on(t, P));
        else put(g, on(t1, P));
        return;
      }
      // (The big one is dropped from over the middle, by a glider that comes straight across.)
      const ux = Math.sin(c.a), uz = Math.cos(c.a), on = (q: number): Pose => pose(c.x + ux * 7 * (q - t0), 6.4, c.z + uz * 7 * (q - t0), ux * 7, 0, uz * 7);
      put(g, t < t0 ? between(g.from, on(t0), t0, t, P) : on(t));
    };

    const bite = (o: Ship): void => {
      if (strike(ctx, o)) tell('bite', o.x, o.z, { helm: o.helm });
    };
    const shove = (ux: number, uz: number, v: number): void => {
      carry.x = ux * v;
      carry.z = uz * v;
      carry.left = F.carries.seconds;
    };

    // ── its foes: the chains, and the gliders while they are low ──
    let list: FoeClaim[] = [];
    const claims = (): void => {
      list = [];
      if (!awake() || now.falling !== null) return;
      for (const h of RING) if (!broken(h.i)) list.push({ id: `${OWNER}-chain-${h.i}`, x: h.x, z: h.z, r: 1.75, hits: of, taken: Math.min(of - 1, Math.floor(bag.chains[h.i]! * of + 1e-6)), afloat: true, heading: null });
      if (now.phase === 'low') now.gliders.forEach((g, k) => {
        if (!g.shot && now.pt > 0.5) list.push({ id: `${OWNER}-glider-${k}`, x: g.x, z: g.z, r: 1.35, hits: 1, taken: 0, afloat: true, heading: null, passes: true });
      });
    };
    const hurt = (id: string): void => {
      const [what, n] = id.slice(OWNER.length + 1).split('-') as [string, string];
      const i = Number(n);
      if (what === 'glider') {
        const g = now.gliders[i];
        if (!g || g.shot) return;
        g.shot = now.t;
        calm += F.calm;
        tell('shot', g.x, g.z);
        if (wet(g.x, g.z)) leaveWreck(ctx, g.x, g.z, { gold: F.prize, blocks: 1 });
        claims();
        return;
      }
      if (!awake() || broken(i) || now.falling !== null) return;
      bag.chains[i] = bag.chains[i]! + 1 / of;
      if (bag.chains[i]! > 1 - 1e-6) bag.chains[i] = 1;
      now.hitAt[i] = now.t;
      const h = HUNG[i]!;
      tell('hit', h.x, h.z, { isle: i });
      ctx.emit('changed', null);
      if (!broken(i)) return;
      tell('broke', h.x, h.z, { isle: i });
      now.falling = i;
      now.drops = [];
      now.lanes = [];
      now.gap = null;
      now.raid = null;
      for (const g of now.gliders) hold(g);
      go('creak');
      claims();
    };
    ctx.claimFoes(OWNER, () => list, hurt);
    shieldWith(ctx, (x, z) => (onFoot(x, z) ? { x, y: 2, z, power: 0.05 } : null));
    const targets = () => list.map((f) => ({ id: f.id, x: f.x, y: f.id.includes('glider') ? 5 : 2.2, z: f.z }));
    // (Fighting 32) Its signs, for her mate when nobody is at a helm: a raid's bombs, an isle's wave.
    claimDangers(ctx, OWNER, () => {
      const out: Danger[] = [], p = now.pt, w = F.wave;
      if (!awake()) return out;
      if (now.phase === 'raid') out.push({
        id: `${OWNER}-raid-${now.raids}`, ends: now.ends + 0.1 - p,
        hits: (t, q, kind) => now.drops.some((d) => !d.fell && Math.abs(t + p - d.at) <= 0.11 && hullFrom(kind, q.x, q.z, q.heading, d.x, d.z) < d.r + 0.35),
      });
      const wave = (id: string, x: number, z: number, r: (t: number) => number): void => void out.push({
        id, ends: Math.min(6, (w.to - 2 - r(0)) / w.pace),
        hits: (t, q) => r(t) >= w.from && Math.abs(r(t) - Math.hypot(q.x - x, q.z - z)) < w.thick + 0.7 && offEnd(x, z, q.x, q.z, q.heading) > F.endOn - 6,
      });
      for (const v of now.waves) wave(`${OWNER}-wave-${v.x}`, v.x, v.z, (t) => v.r + t * w.pace);
      const h = now.falling === null || now.down.includes(now.falling) ? null : HUNG[now.falling]!;
      const falls = now.phase === 'creak' ? Math.max(0, F.creaks - p) + F.drops : F.drops - p;
      if (h) wave(`${OWNER}-wave-${h.x}`, h.x, h.z, (t) => w.from + (t - falls) * w.pace);
      return out;
    });
    // (Wonders 02) Marked asleep too: the chains still up, where they meet the sea.
    const marks = () => RING.filter((h) => !broken(h.i) && h.i !== now.falling).map((h) => ({ id: `${OWNER}-chain-${h.i}`, x: h.x, y: 2.2, z: h.z }));
    claimFight(ctx, { slot: 'floating-isles', won: () => bag.won, marks, says: () => lines.line('isles.mission'), hint: () => lines.line('isles.hint'), count: () => ({ n: Math.min(F.need, RING.filter((h) => broken(h.i)).length), of: F.need }), lightsAfter: F.rises, awake, push: () => push, targets, crests: () => now.waves.map((v) => ({ x: v.x, z: v.z, r: v.r, high: crestOf(v.r) })) });

    /** She can lay herself end on before the wave of an isle that comes down `signs` from now is on her. */
    const rideable = (her: Ship, h: { x: number; z: number }, signs: number): boolean => {
      const w = F.wave;
      for (const steer of [1, -1]) for (const sail of [1, 0]) {
        const q = way.sailing(her);
        for (let t = 0; t < signs + 7; t += 0.1) {
          const off = offEnd(h.x, h.z, q.x, q.z, q.heading);
          sailOn(q, her.craft.kind as CraftKind, t < 0.6 ? { steer: 0, sail: q.v > 0.3 ? 1 : 0 } : { steer: off < 12 ? 0 : steer, sail }, 0.1);
          const r = w.from + (t - signs) * w.pace, d = Math.hypot(q.x - h.x, q.z - h.z);
          if (r > w.to) return true;
          if (t > signs && r >= d - w.thick) {
            if (offEnd(h.x, h.z, q.x, q.z, q.heading) < F.endOn - 6) return true;
            break;
          }
        }
      }
      return false;
    };

    const win = (): void => {
      bag.won = true;
      now.falling = null;
      go('rise');
      tell('rise', MIDDLE.x, MIDDLE.z);
      const o = shipsNow(ctx)[0], h = F.hoard;
      for (let i = 0; i < h.pieces; i++) {
        const a = (i / h.pieces) * Math.PI * 2;
        for (const r of [3.2, 4.4, 5.6, 2.2]) {
          const x = (o?.x ?? MIDDLE.x) + Math.sin(a) * r, z = (o?.z ?? MIDDLE.z) + Math.cos(a) * r;
          if (!wet(x, z)) continue;
          leaveWreck(ctx, x, z, { gold: h.gold, blocks: h.blocks });
          break;
        }
      }
      list = [];
      ctx.emit('changed', null);
    };
    const free = (): void => {
      bag.won = true;
      now.down = [];
      list = [];
      go('won');
    };
    const sleep = (): void => {
      tell('sleeps', MIDDLE.x, MIDDLE.z);
      now.drops = [];
      now.lanes = [];
      now.gap = null;
      now.raid = null;
      now.waves = [];
      now.gliders = [];
      now.falling = null;
      now.down = downs();
      go('asleep');
      claims();
    };

    const waves = (ships: readonly Ship[], dt: number): void => {
      const w = F.wave;
      for (const v of now.waves) {
        const was = v.r;
        v.r += w.pace * dt;
        for (const o of ships) {
          const dx = o.x - v.x, dz = o.z - v.z, d = Math.hypot(dx, dz) || 1;
          if (v.met.includes(o.key) || v.r + w.thick < d || was - w.thick > d) continue;
          v.met.push(o.key);
          if (!o.helm || v.r > w.to - 2) continue;
          if (offEnd(v.x, v.z, o.x, o.z, o.heading) <= F.endOn) {
            shove(dx / d, dz / d, F.carries.ride);
            tell('rode', o.x, o.z, { helm: true });
          } else {
            shove(dx / d, dz / d, F.carries.broad);
            bite(o);
          }
        }
      }
      now.waves = now.waves.length && now.waves[0]!.r > w.to ? now.waves.slice(1) : now.waves;
    };

    const step = (dt: number): boolean => {
      told.forget(s.played);
      push.x = push.z = 0;
      if (now.phase === 'won') {
        now.pt += dt;
        return false;
      }
      const ships = shipsNow(ctx), her = ships[0];
      const k = carry.left > 0 ? ease(carry.left / F.carries.seconds) : 0;
      way.step(her, dt, { x: carry.x * k, z: carry.z * k });
      now.pt += dt;
      now.t += dt;
      const p = now.pt;
      waves(ships, dt);
      if (carry.left > 0) {
        carry.left = Math.max(0, carry.left - dt);
        push.x = carry.x * k;
        push.z = carry.z * k;
      }
      if (now.phase === 'rise') {
        for (const g of now.gliders) if (!g.shot) put(g, between(g.from, atHome(g, T), 3, p, P));
        if (p >= F.rises) free();
        return false;
      }
      const d = her ? Math.hypot(her.x - MIDDLE.x, her.z - MIDDLE.z) : Infinity;
      const mends = rest.step(now.phase === 'asleep', dt) && RING.some((h) => !broken(h.i) && bag.chains[h.i]! > 0);
      if (mends) for (const h of RING) if (!broken(h.i)) bag.chains[h.i] = 0;
      if (now.phase === 'asleep') {
        if (ctx.lighthouseLit(LIGHT) || (s.content.conquest as { won?: string[] } | undefined)?.won?.includes('floating-isles') || now.down.length >= F.need) {
          free();
          return true;
        }
        if (!her || d > F.wake || !there() || !matches(ctx, her.craft)) return mends;
        now.t = 0;
        now.raids = 0;
        now.hitAt = RING.map(() => -99);
        lost = calm = 0;
        of = Math.max(3, Math.ceil(healthFor(ctx, ships, F.health) / F.need));
        tell('wake', MIDDLE.x, MIDDLE.z);
        go('wake');
        man();
        claims();
        return false;
      }
      lost = !her || d > F.far ? lost + dt : 0;
      if (lost > F.lost) {
        sleep();
        return false;
      }
      // Rock at the waterline turns her aside.
      if (her) for (const i of now.down) {
        const h = HUNG[i]!, dx = her.x - h.x, dz = her.z - h.z, q = Math.hypot(dx, dz) || 1;
        if (q >= F.shoal.r) continue;
        const v = F.shoal.pace * ease((F.shoal.r - q) / 2);
        push.x += (dx / q) * v;
        push.z += (dz / q) * v;
      }
      for (const g of now.gliders) if (g.shot) put(g, pose(g.x + g.vx * dt * 0.5, Math.max(-3, g.y - 4 * (now.t - g.shot + 0.2) * dt * 2), g.z + g.vz * dt * 0.5, g.vx, g.vy, g.vz));
      const flying = now.gliders.filter((g) => !g.shot);
      switch (now.phase) {
        case 'wake':
          for (const g of flying) put(g, atHome(g, P));
          if (p >= F.wakes) go('watch');
          break;
        case 'watch': {
          man();
          for (const g of now.gliders) if (!g.shot) put(g, atHome(g, P));
          const gap = F.watch[now.down.length >= 2 ? 1 : 0] + calm;
          if (her && p >= gap && !now.waves.length && carry.left <= 0) {
            const order: Raid[] = asked ? [asked] : now.raids === 0 ? ['row', 'ring'] : now.raids === 1 ? ['ring', 'row'] : rand(seed, 'isles', now.raids, 'which') < 0.5 ? ['row', 'ring'] : ['ring', 'row'];
            if (order.some((r) => begin(r, her))) {
              asked = null;
              calm = 0;
            }
          }
          break;
        }
        case 'raid': {
          flying.forEach((g, n) => inRaid(g, n, p));
          for (const b of now.drops) {
            if (b.fell || p < b.at) continue;
            b.fell = true;
            tell('bomb', b.x, b.z, { r: b.r });
            for (const o of ships) if (hullFrom(o.craft.kind, o.x, o.z, o.heading, b.x, b.z) < b.r) bite(o);
          }
          if (p >= now.ends + 0.1) {
            for (const g of flying) hold(g);
            low = { x: her?.x ?? MIDDLE.x, z: her?.z ?? MIDDLE.z, a: flying[0] ? Math.atan2(flying[0].x - (her?.x ?? 0), flying[0].z - (her?.z ?? 0)) : 0 };
            now.drops = [];
            now.lanes = [];
            now.gap = null;
            go('low');
          }
          break;
        }
        case 'low': {
          // Round where she is, after her as she goes.
          const L = F.low, w = L.pace / L.r;
          if (her) {
            low.x += (her.x - low.x) * Math.min(1, dt * 0.8);
            low.z += (her.z - low.z) * Math.min(1, dt * 0.8);
          }
          flying.forEach((g, n) => {
            round(low.x, L.y, low.z, L.r, low.a + 0.5 + n * 2.4 + w * p, w, T);
            put(g, p < 1.5 ? between(g.from, T, 1.5, p, P) : T);
          });
          if (p >= L.seconds || !flying.length) {
            for (const g of flying) hold(g);
            now.raid = null;
            go('climb');
          }
          break;
        }
        case 'climb':
          for (const g of flying) put(g, between(g.from, atHome(g, T), F.climbs, p, P));
          if (p >= F.climbs) go('watch');
          break;
        case 'creak': {
          for (const g of flying) put(g, between(g.from, atHome(g, T), F.climbs, p, P));
          const h = HUNG[now.falling!]!;
          // (Held till she can turn to its wave; never longer than three seconds more.)
          if (p >= F.creaks + 3 || (p >= F.creaks && (!her || rideable(her, h, F.drops)))) {
            if (p < F.climbs) for (const g of flying) hold(g);
            go('crash');
          }
          break;
        }
        case 'crash': {
          const h = HUNG[now.falling!]!;
          for (const g of flying) put(g, atHome(g, P));
          if (!now.down.includes(h.i) && p >= F.drops) {
            now.down.push(h.i);
            now.waves.push({ x: h.x, z: h.z, r: F.wave.from, met: [] });
            tell('crash', h.x, h.z, { isle: h.i });
          }
          if (p >= F.drops + F.settles && (now.down.length < F.need || !now.waves.length)) {
            if (now.down.length >= F.need) {
              for (const g of flying) hold(g);
              win();
              return true;
            }
            now.falling = null;
            go('watch');
          }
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
        get told() {
          return told.list;
        },
        get of() {
          return of;
        },
        get there() {
          return there();
        },
        foe: (i) => `${OWNER}-chain-${i}`,
        next(r) {
          asked = r;
        },
        lay(c) {
          for (const h of RING) if (c[h.i] !== undefined) bag.chains[h.i] = clamp01(c[h.i]!);
          now.down = downs();
        },
      },
    };
  },
});
