// (Home 41) Too dear: how much more gold, and about how long the town takes to earn it ("30 more gold · about 2 minutes").
// Said the same way wherever something is refused for want of gold. Owner: Interface.

import { t } from '@/i18n';
import type { Empire } from './api';
import lines from './short.lines';
import works from './works/blockworks.lines';
import { goldText, STRUCTURAL } from './words';

/** Longer than this (minutes) and the time is left out: she will not wait for it, she goes and earns it. */
const LONGEST = 60;

/** Whole minutes till `short` gold is earned at `rate` gold a second; 0: under a minute; null: too long, or nothing earns. */
export function minutesTo(short: number, rate: number): number | null {
  if (!(rate > 0)) return null;
  const m = short / rate / 60;
  return m < 1 ? 0 : m > LONGEST ? null : Math.ceil(m - 0.25);
}

/** This piece needs a Block and she has none. */
export const outOfBlocks = (e: Pick<Empire, 'blocks'>, item: string): boolean => e.blocks <= 0 && STRUCTURAL.has(item);
/** `buys`: the count sells them by now (its price is on it). */
export const noBlocksText = (buys: boolean): string => lines.line(buys ? 'short.blocks-buy' : 'short.blocks');

export function shortText(e: Pick<Empire, 'gold' | 'shownRate'>, price: number): string {
  const short = Math.ceil(price - e.gold);
  if (!(short > 0)) return t('Not enough gold');
  const m = minutesTo(short, e.shownRate);
  const wait = m === null ? null : m === 0 ? lines.line('short.soon') : lines.line('short.wait', { n: m });
  return [works.line('blockworks.short-gold', { n: goldText(short) }), ...(wait ? [wait] : [])].join(' · ');
}
