// Where the World Tree's wood runs (World 20). Owner: World. Pure.
//
// The recipe (../world-tree.ts) builds its bones by this: blocks nobody sees, which a shot meets, which fall, and which carry its
// gardens and homes. The tree that is seen (./wood.ts, ./leaves.ts) is drawn over them by the same tables.
// Places here are the tree's own map's columns and levels; `T` turns them into units about its foot.

import { CELL_H } from '@/core/grid';

export type At = readonly [x: number, y: number, z: number];
export type P3 = [number, number, number];

/** Its map (the chart's slot), and its middle. */
export const ACROSS = 80, C = (ACROSS - 1) / 2;
/** The trunk's bones: six square to SPLIT, four to NARROW, two to the HEAD and on through the crown to TOP. */
export const T0 = 37, T1 = 42, SPLIT = 30, NARROW = 38, HEAD = 46, TOP = 55;
/** The rock it stands on (level), and the stone's tone its bones are told by: nothing else of it is arches of that tone. */
export const ROCK = 12, BONE = 6;

/** The roots, as the rock ridges run: bearing in degrees (0 east, 90 south), length, height at the trunk, curl. */
export const ROOTS = [
  [40, 27, 11, 0.025], [-12, 25, 10, -0.03], [22, 20, 7, 0.04], [75, 22, 6, 0.04], [112, 24, 8, -0.03],
  [150, 26, 9, 0.03], [190, 25, 10, -0.03], [228, 27, 11, 0.025], [262, 22, 8, 0.035], [300, 26, 10, -0.03], [338, 21, 7, 0.04],
] as const;
/** A root's line `t` columns out: off the middle (x, z), and how high its ridge is there (levels). */
export function rootAt([deg, len, h0, curl]: (typeof ROOTS)[number], t: number): P3 {
  const s = Math.max(0, (t - 4) / (len - 4)), a = (deg * Math.PI) / 180 + curl * (t - 4) * 3 * Math.sin(s * 4);
  return [t * Math.cos(a), 1.6 + (h0 - 1.6) * Math.max(0, 1 - s) ** 1.6 + 0.5, t * Math.sin(a)];
}

const STEP: Record<string, readonly [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
/** A step along a bough: a capital goes one square out and one up, a small letter two out and one up. */
export const stepOf = (s: string): readonly [dx: number, dz: number, far: boolean] => [...STEP[s.toUpperCase()]!, s !== s.toUpperCase()];

export interface Limb {
  from: At;
  steps: string;
  /** Its garden's reach. */
  r: number;
  /** Out of the trunk; else off the bough `of`, from its node `at`. */
  bud: boolean;
  of: number;
  at: number;
  /** The top block after each step. */
  nodes: At[];
  /** Up in the crown. */
  crown: boolean;
}
export const LIMBS: Limb[] = [];

function limb(from: At, steps: string, r: number, o: Partial<Limb> = {}): number {
  let [x, y, z] = from;
  const bud = o.bud ?? true;
  if (bud) y++;
  const nodes: At[] = [[x, y, z]];
  for (const s of steps) {
    const [dx, dz, far] = stepOf(s), n = far ? 2 : 1;
    nodes.push([(x += dx * n), ++y, (z += dz * n)]);
  }
  return LIMBS.push({ from, steps, r, bud, of: -1, at: 0, nodes, crown: false, ...o }) - 1;
}
const twigs = (of: number, at: number, sides: string): void => {
  for (const s of sides) limb(LIMBS[of]!.nodes[at]!, s, 2, { bud: false, of, at });
};
// The low boughs, one to each quarter, long, with the biggest gardens; the middle ones between them; twigs off them all.
const low = [limb([T0 - 1, 14, 39], 'WwwWwwW', 5), limb([40, 16, T0 - 1], 'NnNnnN', 5), limb([T1 + 1, 15, 40], 'EeEeeE', 5), limb([39, 17, T1 + 1], 'SSsSsS', 5)];
const mid = [limb([T0 - 1, 21, 37], 'NwnWnW', 4), limb([42, 22, T0 - 1], 'EnEnE', 4), limb([T1 + 1, 21, 42], 'SesEsE', 4), limb([37, 22, T1 + 1], 'WsWsW', 4)];
(['Ns', 'We', 'Ns', 'Ew'] as const).forEach((sides, i) => [3, 5].forEach((at) => twigs(low[i]!, at, sides)));
(['NW', 'NE', 'SE', 'SW'] as const).forEach((sides, i) => twigs(mid[i]!, 3, sides));
// The upper boughs.
limb([T0, 31, 39], 'WwW', 3); limb([T1, 32, 40], 'EeE', 3); limb([40, 31, T0], 'NnN', 3); limb([39, 32, T1], 'SsS', 3);
limb([T0, 34, 38], 'nWn', 3); limb([T1, 34, 41], 'sEs', 3); limb([41, 35, T0], 'eNe', 3); limb([38, 35, T1], 'wSw', 3);
// The crown's: eight, spreading from the head to gardens round the light, and under it: it stands clear of them.
limb([38, HEAD - 3, 39], 'wwwww', 4, { crown: true }); limb([41, HEAD - 3, 40], 'eeeee', 4, { crown: true });
limb([40, HEAD - 3, 38], 'nnnnn', 4, { crown: true }); limb([39, HEAD - 3, 41], 'sssss', 4, { crown: true });
limb([38, HEAD - 5, 39], 'nwnwnw', 3, { crown: true }); limb([40, HEAD - 5, 38], 'enenen', 3, { crown: true });
limb([41, HEAD - 5, 40], 'sesese', 3, { crown: true }); limb([39, HEAD - 5, 41], 'wswsws', 3, { crown: true });

/** A garden's deck: its middle and its level, over the bough's end (tiers of two squares, out to r). */
export const deckOf = (l: Limb): At => {
  const [x, y, z] = l.nodes[l.nodes.length - 1]!;
  return [x, y + Math.ceil(l.r / 2), z];
};

/** A root as it is seen: points [x, y, z, how thick] in units about its foot, from the trunk's bark to under the sea. */
export function rootLine(root: (typeof ROOTS)[number], k: number): [number, number, number, number][] {
  const [deg, len, h0] = root, a = (deg * Math.PI) / 180, p: [number, number, number, number][] = [], big = 0.66 + h0 / 26, end = len + 2;
  const off = (y: number, share: number): [number, number, number] => [Math.cos(a) * trunkR(y) * share, y, Math.sin(a) * trunkR(y) * share];
  p.push([...off(14.2, 0.86), 0.3 * big], [...off(11.8, 0.9), 0.62 * big], [...off(9.6, 0.98), 0.95 * big]);
  for (let t = 7.8; t <= end; t += 2.4) {
    const [x, h, z] = rootAt(root, t), s = (t - 7.8) / (end - 7.8), sink = Math.max(0, (s - 0.72) / 0.28);
    // (Lying on its ridge, writhing; at the end down under the water.)
    p.push([x + 0.4 * Math.sin(t * 0.7 + k), h * CELL_H * (1 - sink * sink) - 0.7 * sink + 0.2 * Math.sin(t * 1.1 + k * 2), z + 0.4 * Math.cos(t * 0.8 + k * 1.7), (1.18 - 0.86 * s) * big]);
  }
  return p;
}

/** Homes on ledges round the trunk: which side, how far along it, their level, storeys. */
export const LEDGES: readonly { side: 0 | 1 | 2 | 3; along: number; y: number; high: number }[] = [
  { side: 2, along: 42, y: 18, high: 2 }, { side: 2, along: 37, y: 24, high: 1 }, { side: 1, along: 38, y: 19, high: 1 }, { side: 1, along: 41, y: 25, high: 2 },
  { side: 0, along: 38, y: 20, high: 2 }, { side: 0, along: 42, y: 26, high: 1 }, { side: 3, along: 42, y: 18, high: 1 }, { side: 3, along: 41, y: 26, high: 2 },
];
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
/** A ledge's bones, from the trunk out: the last carries the home. */
export function ledgeCells(l: (typeof LEDGES)[number]): At[] {
  const [dx, dz] = SIDES[l.side];
  return [1, 2].map((n): At => dx ? [dx > 0 ? T1 + n : T0 - n, l.y - 1, l.along] : [l.along, l.y - 1, dz > 0 ? T1 + n : T0 - n]);
}

/** A place on its map, in units about its foot. */
export const T = (x: number, level: number, z: number): P3 => [x - C, level * CELL_H, z - C];

const RADII = [[6.5, 6.2], [8.5, 5.0], [10.5, 4.35], [13, 3.95], [16, 3.7], [20, 3.5], [25, 3.25], [30, 2.85], [35, 2.4], [40, 1.75], [45.4, 1.05]] as const;
/** The trunk's radius at a height. */
export function trunkR(y: number): number {
  let i = 0;
  while (i + 2 < RADII.length && y > RADII[i + 1]![0]) i++;
  const [a, b] = [RADII[i]!, RADII[i + 1]!], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * t;
}
/** How far the trunk has turned at a height (radians). */
export const twist = (y: number): number => 0.045 * (y - 9.6);
/** Its middle at a height: it leans a little, this way and that. */
export const axis = (y: number): [number, number] => [0.35 * Math.sin((y - 9) * 0.17), 0.3 * Math.sin((y - 9) * 0.13 + 1) - 0.25];
