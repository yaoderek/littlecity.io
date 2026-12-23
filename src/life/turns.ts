/**
 * (Platform 33) What is made the first time it comes near (a nation's harbour with its people and ships, a crowd in its
 * costumes) was made whole in the frame it woke in: 20 to 45 ms. A maker takes its `Turn` in each frame instead, a few
 * milliseconds, and goes on in the next. Things wake past the edge of the view (./focus.ts), so nobody sees them filled in.
 *
 * Until the page says it is being played (behind the loader, in the opening's film, in the tests, and always in the Free
 * game) all of it is made at once, as before.
 */
import { slice } from '@/core/slices';

let turns = false;

/** Whether what a `Turn` makes is made over several frames from now on. */
export function makeInTurns(on: boolean): void {
  turns = on;
}

export class Turn {
  private till = Infinity;
  private some = false;

  /** `ms`: how long this maker may take in a frame of 60 a second (less on a faster screen). */
  constructor(private readonly ms: number) {}

  /** A new frame. */
  begin(): void {
    this.till = turns ? performance.now() + slice(this.ms) : Infinity;
    this.some = false;
  }

  /** There is time for one more piece in this frame. (The first always: however slow the machine, it gets there.) */
  room(): boolean {
    if (this.some && this.till !== Infinity && performance.now() >= this.till) return false;
    this.some = true;
    return true;
  }
}
