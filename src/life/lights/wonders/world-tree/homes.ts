// How the World Tree is lived in (World 20): a stair round its trunk, lit doors along it, rope bridges from garden to garden, round
// homes hung under its boughs, the gallery its lighthouse stands on. Owner: World. Pure.

import { CELL_H } from '@/core/grid';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { lump, tube as stick } from '@/parts/ground/kit';
import { axis, C, deckOf, ledgeCells, LEDGES, LIMBS, rootLine, ROOTS, T, TOP, trunkR, type Limb, type P3 } from './shape';
import { boughLine, smooth, type Line } from './wood';

const begun = (): MeshBuilder => new MeshBuilder({ ink: 'world-tree-homes' });
const WOOD = [176, 134, 92] as const, DARK = [118, 82, 60] as const, ROPE = [206, 178, 130] as const, LAMP = [255, 208, 116] as const;
const far = (a: P3, b: P3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** A round stick along points that may turn any way: each length has a frame of its own. */
const tube = (b: MeshBuilder, pts: readonly P3[], r: number | readonly number[], o: { seg: number }): void => {
  for (let i = 0; i + 1 < pts.length; i++) stick(b, [pts[i]!, pts[i + 1]!], typeof r === 'number' ? r : [r[i]!, r[i + 1]!], o);
};
type Paint = (color: readonly [number, number, number], ink: string, pattern?: number) => void;
const paint = (b: MeshBuilder): Paint => (color, ink, pattern = PATTERN.none) => void b.setPattern(airborne(pattern as typeof PATTERN.none)).setInk(ink).setColor(color);

/** The boughs and roots that leave the trunk, as lines with their thickness. */
let grown: Line[] | null = null;
export const limbLines = (): Line[] => (grown ??= [...LIMBS.filter((l) => l.bud).map((l) => smooth(boughLine(l), 0.6)), ...ROOTS.map((r, k) => smooth(rootLine(r, k), 0.6))]);
/** How far a place is from the nearest bough's or root's bark (under 0: in it). */
export function toLimb(p: P3): number {
  let d = Infinity;
  for (const { pts, r } of limbLines()) for (let i = 0; i < pts.length; i++) {
    const q = pts[i]!, x = p[0] - q[0], y = p[1] - q[1], z = p[2] - q[2];
    d = Math.min(d, Math.sqrt(x * x + y * y + z * z) - r[i]!);
  }
  return d;
}
/** What is worked out in steps, all at once. */
const whole = <V>(steps: Generator<void, V>): V => {
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
};
/** (Platform 38) Where all of it goes, worked out a piece at a time: asked for in one, it was a frame of 50 ms. */
export function* homesAhead(stands: readonly boolean[]): Generator<void, void> {
  limbLines();
  yield;
  climb ??= yield* stairSteps();
  doorsAt ??= yield* doorSteps();
  if (hung?.key !== stands.join()) hung = { key: stands.join(), ropes: yield* ropeSteps(stands) };
}
/** The homes on the ledges: their middles. */
export const ledgeHomes = (): P3[] => LEDGES.map((l) => { const c = ledgeCells(l), e = c[c.length - 1]!, [x, , z] = T(e[0], 0, e[2]); return [x, (l.y + 0.8) * CELL_H, z]; });

/** A step of the stair: its bearing about the trunk, its height. */
export interface Step { a: number; y: number; /** How far out it runs there: past the roots that lie on the bark. */ r: number; /** A bough goes out through it. */ shut: boolean }
/** The stair: from the rock up into the boughs, where it goes about the trunk with the fewest boughs and homes in its way. */
let climb: Step[] | null = null;
export const stair = (): Step[] => (climb ??= whole(stairSteps()));
function* stairSteps(): Generator<void, Step[]> {
  const homes = ledgeHomes();
  // (Where it begins and how often it goes round were looked for once, over all of them: this meets the fewest.)
  const Y0 = 10.2, Y1 = 27.4, turns = 1.8, n = 140, list: Step[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (BEGINS + (i / n) * turns) * Math.PI * 2, y = Y0 + (Y1 - Y0) * (i / n), [ax, az] = axis(y), R = trunkR(y) * 1.03;
    let r = 0;
    const lies = (o: number): boolean => toLimb([ax + Math.cos(a) * (R + o), y + 0.35, az + Math.sin(a) * (R + o)]) < 0;
    for (let o = 0.1; o <= 1.7; o += 0.2) if (lies(o)) r = o + 0.1;
    list.push({ a, y, r: Math.min(r, 1.5), shut: r > 1.5 || homes.some((h) => Math.hypot(ax + Math.cos(a) * (R + 0.6) - h[0], (y - h[1]) * 0.9, az + Math.sin(a) * (R + 0.6) - h[2]) < 1.6) });
    if (i % 8 === 7) yield;
  }
  // (It goes out round a root and in again smoothly.)
  for (let k = 0; k < 6; k++) list.forEach((s, i) => (s.r = Math.max(s.r, ((list[i - 1] ?? s).r + (list[i + 1] ?? s).r) / 2 - 0.02)));
  return list;
}
const BEGINS = 5 / 36;
/** A place `out` from the trunk's bark at a step. */
export function beside(s: Step, out: number, up = 0): P3 {
  const [ax, az] = axis(s.y), R = trunkR(s.y) * 1.03 + s.r + out;
  return [ax + Math.cos(s.a) * R, s.y + up, az + Math.sin(s.a) * R];
}
const clear = (s: Step): boolean => !s.shut;

/** The stair: planks let into the bark, a beam under their ends, a rope on posts, a lantern on every sixth. */
export function stairMesh(): MeshData {
  const b = begun(), p = paint(b), list = stair();
  let run: Step[] = [];
  const rail = (): void => {
    if (run.length > 2) {
      p(DARK, 'beam', PATTERN.bark);
      tube(b, run.map((s) => beside(s, 0.92, -0.13)), 0.085, { seg: 5 });
      p(ROPE, 'rope');
      tube(b, run.map((s) => beside(s, 0.98, 0.72)), 0.05, { seg: 4 });
    }
    run = [];
  };
  list.forEach((s, i) => {
    if (!clear(s)) return rail();
    run.push(s);
    const [x, y, z] = beside(s, 0.4);
    p(i % 2 ? WOOD : [190, 148, 104], `step${i % 2}`, PATTERN.planks);
    b.at([Math.cos(s.a), 0, Math.sin(s.a), 0, 0, 1, 0, 0, -Math.sin(s.a), 0, Math.cos(s.a), 0, x, y, z, 1], () => b.box([-0.75 - s.r, -0.08, -0.19], [0.6, 0, 0.19]));
    if (i % 3) return;
    p(DARK, 'post');
    tube(b, [beside(s, 0.96, -0.1), beside(s, 0.98, 0.8)], 0.05, { seg: 4 });
  });
  rail();
  for (const [x, y, z] of stairLamps()) lantern(b, x, y, z, 0.8);
  return b.build();
}
const stairLamps = (): P3[] => stair().filter((s, i) => i % 6 === 3 && clear(s)).map((s) => beside(s, 0.98, 1.0));

/** A paper lantern, its cap over it: `size` 1 is half a unit across. Its middle at (x, y, z). */
export function lantern(b: MeshBuilder, x: number, y: number, z: number, size = 1): void {
  const p = paint(b);
  p(LAMP, 'lamp', PATTERN.glow);
  lump(b, x, y, z, 0.26 * size, 0.31 * size, 0.26 * size, { seg: 8, rings: 5 });
  p([150, 92, 66], 'cap');
  lump(b, x, y + 0.27 * size, z, 0.18 * size, 0.08 * size, 0.18 * size, { seg: 7, rings: 3 });
}

/** Where a door is let into the trunk: on the stair, clear of the wood that grows out by it. */
let doorsAt: Step[] | null = null;
export const doors = (): Step[] => (doorsAt ??= whole(doorSteps()));
function* doorSteps(): Generator<void, Step[]> {
  const out: Step[] = [], homes = ledgeHomes();
  for (const [i, s] of stair().entries()) {
    if (i % 24 === 23) yield;
    if (out.some((o) => far(beside(o, 0), beside(s, 0)) < 3.4)) continue;
    if (s.shut || [-0.55, 0, 0.55].some((e) => [0.3, 1.4].some((u) => toLimb(beside({ ...s, r: 0, a: s.a + e / trunkR(s.y) }, 0.45, u)) < 0.05))) continue;
    if (homes.some((h) => far(h, beside(s, 0.6, 0.8)) < 2.4)) continue;
    out.push(s);
  }
  return out;
}
const HUES = [[196, 84, 70], [78, 132, 140], [214, 158, 72], [120, 140, 82]] as const;
/** The doors: a round-headed door standing open on a lit room, its lip of bark, a hood, a lantern at its side. */
export function doorsMesh(): MeshData {
  const b = begun(), p = paint(b);
  doors().forEach((s, k) => {
    const [cos, sin] = [Math.cos(s.a), Math.sin(s.a)], R = trunkR(s.y + 0.8);
    const at = (u: number, v: number, w: number): P3 => { const o = beside({ ...s, r: 0, y: s.y + 0.02 }, 0.3 + w - (u * u) / (2 * R)); return [o[0] - sin * u, o[1] + v, o[2] + cos * u]; };
    // Its outline: straight sides and a round head.
    const W = 0.58, H = 1.12, N = 9, line = (g: number): [number, number][] => [[W + g, -0.05], ...Array.from({ length: N + 1 }, (_, i): [number, number] => { const q = (i / N) * Math.PI; return [Math.cos(q) * (W + g), H + Math.sin(q) * (W + g)]; }), [-W - g, -0.05]];
    const pane = (g: number, w: number): void => { const o = line(g), m = at(0, H * 0.6, w); for (let i = 0; i < o.length; i++) { const e = o[i]!, f = o[(i + 1) % o.length]!; b.tri(m, at(f[0], f[1], w), at(e[0], e[1], w), { normals: [[cos, 0, sin], [cos, 0, sin], [cos, 0, sin]] }); } };
    // (The bark comes out to it all round.)
    p([184, 142, 102], `jamb${k}`, PATTERN.bark);
    tube(b, line(0.12).map(([u, v]) => at(u, v, 0)), 0.2, { seg: 6 });
    tube(b, line(0.2).map(([u, v]) => at(u, v, -0.3)), 0.3, { seg: 6 });
    p([255, 212, 126], `lit${k}`, PATTERN.glow);
    pane(0.02, 0.02);
    // The door itself, half open, and what is seen of the room: a table's edge and a lamp's chain.
    p(HUES[k % 4]!, `door${k}`, PATTERN.planks);
    const leaf = (u: number, v: number): P3 => at(-W + (u + W) * 0.34, v, 0.06 + (u + W) * 0.55), o = line(-0.03), m = leaf(0, H * 0.6);
    for (let i = 0; i < o.length; i++) { const e = o[i]!, f = o[(i + 1) % o.length]!; b.tri(m, leaf(f[0], f[1]), leaf(e[0], e[1])); b.tri(m, leaf(e[0], e[1]), leaf(f[0], f[1])); }
    p(DARK, `sill${k}`);
    tube(b, [at(-W - 0.1, 0, 0.2), at(W + 0.1, 0, 0.2)], 0.1, { seg: 5 });
    // A hood of shingles over it.
    p(HUES[(k + 1) % 4]!, `hood${k}`, PATTERN.shingles);
    const y = H + W + 0.32;
    b.quad(at(-0.95, y - 0.3, 0.75), at(0, y - 0.05, 0.85), at(0, y + 0.42, -0.1), at(-0.95, y + 0.1, -0.1));
    b.quad(at(0, y - 0.05, 0.85), at(0.95, y - 0.3, 0.75), at(0.95, y + 0.1, -0.1), at(0, y + 0.42, -0.1));
    const l = at(W + 0.42, H + 0.12, 0.35);
    lantern(b, l[0], l[1], l[2], 0.75);
  });
  return b.build();
}

/** How far a bridge hangs, by its length. */
const SAG = 0.32;
/** A rope bridge from the edge of one garden to another's. */
export interface Rope { a: P3; b: P3; of: readonly [number, number] }
/** The bridges between the gardens that stand: short ones first, two to a garden at most, clear of the trunk and of other gardens. */
export function ropes(stands: readonly boolean[]): readonly Rope[] {
  const key = stands.join();
  if (hung?.key !== key) hung = { key, ropes: whole(ropeSteps(stands)) };
  return hung.ropes;
}
let hung: { key: string; ropes: readonly Rope[] } | null = null;
function* ropeSteps(stands: readonly boolean[]): Generator<void, Rope[]> {
  const found: (Rope & { long: number })[] = [], top = (l: Limb): P3 => { const [x, y, z] = deckOf(l); return T(x, y + 1, z); };
  const between = (l: Limb, i: number, m: Limb, j: number): void => {
    if (j <= i || !stands[i] || !stands[j] || l.crown !== m.crown || l.r < 3 || m.r < 3) return;
    const p = top(l), q = top(m), d = Math.hypot(q[0] - p[0], q[2] - p[2]), long = d - l.r - m.r + 0.7, [ux, uz] = [(q[0] - p[0]) / d, (q[2] - p[2]) / d];
    if (long < 2.2 || long > 16 || Math.abs(q[1] - p[1]) > long * 0.5) return;
    const a: P3 = [p[0] + ux * (l.r - 0.5), p[1] + 0.05, p[2] + uz * (l.r - 0.5)], b: P3 = [q[0] - ux * (m.r - 0.5), q[1] + 0.05, q[2] - uz * (m.r - 0.5)];
    for (let t = 0.06; t < 0.95; t += 0.06) {
      const s: P3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - SAG * long * t * (1 - t), a[2] + (b[2] - a[2]) * t], [ax, az] = axis(s[1]);
      if (Math.hypot(s[0] - ax, s[2] - az) < trunkR(s[1]) + 0.9 || toLimb(s) < 0.3) return;
      if (LIMBS.some((o, k) => k !== i && k !== j && stands[k] && o.r > 2 && ((g) => Math.hypot(g[0] - s[0], g[2] - s[2]) < o.r + 0.4 && s[1] > g[1] - o.r * 0.7 - 0.6 && s[1] < g[1] + 1.6)(top(o)))) return;
    }
    found.push({ a, b, of: [i, j], long });
  };
  for (const [i, l] of LIMBS.entries()) {
    LIMBS.forEach((m, j) => between(l, i, m, j));
    yield;
  }
  const used = new Map<number, number>();
  return found.sort((x, y) => x.long - y.long).filter(({ of }) => {
    if (of.some((k) => (used.get(k) ?? 0) >= 2)) return false;
    for (const k of of) used.set(k, (used.get(k) ?? 0) + 1);
    return true;
  });
}
const span = (r: Rope, t: number, up = 0, side = 0): P3 => {
  const dx = r.b[0] - r.a[0], dz = r.b[2] - r.a[2], run = Math.hypot(dx, dz);
  return [r.a[0] + dx * t - (dz / run) * side, r.a[1] + (r.b[1] - r.a[1]) * t - SAG * run * t * (1 - t) + up, r.a[2] + dz * t + (dx / run) * side];
};
export function ropeMesh(r: Rope): MeshData {
  const b = begun(), p = paint(b), run = Math.hypot(r.b[0] - r.a[0], r.b[2] - r.a[2]), n = Math.max(5, Math.round(run / 0.4)), yaw = Math.atan2(r.b[2] - r.a[2], r.b[0] - r.a[0]);
  // (It moves in its middle, not at its ends.)
  b.setSway((x, _y, z) => { const t = Math.max(0, Math.min(1, Math.hypot(x - r.a[0], z - r.a[2]) / run)); return 1.2 * t * (1 - t); });
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = span(r, i / n), [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    p(i % 2 ? WOOD : [192, 150, 106], `plank${i % 2}`);
    // (Its place is in the world, for the sway.)
    const q = (u: number, h: number, v: number): P3 => [x + c * u - s * v, y + h, z + s * u + c * v];
    b.quad(q(-0.15, 0, 0.42), q(0.15, 0, 0.42), q(0.15, 0, -0.42), q(-0.15, 0, -0.42));
    b.quad(q(-0.15, -0.07, -0.42), q(0.15, -0.07, -0.42), q(0.15, -0.07, 0.42), q(-0.15, -0.07, 0.42));
    for (const v of [-1, 1]) b.quad(q(-0.15 * v, -0.07, 0.42 * v), q(0.15 * v, -0.07, 0.42 * v), q(0.15 * v, 0, 0.42 * v), q(-0.15 * v, 0, 0.42 * v));
  }
  p(ROPE, 'rope');
  const m = Math.max(6, Math.round(run / 0.9));
  for (const side of [-0.45, 0.45]) {
    tube(b, Array.from({ length: m + 1 }, (_, i) => span(r, i / m, 0.72, side)), 0.045, { seg: 4 });
    tube(b, Array.from({ length: m + 1 }, (_, i) => span(r, i / m, -0.04, side)), 0.045, { seg: 4 });
    for (let i = 0; i <= m; i++) tube(b, [span(r, i / m, -0.04, side), span(r, i / m, 0.72, side)], i % m ? 0.025 : 0.08, { seg: 4 });
  }
  for (const [x, y, z] of ropeLamps(r)) lantern(b, x, y, z, 0.8);
  return b.build();
}
const ropeLamps = (r: Rope): P3[] => [0.22, 0.5, 0.78].map((t, i) => span(r, t, 0.4, i % 2 ? 0.45 : -0.45));

/** A round home hung under a bough: where its rope is tied, how long the rope, which way its door looks, its bough. */
export interface Pod { at: P3; rope: number; turn: number; size: number; of: number; hue: number }
export function pods(stands: readonly boolean[]): Pod[] {
  const out: Pod[] = [], homes = ledgeHomes();
  LIMBS.forEach((l, k) => {
    if (!stands[k] || !l.bud || l.r < 3 || l.crown) return;
    const { pts, r } = smooth(boughLine(l), 0.5), big = l.r >= 4;
    for (const share of big ? [0.62, 0.86] : [0.8]) {
      const i = Math.round(pts.length * share), q = pts[i], size = big ? 1.05 : 0.85;
      if (!q) continue;
      const rope = 0.7 + ((k * 7 + i) % 5) * 0.28, m: P3 = [q[0], q[1] - r[i]! - rope - size, q[2]], [ax, az] = axis(m[1]);
      if (Math.hypot(m[0] - ax, m[2] - az) < trunkR(m[1]) + size + 0.9 || out.some((o) => far([o.at[0], o.at[1] - o.rope - o.size, o.at[2]], m) < 2.6) || homes.some((h) => far(h, m) < 2.4)) continue;
      if (LIMBS.some((o, j) => j !== k && stands[j] && ((g) => Math.hypot(g[0] - m[0], g[2] - m[2]) < o.r + 0.8 && Math.abs(m[1] - g[1]) < 1.6 + o.r * 0.5)(T(deckOf(o)[0], deckOf(o)[1], deckOf(o)[2])))) continue;
      out.push({ at: [q[0], q[1] - r[i]! * 0.7, q[2]], rope: rope + r[i]! * 0.3, turn: Math.atan2(q[2], q[0]) + (((k * 5 + i) % 7) / 7 - 0.5) * 0.9, size, of: k, hue: out.length });
    }
  });
  return out;
}
/** The home about the place its rope is tied at: a woven ball under a thatched cap, its door and two windows lit. Its door looks along x. */
export function podMesh(o: Pod): MeshData {
  const b = begun(), p = paint(b), s = o.size, y = -o.rope - s * 1.15;
  p(ROPE, 'rope');
  tube(b, [[0, 0.2, 0], [0, -o.rope + 0.1, 0]], 0.06, { seg: 5 });
  p([222, 188, 134], 'ball', PATTERN.thatch);
  lump(b, 0, y, 0, s * 0.92, s * 0.95, s * 0.92, { seg: 14, rings: 9 });
  b.at([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, y, 0, 1], () => {
    p(HUES[o.hue % 4]!, 'roof', PATTERN.shingles);
    b.lathe([[1.22, 0.22], [0.92, 0.55], [0.5, 0.98], [0.1, 1.34]], { segments: 14 });
    p(DARK, 'eave');
    b.lathe([[0.7, 0.3], [1.22, 0.22]], { segments: 14 });
    // The belt, and the step before its door.
    p([168, 118, 80], 'belt');
    b.lathe([[0.9, -0.42], [0.95, -0.36], [0.92, -0.28]], { segments: 14 });
    const pane = (a: number, w: number, h: number, v: number, out: number, ink: string): void => {
      const pts = Array.from({ length: 12 }, (_, i): P3 => { const q = (i / 12) * Math.PI * 2, u = Math.cos(q) * w, e = Math.sin(q) * h; const R = out - (u * u + (e + v) * (e + v)) * 0.42; return [Math.cos(a) * R - Math.sin(a) * u, v + e, Math.sin(a) * R + Math.cos(a) * u]; });
      const m: P3 = [Math.cos(a) * (out - v * v * 0.42), v, Math.sin(a) * (out - v * v * 0.42)], n: P3 = [Math.cos(a), 0, Math.sin(a)];
      b.setInk(ink);
      for (let i = 0; i < 12; i++) b.tri(m, pts[(i + 1) % 12]!, pts[i]!, { normals: [n, n, n] });
    };
    for (const [a, w, h, v] of [[0, 0.32, 0.5, -0.16], [1.5, 0.22, 0.24, -0.04], [-1.5, 0.22, 0.24, -0.04], [3.1, 0.22, 0.24, -0.04]] as const) {
      p(DARK, `frame${a}`);
      pane(a, w + 0.09, h + 0.09, v, 1.0, `frame${a}`);
      p([255, 214, 128], `lit${a}`, PATTERN.glow);
      pane(a, w, h, v, 1.03, `lit${a}`);
    }
    p(WOOD, 'step');
    b.box([0.75, -0.76, -0.4], [1.35, -0.68, 0.4]);
  });
  lantern(b, s * 1.05, y + s * 0.02, s * 0.62, 0.65);
  return b.build();
}

/** The gallery at the head of the tree, clear of its leaves: a floor on brackets of living wood, a rail, lanterns. */
export function galleryMesh(): MeshData {
  const b = begun(), p = paint(b), y = (TOP + 2) * CELL_H, R = 2.3, [cx, cz] = [39 - C, 39 - C], round = (a: number, r: number, h: number): P3 => [cx + Math.cos(a) * r, y + h, cz + Math.sin(a) * r];
  b.at([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, cx, y, cz, 1], () => {
    p(WOOD, 'floor', PATTERN.planks);
    b.lathe([[0.9, -0.5], [R, -0.2]], { segments: 20 });
    p(DARK, 'rim');
    b.lathe([[R, -0.2], [R + 0.08, -0.1], [R, 0]], { segments: 20 });
    p([204, 164, 116], 'top', PATTERN.planks);
    b.lathe([[R, 0], [0, 0.01]], { segments: 20 });
  });
  p([170, 130, 94], 'arm', PATTERN.bark);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; tube(b, [round(a, 0.9, -2.2), round(a, 1.25, -1.1), round(a, R - 0.2, -0.2)], [0.26, 0.2, 0.12], { seg: 6 }); }
  p(DARK, 'post');
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; tube(b, [round(a, R - 0.1, 0), round(a, R - 0.1, 0.6)], 0.05, { seg: 4 }); }
  tube(b, Array.from({ length: 25 }, (_, i) => round((i / 24) * Math.PI * 2, R - 0.1, 0.6)), 0.06, { seg: 4 });
  for (const [x, h, z] of galleryLamps()) lantern(b, x, h, z, 0.95);
  return b.build();
}
/** The lighthouse as it is seen from the sea: a stout tower round the block's own, a glazed room at its head, a cap. */
export function lightMesh(): MeshData {
  const b = begun(), p = paint(b), y = (TOP + 2) * CELL_H, [x, z] = [39 - C, 39 - C], H = 4.05, r = (h: number): number => 1.12 - 0.36 * (h / H) ** 0.7;
  b.at([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], () => {
    const band = (h0: number, h1: number, c: readonly [number, number, number], ink: string): void => { p(c, ink, PATTERN.plaster); b.lathe([[r(h0), h0], [r((h0 + h1) / 2), (h0 + h1) / 2], [r(h1), h1]], { segments: 20 }); };
    [0, 1, 2, 3, 4].forEach((i) => band((i * H) / 5, ((i + 1) * H) / 5, i % 2 ? [214, 98, 78] : [250, 243, 228], `band${i}`));
    p(DARK, 'walk');
    b.lathe([[0.7, H - 0.05], [1.2, H + 0.02], [1.2, H + 0.14], [0, H + 0.15]], { segments: 20 });
    p([255, 226, 150], 'glass', PATTERN.glow);
    b.lathe([[0.62, H + 0.14], [0.62, H + 0.98]], { segments: 12 });
    p([214, 98, 78], 'cap', PATTERN.shingles);
    b.lathe([[0.55, H + 0.92], [0.95, H + 0.94], [0.55, H + 1.35], [0.09, H + 1.62], [0.09, H + 1.95], [0, H + 1.98]], { segments: 16 });
    p([255, 220, 140], 'door', PATTERN.glow);
    for (const [a, h] of [[1.3, 0.55], [1.3, 2.3], [-1.8, 1.6], [3.1, 2.9], [-0.3, 1.4]] as const) lump(b, Math.cos(a) * r(h), h, Math.sin(a) * r(h), 0.2, 0.3, 0.2, { seg: 8, rings: 5 });
    p(DARK, 'bar');
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; stick(b, [[Math.cos(a) * 0.65, H + 0.14, Math.sin(a) * 0.65], [Math.cos(a) * 0.65, H + 0.98, Math.sin(a) * 0.65]], 0.045, { seg: 4 }); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; stick(b, [[Math.cos(a) * 1.14, H + 0.1, Math.sin(a) * 1.14], [Math.cos(a) * 1.14, H + 0.5, Math.sin(a) * 1.14]], 0.03, { seg: 4 }); }
    tube(b, Array.from({ length: 17 }, (_, i): P3 => [Math.cos((i / 16) * Math.PI * 2) * 1.14, H + 0.5, Math.sin((i / 16) * Math.PI * 2) * 1.14]), 0.035, { seg: 4 });
  });
  return b.build();
}
const galleryLamps = (): P3[] => Array.from({ length: 8 }, (_, i): P3 => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [39 - C + Math.cos(a) * 2.25, (TOP + 2) * CELL_H - 0.55, 39 - C + Math.sin(a) * 2.25]; });

/** Every light of these, for its shine at dusk (./shine.ts). */
export const homeLights = (stands: readonly boolean[]): { at: P3; r: number }[] => [
  ...stairLamps().map((at) => ({ at, r: 1.5 })),
  ...doors().map((s) => ({ at: beside(s, 0.9, 0.9), r: 2 })),
  ...ropes(stands).flatMap((r) => ropeLamps(r).map((at) => ({ at, r: 1.5 }))),
  ...galleryLamps().map((at) => ({ at, r: 1.6 })),
];
