// Felling's rules (design 9: "an axe: swing on the beat, call timber"), without any drawing. Pure and
// deterministic: time comes in through stepAxe(). ./felling.ts draws them and makes their sounds.
//
//   chop    a press swings the axe; it bites the trunk AXE.impact seconds later. A beat after each
//           bite the tree creaks and sways away, and AXE.back seconds after the bite it has swayed back:
//           a bite then (within AXE.deep) is a deep cut, near it (AXE.fair) a fair one, anywhere else it
//           glances off. The first bite, or one after the tree has settled (AXE.settle past the sway),
//           starts the rhythm and is fair. The axe cannot be swung again until it is back over the
//           shoulder (AXE.recover after the press).
//   notch   each cut opens the notch by its depth (deep 1, fair 0.5, glance 0.15); at AXE.need the
//   groan   tree groans (AXE.groan seconds), then
//   lean    leans toward the one cutting it: AXE.lean seconds to step out of the way (a press to the side,
//           |moveX| over a half). Then it
//   fall    comes down (AXE.fall seconds, quicker as it goes) beside where the cutter stood, and
//   down    crashes. Done: the pay is by fellQuality.

import type { JobInput } from './types';

export const AXE = {
  /** Seconds from the press to the axe biting the trunk. */
  impact: 0.13,
  /** Seconds from the press before the axe can be swung again. */
  recover: 0.48,
  /** Seconds after a bite the tree creaks and starts to sway away. */
  creak: 0.32,
  /** Seconds after a bite the sway has come back: the beat to strike on. */
  back: 1.0,
  /** Within this many seconds of the beat a bite is deep; within `fair`, fair; else it glances. */
  deep: 0.11,
  fair: 0.25,
  /** Seconds past the beat after which the tree has settled and the next bite starts the rhythm again. */
  settle: 1.6,
  /** How far each kind of cut opens the notch, and how deep it must be for the tree to go. */
  depth: { deep: 1, fair: 0.5, glance: 0.15 },
  need: 5,
  /** What each kind of cut counts toward the quality of the fell. */
  worth: { deep: 1, fair: 0.6, glance: 0.2 },
  /** Seconds the tree groans, leans (the time to step aside) and falls. */
  groan: 0.9,
  lean: 1.7,
  fall: 1.5,
  /** The fell's quality is multiplied by this when the cutter did not step aside. */
  stood: 0.6,
  /** A stick or key this far to one side is a step aside. */
  aside: 0.5,
} as const;

export type Cut = 'deep' | 'fair' | 'glance';
export type AxePhase = 'chop' | 'groan' | 'lean' | 'fall' | 'down';

export interface Axe {
  phase: AxePhase;
  /** Seconds into the phase. */
  t: number;
  /** Seconds since the last press (Infinity: none yet), and whether its bite is still to come. */
  sinceSwing: number;
  pending: boolean;
  /** Seconds since the last bite (Infinity: none yet). */
  sinceCut: number;
  /** Whether the creak of the last bite has sounded, and the sway come back. */
  creaked: boolean;
  backed: boolean;
  /** How deep the notch is (AXE.need fells it). */
  notch: number;
  cuts: Cut[];
  /** Which way the cutter stepped (−1 left, 1 right), or 0: stood where they were. */
  stepped: -1 | 0 | 1;
}

export type AxeEvent =
  | { type: 'swing' }
  | { type: 'cut'; cut: Cut; notch: number }
  | { type: 'creak' }
  | { type: 'back' }
  | { type: 'groan' }
  | { type: 'lean' }
  | { type: 'stepped'; side: -1 | 1 }
  | { type: 'fall' }
  | { type: 'crash'; stood: boolean };

export function createAxe(): Axe {
  return { phase: 'chop', t: 0, sinceSwing: Infinity, pending: false, sinceCut: Infinity, creaked: true, backed: true, notch: 0, cuts: [], stepped: 0 };
}

/** How a bite `sinceCut` seconds after the last one cuts (Infinity: the first). */
export function cutAt(sinceCut: number): Cut {
  const off = sinceCut - AXE.back;
  // The first bite, or the tree long settled: it starts the rhythm.
  if (!Number.isFinite(sinceCut) || off > AXE.settle) return 'fair';
  const d = Math.abs(off);
  return d <= AXE.deep ? 'deep' : d <= AXE.fair ? 'fair' : 'glance';
}

/** The fell's quality, 0 to 1: how well each cut went, fewer cuts better, and whether the cutter stepped aside. */
export function fellQuality(a: Axe): number {
  if (a.cuts.length === 0) return 0;
  const mean = a.cuts.reduce((s, c) => s + AXE.worth[c], 0) / a.cuts.length;
  return Math.max(0, Math.min(1, mean * (a.stepped === 0 ? AXE.stood : 1)));
}

/**
 * How far the crown leans off upright now, 0 to 1 of a quarter turn (the fall), and the sway in radians a
 * cut sets going (a beat after the bite, away and back: positive is away from the cutter).
 */
export function treeTilt(a: Axe): { sway: number; fall: number } {
  if (a.phase === 'down') return { sway: 0, fall: 1 };
  if (a.phase === 'fall') return { sway: 0, fall: Math.min(1, (a.t / AXE.fall) ** 2.2) };
  if (a.phase === 'lean') return { sway: 0, fall: 0.04 + 0.05 * Math.min(1, a.t / AXE.lean) };
  if (a.phase === 'groan') return { sway: 0, fall: 0.04 * Math.min(1, a.t / AXE.groan) };
  const s = a.sinceCut;
  if (!Number.isFinite(s) || s < AXE.creak) return { sway: 0, fall: 0 };
  const big = 0.012 + 0.006 * Math.min(1, a.notch / AXE.need);
  const k = (s - AXE.creak) / (AXE.back - AXE.creak);
  // Away and back by the beat, then a small swing past and settling.
  const sway = k <= 1 ? Math.sin(Math.PI * k) * big : -Math.sin(Math.PI * (k - 1) * 1.2) * big * 0.3 * Math.exp(-(k - 1) * 2.4);
  return { sway, fall: 0 };
}

/** One step of `dt` seconds. */
export function stepAxe(a: Axe, input: JobInput, dt: number): AxeEvent[] {
  const out: AxeEvent[] = [];
  a.t += dt;
  a.sinceSwing += dt;
  a.sinceCut += dt;
  if (!a.creaked && a.sinceCut >= AXE.creak) {
    a.creaked = true;
    out.push({ type: 'creak' });
  }
  if (a.creaked && !a.backed && a.sinceCut >= AXE.back) {
    a.backed = true;
    out.push({ type: 'back' });
  }
  const set = (p: AxePhase): void => {
    a.phase = p;
    a.t = 0;
  };
  switch (a.phase) {
    case 'chop': {
      // The swing under way bites now (its own time: the press was `sinceSwing` ago).
      if (a.pending && a.sinceSwing >= AXE.impact) {
        a.pending = false;
        // The bite happened `late` seconds ago, within this step.
        const late = a.sinceSwing - AXE.impact;
        const cut = cutAt(a.sinceCut - late);
        a.cuts.push(cut);
        a.notch += AXE.depth[cut];
        a.sinceCut = late;
        a.creaked = a.backed = false;
        out.push({ type: 'cut', cut, notch: a.notch });
        if (a.notch >= AXE.need) {
          set('groan');
          out.push({ type: 'groan' });
          break;
        }
      }
      if (input.pressed && !a.pending && a.sinceSwing >= AXE.recover) {
        a.sinceSwing = 0;
        a.pending = true;
        out.push({ type: 'swing' });
      }
      break;
    }
    case 'groan':
      if (a.t >= AXE.groan) {
        set('lean');
        out.push({ type: 'lean' });
      }
      break;
    case 'lean':
      if (a.stepped === 0 && Math.abs(input.moveX) > AXE.aside) {
        a.stepped = input.moveX < 0 ? -1 : 1;
        out.push({ type: 'stepped', side: a.stepped });
      }
      if (a.t >= AXE.lean) {
        set('fall');
        out.push({ type: 'fall' });
      }
      break;
    case 'fall':
      // Still time to get out of the way in its first moment.
      if (a.stepped === 0 && a.t < AXE.fall * 0.35 && Math.abs(input.moveX) > AXE.aside) {
        a.stepped = input.moveX < 0 ? -1 : 1;
        out.push({ type: 'stepped', side: a.stepped });
      }
      if (a.t >= AXE.fall) {
        set('down');
        out.push({ type: 'crash', stood: a.stepped === 0 });
      }
      break;
    case 'down':
      break;
  }
  return out;
}
