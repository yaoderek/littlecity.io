// The block works, the falling pay and the market post (Home 18). Owner: Home. Pure: no clock, no chance.
//
// Derek, 2026-12-22: "Add more mechanisms in the middle game to balance out gold production and block production."
//
//   the works    a sawpit, a quarry and a brickworks each make Blocks: 1, 2, then 4 a minute by level (WORKS.level), a
//                level bought with gold and Blocks (WORKS.up). On its best ground one more a minute (../home/ground.ts).
//   one more     of the same kind in the same town pays less than the one before (FURTHER; a yard halves): said before it
//                is placed (`nextShare`). So no one building is the only right answer, and a new town is worth having.
//   the market   buys and sells Blocks. One number, `lean`: up as she buys, down as she sells, a step home a minute. She
//                never pays less for a Block than HOME_LEAST and never gets more than SELL_MOST for one: no gold is made
//                of trading (works.test.ts).
//
// An empire saved before this keeps its income: what stood then pays in full for good (`kept`).

import type { ProducerKind } from '../../lights-api';
import { BLOCK_PRICE } from '../shared/tuning';
import { FURTHER, MARKET, RATE, WORKS } from './tuning';

export type WorkKind = 'sawpit' | 'quarry' | 'brickworks';
export const WORK_KINDS: readonly WorkKind[] = ['sawpit', 'quarry', 'brickworks'];
export const isWork = (k: string): k is WorkKind => (WORK_KINDS as readonly string[]).includes(k);

/** What the save keeps (`state.content.works`). */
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

const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null);

/** The bag from a save (anything broken takes its new value). `old`: the empire was played before this existed. */
export function readWorks(saved: unknown, old: boolean, nextSeq: number): WorksBag {
  const o = saved && typeof saved === 'object' ? (saved as Record<string, unknown>) : null;
  const level: WorksBag['level'] = {};
  if (o?.level && typeof o.level === 'object') for (const [k, v] of Object.entries(o.level)) if ((v === 2 || v === 3) && isWork(k.slice(0, k.indexOf('@')))) level[k] = v;
  return { level, kept: o ? num(o.kept) : old ? nextSeq : null, post: o?.post === true, sold: num(o?.sold) ?? 0, eased: num(o?.eased) ?? 0 };
}

const cents = (x: number): number => Math.round(x * 100) / 100;

/** What share of its full pay the `n`-th of a kind in a town pays (n from 0). */
export function shareOf(kind: ProducerKind, n: number): number {
  if (isWork(kind)) return WORKS.fall ** n;
  return n < FURTHER.full ? 1 : Math.max(FURTHER.least, FURTHER.fall ** (n - FURTHER.full + 1));
}

/** Gold a second at that share, as it is said and paid: whole hundredths, never nothing. */
export const paidAt = (full: number, share: number): number => (full <= 0 ? 0 : share >= 1 ? full : Math.max(0.01, cents(full * share)));

/** Blocks a minute a yard makes. */
export function blocksAt(kind: WorkKind, level: 1 | 2 | 3, good: boolean, share = 1): number {
  return cents((WORKS.level[level - 1]! * WORKS.size[kind] + (good ? WORKS.ground : 0)) * share);
}

/** What a yard's next level costs, or null at the top. */
export function levelPrice(kind: WorkKind, level: 1 | 2 | 3): { gold: number; blocks: number } | null {
  const u = WORKS.up[level - 1];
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

/** Gold for `n` Blocks bought there. (She sold lately: those steps are walked back first, at the home price.) */
export function buyPrice(n: number, bought: number, sold: number): number {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += buyOne(i < sold ? bought : bought + i - sold);
  return Math.ceil(sum - 1e-9);
}
/** Gold for `n` Blocks sold there. (She bought lately: those steps are walked back first, at the home price.) */
export function sellPrice(n: number, bought: number, sold: number): number {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += sellOne(i < bought ? sold : sold + i - bought);
  return Math.floor(sum + 1e-9);
}
/** Where the arrow points, −1 (Blocks cheap to sell: she sold many) to 1 (dear to buy: she bought many). 0: home. */
export const leanOf = (bought: number, sold: number): number => Math.max(-1, Math.min(1, (bought - sold) / MARKET.swing));
