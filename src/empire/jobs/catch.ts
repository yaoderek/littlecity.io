// What a line brings up (design 9, Fishing): twelve fish and three oddities, by the season, the time of
// day and the rain (and, from a boat over a shoal, the rare ones). Pure: chance is rand(seed, …).

import { rand } from '@/core/rand';
import { t } from '@/i18n';
import { PALETTE } from '@/style/palette';
import { mixColor } from '@/parts/ground/kit';
import type { FishLook } from './art';
import { FISHING } from '../tuning';

export type FishKind = 'sprat' | 'herring' | 'mackerel' | 'plaice' | 'bream' | 'pollock' | 'gurnard' | 'bass' | 'eel' | 'cod' | 'dory' | 'halibut';
export type Oddity = 'boot' | 'bottle' | 'chest';
export type CatchKind = FishKind | Oddity;

type Season = 'spring' | 'summer' | 'autumn' | 'winter';
type Part = 'day' | 'dusk' | 'night' | 'dawn';

export interface FishSpec {
  kind: FishKind;
  /** Coins for an average one. */
  worth: number;
  /** Lengths it is landed at, cm. */
  cm: readonly [number, number];
  /** How often it takes the bait where and when it may (relative). */
  weight: number;
  seasons?: readonly Season[];
  parts?: readonly Part[];
  /** Comes more readily (×) in the rain. */
  rain?: number;
  /** Only at a shoal at sea (from a boat). */
  shoals?: true;
  /** How hard it fights, 0 to 1: its runs, their pull and length. */
  power: number;
  look: FishLook;
}

const silver = mixColor(PALETTE.stone, PALETTE.glass, 0.25);
export const FISH: readonly FishSpec[] = [
  { kind: 'sprat', worth: 3, cm: [8, 14], weight: 9, power: 0.08, look: { back: mixColor(PALETTE.glass, PALETTE.ink, 0.15), belly: silver, shape: 'round' } },
  { kind: 'herring', worth: 4, cm: [18, 30], weight: 6, seasons: ['spring', 'autumn', 'winter'], parts: ['dawn', 'dusk', 'day'], power: 0.18, look: { back: mixColor(PALETTE.glass, PALETTE.seaSide, 0.5), belly: silver, shape: 'round' } },
  { kind: 'mackerel', worth: 6, cm: [25, 40], weight: 7, seasons: ['summer', 'autumn'], parts: ['day', 'dawn'], power: 0.3, look: { back: mixColor(PALETTE.leafDark, PALETTE.glass, 0.5), belly: silver, shape: 'round', bars: true } },
  { kind: 'plaice', worth: 8, cm: [25, 45], weight: 4, power: 0.25, look: { back: mixColor(PALETTE.dirtDark, PALETTE.trunk, 0.3), belly: PALETTE.white, shape: 'flat' } },
  { kind: 'bream', worth: 11, cm: [25, 45], weight: 3, seasons: ['summer', 'autumn'], parts: ['dusk', 'night'], power: 0.4, look: { back: mixColor(PALETTE.metal, PALETTE.glass, 0.4), belly: silver, shape: 'flat' } },
  { kind: 'pollock', worth: 12, cm: [40, 70], weight: 3, seasons: ['winter', 'spring'], power: 0.5, look: { back: mixColor(PALETTE.trunk, PALETTE.leafDark, 0.5), belly: PALETTE.stoneShade, shape: 'round' } },
  { kind: 'gurnard', worth: 14, cm: [25, 40], weight: 3, seasons: ['autumn', 'summer'], power: 0.45, look: { back: PALETTE.red, belly: PALETTE.pink, shape: 'round' } },
  { kind: 'bass', worth: 18, cm: [40, 75], weight: 1.4, parts: ['dawn', 'dusk', 'night'], rain: 3, power: 0.65, look: { back: mixColor(PALETTE.metal, PALETTE.glass, 0.2), belly: silver, shape: 'round' } },
  { kind: 'eel', worth: 22, cm: [80, 150], weight: 2, parts: ['night'], rain: 1.5, power: 0.75, look: { back: mixColor(PALETTE.metal, PALETTE.ink, 0.3), belly: PALETTE.stoneShade, shape: 'long' } },
  { kind: 'cod', worth: 28, cm: [60, 110], weight: 1.2, seasons: ['winter', 'autumn'], parts: ['night', 'dawn', 'dusk'], power: 0.8, look: { back: mixColor(PALETTE.dirtDark, PALETTE.leafDark, 0.4), belly: PALETTE.stone, shape: 'round', bars: true } },
  { kind: 'dory', worth: 34, cm: [30, 55], weight: 1.5, shoals: true, power: 0.6, look: { back: mixColor(PALETTE.yellow, PALETTE.dirtDark, 0.5), belly: PALETTE.stone, shape: 'flat' } },
  { kind: 'halibut', worth: 40, cm: [90, 160], weight: 0.5, shoals: true, power: 1, look: { back: mixColor(PALETTE.trunk, PALETTE.metal, 0.4), belly: PALETTE.white, shape: 'flat' } },
];
export const ODDITIES: readonly { kind: Oddity; weight: number }[] = [
  { kind: 'boot', weight: 0.55 },
  { kind: 'bottle', weight: 0.22 },
  { kind: 'chest', weight: 0.1 },
];

export const specOf = (kind: FishKind): FishSpec => FISH.find((f) => f.kind === kind)!;
export const isFish = (kind: CatchKind): kind is FishKind => kind !== 'boot' && kind !== 'bottle' && kind !== 'chest';

/** The name of a catch, in the player's language. */
export function catchName(kind: CatchKind): string {
  switch (kind) {
    case 'sprat':
      return t('Sprat');
    case 'herring':
      return t('Herring');
    case 'mackerel':
      return t('Mackerel');
    case 'plaice':
      return t('Plaice');
    case 'bream':
      return t('Sea bream');
    case 'pollock':
      return t('Pollock');
    case 'gurnard':
      return t('Red gurnard');
    case 'bass':
      return t('Sea bass');
    case 'eel':
      return t('Conger eel');
    case 'cod':
      return t('Cod');
    case 'dory':
      return t('John Dory');
    case 'halibut':
      return t('Halibut');
    case 'boot':
      return t('An old boot');
    case 'bottle':
      return t('A message in a bottle');
    case 'chest':
      return t('An old sea chest');
  }
}

/** Where and when the line is in the water. */
export interface Waters {
  /** At a shoal at sea (fishing from a boat's deck). */
  atSea: boolean;
  season: Season;
  part: Part;
  /** 0 to 1. */
  rain: number;
}

/** How readily each catch comes here and now (0: never). */
export function chances(w: Waters): { kind: CatchKind; weight: number }[] {
  const shoals = w.atSea;
  const out: { kind: CatchKind; weight: number }[] = [];
  for (const f of FISH) {
    if (f.shoals && !shoals) continue;
    if (f.seasons && !f.seasons.includes(w.season)) continue;
    if (f.parts && !f.parts.includes(w.part)) continue;
    let weight = f.weight;
    if (f.rain && w.rain > 0.3) weight *= f.rain;
    // A shoal: the bigger fish come more readily, and the rare ones are there at all.
    if (shoals && f.worth >= 10) weight *= 1.8;
    out.push({ kind: f.kind, weight });
  }
  for (const o of ODDITIES) out.push({ kind: o.kind, weight: o.weight });
  return out;
}

/** The catch the `n`th bite brings (seeded). */
export function pickCatch(seed: number, n: number, w: Waters): CatchKind {
  const list = chances(w);
  const total = list.reduce((s, c) => s + c.weight, 0);
  let r = rand(seed, 'catch', n) * total;
  for (const c of list) {
    r -= c.weight;
    if (r < 0) return c.kind;
  }
  return list[list.length - 1]!.kind;
}

/** How long a fish of a kind is (cm), seeded. Most are middling; one in a few is a big one. */
export function lengthOf(kind: FishKind, seed: number, n: number): number {
  const [lo, hi] = specOf(kind).cm;
  const a = rand(seed, 'cm-a', n), b = rand(seed, 'cm-b', n);
  return Math.round(lo + (hi - lo) * Math.max(a, b) ** 1.4);
}

/** Coins for a fish: its kind's worth, a little more for a long one (3 to 40). Halved once the shoal thins. */
export function worthOf(kind: FishKind, cm: number, thinned: boolean): number {
  const f = specOf(kind);
  const k = (cm - f.cm[0]) / Math.max(1, f.cm[1] - f.cm[0]);
  const coins = Math.max(FISHING.worthMin, Math.min(FISHING.worthMax, Math.round(f.worth * (0.85 + 0.3 * k))));
  return thinned ? Math.max(1, Math.round(coins * FISHING.thinned)) : coins;
}

/** A catch's quality for the empire's pay (jobPaid), 0 to 1: its worth between the least and the most a fish is worth. */
export function catchQuality(worth: number): number {
  return Math.max(0, Math.min(1, (worth - FISHING.worthMin) / (FISHING.worthMax - FISHING.worthMin)));
}

/** Coins in an old chest (60 to 150). */
export function chestCoins(seed: number, n: number): number {
  return FISHING.chestMin + Math.round(rand(seed, 'chest', n) * (FISHING.chestMax - FISHING.chestMin));
}
