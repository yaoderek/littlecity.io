// The Drowned Cathedral's own fight (Fighting 25). Pure. Owner: Fighting. Drawn by ./cathedral-fight.show.ts; shared parts: ../fights.ts.
//
// She sails into its nave, over the pillars that fell, and three verses are sung there. Each verse:
//
//   the light   from the spire's top a beam comes down on one bell after another, and each tolls: that is the order
//   the bells   she rings them in that order: she sails up close to each. A wrong one clanks, and the light shows the rest
//               again; left waiting, it rests on the next. Ghost boats row in at the windows and at her: a ball sinks one,
//               and in a while it fades.
//   the choir   its bells rung, the drowned choir rises before the west front, and their song draws her toward them. Where
//               they reach is washed on the water first. She sails against it and fires back at them; each one hushed, it
//               draws less. All hushed, the verse is over.
//
// Three verses sung, it is at peace. A pull she could not sail out of is made weaker till she can. Out of the nave for a few
// seconds, the verse waits for her at its beginning; its bells rung stay rung, its singers hushed stay hushed; out of it a minute,
// that verse begins anew (../fights.ts `Rest`). A verse finished stays finished.

import { PAY } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import type { FoeClaim } from '@/empire/lights/fighting/foes';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { drawnHullOf, directionOf } from '@/empire/voyage/sailing';
import { DODGE, hullFrom, waysOut } from '../../serpent/dodge';
import { leaveWreck } from '../../wreckage/wreckage.rules';
import { claimDangers, type Danger } from '../../mate/danger';
import { claimFight, clamp01, ease, healthFor, matches, Rest, shipsNow, slowness, strike, Told, Way, type Ship } from '../fights';
import { BELLS, inNave, MIDDLE, NAVE, SINGERS, WINDOWS, X0 } from './place';

export const CHOIR_FIGHT = {
  wake: 42,
  far: 58,
  lost: 2.5,
  /** Bells in each verse. */
  verses: [3, 4, 5] as readonly number[],
  /** Hits the three choirs take together. */
  health: { one: 15, more: 7.5, most: 200 },
  wakes: 3,
  /** Seconds out of the nave before the verse waits. */
  out: 3.5,
  // ── the light and the bells ──
  /** Before the first bell is shown; each bell's time; after the last. */
  show: { first: 0.9, each: 1.25, last: 0.5 },
  /** How near a bell's place she rings it, and how far off she must be before it may ring again. */
  rings: 2,
  again: 2.7,
  /** Seconds in a wrong one's place before it clanks: sailing across its edge is no answer. */
  dwell: 1,
  /** Seconds without a right bell before the light rests on the next. */
  hint: 8,
  // ── the ghost boats ──
  boats: { first: 4, every: 13, from: 6.5, pace: 1.05, seconds: 10, r: 0.95, comes: 1.4, turn: 0.9 },
  // ── the choir ──
  rises: 2.8,
  /** West of this they reach her. */
  reach: X0 + 21.6,
  sign: 2.2,
  /** Seconds they sing, by verse; how long between. */
  sings: [4, 4.8, 5.6] as readonly number[],
  rest: 3.2,
  /** Columns a second their song draws her, as a share of her best speed: with all five, and with one. */
  draws: [0.72, 0.36] as readonly [number, number],
  throws: { v: 7, seconds: 1.1 },
  sinks: 1.8,
  peal: 8,
  hoard: PAY.wonders.cathedral,
} as const;

export type ChoirPhase = 'asleep' | 'wake' | 'call' | 'show' | 'ring' | 'rise' | 'sign' | 'sing' | 'rest' | 'sink' | 'peal' | 'won';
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
  verse: number;
  /** This verse's bells in their order, and how many are rung. */
  order: number[];
  rung: number;
  /** The first bell the light shows this time (a wrong one: only the rest). */
  shows: number;
  /** The bell the light rests on now, or null. */
  lit: number | null;
  /** When each bell last tolled, and last clanked. */
  tolled: number[];
  clanked: number[];
  /** Share of each singer gone; when each was last hit. */
  singers: number[];
  hitAt: number[];
  /** Columns a second the song draws her now (west). */
  draw: number;
  boats: GhostBoat[];
}
export interface ChoirTold {
  what: 'wake' | 'call' | 'show' | 'shown' | 'bell' | 'wrong' | 'boats' | 'sunk' | 'rise' | 'sign' | 'sing' | 'hit' | 'hushed' | 'verse' | 'bite' | 'won' | 'sleeps';
  at: number;
  x: number;
  z: number;
  bell?: number;
  first?: boolean;
  helm?: boolean;
}
interface ChoirBag {
  won: boolean;
  verse: number;
  /** This verse's bells are rung: its choir is next. */
  rung: boolean;
  singers: number[];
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
  lay(o: { verse?: number; rung?: boolean; singers?: readonly number[] }): void;
}

export const OWNER = 'fight-cathedral';
const LIGHT = 'wonder-cathedral';
const N = SINGERS.length;
const share = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : 0);

export default defineRules<ChoirBag, Choir>({
  name: 'cathedral-fight',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const s = Array.isArray(o.singers) ? (o.singers as unknown[]) : [], v = typeof o.verse === 'number' && Number.isInteger(o.verse) ? o.verse : 0;
    return {
      won: o.won === true,
      verse: Math.max(0, Math.min(CHOIR_FIGHT.verses.length - 1, v)),
      rung: o.rung === true,
      singers: SINGERS.map((_, i) => share(s[i])),
      known: Array.isArray(o.known) ? (o.known as unknown[]).filter((k): k is string => typeof k === 'string').slice(0, 8) : [],
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s, F = CHOIR_FIGHT;
    const now: ChoirNow = {
      phase: bag.won ? 'won' : 'asleep', pt: 0, t: 0, verse: bag.verse, order: [], rung: 0, shows: 0, lit: null,
      tolled: BELLS.map(() => -99), clanked: BELLS.map(() => -99), singers: bag.singers, hitAt: SINGERS.map(() => -99), draw: 0, boats: [],
    };
    const told = new Told<ChoirTold>(), way = new Way(), rest = new Rest();
    const push = { x: 0, z: 0 }, carry = { x: 0, z: 0, left: 0 };
    let lost = 0, of = 2, away = 0, waited = 0, shown = -1, boatAt = 0, boatN = 0, strength = 0, tries = 0;
    /** The bell whose place she is in now, or −1. */
    let by = -1, stay = 0;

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
    const standing = (): number => bag.singers.filter((q) => q < 1).length;
    const up = (): boolean => now.phase === 'sign' || now.phase === 'sing' || now.phase === 'rest';

    /** A verse's bells, its order: no two verses alike, never the nearest first in the first. */
    const compose = (v: number): number[] => {
      const left = BELLS.map((b) => b.i), out: number[] = [];
      while (out.length < F.verses[v]!) {
        const pick = Math.min(left.length - 1, Math.floor(rand(seed, 'choir', v, out.length, tries) * left.length));
        out.push(...left.splice(pick, 1));
      }
      // (Never only one after another along the nave: that is no order to look for.)
      const plain = out.every((b, i) => i === 0 || b === out[i - 1]! + 1) || out.every((b, i) => i === 0 || b === out[i - 1]! - 1);
      return plain ? [out[1]!, out[0]!, ...out.slice(2)] : out;
    };
    const showFrom = (k: number): void => {
      now.shows = k;
      now.lit = null;
      shown = -1;
      waited = 0;
      go('show');
      tell('show', MIDDLE.x, MIDDLE.z, { first: once('show') });
    };
    /** The verse begins, or goes on where she left it. */
    const verse = (): void => {
      now.verse = bag.verse;
      if (!now.order.length || now.order.length !== F.verses[bag.verse]) {
        now.order = compose(bag.verse);
        now.rung = 0;
      }
      if (bag.rung) return raise();
      boatAt = F.boats.first;
      showFrom(now.rung);
    };
    const raise = (): void => {
      now.rung = now.order.length;
      now.lit = null;
      go('rise');
      tell('rise', SINGERS[2]!.x, SINGERS[2]!.z, { first: once('choir') });
    };

    const bite = (o: Ship): boolean => {
      if (!strike(ctx, o)) return false;
      tell('bite', o.x, o.z, { helm: o.helm });
      return true;
    };
    /** The west end of her hull, as their reach meets it. */
    const west = (kind: string, x: number, heading: number): number => x - Math.abs(directionOf(heading)[0]) * (drawnHullOf(kind as CraftKind)[0] / 2) * DODGE.hull;

    // ── its foes ──
    let list: FoeClaim[] = [];
    const claims = (): void => {
      list = [];
      if (!awake()) return;
      if (up()) for (const q of SINGERS) if (bag.singers[q.i]! < 1) list.push({ id: `${OWNER}-singer-${q.i}`, x: q.x, z: q.z, r: 1.15, hits: of, taken: Math.min(of - 1, Math.floor(bag.singers[q.i]! * of + 1e-6)), afloat: true, heading: null, passes: true });
      for (const b of now.boats) if (!b.gone && b.t > 0.5) list.push({ id: `${OWNER}-boat-${b.n}`, x: b.x, z: b.z, r: 1.1, hits: 1, taken: 0, afloat: true, heading: null, passes: true });
    };
    const hurt = (id: string): void => {
      const [what, n] = id.slice(OWNER.length + 1).split('-') as [string, string], i = Number(n);
      if (what === 'boat') {
        const b = now.boats.find((q) => q.n === i);
        if (!b || b.gone) return;
        b.gone = b.t;
        b.how = 'shot';
        tell('sunk', b.x, b.z);
        claims();
        return;
      }
      if (!up() || !(bag.singers[i]! < 1)) return;
      bag.singers[i] = bag.singers[i]! + 1 / of;
      if (bag.singers[i]! > 1 - 1e-6) bag.singers[i] = 1;
      now.hitAt[i] = now.t;
      const q = SINGERS[i]!;
      tell('hit', q.x, q.z);
      if (bag.singers[i]! >= 1) tell('hushed', q.x, q.z);
      ctx.emit('changed', null);
      claims();
      if (standing() === 0) {
        now.draw = 0;
        go('sink');
      }
    };
    ctx.claimFoes(OWNER, () => list, hurt);
    const targets = () => list.map((f) => ({ id: f.id, x: f.x, y: f.id.includes('boat') ? 2.6 : 5, z: f.z }));
    // (Fighting 32) Nobody at a helm: her crew keep to the nave, and ring only the bell the light rests on (they do not
    // know the order as she saw it); as the choir draws breath they sail out of its reach.
    const keeps = (): Readonly<{ x: number; z: number; r: number }> => {
      const at = now.phase === 'ring' && now.lit !== null ? BELLS[now.lit]! : null;
      return at ? { x: at.x, z: at.z, r: 0 } : { x: up() ? NAVE.x1 - 5 : NAVE.x0 + 13, z: NAVE.z, r: 1 };
    };
    claimDangers(ctx, OWNER, () => {
      const out: Danger[] = [], p = now.pt;
      if (now.phase !== 'sign' && now.phase !== 'sing') return out;
      const her = shipsNow(ctx)[0], signs = now.phase === 'sign' ? F.sign * slowness(her?.craft.kind ?? 'cog') - p : -p, sings = F.sings[now.verse]!;
      const to = { x: NAVE.x1 + 3, z: NAVE.z + ((her?.z ?? 0) < NAVE.z ? -3 : 3) };
      out.push({ id: `${OWNER}-song`, ends: signs + sings, to, hits: (t, q, kind) => t > signs && inNave(q.x, q.z) && west(kind, now.phase === 'sing' ? q.x : q.x - strength * Math.min(sings, t - signs), q.heading) < F.reach + 0.4 });
      return out;
    });
    claimFight(ctx, { slot: 'cathedral', won: () => bag.won, awake, stay: keeps, push: () => push, targets });

    // ── the ghost boats ──
    const launch = (her: Ship): void => {
      const far = WINDOWS.map((w) => ({ ...w, d: Math.hypot(w.x - her.x, w.z - her.z), k: rand(seed, 'boats', boatN, w.x) }))
        .filter((w) => w.d > F.boats.from).sort((a, b) => a.k - b.k).slice(0, now.verse + 1);
      if (!far.length) return;
      for (const w of far) now.boats.push({ n: boatN++, x: w.x, z: w.z + w.side * 2.4, a: w.side < 0 ? 0 : Math.PI, t: 0, gone: 0, how: null });
      tell('boats', far[0]!.x, far[0]!.z, { first: once('boats') });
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
        // In at its window first; then at her, turning no faster than it can.
        const inside = b.z > NAVE.z0 + 0.8 && b.z < NAVE.z1 - 0.8;
        if (her && inside) {
          const want = Math.atan2(her.x - b.x, her.z - b.z), off = want - b.a - Math.PI * 2 * Math.round((want - b.a) / (Math.PI * 2));
          b.a += Math.max(-B.turn * dt, Math.min(B.turn * dt, off));
        }
        const v = B.pace * ease(b.t / B.comes);
        b.x = Math.max(NAVE.x0 + 0.6, Math.min(NAVE.x1 + 3, b.x + Math.sin(b.a) * v * dt));
        b.z += Math.cos(b.a) * v * dt;
        if (inside) b.z = Math.max(NAVE.z0 + 0.8, Math.min(NAVE.z1 - 0.8, b.z));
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
    const pull = (her: Ship, signs: number, sings: number): number | null => {
      const kind = her.craft.kind as CraftKind, [all, one] = F.draws;
      const full = CRAFT[kind].top * (one + ((all - one) * (standing() - 1)) / (N - 1));
      for (const k of [1, 0.8, 0.6, 0.4]) {
        const v = full * k, from = way.sailing(her);
        const hits = (t: number, q: Readonly<{ x: number; heading: number }>): boolean => t > signs && west(kind, q.x - v * Math.min(sings, t - signs), q.heading) < F.reach + 0.4;
        if (waysOut(from, kind, signs + sings, hits) > 0) return v;
      }
      return null;
    };

    const win = (): void => {
      bag.won = true;
      go('peal');
      tell('won', MIDDLE.x, MIDDLE.z);
      now.lit = null;
      now.boats = [];
      const o = shipsNow(ctx)[0], h = F.hoard;
      for (let i = 0; i < h.pieces; i++) {
        const x = Math.max(NAVE.x0 + 2, Math.min(NAVE.x1 - 2, (o?.x ?? MIDDLE.x) + (i - 2.5) * 2.2)), z = NAVE.z + (i % 2 ? 2.6 : -2.6);
        leaveWreck(ctx, x, z, { gold: h.gold, blocks: h.blocks });
      }
      list = [];
      ctx.emit('changed', null);
    };
    const sleep = (): void => {
      tell('sleeps', MIDDLE.x, MIDDLE.z);
      now.boats = [];
      now.lit = null;
      now.draw = 0;
      now.order = [];
      now.rung = 0;
      go('asleep');
      claims();
    };

    const ring = (her: Ship, dt: number): boolean => {
      const near = BELLS.findIndex((b) => Math.hypot(her.x - b.x, her.z - b.z) < (by === b.i ? F.again : F.rings));
      if (near !== by) stay = 0;
      by = near;
      if (near < 0 || now.phase !== 'ring') return false;
      const want = now.order[now.rung]!;
      if (near === want) {
        now.tolled[near] = now.t;
        now.rung++;
        now.lit = null;
        waited = 0;
        tell('bell', BELLS[near]!.hx, BELLS[near]!.hz, { bell: near });
        if (now.rung >= now.order.length) {
          bag.rung = true;
          raise();
        }
        return true;
      }
      // (One rung already only hums: no harm in sailing by it.)
      const was = stay;
      stay += dt;
      if (was >= F.dwell || stay < F.dwell || now.order.slice(0, now.rung).includes(near)) return false;
      now.clanked[near] = now.t;
      tell('wrong', BELLS[near]!.hx, BELLS[near]!.hz, { bell: near });
      showFrom(now.rung);
      return false;
    };

    const step = (dt: number): boolean => {
      told.forget(s.played);
      push.x = push.z = 0;
      if (now.phase === 'won') {
        now.pt += dt;
        return false;
      }
      const ships = shipsNow(ctx), her = ships[0];
      now.pt += dt;
      now.t += dt;
      const p = now.pt;
      if (now.phase === 'peal') {
        way.step(her, dt, push);
        if (p >= F.peal) go('won');
        return false;
      }
      const d = her ? Math.hypot(her.x - MIDDLE.x, her.z - MIDDLE.z) : Infinity;
      const mends = rest.step(now.phase === 'asleep' || (now.phase === 'call' && away > F.out), dt) && (bag.rung || now.rung > 0 || bag.singers.some((q) => q > 0));
      if (mends) {
        bag.rung = false;
        bag.singers.fill(0);
        now.order = [];
        now.rung = 0;
      }
      if (now.phase === 'asleep') {
        if (ctx.lighthouseLit(LIGHT) || (s.content.conquest as { won?: string[] } | undefined)?.won?.includes('cathedral')) {
          bag.won = true;
          go('won');
          return true;
        }
        if (!her || d > F.wake || !there() || !matches(ctx, her.craft)) return mends;
        now.t = 0;
        now.tolled.fill(-99);
        now.clanked.fill(-99);
        now.hitAt.fill(-99);
        lost = away = 0;
        by = -1;
        tries++;
        of = Math.max(2, Math.ceil(healthFor(ctx, ships, F.health) / (F.verses.length * N)));
        now.verse = bag.verse;
        tell('wake', MIDDLE.x, MIDDLE.z);
        go('wake');
        return false;
      }
      lost = !her || d > F.far ? lost + dt : 0;
      if (lost > F.lost) {
        sleep();
        return false;
      }
      // What carries her: thrown back, or borne out of their reach as they rise, or drawn.
      if (carry.left > 0) {
        const k = ease(carry.left / F.throws.seconds);
        push.x += carry.x * k;
        carry.left = Math.max(0, carry.left - dt);
      }
      if (her && inNave(her.x, her.z)) {
        // (Till they sing, the swell of their rising bears her out of their reach.)
        const bears = now.phase === 'rise' || now.phase === 'rest' ? ease((F.reach + 3.6 - west(her.craft.kind, her.x, her.heading)) / 2.5) : 0;
        if (carry.left <= 0) push.x += 4.5 * bears;
        // (And off the walls, or she would hang on them.)
        const off = her.z - NAVE.z;
        if (bears > 0 || carry.left > 0) push.z -= Math.sign(off) * 2.4 * ease((Math.abs(off) - 1.5) / 2);
      }
      if (her && now.draw > 0 && carry.left <= 0 && her.x < NAVE.x1 + 1) push.x -= now.draw;
      way.step(her, dt, push);
      row(ships, dt);

      const within = !!her && inNave(her.x, her.z);
      // (Past the spire and back is no leaving.)
      away = her && (within || inNave(her.x - 8, her.z)) ? 0 : away + dt;
      if (now.phase !== 'wake' && now.phase !== 'call' && now.phase !== 'sink' && away > F.out) {
        now.draw = 0;
        now.lit = null;
        for (const b of now.boats) if (!b.gone) [b.gone, b.how] = [b.t, 'fades'];
        go('call');
        claims();
      }
      let changed = mends;
      if (her && ring(her, dt)) changed = true;
      switch (now.phase) {
        case 'wake':
          if (p >= F.wakes) {
            go('call');
            tell('call', MIDDLE.x, MIDDLE.z);
          }
          break;
        case 'call':
          if (within) verse();
          break;
        case 'show': {
          const S = F.show, k = Math.floor((p - S.first) / S.each), left = now.order.length - now.shows;
          now.lit = p >= S.first && k < left ? now.order[now.shows + k]! : null;
          if (now.lit !== null && k !== shown) {
            shown = k;
            now.tolled[now.lit] = now.t;
            tell('shown', BELLS[now.lit]!.hx, BELLS[now.lit]!.hz, { bell: now.lit });
          }
          if (p >= S.first + left * S.each + S.last) {
            now.lit = null;
            go('ring');
          }
          break;
        }
        case 'ring': {
          waited += dt;
          now.lit = waited > F.hint ? now.order[now.rung]! : null;
          if (her && p >= 0 && (boatAt -= dt) <= 0 && !now.boats.length) {
            launch(her);
            boatAt = F.boats.every;
          }
          break;
        }
        case 'rise':
          if (p < F.rises) break;
          // (Risen, they draw breath at once.)
          go('rest');
          now.pt = F.rest;
          break;
        case 'rest':
          if (p >= F.rest && her) {
            const signs = F.sign * slowness(her.craft.kind), sings = F.sings[now.verse]!;
            const v = pull(her, signs, sings);
            // (Not while she could not get clear; never held for long.)
            if (v === null && p < F.rest + 4) break;
            strength = v ?? 0.3;
            go('sign');
            tell('sign', SINGERS[2]!.x, SINGERS[2]!.z, { first: once('song') });
          }
          break;
        case 'sign':
          if (p >= F.sign * slowness(her?.craft.kind ?? 'cog')) {
            go('sing');
            tell('sing', SINGERS[2]!.x, SINGERS[2]!.z);
          }
          break;
        case 'sing': {
          const all = F.sings[now.verse]!;
          // (Each one hushed, it draws less.)
          now.draw = strength * ease(p / 0.6) * ease((all - p) / 0.5);
          if (her && carry.left <= 0 && west(her.craft.kind, her.x, her.heading) < F.reach && inNave(her.x, her.z)) {
            bite(her);
            carry.x = F.throws.v;
            carry.left = F.throws.seconds;
            now.draw = 0;
            go('rest');
          } else if (p >= all) {
            now.draw = 0;
            go('rest');
          }
          break;
        }
        case 'sink':
          if (p >= F.sinks) {
            bag.rung = false;
            bag.singers.fill(0);
            now.order = [];
            changed = true;
            if (bag.verse >= F.verses.length - 1) {
              win();
              return true;
            }
            bag.verse++;
            now.verse = bag.verse;
            tell('verse', MIDDLE.x, MIDDLE.z);
            verse();
          }
          break;
        default:
          break;
      }
      claims();
      return changed;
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
          if (o.verse !== undefined) now.verse = bag.verse = o.verse;
          if (o.rung !== undefined) bag.rung = o.rung;
          o.singers?.forEach((q, i) => (bag.singers[i] = clamp01(q)));
        },
      },
    };
  },
});
