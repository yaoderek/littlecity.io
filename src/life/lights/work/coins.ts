// Coins say what sold (discovery round A, proposal 14), the pure part. Owner: Work.
//
// A coin rising from a seller carries the small picture of the good that fed it (a loaf over the stall,
// apples over the shop, a fish), nothing for a plain sale; a chain's coin is drawn 1.3 times the plain
// one; where the link that fed it runs below its full share (too far a walk) the picture is in grey
// pencil. While the market is on (a big day, proposal 4) the coins from the stalls, shops and inns are
// drawn twice the size. gold.system.ts draws them.

import type { CellKey } from '@/core/grid';
import type { BigDayKind, ChainLink, Producer, ProducerKind } from '@/empire/lights-api';
import type { CardPicture } from '@/parts/lights/art';

/** The picture of each carried good. */
export const GOOD_PICTURE: Record<ChainLink['good'], CardPicture | null> = {
  grain: 'sheaf',
  flour: 'flour',
  loaves: 'loaf',
  fish: 'fish',
  apples: 'apple',
  wool: 'wool',
  herbs: 'herbs',
  honey: 'honey',
  ship: null,
};

/** A chain's coin against a plain one; any coin of a seller on market day. */
export const CHAIN_COIN = 1.3, MARKET_COIN = 2;
/** The sellers the market doubles. */
export const MARKET_SELLERS: ReadonlySet<ProducerKind> = new Set<ProducerKind>(['stall', 'shop', 'inn']);

export interface CoinLook {
  /** The good's picture, or null (a plain sale). */
  pic: CardPicture | null;
  /** In grey pencil: the link that fed it runs below its full share. */
  pencil: boolean;
  /** Its size against a plain coin. */
  big: number;
}

/** What a coin rising at `at` shows: the good of the busiest link feeding the seller there, its share, the market. */
export function coinLook(at: CellKey, producers: readonly Producer[], links: readonly ChainLink[], days: readonly { kind: BigDayKind }[]): CoinLook {
  const seller = producers.find((p) => p.at === at);
  let feed: ChainLink | null = null;
  for (const l of links) if (l.toAt === at && (!seller || l.to === seller.key) && GOOD_PICTURE[l.good] && (!feed || l.rate > feed.rate)) feed = l;
  const market = !!seller && MARKET_SELLERS.has(seller.kind) && days.some((d) => d.kind === 'market');
  const big = market ? MARKET_COIN : feed ? CHAIN_COIN : 1;
  return { pic: feed ? GOOD_PICTURE[feed.good] : null, pencil: !!feed && feed.share < 1, big };
}

/**
 * The return (mend 10): each roof gives up its coins in turn over `over` seconds, biggest first. For each
 * building (at most `most`), when it starts and how many coins it sends (by its share of the sum, at least
 * one, `coins` in all at most).
 */
export function returnShower(by: readonly { at: CellKey; gold: number }[], over: number, most: number, coins: number): { at: CellKey; start: number; n: number; big: number }[] {
  const list = [...by].filter((q) => q.gold > 0).sort((a, b) => b.gold - a.gold || a.at - b.at).slice(0, most);
  if (!list.length) return [];
  const total = list.reduce((s, q) => s + q.gold, 0);
  const gap = list.length > 1 ? over / list.length : 0;
  let left = coins;
  return list.map((q, i) => {
    const n = Math.max(1, Math.min(left - (list.length - 1 - i), Math.round((q.gold / total) * coins)));
    left -= n;
    // The biggest earners' coins are drawn a little bigger.
    return { at: q.at, start: i * gap, n: Math.max(1, n), big: 1 + 0.4 * Math.sqrt(q.gold / list[0]!.gold) };
  });
}
