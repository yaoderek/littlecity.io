// (Platform 36) Which graphics level a machine finds for itself, in play. Owner: Platform. The Empire's only. Pure: no
// Three.js, no DOM, no clock (it is fed the frames).
//
// A frame is the page's own work and then the card's, and either may be the slow one: a new laptop with a small card, an old
// one with a good card. Each has its half of the table (./levels.ts):
//   - the card's: how sharp, the pencil marks, the clouds. The governor and the pacer (./quality.ts, ./pacer.ts) find how sharp
//     the picture can be, as they always did; the rest of the card's half follows the sharpness they have come to and stayed at.
//   - the page's (PAGE_LINES): people, small life, how far the full detail reaches, how often what stands still is looked at.
//     That is judged here, by the page's own work in the frames.
// Down in two or three seconds, a level at a time; up seldom, and only where the level above, by what it was seen to save, has
// room. So it never goes up only to come down again, and each time it had to all the same, it waits twice as long.

import { detailFor, GRAPHICS, type Detail, type Graphics } from './levels';

export const AUTO = {
  /** Milliseconds of frames judged together, on this many at the fewest, and what is left out after a change. */
  window: 1000,
  fewest: 12,
  settle: 1200,
  /** The page has had too much when its work in one frame in four is over this share of a frame's time ... */
  slow: 0.72,
  /** ... so many windows in a row (one, when the usual frame's work alone is more than all the time there is). */
  slowWindows: 2,
  /** A level up where that work would be at most this share, by what the step down was seen to save (`guess`: not seen), so many windows in a row. */
  room: 0.5,
  guess: 1.35,
  fastWindows: 12,
  /** After a level up that had to be taken back: no other for this long, doubling each time to the last. */
  hold: 60_000,
  longest: 960_000,
  /** No frame is asked to come sooner than this (ms): sixty a second is all the page gives anything up for. */
  due: 1000 / 60,
  /** A sharpness must have stayed this long before the rest of the card's half follows it. */
  stay: 2000,
  /** A gap longer than this is a pause, not a frame. */
  pause: 250,
} as const;

/** The page's half of the table; the rest is the card's. */
const PAGE_LINES = ['near', 'coarse', 'shadeEvery', 'people', 'life', 'tiny', 'amount', 'more', 'turns'] as const satisfies readonly (keyof Detail)[];

/** What is given when the card has come to one level and the page to another. */
export function detailOf(card: Graphics, page: Graphics, phone: boolean): Detail {
  const c = detailFor(card, phone), p = detailFor(page, phone);
  return card === page ? c : { ...c, ...Object.fromEntries(PAGE_LINES.map((k) => [k, p[k]])) };
}

const rank = (g: Graphics): number => GRAPHICS.indexOf(g);
export const lower = (a: Graphics, b: Graphics): Graphics => (rank(a) <= rank(b) ? a : b);

/** What a browser says of the machine, before anything is drawn. */
export interface Machine {
  phone: boolean;
  /** Processor cores and gigabytes, where told (navigator.hardwareConcurrency, deviceMemory: 8 at most). */
  cores?: number;
  memory?: number;
}

/** The page's level to begin at: only a start, the frames say the rest. (No machine begins at Ultra: it is found to have the room.) */
export function firstPage({ phone, cores = 8, memory = 8 }: Machine): Graphics {
  if (cores <= 2 || memory <= 2) return 'low';
  return phone || cores <= 4 || memory <= 4 ? 'medium' : 'high';
}

export interface Auto {
  readonly card: Graphics;
  readonly page: Graphics;
  /** The lower of the two: what the menu says it is now. */
  readonly now: Graphics;
  /** What changed last, in plain words, for the line at `?fps`; '' if nothing has. */
  readonly last: string;
  /**
   * One frame: `gap` ms after the last, the page's own work in it (`work`), what a frame is due in (`due`, 0: not known) and
   * the card's level its sharpness now stands for. `judge`: false while the start's load is coming in, an edit is being worked
   * out or a film plays. Returns whether either half changed.
   */
  frame(gap: number, work: number, due: number, sharp: Graphics, judge: boolean): boolean;
  /** Memory is short (a phone): the page's half a level down, and it does not go up again. */
  short(): boolean;
}

export function createAuto(card: Graphics, page: Graphics): Auto {
  let last = '', works: number[] = [], time = 0, quiet = 0, slow = 0, fast = 0;
  let most: Graphics = 'ultra', wait = 0, hold: number = AUTO.hold, rose = false;
  /** By the level gone down from: how many times the work after it the work before was. */
  const saved = new Map<Graphics, number>();
  let measuring: { from: Graphics; work: number } | null = null;
  let wants = card, wanted = 0;
  const to = (g: Graphics, why: string): true => {
    last = `${why}, ${page} to ${g}`;
    page = g;
    works = [];
    time = slow = fast = 0;
    quiet = AUTO.settle;
    return true;
  };
  return {
    get card() {
      return card;
    },
    get page() {
      return page;
    },
    get now() {
      return lower(card, page);
    },
    get last() {
      return last;
    },
    short() {
      if (page === 'low') return false;
      most = GRAPHICS[rank(page) - 1]!;
      return to(most, 'memory short');
    },
    frame(gap, work, due, sharp, judge) {
      if (gap > AUTO.pause) return false;
      let changed = false;
      wait = Math.max(0, wait - gap);
      // The card's half follows a sharpness that stays.
      if (sharp !== wants) [wants, wanted] = [sharp, 0];
      else wanted += gap;
      if (wants !== card && wanted >= AUTO.stay) {
        last = `card ${rank(wants) < rank(card) ? 'slow' : 'has room'}, ${card} to ${wants}`;
        card = wants;
        changed = true;
      }
      if (!judge) {
        works = [];
        time = 0;
        return changed;
      }
      if (quiet > 0) {
        quiet -= gap;
        return changed;
      }
      time += gap;
      works.push(work);
      if (time < AUTO.window || works.length < AUTO.fewest) return changed;
      const s = works.sort((a, b) => a - b), usual = s[s.length >> 1]!, much = s[Math.floor(s.length * 0.75)]!, all = Math.max(AUTO.due, due);
      works = [];
      time = 0;
      if (measuring) {
        saved.set(measuring.from, Math.max(1.05, measuring.work / Math.max(0.1, usual)));
        measuring = null;
      }
      if (much > AUTO.slow * all) {
        fast = 0;
        if (++slow < AUTO.slowWindows && usual <= all) return changed;
        if (page === 'low') return changed;
        measuring = { from: page, work: usual };
        if (rose) {
          wait = hold;
          hold = Math.min(AUTO.longest, hold * 2);
          rose = false;
        }
        return to(GRAPHICS[rank(page) - 1]!, 'page slow');
      }
      slow = 0;
      const up = GRAPHICS[rank(page) + 1];
      if (!up || rank(up) > rank(most) || wait > 0 || much * (saved.get(up) ?? AUTO.guess) > AUTO.room * all) {
        fast = 0;
        return changed;
      }
      if (++fast < AUTO.fastWindows) return changed;
      rose = true;
      return to(up, 'page has room');
    },
  };
}
