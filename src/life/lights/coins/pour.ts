// Money you can feel (Home 40; Derek, 2026-12-25: "it shouldn't just drop one coin, it should drop like many coins,
// like proportional to the amount … a giant stack of coins that … go to my inventory one after the other"), the pure
// part: how many coins a sum is, how they lie in stacks on the ground, and when each falls and goes. Owner: Town.
// ../gold.system.ts draws them.

import { BAR_LONG, PIECE, type CoinKind } from '@/parts/lights/coins';

/** Coins a sum pours: a few gold two or three, a ripe field a handful, 100,000 all there may be. */
export const COINS = { few: 3, most: 150, top: 100_000 } as const;

export function coinsFor(gold: number, most: number = COINS.most): number {
  if (!(gold > 0)) return 0;
  return Math.max(Math.min(COINS.few, 1 + Math.ceil(gold / 2)), Math.min(most, Math.round(2.15 * gold ** 0.37)));
}

/** 0 for a coin to 1 for 100,000: how grand a sum is. */
export const grand = (gold: number): number => Math.max(0, Math.min(1, Math.log10(Math.max(1, gold)) / 5));

/** Seconds: the first coin falls to the last (`pour`), how long each is in the air (`fall`), the heap at rest (`rest`), the first gone to the last (`stream`), a coin's way to the count (`fly`). */
export interface Times {
  pour: number;
  fall: number;
  rest: number;
  stream: number;
  fly: number;
}
export function timesOf(gold: number): Times {
  const v = grand(gold) ** 1.7;
  return { pour: 0.04 + 0.6 * v, fall: 0.24 + 0.24 * v, rest: 0.04 + 0.22 * v, stream: 0.06 + 1.5 * v, fly: 0.3 + 0.2 * v };
}
export const lasts = (t: Times): number => t.pour + t.fall + t.rest + t.stream + t.fly;

export interface Lying {
  kind: CoinKind;
  /** From the heap's middle, at size 1. */
  x: number;
  z: number;
  /** Its under side over the ground there. */
  y: number;
  yaw: number;
  /** It leans on its neighbours, radians. */
  tilt: number;
  /** Seconds: it leaves where it was earned, and it leaves for the count. */
  falls: number;
  goes: number;
  gold: number;
}

/** Bars there are of a fortune: a whole pyramid of them, or two end to end. */
const barsOf = (gold: number, n: number): number => (gold < 5000 || n < 40 ? 0 : gold < 15_000 ? 6 : gold < 50_000 ? 10 : 20);

/**
 * The heap of `n` pieces a sum lies in: bars in a pyramid in the middle of a fortune, coins in stacks round them, high in
 * the middle and single at the rim, a few leaning. `ok`: whether a stack may stand there (at size 1, from the middle).
 * Null: nowhere to lie (at sea). In the order they fall; the last to fall goes first.
 */
export function heapOf(gold: number, n: number, rnd: () => number, ok: (x: number, z: number) => boolean = () => true): Lying[] | null {
  const t = timesOf(gold), out: Lying[] = [];
  const lay = (kind: CoinKind, x: number, z: number, y: number, yaw: number, tilt = 0): void => void out.push({ kind, x, z, y, yaw, tilt, falls: 0, goes: 0, gold: 0 });
  let bars = barsOf(gold, n);
  const W = PIECE.bar.wide * 1.04, ends = bars === 20 ? [-BAR_LONG * 0.53, BAR_LONG * 0.53] : [0], rows = bars === 6 ? 3 : 4;
  if (bars && !ends.every((z) => ok(-W, z) && ok(W, z))) bars = 0;
  if (bars) for (let row = 0; row < rows; row++) for (const z of ends) for (let i = 0; i < rows - row; i++) lay('bar', (i - (rows - row - 1) / 2) * W, z, row * PIECE.bar.thick, (rnd() - 0.5) * 0.07);
  // Stacks on a honeycomb, the nearest first.
  const left = n - out.length, step = 0.4, places: { x: number; z: number; d: number }[] = [];
  for (let j = -9; j <= 9; j++)
    for (let i = -9; i <= 9; i++) {
      const x = (i + (j & 1) / 2) * step + (rnd() - 0.5) * 0.07, z = j * step * 0.87 + (rnd() - 0.5) * 0.07;
      if (bars && Math.abs(x) < (rows / 2) * W + 0.2 && Math.abs(z) < (ends.length * BAR_LONG) / 2 + 0.22) continue;
      if (ok(x, z)) places.push({ x, z, d: Math.hypot(x, z) + rnd() * 0.12 });
    }
  if (places.length === 0) return null;
  places.sort((a, b) => a.d - b.d);
  // (Lower round the bars, so they are seen over them.)
  const high = Math.max(1, Math.min(bars ? 6 : 10, left / 9)), near = bars ? 0.7 : 0;
  // As wide as it must be to hold them all.
  let heights: number[] = [];
  for (let wide = 0.25; wide < 5; wide += 0.12) {
    heights = places.filter((p) => p.d <= near + wide).map((p) => Math.max(1, Math.round(high * (1 - (Math.max(0, p.d - near) / wide) ** 1.3) * (0.7 + 0.6 * rnd()))));
    if (heights.reduce((a, b) => a + b, 0) >= left) break;
  }
  if (!heights.length) heights = [left];
  let put = 0;
  for (let i = 0; put < left; i = (i + 1) % heights.length) {
    // (Nowhere left to widen: the stacks go higher.)
    const p = places[i]!, big = gold >= 400 && i % 3 === 0, kind = big ? 'big' : 'coin', thick = PIECE[kind].thick;
    const h = Math.min(left - put, heights[i]!), base = out.filter((o) => o.kind !== 'bar' && o.x === p.x && o.z === p.z).length;
    const leans = h === 1 && base === 0 && rnd() < 0.3;
    for (let k = 0; k < h; k++) lay(kind, p.x, p.z, leans ? 0.05 : (base + k) * thick, rnd() * 6.28, leans ? 0.35 + rnd() * 0.3 : (rnd() - 0.5) * 0.05);
    put += h;
  }
  // The low ones fall first; the top ones go first, the bars last.
  const level = (o: Lying): number => o.y + (o.kind === 'bar' ? -1 : 0);
  out.sort((a, b) => level(a) - level(b) || rnd() - 0.5);
  const worth = out.reduce((s, o) => s + PIECE[o.kind].worth, 0), last = Math.max(1, out.length - 1);
  out.forEach((o, i) => {
    o.gold = (gold * PIECE[o.kind].worth) / worth;
    o.falls = t.pour * (i / last);
    // Faster and faster.
    const u = (last - i) / last;
    o.goes = t.pour + t.fall + t.rest + t.stream * (1 - (1 - u) ** 1.8);
  });
  return out;
}

/** The clinks of `n` coins home one after another: up a scale of five notes, two octaves for a fortune (semitones). */
const FIVE = [0, 2, 4, 7, 9] as const;
export function noteOf(i: number, n: number): number {
  const steps = Math.min(10, Math.max(2, n - 1)), k = Math.round((Math.min(i, n - 1) / Math.max(1, n - 1)) * steps);
  return FIVE[k % 5]! + 12 * Math.floor(k / 5) - 7;
}
