// (Platform 23) One frame's spare time, shared by the big world's work that may wait: a dressing handed on to life a
// few systems a frame, the rules' look at it, the chunks streamed in, big pieces built a step at a time, pools packed.
// Each had a budget of its own (5, 5, 6 ms …), and in a busy frame of sailing all of them ran, on top of the frame's
// own work: frames of 30 to 45 ms. Now each asks its `FrameShare` what is left of the frame's FRAME_WORK_MS, counted
// from `frameBegins` (the start of main.ts's frame), and waits for a later frame when nothing is; but never more than
// WAIT_MAX frames in a row, so all of it still goes on (at the least a share every third frame).
//
// Until a frame has begun (the tests, a view drawn without main.ts's loop) every share is its own whole budget, as
// before.
//
// (Platform 33) What is left of a frame depends on what its ordinary work takes, and that on the machine: a Mac on its
// battery runs at half its speed, and there every edit's work on top made the frame late, while on the mains more would
// have fitted. So main.ts says when each stage of the frame begins (`frameStage`) and when its work is done (`frameEnds`),
// and the time from each stage to the end, in the quicker of the last frames (those with nothing extra in them), is kept
// back for what is still to come.
//
// (Fighting 58) On a machine that cannot keep up, a fight always has more of it waiting than there is time for, and each frame was made
// longer by all of it that would fit. There `capSpare` gives it a fixed time a frame, whatever the frame has left; who has waited longest goes first.

import { slice } from '@/core/slices';

/**
 * Milliseconds of a frame's own JS after which the work that may wait, waits. (Platform 33: 8, from 12. What comes
 * after it in the frame, the drawing itself, takes 5 more, and a refresh is 16.7: at 12 a frame with work was always late. A shorter
 * frame's share of it, and of each worker's own: src/core/slices.ts.)
 */
export const FRAME_WORK_MS = 8;
/** Frames a worker may be made to wait in a row: on the next it takes its own budget whatever the frame has spent. */
export const WAIT_MAX = 2;

/** What a frame at 60 a second has for the page's own work, ms: the rest goes to Chrome's (laying it out, handing it to the card). */
const FRAME_MS = 1000 / 60, KEPT_MS = 2.4;
/** The stages of a frame: its start, life, what comes after life (the preview), the drawing. */
export type Stage = 0 | 1 | 2 | 3;
const STAGES = 4;
/** Frames remembered, and which of them, the quickest first, tells what the ordinary work takes; how often it is looked up. */
const PAST = 60, ORDINARY = 0.3, LOOKED_UP = 10;

let began = NaN;
let stage: Stage = 0;
const from = new Float64Array(STAGES), past = Array.from({ length: STAGES }, () => new Float64Array(PAST)), toCome = new Float64Array(STAGES).fill(NaN);
const sorted = new Float64Array(PAST);
let frames = 0;

/** Milliseconds of this frame spent on what may wait, how deep in it we are, and the most it may have (Infinity: what the frame has left). */
let extra = 0, deep = 0, cap = Infinity;
/** All the work that may wait has so long a frame from now on. */
export function capSpare(ms: number): void {
  cap = ms;
}
/** Does a piece of the work that may wait: not what a frame ordinarily takes. */
export function inSpare<T>(run: () => T): T {
  const t = performance.now();
  deep++;
  try {
    return run();
  } finally {
    if (--deep === 0) extra += performance.now() - t;
  }
}

/** The frame has begun (main.ts, first thing in each animation frame). */
export function frameBegins(now: number = performance.now()): void {
  began = now;
  begun++;
  stage = 0;
  from.fill(NaN);
  from[0] = now;
  extra = 0;
}

/** The frame's next stage begins. */
export function frameStage(next: Stage, now: number = performance.now()): void {
  stage = next;
  from[next] = now;
}

/** The frame's work is done. */
export function frameEnds(now: number = performance.now()): void {
  for (let s = 0; s < STAGES; s++) past[s]![frames % PAST] = now - from[s]!;
  frames++;
  if (frames < PAST || frames % LOOKED_UP !== 0) return;
  for (let s = 0; s < STAGES; s++) {
    sorted.set(past[s]!);
    toCome[s] = sorted.sort()[Math.floor(PAST * ORDINARY)]!;
  }
}

/** Forgets what frames took (the tests; a page whose frames are another length now). */
export function forgetFrames(): void {
  frames = 0;
  toCome.fill(NaN);
  began = NaN;
}

/** Milliseconds of this frame that its ordinary work leaves for what may wait, from `now` (Infinity: no frame has begun). */
export function frameLeft(now: number = performance.now()): number {
  if (Number.isNaN(began)) return Infinity;
  if (cap !== Infinity) return cap - extra;
  const rest = toCome[stage]!;
  if (Number.isNaN(rest)) return slice(FRAME_WORK_MS) - (now - began);
  // (A machine whose ordinary frame is longer than a refresh shows one at every second or third: up to that one, then.)
  const beat = slice(FRAME_MS), beats = Math.max(1, Math.ceil((toCome[0]! + KEPT_MS / 2) / beat));
  return beat * beats - KEPT_MS - (now - began) - rest;
}

/**
 * (Platform 38) Till when `who`, a piece of waiting work, may go on in this frame: `ms` of it, or what the frame has left. With nothing left
 * one of those who ask gets `least` in each frame, in turn, and the others wait (what is returned is `now` or before: do nothing). Each with
 * its own few milliseconds on top of a full frame, they were a second or two of late frames after every great blast.
 */
export function workTill(who: string, ms: number, least: number, now = performance.now()): number {
  const left = frameLeft(now);
  if (cap !== Infinity && left > 0) return now + Math.min(ms, left);
  if (left >= least) return now + Math.min(slice(ms), left);
  const mine = waits.get(who), n = mine && mine.frame >= begun - 1 ? mine.n : 0;
  if (served === begun || [...waits].some(([other, w]) => other !== who && w.frame >= begun - 1 && w.n > n)) {
    waits.set(who, { n: n + 1, frame: begun });
    return now;
  }
  served = begun;
  waits.delete(who);
  return now + slice(least);
}
/** The frame's number, and the one in which one was let go on last; how often each has been refused in a row, and when last (one that asks no more is not waited for). */
let begun = 0, served = -1;
const waits = new Map<string, { n: number; frame: number }>();

/** One worker's share of each frame's spare time. */
export class FrameShare {
  private waited = 0;
  /**
   * `ms`: the most it takes in a frame (its own budget, as before). `need`: the least left of the frame worth starting
   * in (one piece that cannot stop part way, such as the rules' look of 3 to 5 ms, needs its length). `waitMax`:
   * frames it may be made to wait in a row (WAIT_MAX unless said).
   */
  constructor(
    readonly ms: number,
    readonly need = 1,
    readonly waitMax = WAIT_MAX,
  ) {}

  /**
   * Milliseconds it may spend now, from `now`: what is left of the frame (at most its own `ms`), or 0 to wait for a
   * later frame. After `waitMax` frames waited in a row, its whole `ms`.
   */
  budget(now: number = performance.now()): number {
    const own = slice(this.ms);
    if (Number.isNaN(began)) return own;
    const left = frameLeft(now);
    // (What it has is small, and one that asks late in the frame would find it spent every time.)
    if (cap !== Infinity && left < this.need && this.waited < 3 * this.waitMax) {
      this.waited++;
      return 0;
    }
    if (left >= this.need) {
      this.waited = 0;
      return Math.min(own, left);
    }
    if (this.waited >= this.waitMax) {
      this.waited = 0;
      return own;
    }
    this.waited++;
    return 0;
  }
}
