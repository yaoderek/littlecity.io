// (Platform 22) The plan a behaviour last read, held weakly.
//
// A behaviour keeps the shape or dressing it last worked from, to know when a new one has come (`ctx.shape !==
// state.shape`: read the town again). Held as it was, a behaviour asleep far from the view (./focus.ts) never takes
// the new one, so it kept the plan of the moment it fell asleep alive: on the Empire's big world each was a whole
// joined shape or dressing (several MB, a walking graph of every dressed landmass), one per sleeping gull, boat or
// sheep, about 90 MB of the JS heap after a minute's sailing in the highlands. Held weakly, the check is the same
// (a plan still shown is alive, so it is found; one let go reads as not seen, which a new plan is anyway).

import { Turn } from './turns';

export type Seen<T extends object> = WeakRef<T> | null;

/** Remembers `x` as seen, without keeping it alive. */
export const seen = <T extends object>(x: T | null): Seen<T> => (x ? new WeakRef(x) : null);

/** `x` is the plan last seen (null is never seen). */
export const sawIt = <T extends object>(s: Seen<T>, x: T | null): boolean => !!s && !!x && s.deref() === x;

/**
 * (Platform 33) A new town is read by turns: every gull, pigeon, sheep and boat read it in the frame it came, one after
 * another, 13 ms of the frame after each house on a laptop saving its battery. None is in a hurry (a circle drifts to
 * its new middle over a second as it is): so many a frame, and the others fly on by the town they know. All at once
 * until the page says it is being played (./turns.ts).
 */
const reading = new Turn(1.5);
/** A new frame of life. */
export const newReading = (): void => reading.begin();
/** There is time left in this frame's turn, for one who reads in steps. */
export const moreToRead = (): boolean => reading.room();
/** It is this one's turn to read the new town (`s`: the one it knows; with none, now). */
export const turnToRead = <T extends object>(s: Seen<T>): boolean => s === null || reading.room();
