// The ending's clock (Look 12), in seconds from her own view being left at the tower's foot. Pure.
//
//   night     the day goes down as the view climbs the tower: nobody fires, every window goes out
//   spark     the lamp: a breath of dark, the spark, the lamp catching (../../lighthouses/towers.ts LIGHTING is told from here)
//   ring      one ring of light leaves it: over the drowned field, over both walls, and on over the whole chart
//   home      it comes to her own beach, and her town's windows light as it passes
//   dawn      the morning comes up over the beach the game began on, the lit tower on the horizon

import { partPhases } from '@/life/signals';

export const END = { night: [0.4, 7.4], held: [2.6, 6.8], spark: 8.8, ring: 11.9, lands: 29, home: 35.4, dawn: [34.6, 45], length: 52 } as const;

export const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A smooth line through points in time: each a list of numbers at its second. Flat before its first and past its last. */
export function through(keys: readonly { readonly t: number; readonly v: readonly number[] }[], t: number): number[] {
  const n = keys.length, last = keys[n - 1]!;
  if (t <= keys[0]!.t) return [...keys[0]!.v];
  if (t >= last.t) return [...last.v];
  let i = 0;
  while (t >= keys[i + 1]!.t) i++;
  const a = keys[i]!, b = keys[i + 1]!, d = b.t - a.t, u = (t - a.t) / d;
  const slope = (k: number, c: number): number => (k === 0 || k === n - 1 ? 0 : (keys[k + 1]!.v[c]! - keys[k - 1]!.v[c]!) / (keys[k + 1]!.t - keys[k - 1]!.t));
  const u2 = u * u, u3 = u2 * u;
  return a.v.map((p, c) => p * (2 * u3 - 3 * u2 + 1) + slope(i, c) * d * (u3 - 2 * u2 + u) + b.v[c]! * (3 * u2 - 2 * u3) + slope(i + 1, c) * d * (u3 - u2));
}

/** How far out the ring is (columns); `far`: how far her own beach is from the tower. Always outward, and always where the view looks (./path.ts). */
export function ringAt(t: number, far: number): number {
  if (t <= END.ring) return 0;
  return Math.max(0, through([[END.ring, 0], [13.6, 40], [15.4, 100], [20, far * 0.275], [27, far * 0.69], [33.4, far - 45], [END.home, far], [END.home + 7, far + 620]].map(([s, r]) => ({ t: s!, v: [r!] })), t)[0]!);
}
/** How bright it is, and how far what it has not reached is dark. */
export const glowAt = (t: number): number => smooth(END.ring - 0.3, END.ring + 0.7, t) * (1 - smooth(END.home + 1.5, END.home + 6.5, t));
export const heldAt = (t: number): number => smooth(END.held[0], END.held[1], t) * (1 - smooth(END.home + 6, END.home + 7, t));

/** The hour the picture has at `t` (a phase of the day's loop), from the hour it was when she lit it: down to night, and on to the next morning. */
export function hourAt(t: number, from: number): number {
  const p = partPhases(), night = p.night.start + 0.2 * (p.night.end - p.night.start), late = p.night.end - 0.02 * (p.night.end - p.night.start), morning = MORNING();
  // (Lit before sunrise, it goes back the short way into the dark.)
  const dark = t < END.home ? from + (night - from) * smooth(END.night[0], END.night[1], t) : late;
  if (t < END.dawn[0]) return from > p.night.start && from < p.night.end ? from : dark;
  return late + (morning - late) * smooth(END.dawn[0], END.dawn[1] + 1.5, t);
}
/** The morning she comes home to: the sun just up and the world still gold; from there the game's own clock goes on into the day. */
export const MORNING = (): number => {
  const { start, end } = partPhases().dawn;
  return start + 0.66 * (end - start);
};
