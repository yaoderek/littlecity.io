// (Platform 33) An even beat on a screen faster than 60 a second. Owner: Render. The Empire's only. Pure: no Three.js, no DOM,
// no clock of its own (it is fed the screen's refreshes, the page's work and the card's).
//
// On a 120 Hz screen a refresh is 8.3 ms, on a 144 Hz one 6.9. A picture that takes 7.5 is ready for one, late for the
// next: 8, 17, 8, 8, 17 ms, ninety a second that look worse than sixty even ones. And the governor (./quality.ts), which
// knows only that one frame in ten was long, took the sharpness down for it, a step at a time with a hitch at each,
// whether the drawing had been late or the page's own work.
//
// Here every frame is given a whole number of refreshes, the same for each (`every`), and the sharpest level that can be
// drawn in them: every refresh if a level that is still sharp allows it, every second otherwise. What counts is whether
// frames come late, and whose fault it was. When it was the card's, frames come as fast as it can draw them, and that is
// what a frame takes it; the level to go to is worked out from there, so none is tried only to see it is too slow. The
// card's own clock says whether there is room to go back (it cannot say more: with frames on each other's heels it counts
// the wait for the one before, twice the drawing, and a card with little to do slows down to spare the battery, twice
// again: measured on an M5). When it was the page's own work, the sharpness is left alone. It acts only on a screen faster
// than PACER.fast, and only where the browser tells the card's time; everywhere else the governor decides, as ever.

import type { Quality } from './quality';

export const PACER = {
  /** A refresh shorter than this (ms) is a fast screen's (over 83 a second). */
  fast: 12,
  /** No frame is given more refreshes than fit in this (ms): 60 a second, or 58; and where the ink at half resolution is still too much for that, in this: 30. */
  slowest: 17.5,
  crawl: 34,
  /** Milliseconds judged together, on this many frames at the fewest. */
  window: 1000,
  frames: 20,
  /** This share of frames late for the card: too much is drawn. A second window of it is waited for, unless it is over the second share. */
  late: 0.03,
  plain: 0.2,
  /**
   * The card's clock only ever says too much (the header). When it says a frame is drawn in this share of its time, a few
   * late ones are not the card's: the browser's, another program's. Then it is asked for `plain` of them. (Two late frames
   * in sixty, twice, took a 2560 x 1440 town from its sharp picture to half-resolution ink for forty seconds.)
   */
  clear: 0.8,
  /** This share of frames late for the page's own work (a frame's work over `work` of its time): a slower pace. */
  busy: 0.12,
  work: 0.8,
  /** A level is gone down to when it would be drawn in this share of a frame, by how fast the card was drawing them. */
  fits: 0.86,
  /** Ground is taken back after this many windows with hardly a frame late (this share), when by the card's clock the drawing would take at most this share of a frame. */
  better: 5,
  /** A faster pace only after this many: a lull between two clicks is not a quiet town, and going there and back is two seconds of uneven frames. */
  lull: 12,
  even: 0.015,
  room: 0.86,
  /**
   * A sharper level is new pictures on the card (177 MB of them for a 2560 x 1440 page at its sharpest): the frame they are
   * made in is 40 to 75 ms late whatever is drawn. It waits for a moment nothing moves, up to this many windows.
   */
  patience: 30,
  /** Milliseconds nothing is judged after a change (buffers are made), and after ground was given before any is taken back, doubling each time to the last. */
  settle: 1000,
  hold: 20_000,
  longest: 160_000,
} as const;

/** What a level's drawing costs beside another's: some that is the same at every level, the town's pixels, and the page's (dearer each). Measured on an M5 (docs/performance/03-iterations.md). */
export function drawCost(q: Quality, width: number, height: number): number {
  const page = (width * height * q.pixelRatio * q.pixelRatio) / 1e6;
  return 1.5 + 0.29 * page * q.superSample * q.superSample + (q.halfInk ? 0.6 : 0.75) * page;
}

export interface Pacer {
  /** On a fast screen whose card tells its time: this, and not the governor, decides. */
  readonly on: boolean;
  /** Refreshes to a frame, and a refresh in milliseconds (0: not known yet). */
  readonly every: number;
  readonly refresh: number;
  /** The level it wants (an index into the levels it was given). */
  readonly level: number;
  /** A refresh of the screen, at `now`: whether a frame is drawn at it. */
  beat(now: number): boolean;
  /**
   * The frame begun at the last beat: the page's own work in the one before (ms). `busy`: an edit was worked out in it (a long
   * one says nothing of the pace then). `judge`: false while the start's load is still coming in. `calm`: nothing moves, and
   * nobody is at it. Returns the level to change to, or null.
   */
  drawn(work: number, busy: boolean, judge: boolean, calm?: boolean): number | null;
  /** The card's time for a frame drawn at the level now (ms). */
  card(ms: number): void;
  /** What nine frames in ten of the last twenty took it at most (ms; 0: not told, or too few yet). */
  readonly cardTime: number;
  /** Another's word: the view is drawn at this level now (the governor's, while this is off). */
  placed(level: number): void;
  /** The page's size (CSS pixels) as it is now. */
  resized(width: number, height: number): void;
}

const at = (xs: readonly number[], q: number): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))]! : 0;
};

export interface PacerOptions {
  /** Sharpest first (./quality.ts), the one it starts at, and the sharpest it may choose. */
  levels: readonly Quality[];
  level: number;
  sharpest?: number;
  width: number;
  height: number;
}

export function createPacer({ levels, level: first, sharpest = 0, width, height }: PacerOptions): Pacer {
  let level = first, every = 1, refresh = 0;
  /** Gaps between refreshes, until there are sixty to go by; another refresh they told of, and how often in a row; whether a second sixty agreed with the one now. */
  let beats: number[] = [], other = 0, times = 0, sure = false;
  let clock = 0, beatAt = NaN, drawnAt = NaN, gap = 0;
  /** The card's last times. This window: the page's own work, frames, their time, and how many were late for whom. */
  let card: number[] = [], work: number[] = [], frames = 0, sum = 0, forCard = 0, forPage = 0;
  let from = NaN, quietTill = 0, worse = 0, better = 0, holdTill = 0, hold: number = PACER.hold, told = false;
  /** How much longer than it must the card takes at this pace, for having time (found when a pace was given up: `expected`). */
  let eased = 1, expected = 0;

  type Pace = { level: number; every: number };
  const cost = (l: number): number => drawCost(levels[l]!, width, height);
  const most = (ms: number): number => Math.max(1, Math.floor(ms / refresh));
  /** The fewest refreshes a frame from `least` that a sharp level can be drawn in, and the sharpest such; then what is less than sharp. `ms`: a frame's drawing at the level now. */
  const best = (ms: number, share: number, least: number): Pace => {
    const fits = (k: number, ok: (q: Quality) => boolean): number => levels.findIndex((q, l) => l >= sharpest && ok(q) && (ms * cost(l)) / cost(level) <= share * k * refresh);
    const usual = most(PACER.slowest), last = Math.max(usual, most(PACER.crawl));
    for (let k = Math.min(least, usual); k <= usual; k++) {
      const l = fits(k, (q) => !q.halfInk && !q.rough);
      if (l >= 0) return { level: l, every: k };
    }
    for (let k = usual; k <= last; k++) {
      const l = fits(k, (q) => !q.rough);
      if (l >= 0) return { level: l, every: k };
    }
    const l = fits(last, () => true);
    return { level: l >= 0 ? l : levels.length - 1, every: last };
  };
  const less = (to: Pace): boolean => to.every > every || (to.every === every && to.level > level);
  const fresh = (): void => {
    work = [];
    frames = sum = forCard = forPage = 0;
    from = clock;
  };
  const change = (to: Pace, ms: number): number | null => {
    expected = to.every > every ? (ms * cost(to.level)) / cost(level) : 0;
    if (to.every < every) eased = 1;
    const moved = to.level !== level;
    ({ level, every } = to);
    card = [];
    worse = better = 0;
    quietTill = clock + PACER.settle;
    fresh();
    return moved ? level : null;
  };
  /**
   * The refresh that sixty gaps are whole numbers of, near `r`: their time by how many went by in them. A browser tells a
   * refresh a millisecond or two early or late (7, 9.6, 8.4 on a 120 Hz screen), so no gap by itself says it.
   */
  const folded = (r: number): number => {
    const all = beats.reduce((a, g) => a + g, 0);
    for (let i = 0; i < 6; i++) r = all / beats.reduce((n, g) => n + Math.max(1, Math.round(g / r)), 0);
    return r;
  };
  /**
   * What the last sixty refreshes say of the screen. (By the quickest quarter of them alone it was read as 7.4 to 8.2 ms
   * where it was 8.33, and once as under 5.9: three refreshes to a frame, 40 a second for twenty seconds.)
   */
  const learn = (): void => {
    const quick = at(beats, 0.25), same = refresh > 0 && quick <= refresh * 1.4 ? folded(refresh) : 0;
    const agrees = same > 0 && Math.abs(same / refresh - 1) < 0.04, seen = agrees ? same : folded(quick);
    beats = [];
    if (agrees) {
      refresh = refresh * 0.8 + seen * 0.2;
      sure = true;
      times = 0;
      return;
    }
    // Another screen is believed only when it stays: a quicker one soon, a slower one (or a page that misses most of them) later.
    times = Math.abs(seen / other - 1) < 0.04 ? times + 1 : 1;
    other = seen;
    if (sure && times < (seen < refresh ? 3 : 8)) return;
    refresh = seen;
    sure = false;
    times = 0;
    every = refresh < PACER.fast ? Math.min(every, most(PACER.crawl)) : 1;
  };

  const on = (): boolean => told && refresh > 0 && refresh < PACER.fast;
  return {
    get on() {
      return on();
    },
    get every() {
      return every;
    },
    get refresh() {
      return refresh;
    },
    get level() {
      return level;
    },
    get cardTime() {
      return card.length < 4 ? 0 : at(card, 0.9);
    },
    beat(now) {
      clock = now;
      const g = now - beatAt;
      beatAt = now;
      if (g > 2 && g < 100 && beats.push(g) >= 60) learn();
      if (every > 1 && now - drawnAt < (every - 0.5) * refresh) return false;
      gap = now - drawnAt;
      drawnAt = now;
      return true;
    },
    card(ms) {
      told = true;
      card.push(ms);
      if (card.length > 20) card.shift();
    },
    drawn(ms, busy, judge, calm = true) {
      if (!judge || !on() || clock < quietTill) {
        fresh();
        return null;
      }
      const beat = every * refresh;
      const long = ms > PACER.work * beat;
      if (gap < 250 && !(busy && long)) {
        frames++;
        sum += gap;
        work.push(ms);
        if (gap > beat + 0.5 * refresh) {
          if (long) forPage++;
          else forCard++;
        }
      }
      if (!(clock - from >= PACER.window) || frames < PACER.frames || card.length < 4) return null;
      const late = forCard / frames, held = forPage / frames, mean = sum / frames, by = at(card, 0.75), w = at(work, 1 - PACER.busy);
      fresh();
      if (expected > 0) {
        eased = Math.max(1, Math.min(3, by / expected));
        expected = 0;
      }
      const tooMuch = late > (at(card, 0.9) <= PACER.clear * beat ? PACER.plain : PACER.late);
      if (tooMuch || held > PACER.busy) {
        better = 0;
        if (++worse < 2 && late < PACER.plain) return null;
        // As fast as they came is as fast as it can (if it was the card that was late).
        const took = tooMuch ? Math.min(by, mean) : by / eased;
        let to = best(took, PACER.fits, held > PACER.busy ? every + 1 : 1);
        // (A pace this level should have kept, and did not.)
        if (tooMuch) for (let share: number = PACER.fits; !less(to) && share > 0.2; share *= 0.92) to = best(took, share, 1);
        if (!less(to)) return null;
        // (The slower pace at once. The sharper level it has time for is taken as any other, below: not now, with frames late already.)
        if (to.level < level) to = { level, every: to.every };
        holdTill = clock + hold;
        hold = Math.min(PACER.longest, hold * 2);
        return change(to, took);
      }
      worse = 0;
      if (late + held > PACER.even) {
        better = 0;
        return null;
      }
      const took = by / eased, to = best(took, PACER.room, Math.max(1, Math.min(every, Math.ceil(w / (PACER.work * refresh)))));
      if (less(to) || (to.level === level && to.every === every)) {
        better = 0;
        return null;
      }
      if (++better < PACER.better || clock < holdTill) return null;
      // (A pace faster in one step, once it has been quiet for long; a level sharper one at a time.)
      if (to.every < every && better < PACER.lull) return null;
      const next = to.every < every ? to : { level: level - 1, every };
      if (next.level !== level && !calm && better < PACER.patience) return null;
      return change(next, took);
    },
    placed(l) {
      level = l;
      card = [];
    },
    resized(w, h) {
      if (w === width && h === height) return;
      [width, height, card] = [w, h, []];
    },
  };
}
