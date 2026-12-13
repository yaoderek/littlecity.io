// Survivor towns (design 10): standing and its stance, the trader's deals, gifts. Owner: Rules. Pure.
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

/**
 * The two deals of a town's `call`-th call: a lot of blocks for sale, priced off `blockPrice` (the player's
 * own price for that many), and a load they buy: from a staffed producer of the good they want, else of any
 * good, else fish by hand. A load is worth about TRADE.loadSeconds of its producer's gold.
 */
export function drawDeals(seed: number, call: number, wants: Good, sellers: readonly Seller[], blockPrice: (n: number) => number): Deal[] {
  const blocks = TRADE.blocksMin + Math.floor(rand(seed, 'trade-blocks', call) * (TRADE.blocksMax - TRADE.blocksMin + 1));
  const sell: Deal = { kind: 'sell-blocks', blocks, price: Math.max(1, Math.round(TRADE.blockShare * blockPrice(blocks))), done: false };
  const makers = sellers.filter((p) => p.staffed && p.rate > 0 && GOOD_OF[p.kind]);
  const wanted = makers.filter((p) => GOOD_OF[p.kind] === wants);
  const pool = wanted.length > 0 ? wanted : makers;
  let buy: Deal;
  if (pool.length > 0) {
    const p = pool[Math.floor(rand(seed, 'trade-load', call) * pool.length)]!;
    const worth = (GOOD_OF[p.kind] === wants ? TRADE.wantedBonus : 1) * TRADE.loadSeconds * p.rate;
    buy = { kind: 'buy-load', good: GOOD_OF[p.kind]!, producer: p.key, gold: Math.max(TRADE.loadMin, Math.round(worth)), done: false };
  } else buy = { kind: 'buy-load', good: 'fish', producer: null, gold: TRADE.fishLoad, done: false };
  return [sell, buy];
}

/** Standing a gift of `gold` adds, with `given` already added today (1 per 25 gold, at most 10 a town day). */
export function giftStanding(gold: number, given: number): number {
  return Math.max(0, Math.min(STANDING.giftDayMax - given, Math.floor(gold / STANDING.giftGold)));
}
