// Gold on the water (Sea 49; Derek, 2026-12-26: gold is annoying to get, and there should be small things to find in the
// sea). Owner: Sea. Pure.
//
// Barrels, crates, a rowboat adrift, a trail of coins that leads round a shore to a crate: she sails through one and has it,
// coins and a sound, no key and no words. One rule for all of them, and one row of pay (src/empire/lights/sea/pay.ts AFLOAT),
// by the water it lies in.
//
// The sea is cut into squares AFLOAT_AT.cell columns a side; by the seed alone each has one lying in it or none, more by
// coasts and in coves than in the open. What was taken comes back after AFLOAT_AT.again seconds of play, and only once she
// is AFLOAT_AT.hidden columns away: never in sight.
//
// Its bag (`state.content.afloat`): the squares taken from, each with which of its pieces (a bit each) and when.

import { GEAR_FX, hasRare } from '@/empire/lights/sea/gear';
import { AFLOAT, at, stageOf } from '@/empire/lights/sea/pay';
import { mayGo } from '@/empire/lights/shared/births';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import { rand } from '@/core/rand';
import { coin, wet } from '../met/kit/beast';
import { onSlot, SLOTS } from '@/world/big/chart';
import { joinDeck } from '../met/deck/deck.rules';

export const AFLOAT_AT = {
  /** Columns a side of a square, and the share of squares with something: by a coast, in the open. */
  cell: 30,
  coast: 0.95,
  open: 0.62,
  /** Land within this many columns: a coast. */
  shore: 11,
  tries: 10,
  /** Columns from her at which she has it (a coin of a trail: a little less). */
  reach: 3.2,
  coin: 2.4,
  /** A trail: its coins, columns between two, how far off the shore it keeps. */
  coins: 6,
  step: 3.2,
  off: 4,
  /** Seconds of play till it is there again, and how far she is by then (columns). */
  again: 480,
  hidden: 90,
  /** None so near her home berth. */
  home: 14,
  /** Columns round her that are looked at; (Sea 52) from this share of that on in, a thing is all of its size: further off it is still coming up out of the haze, never there at once. */
  near: 84,
  full: 0.6,
} as const;

/** (Sea 52) 0 to 1: how much of it is seen, `d` columns from her, with what is drawn reaching `far` columns. */
export function outOfHaze(d: number, far: number): number {
  const u = Math.min(1, Math.max(0, (far - d) / (far * (1 - AFLOAT_AT.full))));
  return u * u * (3 - 2 * u);
}

export type AfloatKind = 'barrels' | 'crates' | 'rowboat' | 'coin';
/** Of the pay of its water, what each brings (what lies there on the whole: about one). */
const SHARE: Readonly<Record<AfloatKind, number>> = { barrels: 0.8, crates: 1, rowboat: 1.6, coin: 0.2 };

export interface Piece {
  what: AfloatKind;
  x: number;
  z: number;
}
/** What lies in a square: one thing, or a trail of coins and the crate it leads to. */
export interface Lot {
  id: string;
  pieces: readonly Piece[];
}

const TAU = Math.PI * 2;
type Wet = (x: number, z: number, r?: number) => boolean;

/** Columns to the nearest land, looked for on rings (Infinity: none within AFLOAT_AT.shore). */
function toLand(wetAt: Wet, x: number, z: number): number {
  for (let r = 2; r <= AFLOAT_AT.shore; r += 1.5) for (let k = 0; k < 12; k++) if (!wetAt(x + Math.sin((k / 12) * TAU) * r, z + Math.cos((k / 12) * TAU) * r, 0)) return r;
  return Infinity;
}

/** A way along the shore from (x, z), about AFLOAT_AT.off columns from it: where each coin lies, and the crate last. */
function trail(wetAt: Wet, x: number, z: number, first: number): Piece[] {
  const out: Piece[] = [{ what: 'coin', x, z }];
  let h = first;
  for (let n = 1; n <= AFLOAT_AT.coins; n++) {
    const from = out[n - 1]!;
    let best: { x: number; z: number; h: number; score: number } | null = null;
    // (Ahead or a little to a side: it bends with the shore, never back on itself.)
    for (let turn = -60; turn <= 60; turn += 15) {
      const [dx, dz] = directionOf(h + turn), px = from.x + dx * AFLOAT_AT.step, pz = from.z + dz * AFLOAT_AT.step;
      if (!wetAt(px, pz, 2)) continue;
      const d = Math.min(toLand(wetAt, px, pz), AFLOAT_AT.shore + 2), score = Math.abs(d - AFLOAT_AT.off) + Math.abs(turn) / 60;
      if (!best || score < best.score) best = { x: px, z: pz, h: h + turn, score };
    }
    if (!best) break;
    h = best.h;
    out.push({ what: 'coin', x: best.x, z: best.z });
  }
  const last = out[out.length - 1]!;
  last.what = 'crates';
  return out;
}

/** (World 24) No loose finds in the water of the last ring, nor before its gates: nothing cheerful lies there. */
const GRIM = SLOTS.filter((s) => s.round);
const grim = (x: number, z: number): boolean => GRIM.some((s) => onSlot(s, x, z, 18));

/** What lies in the square (i, j), by the seed and the shores alone. */
export function lotAt(seed: number, i: number, j: number, wetAt: Wet): Lot | null {
  const r = (what: string, n = 0): number => rand(seed, 'afloat', i, j, what, n), luck = r('any'), C = AFLOAT_AT.cell;
  if (luck >= AFLOAT_AT.coast) return null;
  // (The spot nearest a shore of a few tried: a cove before the open water off it.)
  let best: { x: number; z: number; d: number } | null = null;
  for (let n = 0; n < AFLOAT_AT.tries; n++) {
    const x = (i + 0.08 + 0.84 * r('x', n)) * C, z = (j + 0.08 + 0.84 * r('z', n)) * C;
    if (!wetAt(x, z, 3)) continue;
    const d = toLand(wetAt, x, z);
    if (!best || d < best.d) best = { x, z, d };
  }
  if (!best) return null;
  const id = `${i},${j}`, k = r('what'), { x, z } = best, coast = best.d <= AFLOAT_AT.shore;
  if (!coast && luck >= AFLOAT_AT.open) return null;
  if (coast && k > 0.72) {
    const way = trail(wetAt, x, z, r('way') * 360);
    if (way.length >= 4) return { id, pieces: way };
  }
  return { id, pieces: [{ what: k < 0.38 ? 'barrels' : k < 0.62 || k > 0.72 ? 'crates' : 'rowboat', x, z }] };
}

/** (Fighting 50) What another's rules lay on the water (the Angler's bait): the very same things, drawn, paid and taken as any; whoever laid it keeps count of what was taken. */
interface Laid {
  list: () => readonly { n: number; piece: Piece }[];
  took: (n: number) => void;
}
const laid = new WeakMap<Ctx, Map<string, Laid>>();
export function layAfloat(ctx: Ctx, name: string, list: Laid['list'], took: Laid['took']): void {
  let m = laid.get(ctx);
  if (!m) laid.set(ctx, (m = new Map()));
  m.set(name, { list, took });
}

interface AfloatBag {
  /** Square → which of its pieces are taken (bits), and when the last was (seconds of play). */
  took: Record<string, [number, number]>;
}
/** One just taken, for the drawing. */
export interface AfloatTaken {
  piece: Piece;
  gold: number;
}

export interface Afloat {
  /** What lies near her now, the pieces not taken, the nearest first. */
  readonly near: readonly { id: string; n: number; piece: Piece }[];
  readonly taken: readonly AfloatTaken[];
  /** What lies in a square of the chart, taken or not (a prepared scene looks for some). */
  lot(i: number, j: number): Lot | null;
}

const whole = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);

export default defineRules<AfloatBag, Afloat>({
  name: 'afloat',
  read(saved) {
    const t = ((saved && typeof saved === 'object' ? saved : {}) as { took?: unknown }).took, took: AfloatBag['took'] = {};
    if (t && typeof t === 'object') for (const [k, v] of Object.entries(t)) if (/^\d+,\d+$/.test(k) && Array.isArray(v)) took[k] = [whole(v[0]), whole(v[1])];
    return { took };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s, lots = new Map<string, Lot | null>(), C = AFLOAT_AT.cell;
    let near: { id: string; n: number; piece: Piece }[] = [], taken: AfloatTaken[] = [], look = 0;
    const wetAt: Wet = (x, z, r = 0) => (r > 0 ? wet(ctx, x, z, r) : !ctx.isWater || ctx.isWater(Math.floor(x), Math.floor(z)));

    let from: { x: number; z: number } | null = null;
    /** Looks round her: three new squares at most a time, so that a square's working out is never felt; all of them as the game opens, or she is suddenly elsewhere. */
    const round = (x: number, z: number, home: { x: number; z: number }): void => {
      near = [];
      let made = from && Math.hypot(from.x - x, from.z - z) < 20 ? 0 : -Infinity;
      from = { x, z };
      for (let j = Math.max(0, Math.floor((z - AFLOAT_AT.near) / C)); j * C < z + AFLOAT_AT.near; j++)
        for (let i = Math.max(0, Math.floor((x - AFLOAT_AT.near) / C)); i * C < x + AFLOAT_AT.near; i++) {
          const id = `${i},${j}`;
          let lot = lots.get(id);
          if (lot === undefined) {
            if (made++ >= 3) continue;
            lots.set(id, (lot = lotAt(seed, i, j, wetAt)));
          }
          if (!lot || lot.pieces.some((p) => Math.hypot(p.x - home.x, p.z - home.z) < AFLOAT_AT.home || grim(p.x, p.z))) continue;
          const was = bag.took[id];
          if (was && s.played - was[1] >= AFLOAT_AT.again && lot.pieces.every((p) => Math.hypot(p.x - x, p.z - z) > AFLOAT_AT.hidden && mayGo(ctx, p.x, p.z, 1))) delete bag.took[id];
          const mask = bag.took[id]?.[0] ?? 0;
          lot.pieces.forEach((piece, n) => {
            if (!(mask & (1 << n)) && Math.hypot(piece.x - x, piece.z - z) < AFLOAT_AT.near) near.push({ id, n, piece });
          });
        }
      for (const [id, l] of laid.get(ctx) ?? []) for (const { n, piece } of l.list()) if (Math.hypot(piece.x - x, piece.z - z) < AFLOAT_AT.near) near.push({ id, n, piece });
      near.sort((a, b) => Math.hypot(a.piece.x - x, a.piece.z - z) - Math.hypot(b.piece.x - x, b.piece.z - z));
      // (Those far off are looked at no more, but come back all the same.)
      for (const [id, [, when]] of Object.entries(bag.took)) {
        const [i, j] = id.split(',').map(Number) as [number, number];
        if (s.played - when >= AFLOAT_AT.again && Math.hypot((i + 0.5) * C - x, (j + 0.5) * C - z) > AFLOAT_AT.hidden + C * 2) delete bag.took[id];
      }
    };

    joinDeck(ctx, {
      name: 'afloat',
      own: true,
      begin: () => undefined,
      step: () => false,
      cut: () => undefined,
      always(dt, her) {
        // (Sea 52: looked for from ashore too, round where she lies, so nothing is suddenly there as the helm is taken or left.)
        if ((look -= dt) <= 0) {
          look = 0.4;
          round(her.x, her.z, her.home);
        }
        if (!her.helm) return;
        const got = near.filter(({ piece: p }) => Math.hypot(p.x - her.x, p.z - her.z) <= (p.what === 'coin' ? AFLOAT_AT.coin : AFLOAT_AT.reach));
        if (!got.length) return;
        near = near.filter((q) => !got.includes(q));
        for (const { id, n, piece } of got) {
          const by = laid.get(ctx)?.get(id);
          if (by) by.took(n);
          else bag.took[id] = [(bag.took[id]?.[0] ?? 0) | (1 << n), Math.floor(s.played)];
          const gold = coin(ctx, piece.x, piece.z, Math.max(1, at(AFLOAT, stageOf(s, piece.x, piece.z)) * SHARE[piece.what] * (hasRare(s.content.shop, 'luckycoin') ? GEAR_FX.luckycoin : 1)));
          taken = [...taken.slice(-7), { piece, gold }];
        }
        ctx.emit('changed', null);
      },
    });

    return {
      tick: () => false,
      api: {
        get near() {
          return near;
        },
        get taken() {
          return taken;
        },
        lot: (i, j) => lotAt(seed, i, j, wetAt),
      },
    };
  },
});
