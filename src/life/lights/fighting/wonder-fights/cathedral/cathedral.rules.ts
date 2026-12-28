// The Drowned Cathedral's own fight (Wonders 01; Fighting 25). Pure. Owner: Fighting. Drawn by ./cathedral-fight.show.ts; shared parts: ../fights.ts.
//
// (Derek, 2026-12-27: "Change the drowned cathedral mission to be shooting the bell to light it instead of going to a specific
// spot, because you have so many ships in a fleet that it is genuinely impossible.") Its great bell hangs high on the spire,
// over the open sea. Three rings light it:
//
//   a ring      any shot of hers on it: her guns, her mortar, a rocket, the missile; her fleet's once she has struck it or picked it (T).
//               It swings and tolls, and rings again once it hangs still (`settles`): what strikes it before only sounds
//   the first   a ghost boat comes up and rows at her (two at a fleet): a ball sinks one, and in a while it fades
//   the second  the drowned choir rises under the bell, and their song draws her in. Where they reach is washed on the water first.
//               She sails against it. They may be hushed, each one hushed draws less; they need not be: the bell ends it
//   the third   it is at peace, and its light comes on
//
// A ring is never lost: far off, or in a save, the count stands. A pull she could not sail out of is made weaker till she can.

import { PAY } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import type { FoeClaim } from '@/empire/lights/fighting/foes';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { hullFrom, waysOut } from '../../serpent/dodge';
import { leaveWreck } from '../../wreckage/wreckage.rules';
import { claimDangers, type Danger } from '../../mate/danger';
import { claimFight, clamp01, ease, healthFor, matches, shipsNow, slowness, strike, Told, Way, type Ship } from '../fights';
import lines from './cathedral.lines';
import { BELL, CHOIR, MIDDLE, RISES, SINGERS } from './place';

export const CHOIR_FIGHT = {
  wake: 50,
  far: 66,
  lost: 2.5,
  wakes: 2.5,
  /** Rings that light it; seconds the bell swings before it may ring again; seconds from the last ring to its light (../../wonder-task lights it). */
  rings: 3,
  settles: 6,
  lights: 1.6,
  /** The bell as a mark: how far toward her its struck side stands from its middle, and how wide of that a ball still rings it (columns). */
  side: 2.2,
  wide: 2.6,
  /** She is told of, and her aim finds, the bell this near its middle (columns). */
  near: 90,
  // ── the ghost boats ──
  boats: { first: 1.5, every: 12, from: 6.5, pace: 1.7, seconds: 13, r: 0.95, comes: 1.4, turn: 0.9 },
  // ── the choir ──
  /** Hits all five take together. */
  health: { one: 5, more: 2.5, most: 60 },
  rises: 2.8,
  /** Within this of the choir's middle (columns) they reach her; and their song is heard no farther than this. */
  reach: 9,
  hears: 34,
  sign: 2.2,
  sings: 4.4,
  rest: 3.2,
  /** Columns a second their song draws her, as a share of her best speed: with all five, and with one. */
  draws: [0.72, 0.36] as readonly [number, number],
  throws: { v: 7, seconds: 1.1 },
  peal: 8,
  hoard: PAY.wonders.cathedral,
} as const;

export type ChoirPhase = 'asleep' | 'wake' | 'call' | 'rise' | 'sign' | 'sing' | 'rest' | 'peal' | 'won';
export interface GhostBoat {
  n: number;
  x: number;
  z: number;
  /** Its way (sin x, cos z). */
  a: number;
  t: number;
  /** Shot, faded or spent: when it began to go (its own seconds), else 0. */
  gone: number;
  how: 'shot' | 'fades' | null;
}
export interface ChoirNow {
  phase: ChoirPhase;
  pt: number;
  t: number;
  /** How often the bell has rung, of CHOIR_FIGHT.rings; when it last rang, and was last struck. */
  rings: number;
  rang: number;
  struck: number;
  /** It hangs still: the next shot on it rings it. */
  ready: boolean;
  /** Share of each singer gone; when each was last hit. */
  singers: number[];
  hitAt: number[];
  /** Columns a second the song draws her now. */
  draw: number;
  boats: GhostBoat[];
}
export interface ChoirTold {
  what: 'wake' | 'ring' | 'sounds' | 'boats' | 'sunk' | 'rise' | 'sign' | 'sing' | 'hit' | 'hushed' | 'bite' | 'won' | 'sleeps';
  at: number;
  x: number;
  z: number;
  first?: boolean;
  helm?: boolean;
}
interface ChoirBag {
  won: boolean;
  /** Its gold was given. */
  paid: boolean;
  rings: number;
  known: string[];
}
export interface Choir {
  readonly now: Readonly<ChoirNow>;
  readonly won: boolean;
  readonly told: readonly ChoirTold[];
  /** Hits a singer takes. */
  readonly of: number;
  readonly there: boolean;
  foe(i: number): string;
  /** Scenes and tests. */
  lay(o: { rings?: number; singers?: readonly number[] }): void;
}

export const OWNER = 'fight-cathedral';
export const BELL_ID = `${OWNER}-bell`;
const LIGHT = 'wonder-cathedral';
const N = SINGERS.length;

export default defineRules<ChoirBag, Choir>({
  name: 'cathedral-fight',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    // (Before Wonders 01 three verses were sung: each one sung is a ring.)
    const n = o.rings ?? o.verse, rings = typeof n === 'number' && Number.isInteger(n) ? n : 0;
    return {
      won: o.won === true,
      paid: o.paid === true || o.won === true,
      rings: Math.max(0, Math.min(CHOIR_FIGHT.rings - 1, rings)),
      known: Array.isArray(o.known) ? (o.known as unknown[]).filter((k): k is string => typeof k === 'string').slice(0, 8) : [],
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s, F = CHOIR_FIGHT;
    const now: ChoirNow = {
      phase: bag.won ? 'won' : 'asleep', pt: 0, t: 0, rings: bag.won ? F.rings : bag.rings, rang: -99, struck: -99, ready: true,
      singers: SINGERS.map(() => 0), hitAt: SINGERS.map(() => -99), draw: 0, boats: [],
    };
    const told = new Told<ChoirTold>(), way = new Way();
    const push = { x: 0, z: 0 }, carry = { x: 0, z: 0, left: 0 };
    let lost = 0, of = 1, boatAt: number = F.boats.first, boatN = 0, strength = 0;

    const tell = (what: ChoirTold['what'], x: number, z: number, more: Partial<ChoirTold> = {}): void => told.add({ what, at: s.played, x, z, ...more });
    const once = (k: string): boolean => {
      if (bag.known.includes(k)) return false;
      bag.known.push(k);
      return true;
    };
    const there = (): boolean => ctx.lighthouseList().some((l) => l.id === LIGHT);
    const awake = (): boolean => now.phase !== 'asleep' && now.phase !== 'won' && now.phase !== 'peal';
    const go = (p: ChoirPhase): void => {
      now.phase = p;
      now.pt = 0;
    };
    const standing = (): number => now.singers.filter((q) => q < 1).length;
    const risen = (): boolean => now.phase === 'rise' || now.phase === 'sign' || now.phase === 'sing' || now.phase === 'rest';
    const up = (): boolean => risen() && now.phase !== 'rise';

    const bite = (o: Ship): boolean => {
      if (!strike(ctx, o)) return false;
      tell('bite', o.x, o.z, { helm: o.helm });
      return true;
    };
    const reached = (kind: string, x: number, z: number, heading: number, more = 0): boolean => hullFrom(kind, x, z, heading, CHOIR.x, CHOIR.z) < F.reach + more;

    // ── its foes ──
    let list: FoeClaim[] = [];
    const claims = (her: Ship | undefined): void => {
      list = [];
      if (bag.won || !her || !there()) return;
      const dx = her.x - BELL.x, dz = her.z - BELL.z, d = Math.hypot(dx, dz);
      if (d > F.near) return;
      // (Its side toward her: what her gun, or a ship of hers beside her, strikes.)
      const k = d > 1e-6 ? Math.min(F.side, d) / d : 0;
      list.push({ id: BELL_ID, x: BELL.x + dx * k, z: BELL.z + dz * k, r: F.wide, hits: F.rings, taken: now.rings, afloat: true, heading: null, passes: true, muzzle: BELL.y, bulk: BELL.r, waits: true });
      if (up()) for (const q of SINGERS) if (now.singers[q.i]! < 1) list.push({ id: `${OWNER}-singer-${q.i}`, x: q.x, z: q.z, r: 1.15, hits: of, taken: Math.min(of - 1, Math.floor(now.singers[q.i]! * of + 1e-6)), afloat: true, heading: null, passes: true });
      for (const b of now.boats) if (!b.gone && b.t > 0.5) list.push({ id: `${OWNER}-boat-${b.n}`, x: b.x, z: b.z, r: 1.1, hits: 1, taken: 0, afloat: true, heading: null, passes: true });
    };
    const ring = (): void => {
      if (bag.won) return;
      now.struck = now.t;
      if (!now.ready) return void tell('sounds', BELL.x, BELL.z);
      now.ready = false;
      now.rang = now.t;
      now.rings = Math.min(F.rings, now.rings + 1);
      tell('ring', BELL.x, BELL.z);
      if (now.rings >= F.rings) win();
      else {
        bag.rings = now.rings;
        boatAt = F.boats.first;
      }
      ctx.emit('changed', null);
      claims(shipsNow(ctx)[0]);
    };
    const hurt = (id: string): void => {
      if (id === BELL_ID) return ring();
      const [what, n] = id.slice(OWNER.length + 1).split('-') as [string, string], i = Number(n);
      if (what === 'boat') {
        const b = now.boats.find((q) => q.n === i);
        if (!b || b.gone) return;
        b.gone = b.t;
        b.how = 'shot';
        tell('sunk', b.x, b.z);
      } else {
        if (!up() || !(now.singers[i]! < 1)) return;
        now.singers[i] = now.singers[i]! + 1 / of;
        if (now.singers[i]! > 1 - 1e-6) now.singers[i] = 1;
        now.hitAt[i] = now.t;
        const q = SINGERS[i]!;
        tell(now.singers[i]! >= 1 ? 'hushed' : 'hit', q.x, q.z);
        if (standing() === 0) {
          now.draw = 0;
          go('call');
        }
      }
      claims(shipsNow(ctx)[0]);
    };
    // (One great blow is one ring, however strong.)
    ctx.claimFoes(OWNER, () => list, hurt, { blow: (id, hits) => {
      for (let i = 0; i < (id === BELL_ID ? 1 : hits); i++) hurt(id);
    } });
    const targets = () => list.map((f) => ({ id: f.id, x: f.x, y: f.id === BELL_ID ? BELL.top : f.id.includes('boat') ? 2.6 : 5, z: f.z }));
    // (Fighting 32) Nobody at a helm: her crew lie off the bell, and sail out of the choir's reach as it draws breath.
    claimDangers(ctx, OWNER, () => {
      const out: Danger[] = [], p = now.pt;
      if (now.phase !== 'sign' && now.phase !== 'sing') return out;
      const her = shipsNow(ctx)[0], signs = now.phase === 'sign' ? F.sign * slowness(her?.craft.kind ?? 'cog') - p : -p;
      const d = her ? Math.hypot(her.x - CHOIR.x, her.z - CHOIR.z) || 1 : 1, far = (F.reach + 14) / d;
      out.push({ id: `${OWNER}-song`, ends: signs + F.sings, ...(her ? { to: { x: CHOIR.x + (her.x - CHOIR.x) * far, z: CHOIR.z + (her.z - CHOIR.z) * far } } : {}), hits: (t, q, kind) => t > signs && drawnIn(q, kind, now.phase === 'sing' ? 0 : strength * Math.min(F.sings, t - signs)) });
      return out;
    });
    claimFight(ctx, { slot: 'cathedral', won: () => bag.won, awake, stay: () => ({ x: BELL.x, z: BELL.z, r: 16 }), push: () => push, targets,
      // (Wonders 02) Its row and its mark: the bell, asleep or awake. The choir and the boats may be left alone.
      marks: () => (bag.won ? [] : [{ id: BELL_ID, x: BELL.x, y: BELL.top + 1, z: BELL.z, r: BELL.r }]), says: () => lines.line('cathedral.mission'), hint: () => lines.line('cathedral.hint'), count: () => ({ n: now.rings, of: F.rings }), lightsAfter: F.lights });

    /** Drawn `by` columns toward the choir from `q`, she is in their reach. */
    const drawnIn = (q: Readonly<{ x: number; z: number; heading: number }>, kind: string, by: number): boolean => {
      const dx = CHOIR.x - q.x, dz = CHOIR.z - q.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, by / d);
      return reached(kind, q.x + dx * k, q.z + dz * k, q.heading, 0.4);
    };

    // ── the ghost boats ──
    const launch = (her: Ship, crowd: number): void => {
      const at = RISES.map((w) => ({ ...w, d: Math.hypot(w.x - her.x, w.z - her.z) })).filter((w) => w.d > F.boats.from).sort((a, b) => a.d - b.d).slice(0, crowd);
      if (!at.length) return;
      for (const w of at) now.boats.push({ n: boatN++, x: w.x, z: w.z, a: Math.atan2(her.x - w.x, her.z - w.z) + 0.5 * (rand(seed, 'boats', boatN) - 0.5), t: 0, gone: 0, how: null });
      tell('boats', at[0]!.x, at[0]!.z, { first: once('boats') });
    };
    const row = (ships: readonly Ship[], dt: number): void => {
      const B = F.boats, her = ships[0];
      for (const b of now.boats) {
        b.t += dt;
        if (b.gone) continue;
        if (b.t > B.seconds) {
          b.gone = b.t;
          b.how = 'fades';
          continue;
        }
        if (her) {
          const want = Math.atan2(her.x - b.x, her.z - b.z), off = want - b.a - Math.PI * 2 * Math.round((want - b.a) / (Math.PI * 2));
          b.a += Math.max(-B.turn * dt, Math.min(B.turn * dt, off));
        }
        const v = B.pace * ease(b.t / B.comes);
        b.x += Math.sin(b.a) * v * dt;
        b.z += Math.cos(b.a) * v * dt;
        for (const o of ships) {
          if (b.t < 1 || hullFrom(o.craft.kind, o.x, o.z, o.heading, b.x, b.z) > B.r) continue;
          // (It goes to pieces on a ship of her fleet: only hers at the helm is hurt.)
          if (o.helm) bite(o);
          b.gone = b.t;
          b.how = 'fades';
          break;
        }
      }
      if (now.boats.length) now.boats = now.boats.filter((b) => !b.gone || b.t - b.gone < 1.6);
    };

    /** How hard they may draw her: the most she can still sail out of, as she is now. */
    const pull = (her: Ship, signs: number): number | null => {
      const kind = her.craft.kind as CraftKind, [all, one] = F.draws;
      const full = CRAFT[kind].top * (one + ((all - one) * (standing() - 1)) / (N - 1));
      for (const k of [1, 0.8, 0.6, 0.4]) {
        const v = full * k, from = way.sailing(her);
        if (waysOut(from, kind, signs + F.sings, (t, q) => t > signs && drawnIn(q, kind, v * Math.min(F.sings, t - signs))) > 0) return v;
      }
      return null;
    };

    const win = (): void => {
      bag.won = true;
      go('peal');
      tell('won', MIDDLE.x, MIDDLE.z);
      now.boats = [];
      now.draw = 0;
      if (!bag.paid) {
        bag.paid = true;
        // Its gold comes up in a bow before her, on the open water off the pillars.
        const o = shipsNow(ctx)[0], h = F.hoard, dx = (o?.x ?? BELL.x + 20) - BELL.x, dz = (o?.z ?? BELL.z) - BELL.z, a = Math.atan2(dz, dx), d = Math.max(17, Math.min(24, Math.hypot(dx, dz) - 3));
        for (let i = 0; i < h.pieces; i++) leaveWreck(ctx, BELL.x + Math.cos(a + (i - (h.pieces - 1) / 2) * 0.17) * d, BELL.z + Math.sin(a + (i - (h.pieces - 1) / 2) * 0.17) * d, { gold: h.gold, blocks: h.blocks });
      }
    };
    const sleep = (): void => {
      tell('sleeps', MIDDLE.x, MIDDLE.z);
      now.boats = [];
      now.draw = 0;
      now.singers.fill(0);
      go('asleep');
    };
    /** An old save that lit it has it at peace. (One that had won it and not lit it: ../../wonder-task lights it as she comes.) */
    const lit = (): boolean => {
      if (bag.won || !ctx.lighthouseLit(LIGHT)) return false;
      bag.won = bag.paid = true;
      now.rings = F.rings;
      now.draw = 0;
      now.boats = [];
      go('won');
      return true;
    };

    const step = (dt: number): boolean => {
      told.forget(s.played);
      push.x = push.z = 0;
      now.pt += dt;
      now.t += dt;
      if (now.phase === 'won') return false;
      const ships = shipsNow(ctx), her = ships[0], p = now.pt;
      now.ready = now.t - now.rang >= F.settles;
      if (now.phase === 'peal') {
        way.step(her, dt, push);
        claims(her);
        if (p >= F.peal) go('won');
        return false;
      }
      if (lit()) {
        claims(her);
        return true;
      }
      const d = her ? Math.hypot(her.x - MIDDLE.x, her.z - MIDDLE.z) : Infinity;
      if (now.phase === 'asleep') {
        if (her && d <= F.wake && matches(ctx, her.craft)) {
          now.hitAt.fill(-99);
          lost = 0;
          of = Math.max(1, Math.ceil(healthFor(ctx, ships, F.health) / N));
          tell('wake', MIDDLE.x, MIDDLE.z);
          go('wake');
        }
        claims(her);
        return false;
      }
      lost = !her || d > F.far ? lost + dt : 0;
      if (lost > F.lost) {
        sleep();
        claims(her);
        return false;
      }
      // What carries her: thrown back, or drawn.
      if (carry.left > 0) {
        const k = ease(carry.left / F.throws.seconds);
        push.x += carry.x * k;
        push.z += carry.z * k;
        carry.left = Math.max(0, carry.left - dt);
      } else if (her && risen()) {
        const dx = her.x - CHOIR.x, dz = her.z - CHOIR.z, far = Math.hypot(dx, dz) || 1;
        // (Till they sing, the swell of their rising bears her out of their reach.)
        const bears = now.phase === 'rise' || now.phase === 'rest' ? 4 * ease((F.reach + 3 - hullFrom(her.craft.kind, her.x, her.z, her.heading, CHOIR.x, CHOIR.z)) / 2.5) : 0;
        const by = bears - now.draw * ease((F.hears - far) / 4);
        push.x += (dx / far) * by;
        push.z += (dz / far) * by;
      }
      way.step(her, dt, push);
      row(ships, dt);
      // (One at a ship alone, two at a fleet; none once the choir is their guard. Played: a lone cog that lies still and shoots
      // was sunk one ring short of it by both together.)
      if (now.rings === 1 && her && (boatAt -= dt) <= 0 && !now.boats.length) {
        launch(her, ships.length > 1 ? 2 : 1);
        boatAt = F.boats.every;
      }
      switch (now.phase) {
        case 'wake':
          if (p >= F.wakes) go('call');
          break;
        case 'call':
          if (now.rings >= 2 && standing() > 0 && now.t - now.rang > 1.2) {
            go('rise');
            tell('rise', CHOIR.x, CHOIR.z, { first: once('choir') });
          }
          break;
        case 'rise':
          if (p < F.rises) break;
          // (Risen, they draw breath at once.)
          go('rest');
          now.pt = F.rest;
          break;
        case 'rest':
          if (p >= F.rest && her) {
            const v = pull(her, F.sign * slowness(her.craft.kind));
            // (Not while she could not get clear; never held for long.)
            if (v === null && p < F.rest + 4) break;
            strength = v ?? 0.3;
            go('sign');
            tell('sign', CHOIR.x, CHOIR.z, { first: once('song') });
          }
          break;
        case 'sign':
          if (p >= F.sign * slowness(her?.craft.kind ?? 'cog')) {
            go('sing');
            tell('sing', CHOIR.x, CHOIR.z);
          }
          break;
        case 'sing':
          // (Each one hushed, it draws less.)
          now.draw = strength * ease(p / 0.6) * ease((F.sings - p) / 0.5);
          if (her && carry.left <= 0 && reached(her.craft.kind, her.x, her.z, her.heading)) {
            bite(her);
            const dx = her.x - CHOIR.x, dz = her.z - CHOIR.z, far = Math.hypot(dx, dz) || 1;
            Object.assign(carry, { x: (F.throws.v * dx) / far, z: (F.throws.v * dz) / far, left: F.throws.seconds });
            now.draw = 0;
            go('rest');
          } else if (p >= F.sings) {
            now.draw = 0;
            go('rest');
          }
          break;
        default:
          break;
      }
      claims(her);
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
        foe: (i) => `${OWNER}-singer-${i}`,
        lay(o) {
          if (o.rings !== undefined) now.rings = bag.rings = o.rings;
          o.singers?.forEach((q, i) => (now.singers[i] = clamp01(q)));
        },
      },
    };
  },
});
