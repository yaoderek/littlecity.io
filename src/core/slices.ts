// (Platform 33) How long a piece of work may take in one frame. The slices the game cuts its waiting work into (a preview, a
// dressing, chunks coming in) were each sized for a frame of 16.7 ms; on a screen of 120 or 144 Hz a frame is half that,
// and a slice of 3 to 5 ms on top of the frame's own work made it late. There the same work is cut finer: as much a second,
// in more frames. Pure. 1 (as written) unless the page says otherwise: in the Free game always.

const USUAL_MS = 1000 / 60;
let share = 1;

/** The page draws a frame every `ms` from now on (the pacer's beat); nothing said, or slower than 60 a second: the usual. */
export function framesOf(ms: number | undefined): void {
  share = ms !== undefined && ms > 0 ? Math.min(1, ms / USUAL_MS) : 1;
}

/** `ms` of a usual frame, in a frame as long as they are now. */
export const slice = (ms: number): number => ms * share;
