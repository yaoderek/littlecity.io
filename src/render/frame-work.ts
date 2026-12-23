// (Platform 23) One frame's spare time, shared by the big world's work that may wait: a dressing handed on to life a
// few systems a frame, the rules' look at it, the chunks streamed in, big pieces built a step at a time, pools packed.
// Each had a budget of its own (5, 5, 6 ms …), and in a busy frame of sailing all of them ran, on top of the frame's
// own work: frames of 30 to 45 ms. Now each asks its `FrameShare` what is left of the frame's FRAME_WORK_MS, counted
// from `frameBegins` (the start of main.ts's frame), and waits for a later frame when nothing is; but never more than
// WAIT_MAX frames in a row, so all of it still goes on (at the least a share every third frame).
//
// Until a frame has begun (the tests, a view drawn without main.ts's loop) every share is its own whole budget, as
// before.

import { slice } from '@/core/slices';

/**
 * Milliseconds of a frame's own JS after which the work that may wait, waits. (Platform 33: 8, from 12. What comes
 * after it in the frame, the drawing itself, takes 5 more, and a refresh is 16.7: at 12 a frame with work was always late. A shorter
 * frame's share of it, and of each worker's own: src/core/slices.ts.)
 */
export const FRAME_WORK_MS = 8;
/** Frames a worker may be made to wait in a row: on the next it takes its own budget whatever the frame has spent. */
export const WAIT_MAX = 2;

let began = NaN;

/** The frame has begun (main.ts, first thing in each animation frame). */
export function frameBegins(now: number = performance.now()): void {
  began = now;
}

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
    const left = slice(FRAME_WORK_MS) - (now - began);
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
