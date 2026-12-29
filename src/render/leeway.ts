// (Platform 33) A step of sharpness for a few late frames, whoever was late. Owner: Render. The Empire's only. Pure: no
// Three.js, no DOM, no clock (it is fed the gaps between frames).
//
// A frame is the page's own work and then the card's, and a long one of the page's is shown in time if the card is quick
// after it. On a laptop saving its battery both run at half their speed: a town built in quickly at 2560 x 1440 had 2 % of
// its frames late (one or two a second, seen as a jerk) at one and a half samples a side, 0.7 % at one and a quarter, none
// at one; on the mains none at any. Neither who chooses the sharpness gave way for that: the governor (./quality.ts) asks
// for one long frame in ten, and the pacer (./pacer.ts) leaves the sharpness alone when it was the page that was late.
//
// So this counts late frames, whoever was late, and says how sharp the picture may be at most: a step less when there are
// more than a few, for as long as it helps. Only those the page's work left some time in: one that took the page longer than
// a frame has is late however little is drawn. It never goes below the levels beside which the sharpest is not seen to be
// more (`keenLevel`), it takes a step back that did not help, and after a quiet minute it lets the sharper one be tried
// again, waiting longer each time that was too soon. (It went on to one sample a pixel at first, and a town built in while
// the Mac was busy with something else had jagged lines for the rest of the visit.)

export const LEEWAY = {
  /** Milliseconds of frames judged together, and those left out after a change (its pictures are made). */
  window: 8000,
  settle: 1000,
  /** (Platform 39) Or judged after this long, where so many are late and the card needs this share of a frame or more: a fight too much for it is not waited out. */
  soon: 2000,
  many: 0.04,
  full: 0.9,
  /** A gap this many times what a frame is due in is a late frame; one over `pause` (ms) is a pause, not a frame. */
  late: 1.4,
  pause: 250,
  /** This share of frames late: a step is given. */
  give: 0.012,
  /** It helped if no more than this share of them are late after it. Two steps that did not are both taken back, and none is tried for `rest` ms. */
  helped: 0.6,
  tries: 2,
  rest: 300_000,
  /** Frames as good as never late (this share) for `quiet` ms: the sharper level may be tried again. Twice as long after each time that was too soon, to `longest`. */
  even: 0.003,
  quiet: 60_000,
  longest: 960_000,
  /** Only where a frame is due in no less than this (ms): at a faster pace the pacer gives ground its own way. */
  due: 14,
} as const;

export interface Leeway {
  /** The sharpest level that may be drawn (an index into the levels, 0 the sharpest). */
  readonly sharpest: number;
  /** Whether a step is only being tried (not one to remember for the next visit). */
  readonly trying: boolean;
  /**
   * One frame: `gap` milliseconds after the last, due in `due` (0: not known), of which the page's own work took `work`,
   * drawn at `level`; `card`: what the card takes for one (ms; 0: not told); `judge`: false while the start's load is still coming in. Returns whether `sharpest` changed.
   */
  frame(gap: number, due: number, work: number, level: number, judge: boolean, card?: number): boolean;
}

/** `sharpest`: the sharpest level there may ever be. `sharp`: whether a level is still a sharp picture (it goes no further). */
export function createLeeway(levels: number, sharpest: number, sharp: (level: number) => boolean): Leeway {
  let limit = sharpest;
  let time = 0, frames = 0, late = 0, skip: number = LEEWAY.settle;
  /** Steps being tried: the level and the share of late frames they began at, and how many. */
  let trying: { from: number; share: number; steps: number } | null = null;
  let resting = 0, still = 0, quiet: number = LEEWAY.quiet, risen = false;
  /** What a frame was due in: at another pace (the pacer's, a screen's, a browser's that saves the battery) the count begins again. */
  let pace = 0;
  const again = (): void => {
    time = frames = late = 0;
  };
  const allow = (level: number): boolean => {
    const moved = level !== limit;
    limit = level;
    skip = LEEWAY.settle;
    still = 0;
    again();
    return moved;
  };
  return {
    get sharpest() {
      return limit;
    },
    get trying() {
      return trying !== null;
    },
    frame(gap, due, work, level, judge, card = 0) {
      if (!judge || due < LEEWAY.due) {
        again();
        return false;
      }
      if (Math.abs(due / pace - 1) > 0.2) again();
      pace = due;
      if (gap > LEEWAY.pause) return false;
      if (skip > 0) {
        skip -= gap;
        return false;
      }
      resting = Math.max(0, resting - gap);
      time += gap;
      frames++;
      if (gap > LEEWAY.late * due && work < due) late++;
      if (time < LEEWAY.window && !(time >= LEEWAY.soon && card >= LEEWAY.full * due && late >= LEEWAY.many * frames)) return false;
      const share = late / frames, passed = time;
      again();
      if (trying) {
        const { from, share: before, steps } = trying;
        if (share <= before * LEEWAY.helped) trying = null;
        else if (steps < LEEWAY.tries && level + 1 < levels && sharp(level + 1)) {
          trying = { from, share: before, steps: steps + 1 };
          return allow(level + 1);
        } else {
          trying = null;
          resting = LEEWAY.rest;
          return allow(from);
        }
      }
      if (share >= LEEWAY.give) {
        still = 0;
        if (resting > 0 || level + 1 >= levels || !sharp(level + 1)) return false;
        // (It had been let go up again, and that was too soon.)
        if (risen) quiet = Math.min(LEEWAY.longest, quiet * 2);
        risen = false;
        trying = { from: limit, share, steps: 1 };
        return allow(level + 1);
      }
      still = share <= LEEWAY.even ? still + passed : 0;
      if (limit === sharpest || still < quiet) return false;
      risen = true;
      return allow(limit - 1);
    },
  };
}
