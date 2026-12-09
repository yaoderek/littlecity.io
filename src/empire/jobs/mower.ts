// The harvest's rules (design 10), without any drawing: the swing of the scythe and its rhythm, what a
// swing cuts, and what a mown square pays. Pure: time comes in through step(). src/empire/jobs/harvest.ts
// walks the player through the field and draws it.
//
//   a swing      a press (or a sideways sweep of a finger) swings the scythe: SWING.time seconds, the
//                blade passing the standing wheat in front at SWING.cutAt of the way
//   clean        a swing begun as the last one ends (from SWING.early before its end to SWING.late
//                after) is a clean stroke and takes two rows; any other takes one
//   the pay      a square pays 2 coins once its last row falls, 3 if every stroke in it was clean; each
//                square of a field once in a year of the empire's calendar

import { WHEAT_ROWS } from '@/gen/floor/gardens';
import { HARVEST } from '../tuning';

export const SWING = {
  /** Seconds a swing takes, and how far through it the blade passes the wheat. */
  time: 0.52,
  cutAt: 0.45,
  /** A swing begun this long before the last one ends (it waits for it) or this long after is clean. */
  early: 0.14,
  late: 0.25,
  /** A finger sweeping sideways this far (CSS pixels) is a swing. */
  sweep: 70,
} as const;

/** Coins for a mown square: clean all through, or not. */
export const SQUARE_PAY = { clean: HARVEST.clean, rough: HARVEST.square } as const;

export interface Mower {
  /** Seconds since the job began. */
  clock: number;
  /** The swing under way: when it began, and whether it is clean; null when the scythe is back. */
  swing: { at: number; clean: boolean; cut: boolean } | null;
  /** When the last swing ended (−∞ before the first). */
  lastEnd: number;
  /** A press during the end of a swing, waiting to swing at its end. */
  queued: boolean;
  /** A finger's sideways sweep so far. */
  sweep: number;
  strokes: number;
}

export type MowerEvent = { type: 'swing'; clean: boolean } | { type: 'cut'; rows: 1 | 2; clean: boolean } | { type: 'back' };

export function createMower(): Mower {
  return { clock: 0, swing: null, lastEnd: -Infinity, queued: false, sweep: 0, strokes: 0 };
}

/** One step: dt seconds; `go` is a press this frame, `dx` a finger's sideways movement (touch only). */
export function stepMower(m: Mower, dt: number, go: boolean, dx: number, touch: boolean): MowerEvent[] {
  const out: MowerEvent[] = [];
  m.clock += dt;
  let want = go;
  if (touch) {
    // A sweep of the finger sideways, either way, is a swing; turning back starts a new sweep.
    if (dx !== 0 && Math.sign(dx) !== Math.sign(m.sweep)) m.sweep = 0;
    m.sweep += dx;
    if (Math.abs(m.sweep) >= SWING.sweep) {
      m.sweep = 0;
      want = true;
    }
  }
  if (m.swing) {
    const into = m.clock - m.swing.at;
    if (!m.swing.cut && into >= SWING.time * SWING.cutAt) {
      m.swing.cut = true;
      out.push({ type: 'cut', rows: m.swing.clean ? 2 : 1, clean: m.swing.clean });
    }
    if (want && into >= SWING.time - SWING.early) m.queued = true;
    if (into >= SWING.time) {
      m.lastEnd = m.swing.at + SWING.time;
      m.swing = null;
      out.push({ type: 'back' });
      if (m.queued) {
        m.queued = false;
        begin(m, true, out);
      }
    }
    return out;
  }
  if (want) begin(m, m.clock - m.lastEnd <= SWING.late, out);
  return out;
}

function begin(m: Mower, clean: boolean, out: MowerEvent[]): void {
  m.swing = { at: m.clock, clean, cut: false };
  m.strokes++;
  out.push({ type: 'swing', clean });
}

/** How far through the swing now, 0 to 1 (0 when there is none). */
export function swingPhase(m: Mower): number {
  return m.swing ? Math.min(1, (m.clock - m.swing.at) / SWING.time) : 0;
}

/** What a square pays as its last row falls: by its strokes, and whether the field has squares left to pay this year. */
export function squarePay(allClean: boolean, paidThisYear: number, squares: number): number {
  if (paidThisYear >= squares) return 0;
  return allClean ? SQUARE_PAY.clean : SQUARE_PAY.rough;
}

/** Where the standing wheat begins in a cell (its z, world units), mown `cut` rows from the `from` side (0 north, 2 south). */
export function standingEdge(cellZ: number, cut: number, from: 0 | 2): number {
  return from === 0 ? cellZ + cut / WHEAT_ROWS : cellZ + 1 - cut / WHEAT_ROWS;
}
