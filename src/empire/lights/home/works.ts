// The block works, the falling pay and the market post (Home 18). Owner: Home. Pure: no clock, no chance.
//
// Derek, 2026-12-22: "Add more mechanisms in the middle game to balance out gold production and block production."
//
//   the works    a sawpit, a quarry and a brickworks each make Blocks: 1, 2, then 4 a minute by level (WORKS.level), on
//                its best ground one more a minute (../home/ground.ts). (Home 33) A yard or a level costs gold alone, by the
//                Blocks a minute it adds and those she makes already: each further one dearer (`makingPrice`).
//   the factory  (Home 19) Blocks in bulk for a great deal of gold, two levels of its own, any ground (FACTORY).
//   one more     (Home 33) of a kind that pays gold pays a third of the one before, whichever town it is in (FURTHER): said
//                before it is placed (`nextShare`). A works always makes in full: it is the price that climbs.
//   the market   buys and sells Blocks. One number, `lean`: up as she buys, down as she sells, a step home a minute.
//                Selling pays a little under what buying costs at every step, so no gold is made of trading (works.test.ts).
//
// (Home 18's `kept`, the pieces an older empire had, is read and written still; nothing pays by it since Home 33: what a
// building says is what every such building pays.)

import type { ProducerKind } from '../../lights-api';
import { BLOCK_PRICE } from '../shared/tuning';
import { DIR4, keyX, keyZ, type CellKey } from '@/core/grid';
import { FACTORY, FURTHER, GROWS, MARKET, PIER_MORE, RATE, REACH_PAYS, SIZE, WORKS } from './tuning';

export type WorkKind = 'sawpit' | 'quarry' | 'brickworks' | 'factory';
export const WORK_KINDS: readonly WorkKind[] = ['sawpit', 'quarry', 'brickworks', 'factory'];
export const isWork = (k: string): k is WorkKind => (WORK_KINDS as readonly string[]).includes(k);
/** Its highest level. */
export const topLevel = (kind: WorkKind): 2 | 3 => (kind === 'factory' ? 2 : 3);

/** What the save keeps (`state.content[WORKS_BAG]`). */
export interface WorksBag {
  /** Each yard's level where it is above 1, by its producer's key. */
  level: Record<string, 2 | 3>;
  /** Pieces placed before this one (their placing order) keep their full pay; null: a new empire, none. */
  kept: number | null;
  /** Blocks sold at the post and not yet eased back. */
  sold: number;
  /** The seconds of play the sold count last eased at. */
  eased: number;
}

/** Its place in the save (`@`: never a piece of content's name, as ideas.ts's). */
export const WORKS_BAG = '@works';

const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null);

/**
 * The bag from a save (anything broken takes its new value). `old`: the empire was played before this
 * existed; `nextSeq` −1: not known until its town is read, and said again by a save made before then. */
export function readWorks(saved: unknown, old: boolean, nextSeq: number): WorksBag {
  const o = saved && typeof saved === 'object' ? (saved as Record<string, unknown>) : null;
  const level: WorksBag['level'] = {};
  if (o?.level && typeof o.level === 'object') for (const [k, v] of Object.entries(o.level)) {
    const kind = k.slice(0, k.indexOf('@'));
    if ((v === 2 || v === 3) && isWork(kind)) level[k] = Math.min(v, topLevel(kind)) as 2 | 3;
  }
  return { level, kept: o ? (o.kept === -1 ? nextSeq : num(o.kept)) : old ? nextSeq : null, sold: num(o?.sold) ?? 0, eased: num(o?.eased) ?? 0 };
}

const cents = (x: number): number => Math.round(x * 100) / 100;

/** What share of its full pay her `n`-th of a kind pays (n from 0). */
export function shareOf(kind: ProducerKind, n: number): number {
  if (isWork(kind)) return 1;
  return n < FURTHER.full ? 1 : Math.max(FURTHER.least, FURTHER.fall ** (n - FURTHER.full + 1));
}

/** Gold a second at that share, as it is said and paid: never nothing. (Home 39: a house more is felt in it; never under the whole hundredths it once was.) */
export const paidAt = (full: number, share: number): number => (full <= 0 ? 0 : share === 1 ? full : Math.max(0.01, cents(full * share), Math.round(full * share * 1e4) / 1e4));
/**
 * (Home 43) The same with `n` customers, each a `step` more: every one of them adds at least what it is worth, for the rounding let a
 * house beside a shop bring nothing and the next one double. Never less than `paidAt` of the whole, and with no customer the same.
 */
export function paidWith(plain: number, share: number, step: number, n: number): number {
  let pays = paidAt(plain, share);
  for (let i = 1; i <= n; i++) pays = Math.max(pays + plain * step * share, paidAt(plain * (1 + step * i), share));
  return pays;
}

/** (Home 39) A shape's outline: the sides of its squares that look out of it. */
function outline(cells: readonly CellKey[]): number {
  const at = new Set(cells.map((c) => `${keyX(c)},${keyZ(c)}`));
  let n = 0;
  for (const c of cells) for (const [dx, dz] of DIR4) if (!at.has(`${keyX(c) + dx},${keyZ(c) + dz}`)) n++;
  return n;
}
/**
 * (Home 39) How many times the smallest of its kind it is, and so pays: a field by its squares, an orchard by its trees, a paddock
 * by its fence (the ground inside costs nothing), a barn and a theatre by their pieces, a dock by its Docks. 1 for every other.
 */
export function sizeTimes(kind: ProducerKind, cells: readonly CellKey[]): number {
  if (kind === 'pier') return 1 + Math.max(0, cells.length - 1) / PIER_MORE;
  const least = SIZE[kind];
  return least ? Math.max(1, (kind === 'paddock' ? outline(cells) : cells.length) / least) : 1;
}

/** (Home 38) How many times its first pay a building pays, with so many towns joined and lighthouses lit, and (Sea 49) areas discovered. */
export const reachTimes = (n: number, areas = 0): number => 1 + REACH_PAYS.each * n + REACH_PAYS.area * areas;

/** Blocks a minute a yard makes. */
export function blocksAt(kind: WorkKind, level: 1 | 2 | 3, good: boolean, share = 1): number {
  if (kind === 'factory') return cents(FACTORY.level[Math.min(level, 2) - 1]! * share);
  return cents((WORKS.level[level - 1]! * WORKS.size[kind] + (good ? WORKS.ground : 0)) * share);
}

/**
 * (Home 33) Gold for `more` Blocks a minute when she makes `made` already: WORKS.price.first for the one after the first
 * two, `growth` times that for each after, parts of one by the same curve. The first works of all cost the first price.
 */
export function makingPrice(made: number, more: number): number {
  const { first, growth, free } = WORKS.price, upTo = (n: number): number => (first * (growth ** Math.max(0, n - free) - 1)) / (growth - 1);
  return Math.max(first, Math.round((upTo(made + more) - upTo(made)) / 5) * 5);
}
/** (Home 33) The Blocks a minute a new one of a kind is priced as: its first level, on its best ground. */
export const newMakes = (kind: WorkKind): number => blocksAt(kind, 1, true);

// ── (Home 30) the more is built onto one, the more it is ─────────────────

/** What grows by being built onto: the block works by another of their kind, a dock by more Docks. */
export type GrowsKind = WorkKind | 'pier';
export const grows = (k: string): k is GrowsKind => k === 'pier' || isWork(k);
const stepsOf = (kind: GrowsKind): readonly number[] => (kind === 'pier' ? GROWS.pier : kind === 'factory' ? GROWS.factory : GROWS.works);
/** How many set side by side a level is worth. */
export const sizeAt = (kind: GrowsKind, level: 1 | 2 | 3): number => stepsOf(kind)[level - 1] ?? stepsOf(kind).at(-1)!;
/** The level so many side by side make, and how many more make the next (null: the top). */
export function levelOfSize(kind: GrowsKind, size: number): { level: 1 | 2 | 3; more: number | null } {
  const steps = stepsOf(kind);
  let level = 1;
  while (level < steps.length && size >= steps[level]!) level++;
  return { level: level as 1 | 2 | 3, more: level < steps.length ? steps[level]! - size : null };
}
interface Stands {
  key: string;
  kind: ProducerKind;
  cells: readonly CellKey[];
}
/** Do these squares stand side by side with those? */
export function beside(a: readonly CellKey[], b: readonly CellKey[]): boolean {
  return a.some((c) => b.some((d) => DIR4.some(([dx, dz]) => keyX(c) + dx === keyX(d) && keyZ(c) + dz === keyZ(d))));
}
/** The block works that stand side by side with others of their kind, group by group, each in the order given (a lone one: in none). */
export function joinedWorks<T extends Stands>(list: readonly T[]): T[][] {
  const left = list.filter((p) => isWork(p.kind)), out: T[][] = [];
  while (left.length) {
    const group = [left.shift()!];
    for (let i = 0; i < group.length; i++)
      for (let j = left.length - 1; j >= 0; j--) if (left[j]!.kind === group[i]!.kind && beside(left[j]!.cells, group[i]!.cells)) group.push(...left.splice(j, 1));
    if (group.length > 1) out.push(group.sort((a, b) => list.indexOf(a) - list.indexOf(b)));
  }
  return out;
}

/** The full pay of a kind (a Stall's with something to sell). */
export const fullRate = (kind: ProducerKind): number => RATE[kind];

// ── the market post ──────────────────────────────────────────────────────

/** The i-th Block bought's price without the post (ledger.ts). */
const plainPrice = (i: number): number => BLOCK_PRICE.first * BLOCK_PRICE.growth ** i * Math.min(1, BLOCK_PRICE.ease.from + BLOCK_PRICE.ease.by * i);
/** One Block's price at the post, `i` bought and not eased back: never dearer than without it. */
export const buyOne = (i: number): number => Math.min(plainPrice(i), MARKET.home * MARKET.growth ** i);
/** What one Block sells for at the post, `i` sold and not eased back. */
export const sellOne = (i: number): number => MARKET.sell * MARKET.fall ** i;

/** What selling back gives of what buying costs. */
const BACK = MARKET.sell / MARKET.home;

/**
 * Gold for `n` Blocks bought there. One price, one line: each one bought is a step up it, each one sold a step down, and at
 * every step she is paid `BACK` of what she would pay. So whatever is traded, and in what order, no gold comes of it.
 */
export function buyPrice(n: number, bought: number, sold: number): number {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += i < sold ? Math.min(plainPrice(0), sellOne(sold - 1 - i) / BACK) : buyOne(bought + i - sold);
  return Math.ceil(sum - 1e-9);
}
/** Gold for `n` Blocks sold there. */
export function sellPrice(n: number, bought: number, sold: number): number {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += i < bought ? MARKET.sell * MARKET.growth ** (bought - 1 - i) : sellOne(sold + i - bought);
  return Math.floor(sum + 1e-9);
}
/** Where the arrow points, −1 (Blocks cheap to sell: she sold many) to 1 (dear to buy: she bought many). 0: home. */
export const leanOf = (bought: number, sold: number): number => Math.max(-1, Math.min(1, (bought - sold) / MARKET.swing));
