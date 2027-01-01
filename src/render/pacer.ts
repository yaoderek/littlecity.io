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
//
// A browser may also hold frames back by itself, to save the battery: 30 a second, evenly, whatever is drawn. That is told by
// the time neither the card nor the page needs (`heldBack`); nothing is given for it, and it is taken for the screen it then is.

import { evenGaps, GOVERNOR, keenLevel, type Quality } from './quality';

export const PACER = {
  /** A refresh shorter than this (ms) is a fast screen's (over 83 a second). */
  fast: 12,
  /**
   * No frame is given more refreshes than fit in this (ms): 60 a second, or 58; and where the ink at half resolution is still too much for that, in this:
   * 45 and more. (It was 34 ms, 30 a second:
   * players with good cards on 144 Hz screens were kept at 36 by it for an hour. Softer and faster is what they want.)
   */
  slowest: 17.5,
  crawl: 22.5,
  /**
   * From a pace slower than the usual the usual one is tried again this often (ms), for ever, whatever the clocks say, and judged only after `warm`: a card
   * given little to do turns its clock down and takes a second or two to turn it up, and was found too slow in the first half of one.
   * (One fight of half a minute, and the rest of the visit was at 36 or 48.)
   */
  again: 30_000,
  warm: 2000,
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
  /** (Platform 39) From a level that looks as good as the sharpest, only with this much to spare: a fight takes the card about 1.9 times what calm sailing does (`roomFor`). */
  spare: 0.6,
  /**
   * A sharper level is new pictures on the card (177 MB of them for a 2560 x 1440 page at its sharpest): the frame they are
   * made in is 40 to 75 ms late whatever is drawn. It waits for a moment nothing moves, up to this many windows.
   */
  patience: 30,
  /**
   * Milliseconds nothing is judged after a change of level (buffers are made), and of pace alone; how soon a faster pace that
   * plainly fails is known to; and after ground was given before any is taken back, doubling each time to the last.
   */
  settle: 1000,
  turn: 250,
  glance: 400,
  hold: 20_000,
  longest: 160_000,
  /**
   * It begins at the usual pace, and goes to a faster one after `first` windows, later after `lull`. One that only the card's
   * clock denies is tried all the same, and if that was wrong not again for `dare` ms, four times as long each time. (The
   * clock says up to four times too much of a card with little to do: a laptop on its battery that could draw 60 a second
   * was kept at 40 by it for as long as the page was open.)
   */
  first: 4,
  dare: 60_000,
  /** Frames that came late say too much of what the card needs (a little late is a whole refresh): the leanest level that looks as good is tried at a faster pace when by them it would take at most this many frames' time. */
  may: 1.15,
  /** A pace faster than the usual is worth a few late frames, none of them longer than every frame at the usual one: this share. */
  swift: 0.08,
  /**
   * Less than a sharp picture at the usual pace (half-resolution ink, fewer pixels, 30 a second) is an attempt, as the
   * governor's: it was worth it if this share of the late frames is left, or a frame takes this much of its time. Two such
   * steps that were not are taken back, and none is made for `dare` ms, four times as long each time. (A Mac on a low battery
   * with a hundred jobs waiting: late whatever was drawn, and kept at 28 a second and its softest where 59 sharp ones were to be had.)
   */
  worth: 0.6,
  quicker: 0.85,
  tries: 2,
} as const;

/** The refreshes there are screens for, ms. */
const SCREENS = [240, 200, 165, 144, 120, 100, 90, 75, 60, 50, 30].map((hz) => 1000 / hz);
/** A gap further than this from a whole number of refreshes is not one of that screen's; and how many (this share) may be so. */
const ASTRAY = 0.3, ASTRAY_MOST = 0.1;
/**
 * The refresh (ms) that these gaps between frames are whole numbers of, or 0 if no screen's fits. A browser tells a refresh
 * a millisecond or two early or late (7, 9.6, 8.4 on a 120 Hz screen), and a page that cannot keep up misses some (8, 17, 25),
 * so no gap by itself says it: every screen there is, is held against all of them, and the one they lie nearest is taken.
 * (Found from the quickest quarter of the gaps, that mixture came out as 13.5 ms, a slow screen's: the pacer was off, and
 * the frames came as they liked, for as long as the page was open.)
 */
export function refreshOf(gaps: readonly number[]): number {
  let best = 0, least = Infinity;
  for (const r of SCREENS) {
    let off = 0, astray = 0;
    for (const g of gaps) {
      const d = Math.abs(g / r - Math.max(1, Math.round(g / r)));
      off += d;
      if (d > ASTRAY) astray++;
    }
    if (astray <= ASTRAY_MOST * gaps.length && off < least) [best, least] = [r, off];
  }
  if (best === 0) return 0;
  // (And exactly: all the time there was, by how many refreshes went by in it.)
  let all = 0, n = 0;
  for (const g of gaps) {
    all += g;
    n += Math.max(1, Math.round(g / best));
  }
  return all / n;
}

/** What a level's drawing costs beside another's: some that is the same at every level, the town's pixels, and the page's (dearer each). Measured on an M5 (docs/performance/03-iterations.md). */
export function drawCost(q: Quality, width: number, height: number): number {
  const page = (width * height * q.pixelRatio * q.pixelRatio) / 1e6;
  return 1.5 + 0.29 * page * q.superSample * q.superSample + (q.halfInk ? 0.6 : 0.75) * page;
}

/**
 * (Platform 39) The share of a frame the drawing may take, in quiet play, at a sharper level gone up to: 7.8 ms of sailing is
 * 14.4 in the Angler's fight (M5, 2560 x 1440, 1.5 samples a side; 9.9 and more than there is at 2). `above`: above the level
 * such a screen starts at; `back`: back to that one. Up is for good, then: no fight takes it down again.
 */
export const ROOM = { above: 0.5, back: 0.6 } as const;
/** Whether there is that much room at the level `to` (`start`: the one it starts at) for a card that takes `card` ms now. Where the card's time is not told, never above the start. */
export function roomFor(levels: readonly Quality[], from: number, to: number, start: number, card: number, due: number, width: number, height: number): boolean {
  if (!(card > 0)) return to >= start;
  return (card * drawCost(levels[to]!, width, height)) / drawCost(levels[from]!, width, height) <= (to < start ? ROOM.above : ROOM.back) * due;
}

/**
 * Whether the gaps can still be those of a screen known to be this one: a browser that tells one refresh early and the next
 * late, by turns (5 and 11.6 ms at 120 a second), reads like a quicker screen gap by gap, and not two by two.
 */
function stillThat(gaps: readonly number[], refresh: number): boolean {
  let off = 0, whole = 0;
  for (let i = 0; i < gaps.length; i++) {
    if (gaps[i]! >= 0.8 * refresh) whole++;
    if (i === 0) continue;
    const two = (gaps[i - 1]! + gaps[i]!) / refresh;
    off += Math.abs(two - Math.round(two));
  }
  return whole * 3 >= gaps.length && off <= 0.15 * gaps.length;
}

export interface Pacer {
  /** On a fast screen whose card tells its time: this, and not the governor, decides. */
  readonly on: boolean;
  /** Refreshes to a frame, and a refresh in milliseconds (0: not known yet). */
  readonly every: number;
  readonly refresh: number;
  /** The level it wants (an index into the levels it was given). */
  readonly level: number;
  /** Whether it is below the sharp levels, or the usual pace, and not yet known to be the better for it (not one to remember for the next visit). */
  readonly trying: boolean;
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
  /** The sharpest level it may choose from now on (./leeway.ts); one sharper than that now is left for it at once. */
  limit(sharpest: number): void;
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

interface Pace {
  level: number;
  every: number;
}

export function createPacer({ levels, level: first, sharpest = 0, width, height }: PacerOptions): Pacer {
  let level = first, every = 1, refresh = 0;
  /** Gaps between refreshes, until there are sixty to go by; another refresh they told of, and how often in a row; whether a second sixty agreed with the one now. */
  let beats: number[] = [], other = 0, times = 0, sure = false;
  let clock = 0, beatAt = NaN, drawnAt = NaN, gap = 0;
  /** The card's last times. This window: the page's own work, frames, their time, and how many were late for whom. */
  let card: number[] = [], work: number[] = [], gaps: number[] = [], frames = 0, sum = 0, forCard = 0, forPage = 0;
  /** The page's own work in the last frames, whatever was judged of them. */
  const works: number[] = [];
  let from = NaN, quietTill = 0, worse = 0, better = 0, holdTill = 0, hold: number = PACER.hold, told = false;
  /** Windows in a row with hardly a frame late; whether a faster pace was ever tried. One tried against the card's word: whether this one is, when the next may be, and how long the wait after one that failed. */
  let evenFor = 0, daring = false, dareAt = 0, dareAfter: number = PACER.dare, dared = false;
  /** Of the one being tried: what was before it, and windows it has held. And the level the last that held was held at. */
  let was: Pace = { level: first, every: 1 }, kept = 0, lean = 0;
  /** Gone below sharp at the usual pace (PACER.worth): from where, the frames there, and steps down that helped nothing. No such step before `keepTill`, and how long that is the next time. */
  let fell: { from: Pace; share: number; mean: number; vain: number; good: boolean } | null = null, keepTill = 0, keep: number = PACER.dare;
  /** How much longer than it must the card takes at this pace, for having time (found when a pace was given up: `expected`). */
  let eased = 1, expected = 0;

  const cost = (l: number): number => drawCost(levels[l]!, width, height);
  const most = (ms: number): number => Math.max(1, Math.floor(ms / refresh));
  const sharp = (q: Quality): boolean => !q.halfInk && !q.rough;
  /** The last of the sharp levels. */
  const leanest = (): number => Math.max(sharpest, levels.findLastIndex(sharp));
  /** Less than a sharp picture at the usual pace. */
  const poor = (p: Pace): boolean => !sharp(levels[p.level]!) || p.every > most(PACER.slowest);
  /**
   * The fewest refreshes a frame from `least` that a sharp level can be drawn in, and the sharpest such; then what is less than
   * sharp, or slower, but only from the usual pace: from a faster one the leanest sharp level is tried at that first. `ms`: a
   * frame's drawing at the level now.
   */
  const best = (ms: number, share: number, least: number): Pace => {
    const fits = (k: number, ok: (q: Quality) => boolean): number => levels.findIndex((q, l) => l >= sharpest && ok(q) && (ms * cost(l)) / cost(level) <= share * k * refresh);
    const usual = most(PACER.slowest), last = Math.max(usual, most(PACER.crawl));
    for (let k = Math.min(least, usual); k <= usual; k++) {
      const l = fits(k, k < usual ? keenLevel : sharp);
      if (l >= 0) return { level: l, every: k };
    }
    if (every < usual) return { level: leanest(), every: usual };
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
    gaps = [];
    frames = sum = forCard = forPage = 0;
    from = clock;
  };
  const change = (to: Pace, ms: number): number | null => {
    expected = to.every > every ? (ms * cost(to.level)) / cost(level) : 0;
    if (to.every < every) eased = 1;
    const moved = to.level !== level;
    ({ level, every } = to);
    card = [];
    worse = better = evenFor = 0;
    quietTill = clock + (moved ? PACER.settle : PACER.turn);
    fresh();
    return moved ? level : null;
  };
  /** Whether frames that came this long after each other did so by another's will: evenly, with time to spare for the card (its clock never says too little) and for the page. */
  const heldBack = (all: readonly number[]): boolean => {
    const s = [...all].sort((a, b) => a - b), least = GOVERNOR.heldClear * (s[s.length >> 1] ?? 0);
    return told && card.length >= 4 && at(card, 0.9) <= least && at(works, 0.9) <= least && evenGaps(s);
  };
  /** What the last sixty refreshes say of the screen. */
  const learn = (): void => {
    const seen = refreshOf(beats), same = refresh > 0 && (seen === 0 || seen < refresh * 0.96) && stillThat(beats, refresh);
    const held = refresh > 0 && seen > 1.5 * refresh && heldBack(beats);
    beats = [];
    if (seen === 0 && !same) return;
    if (same || (refresh > 0 && Math.abs(seen / refresh - 1) < 0.04)) {
      if (!same) refresh = refresh * 0.8 + seen * 0.2;
      sure = true;
      times = 0;
      return;
    }
    // Another screen is believed only when it stays: a quicker one soon, a slower one (or a page that misses most of them) later.
    times = Math.abs(seen / other - 1) < 0.04 ? times + 1 : 1;
    other = seen;
    if (sure && !held && times < (seen < refresh ? 3 : 8)) return;
    const slow = !(refresh > 0 && refresh < PACER.fast);
    refresh = seen;
    sure = false;
    times = 0;
    // (On a fast screen it begins at the usual pace, sixty or so a second, and even: the start is still coming in.)
    every = refresh < PACER.fast ? (slow ? most(PACER.slowest) : Math.min(every, most(PACER.crawl))) : 1;
    better = evenFor = lean = 0;
    daring = dared = false;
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
    get trying() {
      return fell !== null && !fell.good;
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
      works.push(ms);
      if (works.length > 20) works.shift();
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
        gaps.push(gap);
        if (gap > beat + 0.5 * refresh) {
          if (long) forPage++;
          else forCard++;
        }
      }
      // (A faster pace being tried that a frame in five misses is no pace: two seconds of uneven frames to find that out were seen.)
      const plain = daring && clock - from >= PACER.glance && forCard + forPage >= PACER.plain * frames;
      if ((!(clock - from >= PACER.window) && !plain) || frames < PACER.frames || card.length < 4) return null;
      const late = forCard / frames, held = forPage / frames, mean = sum / frames, by = at(card, 0.75), w = at(work, 1 - PACER.busy);
      const usual = every >= most(PACER.slowest), inTime = gaps.findLastIndex((g) => g <= (every + 0.5) * refresh);
      // (From the moment it begins every frame comes so; a card a little too slow has some in time between.)
      const theirs = usual && gaps.length - inTime > 5 && heldBack(gaps.slice(inTime + 1));
      fresh();
      if (expected > 0) {
        eased = Math.max(1, Math.min(3, by / expected));
        expected = 0;
      }
      const low = poor({ level, every });
      const tooMuch = late > (at(card, 0.9) <= PACER.clear * beat ? PACER.plain : usual && !low && !(daring && poor(was)) ? PACER.late : PACER.swift);
      if (tooMuch || held > PACER.busy) {
        better = evenFor = 0;
        // (Held back by the browser: what is drawn has nothing to do with it, and `learn` soon knows the pace.)
        if (theirs) return null;
        if (++worse < 2 && !plain && late < PACER.plain) return null;
        if (daring) {
          // It was the card, and a level that looks as good would leave it time: that one, at once. The first that by these
          // frames has room, or the last if it just might. (Tried at its sharpest alone, a laptop's own 120 Hz window stayed at
          // 60 a second, where 1.5 pixels a point sails at 117.)
          const took = Math.max(mean, beat), needs = (l: number): number => (took * cost(l)) / cost(level), last = levels.findLastIndex(keenLevel);
          const next = levels.findIndex((q, l) => l > level && keenLevel(q) && needs(l) <= PACER.fits * beat);
          const to = next >= 0 ? next : last > level && needs(last) <= PACER.may * beat ? last : -1;
          if (!usual && held <= PACER.busy && to >= 0) {
            kept = 0;
            return change({ level: to, every }, by);
          }
          // Back to what was even before it, as sharp as that was.
          daring = false;
          const slow = was.every > most(PACER.slowest);
          dareAt = clock + (slow ? PACER.again : dareAfter);
          if (!slow) dareAfter *= 4;
          if (held <= PACER.busy) lean = 0;
          return change({ level: Math.max(sharpest, was.level), every: was.every }, by);
        }
        if (low && fell) {
          if (late + held <= PACER.worth * fell.share || mean <= PACER.quicker * fell.mean) fell.vain = 0;
          else if (++fell.vain >= PACER.tries) {
            // Not the drawing: as it was.
            const { from: back } = fell;
            fell = null;
            keepTill = clock + keep;
            keep *= 4;
            return change({ level: Math.max(sharpest, back.level), every: back.every }, by);
          }
          fell.share = late + held;
          fell.mean = mean;
        }
        // No frame takes the card longer than they came one after another, whatever its clock says.
        const took = Math.min(tooMuch ? by : by / eased, mean);
        let to = best(took, PACER.fits, held > PACER.busy ? every + 1 : 1);
        // (A pace this level should have kept, and did not.)
        if (tooMuch) for (let share: number = PACER.fits; !less(to) && share > 0.2; share *= 0.92) to = best(took, share, 1);
        // (The ink at half resolution, or forty a second, is not for a few late frames.)
        if (poor(to) && !low) {
          if (late < PACER.plain || clock < keepTill) to = { level: leanest(), every };
          else fell = { from: { level, every }, share: late + held, mean, vain: 0, good: false };
        }
        // (Nor two steps of sharpness at once: one may do, and the clock that says two says too much.)
        if (late < PACER.plain && to.every === every && to.level > level + 1) to = { level: level + 1, every };
        if (!less(to)) return null;
        // (The slower pace at once. The sharper level it has time for is taken as any other, below: not now, with frames late already.)
        if (to.level < level) to = { level, every: to.every };
        holdTill = clock + (to.every > most(PACER.slowest) ? PACER.hold : hold);
        hold = Math.min(PACER.longest, hold * 2);
        return change(to, took);
      }
      worse = 0;
      if (daring && ++kept >= PACER.better) {
        daring = false;
        dareAfter = PACER.dare;
        if (!usual) lean = level;
      }
      if (!low && !daring) fell = null;
      if (low && fell) fell.good = true;
      if (late + held > (low ? PACER.swift : PACER.even)) {
        better = evenFor = 0;
        return null;
      }
      evenFor++;
      const least = Math.max(1, Math.ceil(w / (PACER.work * refresh)));
      const took = by / eased, quick = best(took, PACER.room, Math.min(every, least));
      const slow = every > most(PACER.slowest), may = (slow || every > least) && clock >= Math.max(dareAt, holdTill);
      // (A pace faster in one step, once it has been quiet for long.)
      if (may && !daring && evenFor >= (dared ? PACER.lull : PACER.first)) {
        was = { level, every };
        daring = dared = true;
        kept = 0;
        // (A stall that passed: back in one step.)
        const next = low && fell ? change({ level: Math.max(sharpest, fell.from.level), every: fell.from.every }, took) : change({ level: slow ? level : Math.max(level, lean, quick.every < every ? quick.level : 0), every: slow ? most(PACER.slowest) : every - 1 }, took);
        if (slow) quietTill = clock + PACER.warm;
        return next;
      }
      // (And a sharper level, one at a time: not on the way to a faster pace that would only take it back.)
      const to = best(took, keenLevel(levels[level]) && every >= most(PACER.slowest) ? PACER.spare : PACER.room, every);
      if (to.level >= level || to.every > every || (may && quick.every < every)) {
        better = 0;
        return null;
      }
      if (++better < PACER.better || clock < holdTill) return null;
      if (!calm && better < PACER.patience) return null;
      return change({ level: level - 1, every }, took);
    },
    placed(l) {
      level = l;
      card = [];
    },
    limit(to) {
      sharpest = to;
      if (level >= to) return;
      level = to;
      card = [];
      quietTill = clock + PACER.settle;
      fresh();
    },
    resized(w, h) {
      if (w === width && h === height) return;
      [width, height, card] = [w, h, []];
      lean = 0;
    },
  };
}
