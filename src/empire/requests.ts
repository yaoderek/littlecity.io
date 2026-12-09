// The request deck (design 6.3): the first five lessons, then build, lend-a-hand and fill-a-purse
// requests, seeded from the empire seed and the count of requests so far. Owner: Ledger. Pure.

import { pick, rand } from '@/core/rand';
import type { EarnerKind, EmpireState, JobId, OpenRequest, Rank, RegionId, RequestWant, Reward, StockId } from './api';
import { stockKnown } from './rank';
import { LESSONS, REQUESTS } from './tuning';

export const LESSON_ORDER = ['homes', 'stall', 'purse', 'buy', 'pier'] as const;
export type LessonId = (typeof LESSON_ORDER)[number];

/** What the deck may ask of a region just now. */
export interface DeckContext {
  rank: Rank;
  region: RegionId;
  /** Almanac buildings the region does not hold yet and the known pieces can make (GuideEntry ids, almanac order). */
  buildable: readonly string[];
  /** Jobs the region has somewhere to do. */
  jobs: readonly JobId[];
  /** Earner kinds the region has (with a rate). */
  earners: readonly EarnerKind[];
}

/** Stocks a reward may add a few of besides Blocks, in order of preference. */
const EXTRA: readonly StockId[] = ['path', 'garden', 'tree', 'plaza', 'fence', 'stairs', 'field', 'wall', 'fountain', 'pillar', 'marble'];

/** A request's reward at a rank, seeded: coins and Blocks, and some of one other known stock. */
export function rewardFor(seed: number, n: number, rank: Rank): Reward {
  const known = EXTRA.filter((s) => stockKnown(rank, s));
  const extra = pick(known, null, seed, 'request-extra', n);
  const few = extra === 'fountain' ? 1 : extra === 'marble' || extra === 'pillar' ? 3 : 6;
  return { coins: REQUESTS.coins[rank]!, stock: { blocks: REQUESTS.blocks[rank]!, [extra]: few } };
}

/** The next request (the n-th the empire makes): a lesson for the first five, else from the deck. Null: nothing to ask. */
export function makeRequest(seed: number, n: number, ctx: DeckContext): OpenRequest | null {
  if (n < LESSON_ORDER.length) {
    const id = LESSON_ORDER[n]!;
    const reward = LESSONS[id].reward;
    return { n, region: ctx.region, want: { type: 'lesson', id }, reward: { coins: reward.coins, stock: { ...reward.stock } }, done: false };
  }
  const options: RequestWant[] = [];
  const build = ctx.buildable.slice(0, 6);
  if (build.length > 0) options.push({ type: 'build', entry: pick(build, null, seed, 'request-build', n) });
  for (const job of ctx.jobs) if (job === 'fishing' || job === 'harvest') options.push({ type: 'job', job, count: REQUESTS.jobCount[job], done: 0 });
  const collectable = ctx.earners.filter((k) => k !== 'shipyard' && k !== 'chest');
  if (collectable.length > 0) options.push({ type: 'collect', from: pick(collectable, null, seed, 'request-from', n), coins: REQUESTS.collectCoins[ctx.rank]!, done: 0 });
  if (options.length === 0) return null;
  // Build requests are the heart of it: twice as likely as the others.
  const weights = options.map((o) => (o.type === 'build' ? 2 : 1));
  const want = pick(options, weights, seed, 'request', n);
  return { n, region: ctx.region, want, reward: rewardFor(seed, n, ctx.rank), done: false };
}

/** Moves the schedule on: a new request replaces a done one REQUESTS.replaceAfter play seconds after it was seen paid. */
export function requestDue(state: Readonly<EmpireState>, region: RegionId, play: number): boolean {
  const open = state.requests.open.filter((r) => r.region === region).length;
  return open < REQUESTS.open && play >= state.requests.nextAt;
}

/** A seeded chance for anything else the deck needs. */
export function deckChance(seed: number, ...parts: (string | number)[]): number {
  return rand(seed, 'deck', ...parts);
}
