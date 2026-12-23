// The block works, the falling pay and the market post (Home 18). Owner: Home. Pure: no clock, no chance.
//
// Derek, 2026-12-22: "Add more mechanisms in the middle game to balance out gold production and block production."
//
//   the works    a sawpit, a quarry and a brickworks each make Blocks: 1, 2, then 4 a minute by level (WORKS.level), a
//                level bought with gold and Blocks (WORKS.up). On its best ground one more a minute (../home/ground.ts).
//   the factory  (Home 19) Blocks in bulk for a great deal of gold, two levels of its own, any ground (FACTORY).
//   one more     of the same kind in the same town pays less than the one before (FURTHER; a yard halves, a factory from the third): said before it
//                is placed (`nextShare`). So no one building is the only right answer, and a new town is worth having.
//   the market   buys and sells Blocks. One number, `lean`: up as she buys, down as she sells, a step home a minute.
//                Selling pays a little under what buying costs at every step, so no gold is made of trading (works.test.ts).
//
// An empire saved before this keeps its income: what stood then pays in full for good (`kept`).

import type { ProducerKind } from '../../lights-api';
import { BLOCK_PRICE } from '../shared/tuning';
import { FACTORY, FURTHER, MARKET, RATE, WORKS } from './tuning';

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
  /** The market post stands. */
  post: boolean;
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
  return { level, kept: o ? (o.kept === -1 ? nextSeq : num(o.kept)) : old ? nextSeq : null, post: o?.post === true, sold: num(o?.sold) ?? 0, eased: num(o?.eased) ?? 0 };
}

const cents = (x: number): number => Math.round(x * 100) / 100;

/** What share of its full pay the `n`-th of a kind in a town pays (n from 0). */
export function shareOf(kind: ProducerKind, n: number): number {
  if (isWork(kind) && kind !== 'factory') return WORKS.fall ** n;
  return n < FURTHER.full ? 1 : Math.max(FURTHER.least, FURTHER.fall ** (n - FURTHER.full + 1));
}

/** Gold a second at that share, as it is said and paid: whole hundredths, never nothing. */
export const paidAt = (full: number, share: number): number => (full <= 0 ? 0 : share >= 1 ? full : Math.max(0.01, cents(full * share)));

/** Blocks a minute a yard makes. */
export function blocksAt(kind: WorkKind, level: 1 | 2 | 3, good: boolean, share = 1): number {
  if (kind === 'factory') return cents(FACTORY.level[Math.min(level, 2) - 1]! * share);
  return cents((WORKS.level[level - 1]! * WORKS.size[kind] + (good ? WORKS.ground : 0)) * share);
}

/** What a yard's next level costs, or null at the top. */
export function levelPrice(kind: WorkKind, level: 1 | 2 | 3): { gold: number; blocks: number } | null {
  const u = kind === 'factory' ? FACTORY.up[level - 1] : WORKS.up[level - 1];
  return u ? { gold: Math.round(u.gold * WORKS.size[kind]), blocks: Math.round(u.blocks * WORKS.size[kind]) } : null;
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
