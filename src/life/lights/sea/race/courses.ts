// The races of the Stacks (Sea 44): each course as it is laid through the real rocks of the chart: its racing line, the gates to
// sail between (two buoys each) lap by lap, who sails it, what falls on it, what it pays. All of it is fixed, the same every time,
// so it can be learnt. Pure data and what is read off it. Owner: Sea.

import type { P2 } from './course';
import { LINES } from './lines.data';
import { LONG } from './long.course';
import type { Maw } from './maw';
import type { Ways } from './pilot';
import type { Medal } from './prizes';

export type RaceId = 'stacks' | 'needle' | 'rockfall' | 'fire' | 'maw';
export type { Medal };
export const MEDALS: readonly Medal[] = ['bronze', 'silver', 'gold'];
export type Captain = 'marten' | 'oda' | 'finn' | 'pell' | 'brask';

export interface Rival extends Ways {
  who: Captain;
  /** Her sails (a dye of the Shop's: src/parts/actors/ships/empire/canvas.ts). */
  dye: number;
  /** A gun on her deck: she fires at whoever she can see (a race with `guns`). */
  gun?: true;
}

/** A rock that comes down once she is `on` points along the line: told `RACE.told` seconds ahead by dust and its shadow, and gone under again once the first boat is past `till`. */
export interface Fall {
  on: number;
  till: number;
  x: number;
  z: number;
  /** Half its width. */
  r: number;
  /** The ledge it breaks from, and how high that is over the sea. */
  from: readonly [x: number, y: number, z: number];
}

/** An arch of rock from cliff to cliff over the course: its two feet (columns), its crown's height. */
export interface Arch {
  a: P2;
  b: P2;
  high: number;
  thick: number;
}

/** People on a rock or a stand: where, how many, which way they look. */
export interface Crowd {
  x: number;
  z: number;
  n: number;
  to: P2;
}

export interface Course {
  id: RaceId;
  laps: number;
  /** 1 to 5. */
  danger: number;
  line: readonly P2[];
  /** The gates, the start (and finish) first; `half`: columns from the middle to a buoy; `u`: the way through, where the line does not tell it. */
  gates: readonly (P2 & { half: number; u?: readonly [number, number] })[];
  /** Each lap's gates in turn, the finish the last of the last. */
  way: readonly (readonly number[])[];
  rivals: readonly Rival[];
  falls: readonly Fall[];
  arches: readonly Arch[];
  crowds: readonly Crowd[];
  /** Where the boats lie once home, the first in at the first: off the line from its point `from`, out of the way of whoever still races. */
  rest: readonly (P2 & { from: number })[];
  /** Her place on the grid (0 to 2 the front row). */
  slot: number;
  /** Seconds a good line takes a sloop (`courses.test.ts` measures it): the medals are shares of its pace. */
  good: number;
  /** Guns are allowed: hits each rival takes before she goes down. */
  guns?: number;
  /** What wakes under the course. */
  maw?: Maw;
}

/** The medals' shares of a good line's pace. */
export const SHARE: Readonly<Record<Medal, number>> = { bronze: 0.85, silver: 0.95, gold: 1.02 };

const line = (flat: readonly number[]): P2[] => Array.from({ length: flat.length / 2 }, (_, i) => ({ x: flat[i * 2]!, z: flat[i * 2 + 1]! }));
const LAP = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;

export const COURSES: readonly Course[] = [
  {
    id: 'needle', laps: 2, danger: 1, line: line(LINES.needle), good: 72,
    gates: [
      { x: 612, z: 870.6, half: 4.2 }, { x: 638, z: 876.3, half: 3.4 }, { x: 659, z: 879.6, half: 3.4 }, { x: 670.4, z: 889, half: 3 }, { x: 653.4, z: 895.3, half: 2.8 },
      { x: 642.6, z: 902.8, half: 2.8 }, { x: 622, z: 907.4, half: 3.2 }, { x: 603, z: 900, half: 3 }, { x: 592.4, z: 877, half: 3 }, { x: 599.5, z: 868.2, half: 3 },
    ],
    way: [LAP, LAP],
    rivals: [
      { who: 'marten', kind: 'sloop', pace: 0.9, look: 10, dye: 1 },
      { who: 'finn', kind: 'sloop', pace: 0.83, look: 9, straight: 0.1, side: -1, dye: 4 },
      { who: 'pell', kind: 'whaler', pace: 0.97, look: 15, side: 0.8, dye: 6 },
      { who: 'oda', kind: 'catamaran', pace: 0.9, look: 8, dye: 2 },
    ],
    falls: [],
    arches: [
      { a: { x: 594.6, z: 890.2 }, b: { x: 606.2, z: 886.2 }, high: 6.2, thick: 1.5 },
      { a: { x: 635.6, z: 901.9 }, b: { x: 649.8, z: 906.4 }, high: 6.6, thick: 1.7 },
      { a: { x: 668.6, z: 873.9 }, b: { x: 662.4, z: 886.6 }, high: 7.4, thick: 1.8 },
    ],
    slot: 2,
    rest: [{ x: 673.3, z: 879.6, from: 152 }, { x: 649.3, z: 865.6, from: 146 }, { x: 656.3, z: 884.6, from: 150 }, { x: 636.3, z: 869.6, from: 144 }],
    crowds: [{ x: 598.5, z: 876.5, n: 5, to: { x: 612, z: 870 } }, { x: 621, z: 860, n: 6, to: { x: 620, z: 872 } }, { x: 619, z: 885, n: 5, to: { x: 616, z: 872 } }, { x: 662.5, z: 889, n: 4, to: { x: 670, z: 886 } }],
  },
  {
    id: 'rockfall', laps: 3, danger: 3, line: line(LINES.rockfall), good: 76,
    gates: [
      { x: 598.4, z: 979.4, half: 5 }, { x: 628, z: 975, half: 4.6 }, { x: 635, z: 1000, half: 6 }, { x: 617, z: 1005.3, half: 4.6 }, { x: 593, z: 991, half: 4.6 },
      { x: 652, z: 979.6, half: 6 }, { x: 646.4, z: 996.8, half: 6 },
    ],
    way: [[1, 2, 3, 4, 0], [1, 5, 6, 3, 4, 0], [1, 2, 3, 4, 0]],
    rivals: [
      { who: 'brask', kind: 'steamer', pace: 1.28, look: 10, rams: true, dye: 0 },
      { who: 'marten', kind: 'sloop', pace: 1, look: 10, dye: 1 },
      { who: 'pell', kind: 'whaler', pace: 0.87, look: 15, side: -0.8, dye: 6 },
      { who: 'finn', kind: 'sloop', pace: 0.9, look: 9, straight: 0.1, side: 1, dye: 4 },
    ],
    falls: [
      { on: 1, till: 34, x: 613.5, z: 975.6, r: 1.9, from: [606, 7.6, 969] },
      { on: 9, till: 90, x: 637.6, z: 990, r: 2, from: [626, 10, 993] },
      // (The gap closes before her on the second lap: the buoys lead round the outside.)
      { on: 45, till: 90, x: 631.6, z: 985.6, r: 2.3, from: [625.5, 10, 992] },
      { on: 46.5, till: 90, x: 636.2, z: 984.4, r: 2, from: [640.5, 6, 984] },
      { on: 55, till: 84, x: 655.5, z: 989, r: 2, from: [667.5, 7, 986] },
      { on: 91.5, till: 140, x: 610.5, z: 974.2, r: 1.8, from: [606, 7.6, 969] },
      { on: 93.5, till: 140, x: 619.6, z: 977, r: 1.8, from: [627, 9, 966] },
      { on: 101, till: 140, x: 633.2, z: 990, r: 1.9, from: [626, 10, 993] },
      { on: 110.5, till: 140, x: 622.5, z: 1003.8, r: 2, from: [625, 9, 996] },
    ],
    arches: [],
    slot: 2,
    rest: [{ x: 639.5, z: 967.2, from: 144 }, { x: 616.4, z: 961.5, from: 140 }, { x: 633.5, z: 966.8, from: 144 }, { x: 621.4, z: 967.4, from: 143 }],
    crowds: [{ x: 616, z: 984.5, n: 9, to: { x: 612, z: 975 } }, { x: 606, z: 966, n: 4, to: { x: 606, z: 976 } }, { x: 642, z: 984, n: 4, to: { x: 636, z: 986 } }],
  },
  {
    id: 'fire', laps: 3, danger: 4, line: line(LINES.fire), good: 91.3, guns: 2,
    gates: [
      { x: 714, z: 881, half: 4.6 }, { x: 693, z: 870.8, half: 4 }, { x: 679.3, z: 852.5, half: 3.3 }, { x: 693.6, z: 835.1, half: 4 },
      { x: 717.8, z: 824.5, half: 4 }, { x: 736.8, z: 837.3, half: 4 }, { x: 732.3, z: 854.1, half: 4 }, { x: 725.6, z: 867.2, half: 3.6 },
    ],
    way: [[1, 2, 3, 4, 5, 6, 7, 0], [1, 2, 3, 4, 5, 6, 7, 0], [1, 2, 3, 4, 5, 6, 7, 0]],
    rivals: [
      { who: 'brask', kind: 'steamer', pace: 1.36, look: 10, rams: true, dye: 0, gun: true },
      { who: 'marten', kind: 'sloop', pace: 0.95, look: 10, dye: 1 },
      { who: 'oda', kind: 'catamaran', pace: 1.05, look: 8, dye: 2, gun: true },
      { who: 'finn', kind: 'sloop', pace: 0.88, look: 9, straight: 0.1, side: 1, dye: 4 },
    ],
    falls: [], arches: [], slot: 2,
    rest: [{ x: 680.5, z: 873.3, from: 188 }, { x: 689, z: 877, from: 186 }, { x: 690.5, z: 857.5, from: 189 }, { x: 696, z: 863, from: 188 }],
    crowds: [{ x: 672.8, z: 853, n: 5, to: { x: 681, z: 853 } }, { x: 723, z: 836.5, n: 7, to: { x: 736, z: 836 } }],
  },
  {
    id: 'maw', laps: 3, danger: 5, line: line(LINES.maw), good: 81.4,
    gates: [
      { x: 586.1, z: 920.1, half: 4.6 }, { x: 571.3, z: 910.3, half: 4 }, { x: 571.6, z: 893, half: 4 }, { x: 584.4, z: 881.6, half: 3.2 },
      { x: 600.5, z: 888.6, half: 2.3 }, { x: 601.8, z: 908.5, half: 4 },
    ],
    way: [[1, 2, 3, 4, 5, 0], [1, 2, 3, 4, 5, 0], [1, 2, 3, 4, 5, 0]],
    rivals: [
      { who: 'marten', kind: 'sloop', pace: 0.91, look: 10, dye: 1 },
      { who: 'pell', kind: 'whaler', pace: 1.04, look: 13, side: 0.8, dye: 6 },
      { who: 'finn', kind: 'sloop', pace: 0.88, look: 9, straight: 0.1, side: -1, dye: 4 },
      { who: 'oda', kind: 'catamaran', pace: 0.97, look: 8, dye: 2 },
    ],
    falls: [], arches: [], slot: 2,
    rest: [{ x: 564.4, z: 895, from: 128 }, { x: 564, z: 906.5, from: 126 }, { x: 563.8, z: 915.8, from: 125 }, { x: 579, z: 927.5, from: 123 }],
    crowds: [{ x: 590.5, z: 889, n: 6, to: { x: 587, z: 904 } }, { x: 568.5, z: 923.5, n: 6, to: { x: 576, z: 915 } }],
    maw: {
      size: 1.45, head: { x: 587, z: 906, on: 43 }, angry: 82,
      // (Its feet stand in the pool, inside the course: there is water to pass on either side of whatever comes down.)
      limbs: [
        { foot: { x: 577, z: 900.5 }, up: [[2, 20], [43, 62], [83, 104]], blows: [{ on: 6, to: { x: 570, z: 900 } }, { on: 50, to: { x: 570.5, z: 895 } }, { on: 88.5, to: { x: 570.2, z: 902 } }] },
        { foot: { x: 581, z: 892 }, up: [[10, 28], [50, 68], [91, 109]], blows: [{ on: 13, to: { x: 574.5, z: 886 } }, { on: 52, sweep: [-3.4, -1.1] }, { on: 92, sweep: [-1.1, -3.4] }] },
        { foot: { x: 594.2, z: 906 }, up: [[21, 38], [61, 80], [104, 130]], blows: [{ on: 26.5, to: { x: 603, z: 904 } }, { on: 66.5, to: { x: 602.5, z: 907 } }, { on: 107.8, to: { x: 602.5, z: 904.5 } }] },
        { foot: { x: 582.5, z: 911 }, up: [[37, 60], [79, 100]], blows: [{ on: 41.5, to: { x: 575.5, z: 915 } }, { on: 82.5, to: { x: 575, z: 914 } }] },
        // The gap closes behind her on the last lap.
        { foot: { x: 607, z: 894.5 }, up: [[106, 125]], blows: [{ on: 107.5, to: { x: 599, z: 892.5 }, lies: 4 }] },
        { foot: { x: 595.5, z: 897.5 }, up: [[106, 125]], blows: [{ on: 107.5, to: { x: 604, z: 893 }, lies: 4 }] },
      ],
    },
  },
];
/** (2026-12-25, Derek on Rockfall: "it's genuinely not fun": the four before the long race are kept, sailed by their tests, and off the board.) */
/** What is on the board now: the one long race. */
export const BOARD: readonly Course[] = [LONG];
const ALL: readonly Course[] = [...BOARD, ...COURSES];
export const courseOf = (id: string): Course | null => ALL.find((c) => c.id === id) ?? null;

/** Seconds for a medal of a course. */
export const timeFor = (c: Course, m: Medal): number => Math.round((c.good / SHARE[m]) * 10) / 10;
/** The best medal a time takes, or null. */
export const medalFor = (c: Course, t: number): Medal | null => [...MEDALS].reverse().find((m) => t <= timeFor(c, m)) ?? null;

/** A gate as it comes in a race: which, how far along the line, and the way through it (a unit). */
export interface Mark extends P2 {
  gate: number;
  at: number;
  half: number;
  ux: number;
  uz: number;
}
const marksOf = new Map<Course, readonly Mark[]>();
/** Every gate of the race in turn, the last the finish. */
export function marks(c: Course): readonly Mark[] {
  let out = marksOf.get(c);
  if (out) return out;
  let from = 2;
  out = c.way.flat().map((gate) => {
    const g = c.gates[gate]!;
    // (The first time the line comes to it: on from the last one, till it leaves it again.)
    let at = from, near = Infinity;
    for (let i = Math.floor(from); i < c.line.length; i++) {
      const d = Math.hypot(c.line[i]!.x - g.x, c.line[i]!.z - g.z);
      if (d < near) [near, at] = [d, i];
      else if (near < 5 && d > near + 4) break;
    }
    from = at + 1;
    const [ux, uz] = wayAt(c.line, at);
    return { gate, at, x: g.x, z: g.z, half: g.half, ux, uz };
  });
  marksOf.set(c, out);
  return out;
}
/** The line's way at a point of it (a unit). */
export function wayAt(l: readonly P2[], i: number): [number, number] {
  const a = l[Math.max(0, Math.min(l.length - 2, i - 1))]!, b = l[Math.max(1, Math.min(l.length - 1, i + 1))]!, d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return [(b.x - a.x) / d, (b.z - a.z) / d];
}
/** Where the boats lie at the start: two rows behind the line, the rivals in turn and hers (the last of the list) at the course's own `slot`. */
export function grid(c: Course, n: number): (P2 & { heading: [number, number] })[] {
  const g = c.gates[0]!, [ux, uz] = wayAt(c.line, c.id === 'needle' ? 1 : 2);
  return Array.from({ length: n }, (_, k) => {
    const hers = Math.min(c.slot, n - 1), i = k === n - 1 ? hers : k >= hers ? k + 1 : k;
    const row = i < 3 ? 0 : 1, side = row === 0 ? (i - 1) * 3 : (i - 3.5) * 3.2, back = 3 + row * 5.6;
    return { x: g.x - ux * back - uz * side, z: g.z - uz * back + ux * side, heading: [ux, uz] };
  });
}
