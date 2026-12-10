// A load the trader bought, carried aboard (CONTRACTS Stage 3), as a plain account. Owner: Towns. Pure.
//
// The rules' gathering has two stops: the producer (the crates are picked up there) and the shore (they go
// aboard her). The town's people walk it (./towns.system.ts, through the town's board) and tell this account
// at each stop; with nobody to carry, the crates go along at a walk's pace all the same. Each stop is told to
// the rules exactly once (`carried(id, stop)`), in order; the gold and `traded` come with the last. Whatever
// happens (the hands called away, the page closing), `finish` tells the rest at once: nothing is lost.

import type { Gathering } from '@/empire/lights-api';

/** A walk's pace (columns a second) and the pause at each stop, for crates going along with nobody to carry them. */
export const LOAD_PACE = 0.8;
export const LOAD_PAUSE = 0.7;
/** Before the first stop with nobody to carry: the crates being made ready (seconds). */
export const LOAD_READY = 2.5;
/** A load never takes longer than this (seconds): told in full and done. */
export const LOAD_LIMIT = 240;

export class LoadPlay {
  private told = new Set<number>();
  /** Seconds since it began. */
  age = 0;
  done = false;
  /** Crates put aboard so far. */
  aboard = 0;

  constructor(
    readonly g: Gathering,
    private from: { x: number; z: number },
    private to: { x: number; z: number },
    private tell: (id: number, stop: number) => void,
  ) {}

  get stops(): number {
    return Math.max(1, this.g.stops.length);
  }

  /** The rules are told of stop `i` (and every one before it not yet told). True if this told the last. */
  reached(i: number): boolean {
    if (this.done) return false;
    const last = this.stops - 1;
    for (let k = 0; k <= Math.min(i, last); k++) {
      if (this.told.has(k)) continue;
      this.told.add(k);
      this.tell(this.g.id, k);
    }
    if (i >= last) this.done = true;
    return this.done;
  }

  /** A crate goes aboard (the first hand at the shore tells the last stop). */
  crateAboard(): void {
    this.aboard++;
  }

  /** Every stop not yet told, told now (called away, or too long): the pay arrives. */
  finish(): void {
    this.reached(this.stops - 1);
  }

  /** Seconds, with nobody to carry, at which each stop is reached. */
  get alongAt(): number[] {
    const walk = Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z) / LOAD_PACE;
    return this.stops === 1 ? [LOAD_READY] : [LOAD_READY, LOAD_READY + LOAD_PAUSE + walk];
  }

  /** Steps the account. `alone`: nobody carries it (the stops are reached on the clock). */
  step(dt: number, alone: boolean): void {
    if (this.done) return;
    this.age += dt;
    if (alone) {
      this.alongAt.forEach((t, i) => {
        if (this.age >= t && !this.told.has(i)) {
          if (i === this.stops - 1) this.crateAboard();
          this.reached(i);
        }
      });
    }
    if (this.age >= LOAD_LIMIT) this.finish();
  }
}
