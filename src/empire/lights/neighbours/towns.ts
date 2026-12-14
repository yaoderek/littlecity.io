// Survivor towns (design 10): standing and its stance, the trader's deals. Owner: Neighbours. Pure.
//
// A town's trader brings two deals each call, drawn from the town's seed and the call's number (design 10;
// docs/lights/CONTRACTS.md, Stage 3): they SELL a lot of blocks, the cheapest blocks in the game; they BUY a
// load of what the player's town makes, a good they want first, any other good second, or else a load of
// fish caught by hand.

import { rand } from '@/core/rand';
import type { Deal, Good, ProducerKind, Stance } from '../../lights-api';
import { STANDING, TRADE } from '../tuning';

/** wary under 25, neutral from 25, friendly from 50. */
export function stanceOf(standing: number): Stance {
  return standing >= STANDING.friendly ? 'friendly' : standing >= STANDING.neutral ? 'neutral' : 'wary';
}

/** The good each producer makes for a trader (as the chains carry it). */
export const GOOD_OF: Partial<Record<ProducerKind, Good>> = {
  pier: 'fish',
  bakery: 'loaves',
  orchard: 'apples',
  paddock: 'wool',
  'herb-garden': 'herbs',
  hives: 'honey',
  windmill: 'flour',
  'wheat-field': 'grain',
};

/** A producer of the player's, as the trader's buyer sees it. */
export interface Seller {
  key: string;
  kind: ProducerKind;
  rate: number;
  staffed: boolean;
}

/** A lot of blocks she brings: how many (min to max), at `share` of the player's own price for that many. */
export interface BlocksRule {
  min: number;
  max: number;
  share: number;
}
/** A load she takes: about `seconds` of its producer's gold (`wanted` times that for the good she wants), at least `min`; a hand-caught load of fish `fish`. */
export interface LoadRule {
  seconds: number;
  wanted: number;
  min: number;
  fish: number;
}

/** Her lot of blocks for sale on her `call`-th call, priced off `blockPrice` (the player's own price for that many). */
export function sellBlocks(seed: number, call: number, blockPrice: (n: number) => number, r: BlocksRule): Deal {
  const blocks = r.min + Math.floor(rand(seed, 'trade-blocks', call) * (r.max - r.min + 1));
  return { kind: 'sell-blocks', blocks, price: Math.max(1, Math.round(r.share * blockPrice(blocks))), done: false };
}

/** The load she buys on her `call`-th call: from a staffed producer of the good she wants, else of any good, else fish by hand. */
export function buyLoad(seed: number, call: number, wants: Good, sellers: readonly Seller[], r: LoadRule): Deal {
  const makers = sellers.filter((p) => p.staffed && p.rate > 0 && GOOD_OF[p.kind]);
  const wanted = makers.filter((p) => GOOD_OF[p.kind] === wants);
  const pool = wanted.length > 0 ? wanted : makers;
  if (pool.length === 0) return { kind: 'buy-load', good: 'fish', producer: null, gold: r.fish, done: false };
  const p = pool[Math.floor(rand(seed, 'trade-load', call) * pool.length)]!;
  const worth = (GOOD_OF[p.kind] === wants ? r.wanted : 1) * r.seconds * p.rate;
  return { kind: 'buy-load', good: GOOD_OF[p.kind]!, producer: p.key, gold: Math.max(r.min, Math.round(worth)), done: false };
}

/**
 * The two deals of a town's `call`-th call with no cargo installed (the cargo slot's `blocks/` and `a-load/` are
 * the same numbers): a lot of blocks for sale, and a load they buy. A load is worth about TRADE.loadSeconds of
 * its producer's gold.
 */
export function drawDeals(seed: number, call: number, wants: Good, sellers: readonly Seller[], blockPrice: (n: number) => number): Deal[] {
  return [
    sellBlocks(seed, call, blockPrice, { min: TRADE.blocksMin, max: TRADE.blocksMax, share: TRADE.blockShare }),
    buyLoad(seed, call, wants, sellers, { seconds: TRADE.loadSeconds, wanted: TRADE.wantedBonus, min: TRADE.loadMin, fish: TRADE.fishLoad }),
  ];
}

/** Standing a gift of `gold` adds, with `given` already added today (1 per 10 gold, at most 10 a town day). Only the old gift's (two prepared scenes). */
export function giftStanding(gold: number, given: number): number {
  return Math.max(0, Math.min(STANDING.giftDayMax - given, Math.floor(gold / STANDING.giftGold)));
}
