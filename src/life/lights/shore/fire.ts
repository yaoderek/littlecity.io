// The landing's fire as the player touches it (discovery-a proposals 1 and 5). Owner: Shore. Pure, but for a
// small registry by stage the town and the interface meet in.
//
//   a tap on the fire   the town takes it (a tap target round the flames, ../landfall.system.ts) and tells
//                       the interface (`onFireTap`), which shows one small pill on the fire (src/ui/lights/
//                       fire.ts): the next size's price, or through the first night with blocks held, a block
//                       to throw on. What the pill offers is `fireOffer` (below).
//   where it is         the landing says where the top of its flames is (`setFirePoint`), so the pill hangs there.
//
// The rules decide everything (src/empire/lights-api.ts: `fire`, `feedFire()`, `glow`, `feedBlock()`); here
// is only what to offer and how the fire is drawn from what they say.

import type { LifeStage } from '@/life/api';
import type { Empire } from '@/empire/lights-api';

/** The part of the Empire the fire reads (Round A: all of it given by the rules; optional for older fakes). */
export type FireEmpire = Pick<Empire, 'chapter' | 'night' | 'gold' | 'blocks'> & Partial<Pick<Empire, 'fire' | 'glow' | 'spars' | 'feedFire' | 'feedSpar' | 'feedBlock'>>;

/** What a tap on the fire offers: building it up for gold, a block thrown on through the first night, or nothing. */
export type FireOffer = { kind: 'feed'; price: number; short: boolean } | { kind: 'block' } | null;

/** Chapter 1's first night is passing (from the first house to dawn). */
export const firstNight = (e: Pick<Empire, 'chapter' | 'night'>): boolean => e.chapter <= 1 && e.night > 0 && e.night < 1;

/**
 * What the fire offers now. Through the first night: a block to throw on while blocks are held (the fire
 * burns bright all night); nothing to buy. Otherwise: the next size, at its price (short when the gold is
 * not there: it is refused plainly), or nothing once it is the beacon basket.
 */
export function fireOffer(e: FireEmpire): FireOffer {
  if (firstNight(e)) return e.blocks >= 1 && e.feedBlock ? { kind: 'block' } : null;
  const price = e.fire?.price ?? null;
  if (price === null) return null;
  return { kind: 'feed', price, short: e.gold < price };
}

/**
 * How bright the flames burn (0–1, times the size's own): the rules' `glow` through the first night (bright,
 * low, embers: never out), else full. `lit` 0–1 is the town's own catching and dying down by day.
 */
export function flameStrength(e: FireEmpire, lit: number): number {
  const glow = firstNight(e) ? Math.max(0.2, Math.min(1, e.glow ?? 1)) : 1;
  return lit * glow;
}

// ── where the interface and the town meet ──────────────────────────────

interface Meet {
  taps: Set<() => void>;
  point: (() => { x: number; y: number; z: number } | null) | null;
}
const meets = new WeakMap<LifeStage, Meet>();
const meetOf = (stage: LifeStage): Meet => {
  let m = meets.get(stage);
  if (!m) meets.set(stage, (m = { taps: new Set(), point: null }));
  return m;
};

/** The interface listens for taps on the fire. Returns the unlisten. */
export function onFireTap(stage: LifeStage, fn: () => void): () => void {
  const m = meetOf(stage);
  m.taps.add(fn);
  return () => m.taps.delete(fn);
}

/** The town: the fire was tapped. True if anybody listened. */
export function fireTapped(stage: LifeStage): boolean {
  const m = meets.get(stage);
  if (!m || m.taps.size === 0) return false;
  for (const fn of m.taps) fn();
  return true;
}

/** The landing says where the top of its flames is (null: no fire drawn). */
export function setFirePoint(stage: LifeStage, at: (() => { x: number; y: number; z: number } | null) | null): void {
  meetOf(stage).point = at;
}

/** Where the top of the fire's flames is now (world units), or null. */
export function firePoint(stage: LifeStage): { x: number; y: number; z: number } | null {
  return meets.get(stage)?.point?.() ?? null;
}
