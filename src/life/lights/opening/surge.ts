// The sea that wrecks her (Home 13): where she is along her course, the swells she labours over, and the great
// wave that lifts her and carries her up onto the strand. Pure: a function of the film's clock and her course.
// Owner: Home.
//
// One continuous move, every frame following from the last (Derek, 2026-12-16: "you're sailing and then suddenly
// it jumps up and falls onto the shore"):
//
//   0 to 5 s      she labours in at a steady pace; swells overtake her from astern, each lifting her stern,
//                 then her bow, and setting her down on its back (her heave and pitch are the swells' own surface
//                 under her, not a rocking of their own)
//   4 to 5.4 s    a great wave rises astern of her, out of the swell, and closes on her
//   5 to 7 s      it lifts her: she is on its face, picked up and carried, surging forward faster and faster
//   7 s           it breaks at the water's edge (OPENING.strike): its lip throws forward, and the white water
//                 runs on up the strand carrying her; she slews round to lie as the wreck lies
//   7.45 s        the water drains from under her and she is set down on the sand, heeled; the mast cracks
//   8 to 9.4 s    the wave draws back down the strand to the sea, leaving foam lace that sinks into the sand
//
// Columns along the course (`s`): 0 her first place, `afloat` the water's edge, `length` where the wreck lies.

import { DOWN, ease, OPENING } from './beats';
import { BOW_REACH, type Course } from './course';

/** The film's seconds of the great wave: rising, risen, her lifted, it breaks, she is down, it draws back, gone. */
export const SURGE = { rise: 4.0, risen: 5.4, lift: 5.0, breaks: OPENING.strike, down: OPENING.strike + DOWN, ashore: 7.75, back: 7.9, gone: 9.4 } as const;
/** Her pace under sail before the wave takes her (a fraction of her run to the break, per second, worked out per course). */
const FAST = 6;
/** The swells that overtake her: columns apart, columns a second, height (world units), length (of the great wave's). */
export const SWELL = { apart: 6.5, speed: 3.6, height: 0.2, long: 0.62 } as const;
/** The great wave: height at its tallest (world units), and how far behind its crest its back runs (columns). */
export const GREAT = { height: 1.05, back: 3.2, front: 1.4 } as const;
/** Her middle rides this far ahead of the great wave's crest, on its face. */
const ON_FACE = 0.6;
/** How far up the strand past where she lies the white water runs (columns). */
export const RUN_UP = 1.6;

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));

/** A cubic Hermite from (t0, p0, v0) to (t1, p1, v1) at t: the value. */
function hermite(t: number, t0: number, p0: number, v0: number, t1: number, p1: number, v1: number): number {
  const h = t1 - t0, u = clamp((t - t0) / h);
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * v0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * h * v1;
}

/** Where she breaks (her middle when the wave breaks: her bow at the water's edge). */
export const breakAt = (c: Course): number => Math.max(0, c.afloat - BOW_REACH);

/** Her pace before the wave takes her, columns a second. */
export function paceOf(c: Course): number {
  // Five seconds at her own pace, then two from there to the break, entering at her pace and leaving at FAST: about
  // (pace + FAST) columns. So 5 pace + pace + FAST = the break.
  return Math.max(0.6, (breakAt(c) - FAST) / 6);
}

/** Columns along her course her middle is at `t` (smooth: her speed never jumps). */
export function sailAt(c: Course, t: number): number {
  const v = paceOf(c), b = breakAt(c);
  if (t <= SURGE.lift) return v * Math.max(0, t);
  if (t <= SURGE.breaks) return hermite(t, SURGE.lift, v * SURGE.lift, v, SURGE.breaks, b, FAST);
  if (t <= SURGE.ashore) return hermite(t, SURGE.breaks, b, FAST, SURGE.ashore, c.length, 0);
  return c.length;
}

/** The great wave now: its crest (columns along), height (world units), how far it has broken (0 to 1). */
export interface Great {
  crest: number;
  height: number;
  broken: number;
}

export function greatAt(c: Course, t: number, out: Great = { crest: 0, height: 0, broken: 0 }): Great {
  const her = sailAt(c, Math.min(t, SURGE.breaks));
  // It closes on her from astern (seven columns back as it rises) and is under her from when she is lifted.
  const behind = ON_FACE + 6.2 * (1 - ease((t - SURGE.rise) / (SURGE.lift + 0.45 - SURGE.rise)));
  out.crest = her - behind;
  if (t > SURGE.breaks) out.crest = breakAt(c) - ON_FACE + (t - SURGE.breaks) * FAST * 0.7;
  out.broken = clamp((t - SURGE.breaks) / 0.4);
  // Rising out of the swell, a little taller as it comes into the narrows, then gone into white water as it breaks.
  out.height = GREAT.height * ease((t - SURGE.rise) / (SURGE.risen - SURGE.rise)) * (0.88 + 0.12 * clamp((t - SURGE.lift) / 2)) * (1 - out.broken * out.broken);
  return out;
}

/** The height of a wave's profile `d` columns ahead of its crest (negative: behind), 0 to 1: a long back, a steep face. */
export function profile(d: number): number {
  if (d >= 0) return d >= GREAT.front ? 0 : 0.5 + 0.5 * Math.cos((d / GREAT.front) * Math.PI);
  return d <= -GREAT.back ? 0 : 0.5 + 0.5 * Math.cos((d / GREAT.back) * Math.PI);
}

/** The swells' crests now (columns along), with how tall each is (world units): the ones within reach of her. */
export function swellsAt(c: Course, t: number, heavy: number): { at: number; height: number }[] {
  const out: { at: number; height: number }[] = [];
  const her = sailAt(c, t);
  const lead = t * SWELL.speed;
  // (They are less once the great wave is up: it has drawn the sea into itself.)
  const h = SWELL.height * heavy * (1 - 0.6 * ease((t - SURGE.rise) / 1.2));
  if (h < 0.01) return out;
  for (let k = Math.floor((lead - (her + 9)) / SWELL.apart); k <= Math.ceil((lead - (her - 9)) / SWELL.apart); k++) {
    const at = lead - k * SWELL.apart;
    if (at < her - 9 || at > Math.min(her + 9, breakAt(c) + 1)) continue;
    out.push({ at, height: h });
  }
  return out;
}

/** The sea's surface (world units above its level) at `s` along her course, swells and the great wave together, with its slope. */
export function surfaceAt(c: Course, t: number, s: number, heavy: number, g: Great = greatAt(c, t)): { y: number; slope: number } {
  let y = 0, slope = 0;
  const e = 0.05;
  for (const w of swellsAt(c, t, heavy)) {
    // A swell is the great wave's shape, shorter (the same drawing, ./sea-art.ts, scaled SWELL.long along).
    const p = (d: number): number => profile(d / SWELL.long);
    y += w.height * p(s - w.at);
    slope += (w.height * (p(s - w.at + e) - p(s - w.at - e))) / (2 * e);
  }
  if (g.height > 0) {
    y += g.height * profile(s - g.crest);
    slope += (g.height * (profile(s - g.crest + e) - profile(s - g.crest - e))) / (2 * e);
  }
  return { y, slope };
}

/** The white water on the strand: how far up it has run (columns along, from the water's edge), and how much is left (1 to 0). */
export function runAt(c: Course, t: number): { from: number; to: number; left: number; back: number } {
  const edge = c.afloat;
  const top = c.length + RUN_UP;
  // Up the strand with the wave's last speed, slowing; then back down to the sea.
  const up = ease((t - SURGE.breaks) / (SURGE.back - SURGE.breaks));
  const back = ease((t - SURGE.back) / (SURGE.gone - SURGE.back - 0.4));
  const to = edge + (top - edge) * up - (top - edge) * 0.75 * back;
  return { from: edge - 2.5, to, left: t < SURGE.breaks ? 0 : 1 - ease((t - SURGE.back - 0.3) / (SURGE.gone - SURGE.back - 0.3)), back };
}
