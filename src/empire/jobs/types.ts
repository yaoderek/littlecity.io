// The jobs' own types on one world (docs/lights/CONTRACTS.md, Stage 1). Owner: Jobs.
//
// A job is a short, optional piece of work the player does from a person's own eyes (design 9). The
// frame (./frame.ts) runs one at a time and gives it a JobContext; the job pays through the empire's
// `jobPaid(job, quality, at)`, which says what was paid (less after a few goes in a town day: the Rules
// owner's taper). Nothing here reads the retired lattice build (src/empire/api.ts, src/empire/session).

import type { CellKey } from '@/core/grid';
import type { EyePose } from '@/render/api';

/** The jobs the frame may run (the first-person fishing, felling and harvest were deleted: Home 02b). */
// (Battle, Stage 5a, marked: 'flagship', the fleet's flagship at the helm with her guns: ./flagship.ts.)
// (Fighting 48: 'plane', one of her planes off her runway: src/life/lights/sky.)
export type JobId = 'helm' | 'cannon' | 'flagship' | 'plane';

/**
 * The part of the empire (src/empire/lights-api.ts, `Empire`) the jobs use. The real Empire satisfies it
 * as it is.
 */
export interface JobsEmpire {
  /** A job done well (`quality` 0 to 1) at a cell: pays gold or blocks by the job, less after a few goes; returns what was paid. */
  jobPaid(job: string, quality: number, at: CellKey): { gold: number; blocks: number };
  /**
   * A small place for the jobs' own state, saved in the empire's snapshot and given back on load (asked of
   * the Rules owner: docs/lights/requests/jobs.md). Without it the jobs keep it for the page's life.
   */
  kept?(owner: 'jobs'): Record<string, unknown>;
  /** The chapter (the hands wait for chapter 2's first morning), and what is held (with none of either, felling's hand calls). */
  readonly chapter?: number;
  readonly gold?: number;
  readonly blocks?: number;
  blockPrice?(n: number): number;
}

/** What the frame turns keys, mouse and touch into, once a frame. */
export interface JobInput {
  /** The main button, key (Space) or a touch on the right half: down now, went down this frame, came up this frame. */
  held: boolean;
  pressed: boolean;
  released: boolean;
  /** Look or aim: pointer movement this frame in CSS pixels (pointer lock on a desktop, a drag on touch). */
  dx: number;
  dy: number;
  /** Walk, steer or step aside: −1 to 1 each (WASD, arrows, or the left stick). */
  moveX: number;
  moveY: number;
  /** Voyage (Stage 2, marked): Space went down this frame (a key, not a click or a tap: the helm's eyes). */
  space?: boolean;
  /** Voyage (Stage 2, marked): E or Enter went down this frame (do the nearest thing in reach). */
  act?: boolean;
  /** Q went down this frame: the helm's look round the wonder in reach (src/empire/jobs/helm.ts). */
  look?: boolean;
  /** (Fighting 17) T went down this frame: the helm's target for her fleet (src/empire/jobs/helm.ts). */
  target?: boolean;
  /** (Fighting 36) Shift or Space is held (a missile's boost), and the mouse's button went down this frame (it goes off). */
  boost?: boolean;
  button?: boolean;
  /** (Fighting 48) The mouse's button or a finger off the stick is held (a plane's guns); Shift alone is held (her push: Space drops a bomb). */
  fire?: boolean;
  push?: boolean;
  /** Voyage (Stage 2, marked), a job with `freePointer`: a click or tap this frame (CSS pixels on the canvas), and the wheel's turn. */
  click?: { x: number; y: number } | null;
  wheel?: number;
}

export interface JobContext {
  readonly empire: JobsEmpire;
  /** Sets the eye the frame draws from. */
  eye(pose: EyePose): void;
  /** One short line at the bottom of the screen (already through t()), or none. */
  hint(text: string | null): void;
  /** A thing held up to the eye for a moment with a caption (a fish and its name; the timbers and how many). */
  show(what: { title: string; detail?: string }, seconds: number): void;
  /** Ends the job (the frame calls end()). */
  leave(): void;
}

/** One job. Registered with the frame; started from a hand button over a person or a thing that offers it. */
export interface Job<Target = unknown> {
  id: JobId;
  /** Voyage (Stage 2, marked): the cursor stays free (no pointer lock): drags look, clicks act (the helm). */
  readonly freePointer?: boolean;
  /** (Sea 26; Sea 31: the key is Escape) Left with a key: no Leave button with keys and a mouse; on a touch screen it stays. */
  readonly keyLeaves?: boolean;
  /** Called once: where the job happens. False: it cannot start there now. */
  start(ctx: JobContext, target: Target): boolean;
  /** Once a frame, with the clamped step in seconds. */
  step(dt: number, input: JobInput): void;
  end(): void;
  /** (Fighting 48) As it is left: the job she goes back to, straight from eye to eye (a plane off her carrier's deck: its helm). */
  then?(): { id: JobId; target: unknown } | null;
}
