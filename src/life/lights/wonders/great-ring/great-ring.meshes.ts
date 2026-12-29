// The last ring as it is drawn (World 24; docs/studio/areas/wonders/orders/03-the-last-battle.md): what of it never breaks.
// Few shapes, enormous, each with one outline against the sky. Owner: World.
//
//   the outer wall   dark warm stone, one great quiet face between plain buttresses, nearly black at the water, under one
//                    heavy edge that hangs out; all that is small is low down and as big as people: a quay, its sheds,
//                    cranes and lighters, rows of lit windows and gun ports
//   the gatehouses   at each outer gate two hooded watchers of stone, as tall as the gate, a sword before each
//   the citadels     six, each its own: a broken hoop, a hammer, two horns, a dome, a stair, a spear in its fins
//   fallen in        two stretches: the wall's broken ends, great pieces of it lying as they fell, dead ships over them
//   the inner ring   black and smooth, a blade standing on it every few columns, cold light in its seams
//   the ruins        the drowned capital: spires, domes, great arches, pillars, green at the water
//
// In world units about the ring's middle: x and z in columns, y from the water's level 0. A stretch has a near drawing and
// a far one (its outline only). Numbers: ../great-lighthouse.plan.ts.

import { CELL_H } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { BASTIONS, CITADELS, FALLEN, GATES, HOUSE, INNER, INNER_BASTIONS, MID, OUTER, placeOf, RUINS, turnTo, type Citadel, type Gate, type Ruin, type Wall, WORK_LAND } from '../great-lighthouse.plan';

const RAD = Math.PI / 180;
/** A stretch of a ring standing between two bearings; an end that has fallen in is broken down. */
export interface Stretch {
  readonly wall: Wall;
  readonly from: number;
  readonly to: number;
  readonly broken: readonly [boolean, boolean];
}
/** Degrees of a ring drawn, or left out, at a time. */
export const SLICE = 3;
/** What is left of the crest's height at a broken end, slice by slice in from it. */
export const BROKEN = [0.48, 0.7, 0.88] as const;
/** The pieces lying in a fallen stretch: degrees from its middle, radius, how high its foot is, size, turn and lean. */
const PIECES: readonly (readonly [number, number, number, Vec3, number, number])[] = [
  [-6.2, 98, -1, [9, 17, 7], 0.3, 0.5], [-1.5, 94, 0, [15, 8, 7], -0.4, 0.22], [4.4, 99, -2, [8, 20, 7], 0.9, -0.62], [7, 91, -1, [10, 9, 8], 0.2, 0.4], [1.5, 87.5, -2, [7, 11, 6], 1.4, 0.7],
];

/** The stretches of a ring that stand: all but its gates' openings and what has fallen in. */
export function stretches(wall: Wall): Stretch[] {
  const mid = (wall.in + wall.out) / 2, gaps = GATES.filter((g) => (g.ring === 'outer') === (wall === OUTER)).map((g) => ({ b: g.bearing, half: g.half / mid / RAD, fallen: false }));
  if (wall === OUTER) gaps.push(...FALLEN.map((f) => ({ b: f.bearing, half: f.half, fallen: true })));
  gaps.sort((a, b) => a.b - b.b);
  return gaps.map((g, i) => {
    const next = gaps[(i + 1) % gaps.length]!, from = g.b + g.half;
    return { wall, from, to: from + ((((next.b - next.half - from) % 360) + 360) % 360), broken: [g.fallen, next.fallen] };
  });
}
/** How a stretch is cut into slices: how many, and how wide each is. */
export function slicesOf(s: Stretch): { n: number; w: number; high: (i: number) => number } {
  const n = Math.max(1, Math.round((s.to - s.from) / SLICE));
  return { n, w: (s.to - s.from) / n, high: (i) => Math.min(s.broken[0] ? (BROKEN[i] ?? 1) : 1, s.broken[1] ? (BROKEN[n - 1 - i] ?? 1) : 1) };
}

interface Paint {
  color: string;
  pattern: number;
  ink: string;
}
const STONE: Paint = { color: '#80695b', pattern: PATTERN.none, ink: 'stone' }, SHADE: Paint = { color: '#655249', pattern: PATTERN.none, ink: 'shade' }, TRIM: Paint = { color: '#94796a', pattern: PATTERN.none, ink: 'trim' };
const LOW: Paint = { color: '#695449', pattern: PATTERN.stone, ink: 'low' }, WET: Paint = { color: '#40343a', pattern: PATTERN.stone, ink: 'wet' }, TIDE: Paint = { color: '#2a2429', pattern: PATTERN.none, ink: 'tide' };
const DEEP: Paint = { color: '#2f272d', pattern: PATTERN.none, ink: 'deep' }, EMBER: Paint = { color: '#ff9a4a', pattern: PATTERN.glow, ink: 'ember' }, WEED: Paint = { color: '#4e5446', pattern: PATTERN.none, ink: 'weed' };
const RUST: Paint = { color: '#8f4f35', pattern: PATTERN.metal, ink: 'rust' }, IRON: Paint = { color: '#4a434c', pattern: PATTERN.metal, ink: 'iron' }, STEEL: Paint = { color: '#b9b0ac', pattern: PATTERN.metal, ink: 'steel' }, STAIN: Paint = { color: '#7a4735', pattern: PATTERN.none, ink: 'low' };
const BLACK: Paint = { color: '#3f3b4b', pattern: PATTERN.none, ink: 'black' }, BLACKER: Paint = { color: '#2e2a39', pattern: PATTERN.none, ink: 'blacker' }, COLD: Paint = { color: '#a9ecff', pattern: PATTERN.glow, ink: 'cold' };
const LIT: Paint = { color: '#ffd27a', pattern: PATTERN.glow, ink: 'lit' };
const COPPER: Paint = { color: '#5f7f74', pattern: PATTERN.shingles, ink: 'copper' }, OLD: Paint = { color: '#a39a86', pattern: PATTERN.stone, ink: 'old' };
const by = (b: MeshBuilder, p: Paint, f: () => void): void => void b.with(p, f);

const onRing = (bearing: number, r: number, y: number): Vec3 => [Math.cos(bearing * RAD) * r, y, Math.sin(bearing * RAD) * r];
/** A frame on the ring: its foot at (bearing, r) on the water, +Z out from the middle, +X along the wall. */
const at = (b: MeshBuilder, bearing: number, r: number, f: () => void): void => void b.at(compose(rotationY(Math.PI / 2 - bearing * RAD), translation(0, 0, r)), f);

/** One slice of a wall: its section ([radius, y] from the outer foot up, over and down to the inner foot), each face of it in its paint; ends where nothing stands beside it. */
function sweep(b: MeshBuilder, a0: number, a1: number, section: readonly (readonly [number, number])[], paints: readonly Paint[], ends: readonly [boolean, boolean]): void {
  for (let i = 0; i + 1 < section.length; i++) {
    const [r0, y0] = section[i]!, [r1, y1] = section[i + 1]!;
    by(b, paints[Math.min(i, paints.length - 1)]!, () => b.quad(onRing(a1, r0, y0), onRing(a0, r0, y0), onRing(a0, r1, y1), onRing(a1, r1, y1)));
  }
  by(b, SHADE, () => {
    if (ends[0]) b.polygon([...section].reverse().map(([r, y]) => onRing(a0, r, y)));
    if (ends[1]) b.polygon(section.map(([r, y]) => onRing(a1, r, y)));
  });
}
/** A block narrowing upward: foot and head sizes [along, out], its head's middle moved by `lean`. */
function wedge(b: MeshBuilder, x: number, z: number, y0: number, y1: number, foot: readonly [number, number], head: readonly [number, number], lean: readonly [number, number] = [0, 0], top = true): void {
  const c = (y: number, [w, d]: readonly [number, number], ox: number, oz: number): Vec3[] => [[ox - w / 2, y, oz + d / 2], [ox + w / 2, y, oz + d / 2], [ox + w / 2, y, oz - d / 2], [ox - w / 2, y, oz - d / 2]];
  const p = c(y0, foot, x, z), q = c(y1, head, x + lean[0], z + lean[1]);
  for (let i = 0; i < 4; i++) b.quad(p[i]!, p[(i + 1) % 4]!, q[(i + 1) % 4]!, q[i]!);
  if (top) b.quad(q[0]!, q[1]!, q[2]!, q[3]!);
}
const drum = (b: MeshBuilder, x: number, z: number, section: readonly (readonly [number, number])[], segments = 12, smooth = true): void => void b.at(translation(x, 0, z), () => b.lathe(section, { segments, smooth, capTop: section[section.length - 1]![0] > 0.05 }));
/** A pointed opening on a face that looks along +Z: dark, with an ember low in it. */
function niche(b: MeshBuilder, x: number, y: number, z: number, w: number, h: number, lean = 0, glow = true): void {
  const L = (yy: number): number => z - lean * (yy - y), head = w * 0.9;
  by(b, DEEP, () => b.polygon([[x - w / 2, y, L(y)], [x + w / 2, y, L(y)], [x + w / 2, y + h - head, L(y + h - head)], [x, y + h, L(y + h)], [x - w / 2, y + h - head, L(y + h - head)]]));
  if (glow) by(b, EMBER, () => b.quad([x - w * 0.22, y + h * 0.12, L(y) + 0.06], [x + w * 0.22, y + h * 0.12, L(y) + 0.06], [x + w * 0.22, y + h * 0.42, L(y + h * 0.42) + 0.06], [x - w * 0.22, y + h * 0.42, L(y + h * 0.42) + 0.06]));
}
/** Gun ports, a row of `n` from `x0`, `step` apart: square and dark, each no bigger than a man, rust run down under some. */
function ports(b: MeshBuilder, x0: number, n: number, step: number, y: number, z: number, lean = 0): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step, l = 1.2 + 2.2 * rand(i, 'rust', Math.round(y * 7 + x0 * 3));
    by(b, DEEP, () => b.quad([x - 0.24, y - 0.24, z + 0.03 + lean * 0.24], [x + 0.24, y - 0.24, z + 0.03 + lean * 0.24], [x + 0.24, y + 0.24, z + 0.03 - lean * 0.24], [x - 0.24, y + 0.24, z + 0.03 - lean * 0.24]));
    if (l > 2) by(b, STAIN, () => b.quad([x - 0.05, y - l, z + 0.03 + lean * l], [x + 0.07, y - l, z + 0.03 + lean * l], [x + 0.2, y - 0.26, z + 0.03 + lean * 0.26], [x - 0.2, y - 0.26, z + 0.03 + lean * 0.26]));
  }
}
/** Rows of people's windows from `x0` to `x1`, each as big as a man, two in three of them lit: how big the wall is. */
function windows(b: MeshBuilder, seed: number, x0: number, x1: number, y: number, z: number, lean = 0, rows = 2): void {
  by(b, LIT, () => {
    for (let r = 0; r < rows; r++) for (let x = x0, i = 0; x <= x1; x += 0.62, i++) {
      if (rand(seed, 'win', i, r) < 0.38) continue;
      const wy = y + r * 0.95, wz = z - lean * (wy - y) + 0.04;
      b.quad([x - 0.09, wy, wz], [x + 0.09, wy, wz], [x + 0.09, wy + 0.34, wz - lean * 0.34], [x - 0.09, wy + 0.34, wz - lean * 0.34]);
    }
  });
}
/** A chain of links each as long as a boat, hung from (x, y1) down to y0. */
function chain(b: MeshBuilder, x: number, y0: number, y1: number, z0: number, z1: number): void {
  const n = Math.max(2, Math.round((y1 - y0) / 1.7));
  by(b, IRON, () => {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t, l = (y1 - y0) / n / 2 + 0.22;
      b.at(compose(translation(x, y, z), rotationY(i % 2 ? Math.PI / 2 : 0)), () => {
        b.box([-0.55, -l, -0.15], [-0.25, l, 0.15]).box([0.25, -l, -0.15], [0.55, l, 0.15]).box([-0.25, l - 0.3, -0.15], [0.25, l, 0.15]).box([-0.25, -l, -0.15], [0.25, -l + 0.3, 0.15]);
      });
    }
  });
}
/**
 * The floor every wall, gatehouse and bastion has inside it, a little under where it is cut for her eye (`cutFor`, `EYE.stub`): what is
 * left then is a low flat quay of dark stone and not an empty shell. `k`: a hair higher for what stands on something else.
 */
const floorAt = (k: number): number => 1.77 + k * 0.03;
const flat = (b: MeshBuilder, paint: Paint, k: number, z: number, w: number, d: number): void => by(b, paint, () => b.quad([-w / 2, floorAt(k), z + d / 2], [w / 2, floorAt(k), z + d / 2], [w / 2, floorAt(k), z - d / 2], [-w / 2, floorAt(k), z - d / 2]));
const H = OUTER.crest * CELL_H, HI = INNER.crest * CELL_H;

/** The quay at its foot, all the way round: its level (world units). */
const QUAY = 1.75;
/** The outer wall's face over the quay: its foot's and its head's radius, and where that is. */
const FACE = { foot: 100.1, head: 98.9, top: H - 4.4 } as const;
const LEAN = (FACE.foot - FACE.head) / (FACE.top - QUAY);
const faceAt = (y: number): number => FACE.foot - LEAN * (y - QUAY);

/** A slice of the outer wall, `k` of its height standing: one quiet face over its quay, nearly black at the water, under one heavy edge that hangs out over it. */
function outerSlice(b: MeshBuilder, a0: number, a1: number, k: number, ends: readonly [boolean, boolean], near: boolean): void {
  const top = H * k;
  if (k < 1) {
    // Broken off: a rough top, sloping out.
    sweep(b, a0, a1, [[101.8, -2], [101.4, 3], [100, top * 0.8], [96, top], [91, top * 0.9], [88, -2]], [TIDE, STONE, SHADE, SHADE, STONE], ends);
    return;
  }
  const edge: (readonly [number, number])[] = [[faceAt(FACE.top), FACE.top], [102.6, H - 2.2], [101.6, H + 0.6], [91, H - 1.4], [88.4, H - 3.4], [90, H - 5.4], [88.7, 5], [88, -2]];
  const outer: (readonly [number, number])[] = near ? [[102.1, -2], [101.95, 0.7], [101.9, QUAY], [FACE.foot, QUAY], [faceAt(4.4), 4.4], [faceAt(8.6), 8.6], ...edge] : [[101.9, -2], [101, 4.4], ...edge];
  sweep(b, a0, a1, outer, near ? [TIDE, WET, LOW, WET, LOW, STONE, SHADE, TRIM, SHADE, TRIM, SHADE, STONE, WET] : [WET, STONE, SHADE, TRIM, SHADE, TRIM, SHADE, STONE, WET], ends);
  if (near) sweep(b, a0, a1, [[FACE.foot, floorAt(0)], [88.1, floorAt(0)]], [LOW], [false, false]);
}
/** A buttress of the wall: one plain leaning slab, every twelve degrees. */
const buttress = (b: MeshBuilder, a: number): void => at(b, a, 0, () => {
  by(b, STONE, () => wedge(b, 0, 98.9, 4.4, FACE.top + 1.2, [5.2, 5], [2.8, 2.2], [0, 0.4]));
  by(b, WET, () => wedge(b, 0, 98.9, -2, 4.4, [5.5, 5.6], [5.2, 5]));
});
/** What a slice of the quay carries, each thing as big as its people: lights in rows, gun ports, sheds, a crane, a lighter moored. */
function quay(b: MeshBuilder, a: number, k: number): void {
  at(b, a, 0, () => {
    windows(b, a * 7, -2.2, 2.2, 5.2, faceAt(5.2), LEAN, 2);
    ports(b, -2, 4, 1.35, 8.4, faceAt(8.4), LEAN);
    if (k % 3 === 0) {
      // A row of sheds against the wall.
      for (const [x, w, h] of [[-1.5, 1.1, 0.8], [-0.2, 1.3, 1.1], [1.1, 0.9, 0.7]] as const) {
        by(b, k % 2 ? RUST : SHADE, () => wedge(b, x, 100.55, QUAY, QUAY + h, [w, 0.8], [w, 0.5], [0, -0.15]));
        by(b, LIT, () => b.quad([x - 0.1, QUAY + 0.2, 100.97], [x + 0.1, QUAY + 0.2, 100.97], [x + 0.1, QUAY + 0.5, 100.93], [x - 0.1, QUAY + 0.5, 100.93]));
      }
    } else if (k % 3 === 1) {
      // A crane no taller than a house, and what it lands.
      by(b, IRON, () => {
        wedge(b, 0, 101.1, QUAY, QUAY + 2.6, [0.5, 0.5], [0.24, 0.24]);
        b.at(compose(translation(0, QUAY + 2.4, 101), rotationX(-0.5)), () => b.box([-0.09, -0.09, -0.7], [0.09, 0.09, 2.6]));
      });
      by(b, RUST, () => b.box([0.7, QUAY, 100.6], [1.3, QUAY + 0.5, 101.1]).box([1.35, QUAY, 100.7], [1.85, QUAY + 0.4, 101.2]).box([-1.6, QUAY, 100.6], [-0.9, QUAY + 0.6, 101.2]));
    } else {
      // A lighter moored, its bow along the wall.
      by(b, IRON, () => {
        wedge(b, 0, 102.75, -0.4, 0.55, [2.2, 0.6], [2.9, 1]);
        b.box([-1.9, QUAY, 101.5], [-1.75, QUAY + 0.4, 101.65]).box([1.75, QUAY, 101.5], [1.9, QUAY + 0.4, 101.65]);
      });
      by(b, RUST, () => b.box([-0.9, 0.55, 102.45], [0.1, 0.95, 103.05]));
    }
  });
}

/** A slice of the inner ring: black, smooth, no way over. */
function innerSlice(b: MeshBuilder, a0: number, a1: number, ends: readonly [boolean, boolean], near: boolean): void {
  const s: (readonly [number, number])[] = [[47, -2], [46.4, 5], [45.4, HI - 4], [45.9, HI - 1.2], [44.8, HI], [40.2, HI], [39.2, HI - 1.2], [39.6, HI - 4], [38, -2]];
  sweep(b, a0, a1, near ? s : [s[0]!, s[2]!, s[4]!, s[5]!, s[8]!], near ? [BLACKER, BLACK, BLACKER, BLACKER, BLACKER, BLACKER, BLACKER, BLACK] : [BLACK, BLACKER, BLACKER, BLACK], ends);
  if (near) sweep(b, a0, a1, [[46.7, floorAt(0)], [38.1, floorAt(0)]], [BLACK], [false, false]);
}
/** The blade on it, and the light in its seam. */
function blade(b: MeshBuilder, a: number, near: boolean): void {
  at(b, a, 0, () => {
    by(b, BLACKER, () => {
      wedge(b, 0, 43.2, HI - 1, HI + 5, [1.5, 5.4], [1, 3], [0, 0.6], false);
      wedge(b, 0, 43.8, HI + 5, HI + 10, [1, 3], [0.1, 0.3], [0, 2.4]);
    });
    if (near) by(b, COLD, () => b.quad([-0.16, 6, 46.42], [0.16, 6, 46.42], [0.16, HI - 6, 45.62], [-0.16, HI - 6, 45.62]));
  });
}

/** One of the two watchers at an outer gate: a hooded figure of stone, its sword before it. `side`: -1, 1, which side of the gate. */
function watcher(b: MeshBuilder, g: Gate, side: number): void {
  const wide = HOUSE.outer, y = (g.top + 5) * CELL_H;
  at(b, g.bearing + (side * (g.half + wide / 2)) / 95 / RAD, 0, () => {
    // The tower at its back, and the plinth both stand on.
    by(b, SHADE, () => wedge(b, 0, 93.4, -2, y - 12, [wide, 13.6], [wide - 1.6, 10]));
    by(b, TRIM, () => {
      wedge(b, 0, 95, -2, 5, [wide + 0.3, 17], [wide, 16.4]);
      wedge(b, 0, 93.4, y - 12, y - 10.6, [wide - 0.6, 11], [wide - 0.6, 11]);
    });
    by(b, WET, () => wedge(b, 0, 95.02, -2, 2.2, [wide + 0.5, 17.2], [wide + 0.4, 17]));
    flat(b, LOW, 2, 95, wide + 0.2, 16.8);
    windows(b, g.bearing + side, -3.4, 3.4, 3, 103.42, 0.02, 2);
    chain(b, side * -3.9, 1, y - 13, 102.2, 98.9);
    // The robe, in three great folds, the sleeves meeting on the sword's hilt, the shoulders, the hood.
    by(b, STONE, () => {
      wedge(b, 0, 99, 5, 29, [8.2, 7.6], [6.2, 5.4], [0, -0.6]);
      for (const x of [-2.9, 0, 2.9]) wedge(b, x, 101.6, 5, 25, [1.7, 2.4], [1, 1], [-x * 0.25, -1.4]);
      wedge(b, 0, 98.4, 29, 37.5, [6.2, 5.4], [8.4, 5.6], [0, -0.2]);
      wedge(b, 0, 98.2, 37.5, 40, [8.4, 5.6], [4.6, 4.6]);
    });
    by(b, TRIM, () => {
      for (const s of [-1, 1]) wedge(b, s * 3.5, 98.6, 26.5, 36, [2, 3], [2.6, 3.4], [0, -0.4]);
      for (const s of [-1, 1]) b.quad([s * 4.3, 30, 100.4], [s * 0.5, 26.4, 103], [s * 0.5, 29.4, 103], [s * 4.3, 34, 100.4]).quad([s * 0.5, 26.4, 103], [s * 4.3, 30, 100.4], [s * 4.3, 34, 100.4], [s * 0.5, 29.4, 103]);
    });
    by(b, STONE, () => {
      wedge(b, 0, 98.4, 40, 46, [5.4, 5.6], [4.6, 5], [0, 0.4], false);
      wedge(b, 0, 98.8, 46, y, [4.6, 5], [0.6, 1.6], [0, -1]);
    });
    by(b, DEEP, () => b.polygon([[-1.7, 40.6, 101.42], [1.7, 40.6, 101.42], [1.5, 44.6, 101.48], [0, 46.6, 101.5], [-1.5, 44.6, 101.48]]));
    by(b, EMBER, () => {
      for (const s of [-1, 1]) b.quad([s * 0.75 - 0.42, 43.3, 101.6], [s * 0.75 + 0.42, 43.3, 101.6], [s * 0.75 + 0.42, 43.9, 101.6], [s * 0.75 - 0.42, 43.9, 101.6]);
    });
    by(b, STEEL, () => {
      wedge(b, 0, 103.1, 3.6, 25, [0.4, 0.3], [1.7, 0.6]);
      b.box([-2.7, 25, 102.7], [2.7, 26.1, 103.5]);
      b.box([-0.45, 26.1, 102.8], [0.45, 30.6, 103.4]);
    });
  });
}
/** The inner gates' posts: two black slabs leaning together over it, a cold line down each. */
function post(b: MeshBuilder, g: Gate, side: number): void {
  const y = (g.top + 5) * CELL_H;
  at(b, g.bearing + (side * (g.half + HOUSE.inner / 2)) / 42.5 / RAD, 0, () => {
    by(b, BLACKER, () => {
      wedge(b, 0, 42.5, -2, y, [HOUSE.inner, 11.6], [HOUSE.inner - 0.6, 8.4]);
      wedge(b, 0, 42.5, y, y + 6.5, [HOUSE.inner - 0.6, 8.4], [0.8, 2], [-side * 1.2, 0]);
    });
    flat(b, BLACK, 2, 42.5, HOUSE.inner - 0.1, 11.4);
    by(b, COLD, () => b.quad([-0.3, 4, 48.12], [0.3, 4, 48.12], [0.3, y - 3, 46.86], [-0.3, y - 3, 46.86]));
  });
}

/** The six skylines, over the same great bastion of the wall. x along the wall, z out; all in world units. */
const SKYLINES: Readonly<Record<string, (b: MeshBuilder, peak: number, foot: number) => void>> = {
  // A great hoop of stone standing on its edge, the sky through it, broken through near its head.
  'citadel-195': (b, P, y) => {
    const R = (P - y + 2.4) / 2, mid = y + R - 2.4, t = 4.6, n = 24;
    by(b, SHADE, () => wedge(b, 0, 95, y - 1, y + 3.4, [17, 11], [13.5, 8.6]));
    const at2 = (a: number, r: number, z: number): Vec3 => [Math.sin(a) * r, mid - Math.cos(a) * r, z];
    for (let q = 0; q < n; q++) {
      if (q === 14 || q === 15) continue;
      const a0 = (q / n) * Math.PI * 2, a1 = ((q + 1) / n) * Math.PI * 2, r0 = R - t, zf = 98.6, zb = 91.4;
      by(b, STONE, () => b.quad(at2(a0, r0, zf), at2(a0, R, zf), at2(a1, R, zf), at2(a1, r0, zf)).quad(at2(a0, R, zb), at2(a0, r0, zb), at2(a1, r0, zb), at2(a1, R, zb)));
      by(b, TRIM, () => b.quad(at2(a0, R, zf), at2(a0, R, zb), at2(a1, R, zb), at2(a1, R, zf)));
      by(b, SHADE, () => {
        b.quad(at2(a0, r0, zb), at2(a0, r0, zf), at2(a1, r0, zf), at2(a1, r0, zb));
        if (q === 13) b.quad(at2(a1, r0, zf), at2(a1, R, zf), at2(a1, R, zb), at2(a1, r0, zb));
        if (q === 16) b.quad(at2(a0, R, zf), at2(a0, r0, zf), at2(a0, r0, zb), at2(a0, R, zb));
      });
    }
    windows(b, 195, -5.6, 5.6, y + 0.6, 99.9, 0.3, 2);
  },
  // A hammer: one square keep, a head far wider than itself.
  'citadel-255': (b, P, y) => {
    by(b, STONE, () => wedge(b, 0, 95, y - 1, P - 12, [13, 11], [10.5, 9]));
    by(b, SHADE, () => wedge(b, 0, 95, P - 12, P - 8.5, [10.5, 9], [25, 14], [0, 0], false));
    by(b, STONE, () => wedge(b, 0, 95, P - 8.5, P - 1.4, [25, 14], [24, 13.4]));
    by(b, TRIM, () => {
      wedge(b, 0, 95, P - 1.4, P, [25.4, 14.4], [25.4, 14.4]);
      wedge(b, 0, 95, P - 8.9, P - 8, [25.5, 14.5], [25.5, 14.5]);
    });
    windows(b, 255, -11.4, 11.4, P - 7.6, 101.98, 0.04, 2);
  },
  // Two horns bending together over a low hall.
  'citadel-315': (b, P, y) => {
    by(b, SHADE, () => wedge(b, 0, 95, y - 1, y + 6, [15, 11], [12, 8.4]));
    for (const s of [-1, 1]) by(b, STONE, () => {
      const pts: [number, number, number][] = [[11, y - 1, 7.6], [12, y + (P - y) * 0.34, 6], [10.6, y + (P - y) * 0.62, 4.4], [7.2, y + (P - y) * 0.85, 2.6], [3.2, P, 0.3]];
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0, w0] = pts[i]!, [x1, y1, w1] = pts[i + 1]!;
        wedge(b, s * x0, 95, y0, y1, [w0, w0 * 1.25], [w1, w1 * 1.25], [s * (x1 - x0), 0], i === pts.length - 2);
      }
    });
    by(b, EMBER, () => drum(b, 0, 95, [[2.2, y + 6], [1.6, y + 8.6], [0, y + 9.6]], 10));
  },
  // A dome, ribbed, green with age, a hole broken in its shoulder.
  'citadel-15': (b, P, y) => {
    const h = y + 4, up = P - 5 - h, R = 11.6, curve = Array.from({ length: 9 }, (_, i): [number, number] => [R * Math.cos((i / 8) * 1.45), h + (up * Math.sin((i / 8) * 1.45)) / Math.sin(1.45)]);
    by(b, STONE, () => drum(b, 0, 95, [[R + 1, y - 1], [R + 0.8, h - 1]], 20));
    by(b, TRIM, () => drum(b, 0, 95, [[R + 1.4, h - 1], [R + 1.4, h], [R - 0.2, h]], 20));
    by(b, COPPER, () => drum(b, 0, 95, curve, 20));
    for (let q = 0; q < 10; q++) b.at(compose(translation(0, 0, 95), rotationY((q / 10) * Math.PI * 2)), () => by(b, TRIM, () => {
      for (let i = 0; i + 1 < curve.length; i++) {
        const [r0, y0] = curve[i]!, [r1, y1] = curve[i + 1]!;
        b.quad([-0.45, y0, r0 + 0.35], [0.45, y0, r0 + 0.35], [0.45, y1, r1 + 0.35], [-0.45, y1, r1 + 0.35]);
      }
    }));
    by(b, STONE, () => drum(b, 0, 95, [[2.6, P - 5.4], [2.4, P - 2]], 10));
    by(b, COPPER, () => drum(b, 0, 95, [[3, P - 2], [0, P + 2]], 10));
  },
  // A stair for a giant, climbing along the wall to one tower.
  'citadel-75': (b, P, y) => {
    const tops = [0.18, 0.36, 0.56, 1].map((k) => y + (P - y) * k);
    tops.forEach((h, i) => {
      const x = -9.9 + i * 6.6;
      by(b, i % 2 ? SHADE : STONE, () => wedge(b, x, 95, y - 1, h, [6.6, 13 - i], [6.2, 12.2 - i]));
      by(b, TRIM, () => wedge(b, x, 95, h, h + 1, [6.9, 12.9 - i], [6.9, 12.9 - i]));
    });
    windows(b, 75, 7.6, 12.2, P - 9, 100.1, 0.02, 3);
  },
  // A spear: one thin spire held by four fins.
  'citadel-135': (b, P, y) => {
    by(b, STONE, () => drum(b, 0, 95, [[4.6, y - 1], [3.4, y + (P - y) * 0.45], [2, y + (P - y) * 0.75], [2.8, y + (P - y) * 0.8], [0, P + 5]], 8, false));
    for (const s of [-1, 1]) for (const [far, high] of [[12.4, 0.42], [7.4, 0.66]] as const) by(b, SHADE, () => {
      const top = y + (P - y) * high;
      for (const z of [93.8, 96.2]) b.polygon(z > 95 === s > 0 ? [[0, y - 1, z], [s * far, y - 1, z], [s * (far - 1.6), y + 3, z], [s * 2, top, z], [0, top, z]] : [[0, top, z], [s * 2, top, z], [s * (far - 1.6), y + 3, z], [s * far, y - 1, z], [0, y - 1, z]]);
      const edge: [number, number][] = [[s * far, y - 1], [s * (far - 1.6), y + 3], [s * 2, top]];
      for (let i = 0; i < 2; i++) {
        const [x0, y0] = edge[i]!, [x1, y1] = edge[i + 1]!, za = s > 0 ? 96.2 : 93.8, zb = s > 0 ? 93.8 : 96.2;
        b.quad([x0, y0, za], [x0, y0, zb], [x1, y1, zb], [x1, y1, za]);
      }
    });
  },
};
function citadel(b: MeshBuilder, c: Citadel, near: boolean): void {
  const y = (OUTER.crest + 5) * CELL_H, lean = 1.4 / y;
  at(b, c.bearing, 0, () => {
    by(b, STONE, () => wedge(b, 0, 94.4, 4.4, y, [c.wide - 0.4, 15.9], [c.wide - 2, 13.6]));
    by(b, WET, () => wedge(b, 0, 94.4, -2, 4.4, [c.wide + 0.3, 16.8], [c.wide - 0.2, 16.2]));
    if (near) flat(b, LOW, 2, 94.4, c.wide - 0.1, 16.3);
    // One heavy edge, hanging out over the water.
    by(b, SHADE, () => wedge(b, 0, 94.4, y - 1.6, y - 0.2, [c.wide - 1.9, 13.7], [c.wide, 15.6], [0, 0], false));
    by(b, TRIM, () => wedge(b, 0, 94.4, y - 0.2, y + 1.3, [c.wide, 15.6], [c.wide - 0.8, 14.8]));
    if (near) for (const s of [-1, 1]) {
      const x0 = s < 0 ? -12.6 : 4.8, x1 = x0 + 7.8;
      windows(b, c.bearing + s, x0, x1, 5.2, 102.34, lean, 3);
      ports(b, x0 + 0.2, 7, 1.2, 9.2, 102.02, lean);
      chain(b, s * 13.2, 1, 7.5, 102.6, 102.3);
    }
    SKYLINES[c.id]?.(b, c.peak * CELL_H, y + 1.3);
  });
}

const within = (s: Stretch, bearing: number): boolean => {
  const t = turnTo((s.from + s.to) / 2, bearing);
  return Math.abs(t) < (s.to - s.from) / 2 + 0.01;
};
/** One stretch, the slices of it that `stands` lets through, with what stands on it. `near`: whole; else its outline. */
export function stretchMesh(s: Stretch, stands: (bearing: number) => boolean, near: boolean): MeshData {
  const { wall } = s, outer = wall === OUTER, b = new MeshBuilder({ ink: `great-ring-${outer ? 'o' : 'i'}-${Math.round(s.from)}` }), { n, w, high } = slicesOf(s);
  const up = (i: number): boolean => i >= 0 && i < n && stands(s.from + (i + 0.5) * w);
  for (let i = 0; i < n; i++) {
    if (!up(i)) continue;
    const a0 = s.from + i * w, a1 = a0 + w, ends = [!up(i - 1) || high(i - 1) < high(i), !up(i + 1) || high(i + 1) < high(i)] as const;
    if (!outer) {
      innerSlice(b, a0, a1, ends, near);
      if (i % 3 === 1) blade(b, a0 + w / 2, near);
      continue;
    }
    outerSlice(b, a0, a1, high(i), ends, near);
    const a = a0 + w / 2;
    const clear = high(i) === 1 && !CITADELS.some((c) => Math.abs(turnTo(c.bearing, a)) < 10) && !GATES.some((g) => g.ring === 'outer' && Math.abs(turnTo(g.bearing, a)) < 11.5);
    // (Never where a bastion stands before it.)
    if (clear && i % 3 === 0 && !BASTIONS.some((q) => Math.abs(turnTo(q.bearing, a)) < 3)) buttress(b, a);
    else if (near && clear && !BASTIONS.some((q) => Math.abs(turnTo(q.bearing, a)) < 2.4)) quay(b, a, i);
  }
  for (const g of GATES) if ((g.ring === 'outer') === outer) for (const side of [-1, 1]) {
    const a = g.bearing + (side * (g.half + 1)) / ((wall.in + wall.out) / 2) / RAD;
    if (within(s, a) && stands(a)) (outer ? watcher : post)(b, g, side);
  }
  // The bastions' feet, a sleeve of stone round the rock they are built up from.
  if (near) for (const q of outer ? [...BASTIONS, ...CITADELS] : INNER_BASTIONS) if (within(s, q.bearing) && stands(q.bearing)) {
    const p = placeOf(q), y = WORK_LAND * CELL_H, r = q.rad + 0.75;
    by(b, outer ? WET : BLACK, () => drum(b, p.x - MID.x, p.z - MID.z, [[r + 0.7, -2], [r + 0.1, y - 1.1]], 16));
    by(b, outer ? LOW : BLACK, () => drum(b, p.x - MID.x, p.z - MID.z, [[r + 0.4, floorAt(1) - 0.02], [r + 0.4, floorAt(1)]], 16));
    by(b, outer ? TRIM : BLACKER, () => b.at(translation(p.x - MID.x, 0, p.z - MID.z), () => b.lathe([[r + 0.45, y - 1.1], [r + 0.45, y + 0.15], [q.rad - 0.4, y + 0.15]], { segments: 16 })));
  }
  if (outer) for (const c of CITADELS) if (within(s, c.bearing) && stands(c.bearing)) citadel(b, c, near);
  return b.build();
}

/** The great pieces of a fallen stretch, as they lie. */
export function fallenMesh(k: number): MeshData {
  const f = FALLEN[k]!, b = new MeshBuilder({ ink: `great-ring-fallen-${k}` });
  for (const [i, [da, r, y, size, turn, lean]] of PIECES.entries()) at(b, f.bearing + (k ? -da : da), r, () => b.at(compose(translation(0, y, 0), rotationY(turn), rotationZ(lean), rotationX(lean * 0.4)), () => {
    by(b, { ...STONE, ink: `piece-${i}` }, () => b.box([-size[0] / 2, -2, -size[2] / 2], [size[0] / 2, size[1] - 1.6, size[2] / 2]));
    // (Its crest is still on it.)
    by(b, { ...TRIM, ink: `crest-${i}` }, () => b.box([-size[0] / 2 - 0.4, size[1] - 1.6, -size[2] / 2 - 0.4], [size[0] / 2 + 0.4, size[1], size[2] / 2 + 0.4]));
  }));
  return b.build();
}
/** The dead ships on a fallen stretch: where each lies (from its middle: degrees, radius, height), its turn, its list and how many times a longship's size it is. */
export const HULKS: readonly { readonly da: number; readonly r: number; readonly y: number; readonly turn: number; readonly list: number; readonly size: number }[] = [
  { da: -3.6, r: 98.5, y: 3.6, turn: 0.35, list: 0.42, size: 5.2 }, { da: 5.8, r: 98, y: 3, turn: -0.5, list: -0.5, size: 4.4 }, { da: 1.4, r: 97.5, y: 7.2, turn: 0.15, list: 0.3, size: 5.6 }, { da: -7, r: 90, y: 4.6, turn: 1.3, list: -0.34, size: 4.4 },
];

/** A tall ruin of the drowned capital, by its number. */
function ruin(b: MeshBuilder, u: Ruin, k: number): void {
  const p = placeOf(u), top = u.top * CELL_H, R = u.rad, turn = rand(k, 'ruin') * Math.PI * 2;
  b.at(compose(translation(p.x - MID.x, 0, p.z - MID.z), rotationY(turn)), () => {
    by(b, WEED, () => drum(b, 0, 0, [[R * 1.1 + 0.5, -2], [R * 1.04 + 0.4, 1.6]], 10, false));
    if (k % 4 === 0) {
      // A bell tower, its roof half gone.
      by(b, OLD, () => wedge(b, 0, 0, 0, top - 6, [R * 1.45, R * 1.45], [R * 1.25, R * 1.25]));
      by(b, TRIM, () => wedge(b, 0, 0, top - 6, top - 5.2, [R * 1.5, R * 1.5], [R * 1.5, R * 1.5]));
      for (let q = 0; q < 4; q++) b.at(rotationY((q * Math.PI) / 2), () => niche(b, 0, top - 13, R * 0.68, R * 0.55, 6, 0, false));
      by(b, COPPER, () => {
        const e = R * 0.72, y = top - 5.2;
        b.tri([-e, y, e], [e, y, e], [0, top, 0]).tri([e, y, e], [e, y, -e], [0, top, 0]).tri([e, y, -e], [-e, y - 0.1, -e], [0, top - 1.8, 0.2]);
      });
    } else if (k % 4 === 1) {
      // A dome on its drum, standing out of the water to its shoulders.
      by(b, OLD, () => drum(b, 0, 0, [[R * 0.95, 0], [R * 0.9, top * 0.5]], 14));
      for (let q = 0; q < 6; q++) b.at(rotationY((q * Math.PI) / 3), () => niche(b, 0, top * 0.16, R * 0.92, R * 0.42, top * 0.28, 0, false));
      by(b, TRIM, () => drum(b, 0, 0, [[R * 1.05, top * 0.5], [R * 1.05, top * 0.55]], 14));
      by(b, COPPER, () => drum(b, 0, 0, [0, 0.25, 0.5, 0.75, 1].map((t): [number, number] => [R * 0.95 * Math.cos(t * 1.45), top * 0.55 + top * 0.36 * Math.sin(t * 1.45)]), 14));
      by(b, TRIM, () => drum(b, 0, 0, [[R * 0.2, top * 0.88], [0, top]], 8));
    } else if (k % 4 === 2) {
      // A great arch, one leg broken short of its other half.
      by(b, OLD, () => {
        for (const s of [-1, 1]) wedge(b, s * R * 0.66, 0, 0, top * 0.68, [R * 0.58, R * 0.9], [R * 0.5, R * 0.8]);
        for (let q = 0; q < 6; q++) {
          const a0 = (q / 8) * Math.PI, a1 = ((q + 1) / 8) * Math.PI, y = top * 0.68, lift = (top * 0.32) / (R * 0.94);
          const c = (a: number, r: number, z: number): Vec3 => [Math.cos(a) * r, y + Math.sin(a) * r * lift, z];
          const r0 = R * 0.42, r1 = R * 0.94, z = R * 0.38;
          b.quad(c(a0, r0, z), c(a0, r1, z), c(a1, r1, z), c(a1, r0, z)).quad(c(a0, r1, -z), c(a0, r0, -z), c(a1, r0, -z), c(a1, r1, -z));
          b.quad(c(a0, r1, z), c(a0, r1, -z), c(a1, r1, -z), c(a1, r1, z)).quad(c(a0, r0, -z), c(a0, r0, z), c(a1, r0, z), c(a1, r0, -z));
          if (q === 5) b.quad(c(a1, r0, z), c(a1, r1, z), c(a1, r1, -z), c(a1, r0, -z));
        }
      });
    } else {
      // Three pillars of a temple, a piece of its roof still on two of them.
      [[-0.55, 0.3, 1], [0.5, 0.45, 1], [0.1, -0.6, 0.62]].forEach(([x, z, h], q) => {
        const y = (top - 3) * h!, r = R * 0.27;
        by(b, { ...OLD, pattern: PATTERN.none, ink: `pillar-${q}` }, () => drum(b, x! * R, z! * R, [[r * 1.3, 0], [r * 1.3, 1.8], [r, 2.2], [r * 0.86, y - 1], [r * 1.35, y]], 10));
      });
      by(b, TRIM, () => b.at(translation(0, top - 3, R * 0.38), () => wedge(b, 0, 0, 0, 3, [R * 1.95, R * 0.8], [R * 1.7, R * 0.6])));
    }
  });
}
/** The drowned capital's tall ruins. */
export function ruinsMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'great-ring-ruins' });
  RUINS.forEach((u, k) => ruin(b, u, k));
  return b.build();
}
export const RINGS = [OUTER, INNER] as const;
export { BLACK, BLACKER, by, COLD, DEEP, EMBER, IRON, LIT, LOW, RUST, SHADE, STEEL, TRIM, WET, wedge, type Paint };

/** (Drawn on the gates' blocks, and falling with them.) A plate of a gate's leaf, w by h, its back's middle at its foot, facing +Z. */
export function plateMesh(w: number, h: number, dark: boolean, seed: number): MeshData {
  const b = new MeshBuilder({ ink: `gate-plate-${seed}` }), face = dark ? BLACK : IRON, rim = dark ? BLACKER : RUST;
  by(b, face, () => b.box([-w / 2 + 0.05, 0.05, 0], [w / 2 - 0.05, h - 0.05, 0.5]));
  by(b, rim, () => {
    for (const s of [-1, 1]) b.box([s * (w / 2 - 0.5) - 0.45, 0.05, 0.4], [s * (w / 2 - 0.5) + 0.45, h - 0.05, 0.85]);
    for (const y of [0.5, h - 0.5]) b.box([-w / 2 + 0.95, y - 0.45, 0.4], [w / 2 - 0.95, y + 0.45, 0.85]);
  });
  if (dark) by(b, COLD, () => b.quad([-0.1, 1.4, 0.54], [0.1, 1.4, 0.54], [0.1, h - 1.4, 0.54], [-0.1, h - 1.4, 0.54]));
  else {
    by(b, rim, () => {
      const l = Math.hypot(w - 1.9, h - 1.9) / 2, a = Math.atan2(h - 1.9, w - 1.9);
      b.at(compose(translation(0, h / 2, 0), rotationZ(seed % 2 ? a : -a)), () => b.box([-l, -0.4, 0.4], [l, 0.4, 0.75]));
    });
    by(b, TRIM, () => {
      for (const x of [-1, 1]) for (let y = 1.4; y < h - 1; y += 1.9) b.box([x * (w / 2 - 0.5) - 0.16, y, 0.8], [x * (w / 2 - 0.5) + 0.16, y + 0.32, 1.02]);
    });
  }
  return b.build();
}
/** The winch's great wheel, toothed, standing on its rim's foot, its axle along Z. */
export function wheelMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'gate-wheel' }), R = 3.1;
  b.at(compose(translation(0, R, 0), rotationX(Math.PI / 2)), () => {
    by(b, RUST, () => b.lathe([[R - 0.8, -0.35], [R, -0.35], [R, 0.35], [R - 0.8, 0.35], [R - 0.8, -0.35]], { segments: 20, smooth: false }));
    by(b, IRON, () => {
      b.lathe([[0.7, -0.6], [0.7, 0.6], [0, 0.6]], { segments: 10, capBottom: true });
      for (let q = 0; q < 6; q++) b.at(rotationY((q * Math.PI) / 3), () => b.box([0.5, -0.2, -0.22], [R - 0.7, 0.2, 0.22]));
      for (let q = 0; q < 14; q++) b.at(rotationY((q * Math.PI) / 7), () => b.box([R - 0.05, -0.3, -0.28], [R + 0.45, 0.3, 0.28]));
    });
  });
  return b.build();
}

/** (Drawn on a work's blocks, and falling with them.) A round work's dark stone skin, `rad` columns wide, from its ground to its top (world units), its guns looking out over its edge. */
export function casingMesh(rad: number, high: number, dark: boolean): MeshData {
  const b = new MeshBuilder({ ink: 'ring-casing' }), r = rad + 0.72;
  by(b, dark ? BLACK : LOW, () => b.lathe([[r + 0.25, 0], [r, high - 1.5]], { segments: 18 }));
  by(b, dark ? BLACKER : TRIM, () => b.lathe([[r, high - 1.5], [r + 0.5, high - 0.7], [r + 0.35, high + 0.55], [r - 0.3, high + 0.55], [r - 0.3, high - 0.2]], { segments: 18 }));
  by(b, dark ? COLD : LIT, () => {
    for (let q = 0; q < 14; q++) if (rand(q, 'case', Math.round(rad * 10)) > 0.3) b.at(rotationY((q / 14) * Math.PI * 2), () => b.quad([-0.09, high * 0.4, r + 0.2], [0.09, high * 0.4, r + 0.2], [0.09, high * 0.4 + 0.34, r + 0.19], [-0.09, high * 0.4 + 0.34, r + 0.19]));
  });
  return b.build();
}
