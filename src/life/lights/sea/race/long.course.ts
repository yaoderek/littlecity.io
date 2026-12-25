// The long race (Sea 44, second time): one run from the racers' dock through the whole of the Stacks to a finish out on the eastern sea,
// no stretch of it like another. The line, the two ways it parts into, and what lies along it: stacks to weave between, gusts to catch,
// water that runs, a ledge to leap from, and the rock that comes down as she passes. All of it is fixed, so it can be learnt. Every
// number along the line is a point of it (three columns apart). Pure data. Owner: Sea.
//
//   0–20      off the dock, round the first tower and out: wide, quick, five abreast
//   20–50     the slalom: outside one stack, inside the next, round two towers
//   50–88     two ways: through the Teeth (shorter, narrow) or round the outside (three gusts)
//   98–116    the Drum: a current runs round it and slings her out
//   120–132   white water between the towers, running to the ledge, and off it
//   147–170   the reach west: open water to pass in, boulders off the cliffs
//   174–200   under the arches, the cliffs coming down behind her
//   200–228   out: the open sea to the north, gusts from side to side
//   228–253   back in between the last towers, the biggest of them coming down
//   253–264   the last straight

import type { P2 } from './course';
import type { Arch, Course, Crowd, Rival } from './courses';
import { LINES } from './lines.data';
import type { Round } from './dash';

const line = (flat: readonly number[]): P2[] => Array.from({ length: flat.length / 2 }, (_, i) => ({ x: flat[i * 2]!, z: flat[i * 2 + 1]! }));
const MAIN = line(LINES.long), TEETH = line(LINES.teeth);
const at = (i: number): P2 => MAIN[i]!;
/** A gate across the line at a point of it, `half` columns to either buoy. */
const gate = (i: number, half: number): P2 & { half: number } => ({ ...at(i), half });
/** A spot beside the line: `side` columns to starboard. */
const beside = (l: readonly P2[], i: number, side: number): P2 => {
  const a = l[Math.max(0, i - 1)]!, b = l[Math.min(l.length - 1, i + 1)]!, d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: l[i]!.x - ((b.z - a.z) / d) * side, z: l[i]!.z + ((b.x - a.x) / d) * side };
};

/** Rock that comes down as she passes `on`: where from, where it lies then, half its width, seconds from its first crack to its breaking off, and how hard its wave pushes. */
export interface Slide {
  on: number;
  from: readonly [x: number, y: number, z: number];
  to: P2;
  r: number;
  wait: number;
  wave: number;
}
/** Water that runs: round a rock (`round`), or along the line from one point of it to another. */
export type Stream =
  | { round: P2; from: number; to: number; near: number; far: number; pull: number }
  | { round?: undefined; from: number; to: number; half: number; pull: number };

export interface LongCourse extends Course {
  /** The shorter way: off the line at `from`, back on it at `to`. */
  short: { from: number; to: number; line: readonly P2[] };
  stacks: readonly Round[];
  gusts: readonly P2[];
  streams: readonly Stream[];
  /** The ledge she leaps from: its lip, half its width, how far it runs up to it, how high the lip is, and how fast it throws her up. */
  leap: P2 & { at: number; half: number; run: number; high: number; up: number };
  slides: readonly Slide[];
}

const RIVALS: readonly Rival[] = [
  { who: 'marten', kind: 'sloop', pace: 0.985, look: 6, dye: 1 },
  { who: 'oda', kind: 'catamaran', pace: 0.955, look: 5.5, side: 0.7, dye: 2 },
  { who: 'finn', kind: 'sloop', pace: 0.97, look: 5, side: -0.8, straight: 0.1, dye: 4 },
  { who: 'brask', kind: 'steamer', pace: 0.94, look: 6.5, rams: true, dye: 0 },
];
const ARCHES: readonly Arch[] = [
  { a: { x: 624.6, z: 863 }, b: { x: 641, z: 868.2 }, high: 7.6, thick: 1.9 },
  { a: { x: 624, z: 843.5 }, b: { x: 639.5, z: 848 }, high: 7.4, thick: 1.8 },
  { a: { x: 620.8, z: 839.6 }, b: { x: 624.4, z: 826.6 }, high: 6.8, thick: 1.7 },
  { a: { x: 608.6, z: 826 }, b: { x: 615.6, z: 816.2 }, high: 7, thick: 1.7 },
];
const CROWDS: readonly Crowd[] = [
  { x: 598.5, z: 876.5, n: 5, to: { x: 612, z: 870 } }, { x: 621, z: 860, n: 6, to: { x: 620, z: 872 } }, { x: 619, z: 885, n: 5, to: { x: 616, z: 872 } },
  { x: 616, z: 984.5, n: 7, to: { x: 616, z: 976 } }, { x: 672, z: 801, n: 6, to: { x: 665, z: 793 } }, { x: 701, z: 801, n: 7, to: { x: 686, z: 803 } }, { x: 728, z: 815, n: 9, to: { x: 735, z: 826 } },
];

export const LONG: LongCourse = {
  id: 'stacks', laps: 1, danger: 3, line: MAIN, good: 100,
  gates: [
    gate(1, 7), gate(11, 4.4), gate(20, 4.4), gate(27, 3.6), gate(34, 3.6), gate(41, 3.4), gate(48, 3.4), gate(90, 6), gate(107, 5), gate(118, 5),
    gate(137, 5), gate(145, 4.4), gate(158, 5.5), gate(173, 4.6), gate(188, 3.2), gate(203, 5), gate(219, 5.5), gate(233, 4.6), gate(247, 4), gate(264, 7),
    // (The mouths of the two ways: marked, and neither owed.)
    gate(56, 4.6), { ...TEETH[4]!, half: 2.7, u: [0.94, 0.34] },
  ],
  way: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]],
  rivals: RIVALS, falls: [], arches: ARCHES, crowds: CROWDS, slot: 2,
  rest: [{ x: 776, z: 820, from: 265 }, { x: 776, z: 838, from: 265 }, { x: 782, z: 825, from: 265 }, { x: 782, z: 834, from: 265 }],
  short: { from: 50, to: 88, line: TEETH },
  stacks: [
    { ...beside(MAIN, 28, -4.6), r: 1.5 }, { ...beside(MAIN, 34, -4.8), r: 1.6 },
    { ...beside(TEETH, 6, -3.9), r: 1.4 }, { ...beside(TEETH, 8, 3.9), r: 1.3 }, { ...beside(TEETH, 11, -3.8), r: 1.5 }, { ...beside(TEETH, 14, 3.9), r: 1.4 }, { ...beside(TEETH, 17, -3.8), r: 1.3 },
  ],
  gusts: [
    beside(MAIN, 8, -1.8), beside(MAIN, 23, 1.6), beside(MAIN, 44, -1.4),
    beside(MAIN, 58, 2), beside(MAIN, 67, -2.2), beside(MAIN, 78, 1.8), beside(TEETH, 21, 0.6),
    beside(MAIN, 95, -2), beside(MAIN, 125, 2.4), beside(MAIN, 151, 2.6), beside(MAIN, 168, -2),
    beside(MAIN, 207, -2.4), beside(MAIN, 214, 2.6), beside(MAIN, 222, -2.4), beside(MAIN, 242, 1.6), beside(MAIN, 257, -2.4),
  ],
  streams: [
    { round: { x: 738, z: 975 }, from: 99, to: 117, near: 7, far: 21, pull: 4.4 },
    { from: 119, to: 132, half: 6, pull: 3.4 },
  ],
  leap: { ...at(132), at: 132, half: 2.9, run: 5.5, high: 1.5, up: 6 },
  slides: [
    // The reach: boulders off the cliffs, told by their shadows, landing beside the line.
    { on: 146.5, from: [706, 9, 872], to: beside(MAIN, 155, 1.4), r: 1.6, wait: 1.5, wave: 0.7 },
    { on: 151.5, from: [677, 8, 895], to: beside(MAIN, 160, -2.2), r: 1.6, wait: 1.5, wave: 0.7 },
    // The arches: each cliff goes as she has passed under it, and its wave carries her on; between them a block comes down ahead.
    { on: 176.2, from: [641, 9.5, 868.5], to: { x: 637.6, z: 866.4 }, r: 2, wait: 0.5, wave: 1.3 },
    { on: 176.6, from: [625, 9.5, 863], to: { x: 627.4, z: 864.6 }, r: 1.7, wait: 0.9, wave: 1 },
    { on: 176, from: [625, 9, 855], to: { x: 627.4, z: 851 }, r: 1.4, wait: 1.2, wave: 0.6 },
    { on: 183.4, from: [638.5, 9, 849], to: { x: 636, z: 846.8 }, r: 1.9, wait: 0.5, wave: 1.3 },
    { on: 184.4, from: [624.5, 8.5, 845], to: { x: 626.4, z: 845.4 }, r: 1.5, wait: 0.9, wave: 1 },
    { on: 185, from: [625, 10, 826], to: { x: 623.4, z: 829.4 }, r: 1.2, wait: 1.2, wave: 0.6 },
    { on: 189.6, from: [620, 8.5, 840], to: { x: 618, z: 836.8 }, r: 1.6, wait: 0.5, wave: 1.3 },
    { on: 196.2, from: [608, 8, 827], to: { x: 611, z: 827 }, r: 1.3, wait: 0.5, wave: 1.4 },
    { on: 199.5, from: [612, 8.5, 814], to: { x: 608.4, z: 812.8 }, r: 1.7, wait: 0.6, wave: 1.2 },
    // The last tower: one ahead, one behind.
    { on: 242.5, from: [722.5, 11, 831], to: { x: 720.6, z: 827.8 }, r: 1.4, wait: 1.2, wave: 0.7 },
    { on: 253, from: [729, 8, 818.5], to: { x: 731, z: 821.6 }, r: 1.6, wait: 0.4, wave: 1.4 },
  ],
};
