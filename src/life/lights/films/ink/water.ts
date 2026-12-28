// White water and the great wave (Slice 07): one wave with a section of its own, that rises and curls over, clawed with foam; and water
// flung up from a point. Its sums are the shader's own (./glsl.ts WALL_SUM), so a boat can lie on its foot. Owner: Slice.

import { add, clamp, cross, hash, hue, lerp, mix3, pose, smooth, sub, unit, type Eye, type V3 } from './maths';
import { agesAt, humpAt, letBy, lobeAt, type Ages } from './breaker';
import { ball, claw } from './shapes';
import type { InkStage, Many } from './stage';

const WHITE: V3 = hue('#f4f7ff');

/** The great wave's section as it rises, and as it stands over her: how far out, how high; foot, face, lip. */
const RISE: readonly (readonly [number, number])[] = [[2.2, 0], [1.6, 0.03], [1.15, 0.1], [0.82, 0.22], [0.58, 0.38], [0.42, 0.56], [0.32, 0.74], [0.28, 0.89], [0.27, 0.98], [0.23, 1.0], [0.16, 0.98], [0.08, 0.93], [0, 0.86], [-0.1, 0.77]];
const CURL: readonly (readonly [number, number])[] = [[2.15, 0.002], [1.5, 0.02], [0.98, 0.075], [0.62, 0.19], [0.41, 0.36], [0.3, 0.55], [0.3, 0.73], [0.4, 0.88], [0.58, 0.975], [0.78, 0.985], [0.95, 0.92], [1.05, 0.82], [1.09, 0.72], [1.1, 0.64]];
/** Its back, from the lip's end over its top and down to the sea behind: as it rises, and as it breaks. */
const BACK0: readonly (readonly [number, number])[] = [[-0.1, 0.77], [-0.16, 0.72], [-0.24, 0.66], [-0.33, 0.59], [-0.43, 0.52], [-0.55, 0.44], [-0.68, 0.36], [-0.83, 0.28], [-1, 0.21], [-1.2, 0.145], [-1.42, 0.09], [-1.66, 0.045], [-1.95, 0.01], [-2.3, -0.02]];
const BACK1: readonly (readonly [number, number])[] = [[1.1, 0.64], [1.17, 0.76], [1.14, 0.9], [1.02, 1.01], [0.82, 1.07], [0.58, 1.08], [0.32, 1.02], [0.05, 0.9], [-0.25, 0.73], [-0.58, 0.53], [-0.95, 0.33], [-1.35, 0.16], [-1.8, 0.04], [-2.3, -0.02]];
export const back = (k: number): number[][] => BACK0.map((a, i) => [lerp(a[0], BACK1[i]![0], k), lerp(a[1], BACK1[i]![1], k)]);
export const profile = (k: number): number[][] => RISE.map((a, i) => [lerp(a[0], CURL[i]![0], k), lerp(a[1], CURL[i]![1], k)]);
function section(prof: readonly number[][], v: number): [number, number] {
  const s = clamp(v) * 13, i = Math.min(12, Math.floor(s)), f = s - i, a = prof[Math.max(0, i - 1)]!, b = prof[i]!, c = prof[i + 1]!, d = prof[Math.min(13, i + 2)]!;
  const q = (n: 0 | 1): number => 0.5 * (2 * b[n]! + (c[n]! - a[n]!) * f + (2 * a[n]! - 5 * b[n]! + 4 * c[n]! - d[n]!) * f * f + (3 * b[n]! - a[n]! - 3 * c[n]! + d[n]!) * f * f * f);
  return [q(0), q(1)];
}

export interface Wall {
  /** Its foot's middle, the way it faces (yaw: 0 toward +z), how high, how long, how far its ends fall away, how far it leans over. */
  at: V3;
  yaw: number;
  tall: number;
  long: number;
  fall: number;
  curl: number;
  seed: number;
  /** How much white water hangs down it, and an eye in it: u, v, half its breadth, how open; where it looks. */
  foam?: number;
  /** A long one that is seen from over it: how ragged its lip is, how far its ends bend back, how far its heaps have run along it. It has a back. */
  ragged?: { k: number; bend: number; run: number };
  /** How high over the sea its face begins, white water run out in lobes (its own foot, if not told). */
  foot?: number;
  /** Seen from over its lip (1): the claws on its face are left out, its back has its own. */
  over?: number;
  /** How much of its white water is there at all (1; 0: a bare back, going under). */
  white?: number;
  /** It comes to land, and breaks: its three ages (./breaker.ts). */
  ages?: Ages;
  /** The morning through it where it is thin; her on it, and how much white water there is about her. */
  dawn?: readonly [number, number, number, number];
  keel?: readonly [number, number, number, number, number];
  eye?: { u: number; v: number; r: number; open: number; look?: readonly [number, number]; glow?: number; beast?: number } | null;
}
/** What of the wall is the same all the way up at one place along it: reckoned once for many points of it. */
interface Column { tall: number; j: number; a: number; b: number; lobe: number; hump: number; first: number; last: number; age: number; high: number }
function columnAt(w: Wall, x: number): Column {
  const u = x / w.long, g = w.ages, r = w.ragged, ph = r?.run ?? 0, j = 0.5 * Math.sin(u * 3.1 + w.seed) + 0.3 * Math.sin(u * 7.3 + 2 * w.seed), [first, last] = g ? agesAt(g, x) : [0, 0], high = w.tall * (g ? letBy(g, x) : 1);
  return {
    tall: high * (1 - w.fall * smooth(0.1, 1, Math.abs(u))) * (1 + 0.07 * j), j, high, first, last, age: g ? lerp(lerp(g.age[1], g.age[0], first), g.age[2], last) : -1,
    a: r ? 0.5 * Math.sin(x * 0.047 + ph * 0.6) + 0.3 * Math.sin(x * 0.121 - ph * 0.9 + 1.7) + 0.2 * Math.sin(x * 0.29 + ph * 1.4 + 0.6) : 0, b: r ? (0.6 * Math.sin(x * 0.083 - ph * 0.7 + 2.4) + 0.4 * Math.sin(x * 0.21 + ph * 1.1)) * smooth(4, 46, Math.abs(x - 8)) : 0,
    lobe: g ? g.lobes * lobeAt(x, ph) : 0, hump: g ? 0.16 * g.lobes * humpAt(x, ph) : 0,
  };
}
function agedAt(g: Ages, v: number, { first, last }: Column, behind: boolean): [number, number] {
  const of = (i: 0 | 1 | 2): [number, number] => section(behind ? g.at[i].back : g.at[i].face, v), b = of(1), k = first > 0 ? first : last;
  if (k <= 0) return b;
  const o = of(first > 0 ? 0 : 2);
  return [lerp(b[0], o[0], k), lerp(b[1], o[1], k)];
}
/** A point of the wall (./../../films/ink/glsl.ts WALL_SUM `wallAt`). */
export function wallAt(w: Wall, prof: readonly number[][], u: number, v: number, behind = false, col = columnAt(w, u * w.long)): V3 {
  const x = u * w.long, g = w.ages, q = g ? agedAt(g, v, col, behind) : section(prof, v), r = w.ragged, up = behind ? 1 - 0.75 * v : smooth(0.35, 0.75, v), edge = behind ? 1 - v : v;
  const z = (behind ? 0 : col.lobe * (1 - v)) + q[0] * (g?.long ?? 1) * w.tall * (1 + 0.12 * col.j * edge) + (r ? r.k * w.tall * 0.13 * col.b * up : 0) - (r ? r.bend : w.tall * 0.35) * u * u, c = Math.cos(w.yaw), s = Math.sin(w.yaw);
  return [w.at[0] + x * c + z * s, w.at[1] + q[1] * (1 + col.hump * (behind ? 1 - v : 1)) * col.tall * (1 + (r?.k ?? 0) * 0.2 * col.a * up), w.at[2] - x * s + z * c];
}
/** Chance, as `hash` gives it, kept for what asks again every drawing: `i` below 3000. */
const KEPT: (Float32Array | undefined)[] = [];
const kept = (i: number, k: number): number => (KEPT[k] ??= Float32Array.from({ length: 3000 }, (_, n) => hash(n, k)))[i]!;

/** How far what has broken is heaved up and out at a place of it (./glsl.ts WALL_SUM `heap`): out, up. */
function heapAt(ink: InkStage, w: Wall, g: Ages, x: number, v: number, behind: boolean, t: number, at: V3, { age: old, high }: Column): [number, number] {
  const on = smooth(0.45, 1.2, old) * smooth(1.2, 3.2, Math.hypot(x - g.x, (v - 0.15) * 12)) * (w.keel ? smooth(1.3, 3.4, Math.hypot(at[0] - w.keel[0], at[2] - w.keel[1])) : 1);
  if (on <= 0) return [0, 0];
  const big = clamp(high, 0.6, 14), run = behind ? 1 + v : v, s = 0.2 / (0.75 + big * 0.33), y = run * big * 2.2 + t * big * 0.5, l = ink.lumps(x * s, y * s, 0.13), m = ink.lumps(x * s * 2.3, y * s * 2.3 + t * 0.05, 0.61);
  const far = ((Math.sqrt(l) - 0.4) * 0.34 + (Math.sqrt(m) - 0.4) * 0.15) * on * big * (behind ? 1 - smooth(0.35, 0.8, v) : smooth(0, 0.24, v)) * lerp(1, 0.75, smooth(2, 3, old));
  return [0.75 * far, 0.9 * far];
}

/** How high the wave stands over a place: its back, and its face from half way up. */
export function overAt(w: Wall, x: number, z: number): number {
  const u = (x - w.at[0]) / w.long;
  let y = -1e3;
  for (const [p, behind] of [[back(w.curl), true], [profile(w.curl), false]] as const) {
    let a = wallAt(w, p, u, behind ? 0 : 0.45, behind);
    for (let i = 1; i <= 26; i++) {
      const b = wallAt(w, p, u, behind ? i / 26 : 0.45 + (0.55 * i) / 26, behind);
      if ((a[2] - z) * (b[2] - z) <= 0) y = Math.max(y, lerp(a[1], b[1], (a[2] - z) / (a[2] - b[2] || 1)));
      a = b;
    }
  }
  return y;
}

/** The first water of it under a place, coming to it from before the wave: its front, or, past its lip, its back (-1000: none of it reaches so far). */
export function frontAt(w: Wall, x: number, z: number): number {
  const u = (x - w.at[0]) / w.long;
  for (const behind of [false, true]) {
    let a = wallAt(w, [], u, 0, behind);
    for (let i = 1; i <= 40; i++) {
      const b = wallAt(w, [], u, i / 40, behind);
      if ((a[2] - z) * (b[2] - z) <= 0) return lerp(a[1], b[1], (a[2] - z) / (a[2] - b[2] || 1));
      a = b;
    }
  }
  return -1e3;
}

/** Where a boat lies on the wall's foot, and how that runs under her. */
export function onWall(w: Wall, prof: readonly number[][], x: number, z: number): { y: number; pitch: number } {
  const u = (x - w.at[0]) / w.long;
  let a = wallAt(w, prof, u, 0), b = a;
  for (let i = 1; i <= 60 && b[2] > z; i++) [a, b] = [b, wallAt(w, prof, u, i * 0.012)];
  const k = clamp((a[2] - z) / (a[2] - b[2] || 1));
  return { y: lerp(a[1], b[1], k), pitch: Math.atan2(b[1] - a[1], a[2] - b[2]) };
}

/** Draws them: made once for a film (its claws and drops are kept on the card). */
export class Water {
  private readonly claws: Many[];
  private readonly drops: Many;
  /** The same claws of fewer corners, where there are very many. */
  private readonly crowdOf: Many[];
  /** Billows of white water: those that stand large on the page, and the others. */
  private readonly great: Many;
  private readonly lesser: Many;
  /** Where the breaking wave's are written, drawing after drawing (kept: a megabyte thrown away each time is felt). */
  private held: { claws: Float32Array[]; drops: Float32Array; big: Float32Array; small: Float32Array } | null = null;

  constructor(private readonly ink: InkStage) {
    this.claws = [0, 1, 2].map((k) => {
      const s = claw(k);
      return ink.many(s.position, s.normal, 12);
    });
    this.crowdOf = [0, 1, 2].map((k) => {
      const s = claw(k, true);
      return ink.many(s.position, s.normal, 12);
    });
    const b = ball(1), round = ball(2);
    this.great = ink.many(round.position, round.normal, 12);
    this.lesser = ink.many(b.position, b.normal, 12);
    this.drops = ink.many(b.position, b.position, 12);
  }

  /** The great wave, its white claws, and the drops that hang about its lip. */
  wall(w: Wall, t: number, dropsAll = 1, bare = false, near = false): void {
    const g = w.ages, prof = g ? g.at[1].face : profile(w.curl), two = t, e = w.eye, white = w.white ?? 1;
    const all = (n: 'face' | 'back'): number[][] => (g ? [...g.at[1][n], ...g.at[0][n], ...g.at[2][n]] : n === 'face' ? prof : back(w.curl));
    const told0 = {
      ...(g ? { uAges: [g.x, g.near, g.far, 1], uAgesK: [...g.age, g.long], uLet: [...g.between, g.lobes], uDawn: w.dawn ?? [0, 0, 0, 0], uKeel: w.keel ? w.keel.slice(0, 4) : [0, 0, 0, 0], uKeelY: w.keel?.[4] ?? 0 } : {}),
      uProf: all('face'), uFoot: w.foot ?? -1e3, uWallB: w.ragged ? [w.ragged.k, w.ragged.bend, w.ragged.run, 0] : [0, 0, 0, 0], uWall: [w.tall, w.long, w.fall, w.seed],
      uWallC: [hue('#050916'), hue('#0c1a3c'), hue('#1c4374'), hue('#4f9dbb'), WHITE], uWallK: [bare ? 3 : lerp(1.6, 0.735, white), 1, bare ? 0 : 0.8, (w.foam ?? 0.7) * white],
      uEyeAt: e ? [e.u, e.v, e.r, e.open] : [0, 0, 0, 0], uEyeK: e ? [e.look?.[0] ?? 0, e.look?.[1] ?? 0, e.glow ?? 1, e.beast ?? 1] : [0, 0, 0, 0],
      uEyeC: [hue('#fff6b8'), hue('#ffc21f'), hue('#ff5a1a'), hue('#ff7a2a')],
    }, m0 = pose(w.at[0], w.at[1], w.at[2], w.yaw);
    const behind = (): void => this.ink.wall(m0, { ...told0, uProf: all('back'), uWallB: [w.ragged?.k ?? 0, w.ragged?.bend ?? 0, w.ragged?.run ?? 0, 1], uWallK: [0.62, 1, 0, 0.95] }, near), above = w.over ?? 0;
    if (above >= 0.5 || g) behind();
    this.ink.wall(m0, told0, near);
    if (above > 0 && above < 0.5 && !g) behind();
    if (bare || white <= 0) return;
    // Claws along the lip, in three ranks: the great ones at its edge, smaller behind and above.
    // (Always as many, so that each keeps its place from one drawing to the next.)
    const n = near ? 400 : 230, data = [0, 1, 2].map(() => new Float32Array(n * 12)), count = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const rank = i % 3, k = i % 3 === 0 ? 0 : 1 + (i % 2), a0 = -1 + (2 * (i + hash(i, w.seed))) / n, u = w.ragged ? a0 * lerp(0.3, 0.85, a0 * a0) : a0, v = rank === 0 ? 0.985 : rank === 1 ? 0.9 + 0.06 * hash(i, 5) : 0.74 + 0.14 * hash(i, 6);
      const p = wallAt(w, prof, u, v), near = 1 - 0.55 * Math.abs(u), size = w.tall * (rank === 0 ? 0.15 : rank === 1 ? 0.1 : 0.062) * (0.6 + 0.75 * hash(i, 7)) * near * (0.35 + 0.65 * Math.max(0.45, w.curl)) * white * (1 - (rank ? 1 : 0.65) * (w.over ?? 0));
      const roll = (hash(i, 8) - 0.5) * 0.9 + 0.06 * Math.sin(two * 5 + i), yaw = w.yaw + (hash(i, 9) - 0.5) * 0.8 + (hash(i, 11) > 0.5 ? Math.PI : 0), pitch = -0.35 + 0.5 * hash(i, 12);
      const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2), cr = Math.cos(roll / 2), sr = Math.sin(roll / 2);
      // (yaw, then pitch, then roll, as a quaternion)
      const x = cy * sp * cr + sy * cp * sr, y = sy * cp * cr - cy * sp * sr, z = cy * cp * sr - sy * sp * cr, q = cy * cp * cr + sy * sp * sr;
      data[k]!.set([p[0], p[1], p[2], size, x, y, z, q, 0, 1 + (i % 7), 0, 0], count[k]!++ * 12);
    }
    const told = { uManyC: WHITE, uManyShade: hue('#6f8fc4'), uManyInk: 1 };
    this.claws.forEach((c, k) => {
      this.ink.place(c, data[k]!, count[k]!, true);
      this.ink.crowd(c, told);
    });
    // Drops flung off it, hung in the air.
    const m = Math.round((near ? 130 : 260) * dropsAll), d = new Float32Array(Math.max(1, m) * 12);
    for (let i = 0; i < m; i++) {
      const u = (hash(i, 21) * 2 - 1) * 0.8, p = wallAt(w, prof, u, 0.99), f = hash(i, 22), far = f * f * w.tall * 0.42, a = hash(i, 23) * 6.283;
      // (None over the eye: nothing comes between it and them.)
      if (e && Math.abs(u - e.u) < 0.2) continue;
      d.set([p[0] + Math.cos(a) * far * 0.8 + Math.sin(w.yaw) * far * 0.7, p[1] - far * (0.15 + 1.05 * hash(i, 24)) + 0.4 * Math.sin(two * 2 + i), p[2] + Math.sin(a) * far * 0.6 + Math.cos(w.yaw) * far * 0.8, Math.min(45, w.tall) * (0.0028 + 0.0095 * hash(i, 25) ** 4), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], i * 12);
    }
    this.ink.place(this.drops, d, m, true);
    this.ink.crowd(this.drops, { ...told, uManyInk: 0.8 });
  }
  /**
   * The white water of the wave as it breaks (./breaker.ts; its billows are its own body, ./glsl.ts WALL_SUM): claws thick along its lip, that go with it as it falls; where it has broken, claws
   * torn along its billows, over its top and down its front; and what is flung up where the lip strikes. `from`, `to`: how
   * far each way of her it is made. `day`: the morning on it.
   */
  breaker(w: Wall, t: number, day: number, eye: V3, her: V3, from = 15, to = 46): void {
    const g = w.ages;
    if (!g) return;
    const N = 3000, D = 700, M = 1500, { claws, drops, big, small } = (this.held ??= { claws: [0, 1, 2].map(() => new Float32Array(N * 12)), drops: new Float32Array(D * 12), big: new Float32Array(M * 12), small: new Float32Array(M * 12) }), count = [0, 0, 0];
    const white = mix3(WHITE, hue('#fbfbff'), day), told = { uManyC: white, uManyShade: mix3(hue('#6f8fc4'), hue('#8db4e6'), day), uManyInk: 0.8 };
    // (All that stand near one another share a column of it.)
    const columns = new Map<number, Column>(), columnBy = (x: number): Column => {
      const k = Math.round(x * 6);
      let c = columns.get(k);
      if (!c) columns.set(k, (c = columnAt(w, k / 6)));
      return c;
    };
    /** A point of its own skin, heaved as it is. */
    const skin = (x: number, v: number, behind = false): V3 => { const c = columnBy(x), p = wallAt(w, [], x / w.long, v, behind, c), h = heapAt(this.ink, w, g, x, v, behind, t, p, c); return [p[0], p[1] + h[1], p[2] + h[0]]; };
    const ageAt = (x: number): number => columnBy(x).age;
    const tops = g.at.map((s) => Math.max(...s.back.map((p) => p[1]!))), highAt = (x: number): number => { const c = columnBy(x); return c.high * lerp(lerp(tops[1]!, tops[0]!, c.first), tops[2]!, c.last); };
    // (Its rolls, one behind another and higher, and where along them a claw is: thickest about her and toward the eye.)
    const wide = Math.max(0, w.tall - 14), lead = from + wide;
    const along = (i: number, k: number): number => { const h = kept(i, k); return h < 0.72 ? g.x - lead + ((lead + 14) * h) / 0.72 : g.x + 14 + (to + wide - 14) * ((h - 0.72) / 0.28) ** 1.3; };
    // (Nothing of it comes between the eye and her: how much of its size what is `r` great may have at a place.)
    const to_ = sub([her[0], her[1] + 0.7, her[2]], eye), off = Math.hypot(...to_), way = unit(to_), yaw = w.keel?.[2] ?? 0, c = Math.cos(yaw), s = Math.sin(yaw);
    const clear = (p: V3, r: number): number => {
      const d = sub(p, eye), a = d[0] * way[0] + d[1] * way[1] + d[2] * way[2];
      // (Nor is any of it within her, over her rail: her own length and breadth, as high as her mast.)
      const x = p[0] - her[0], y = p[1] - her[1], z = p[2] - her[2], out = y + r < 0.35 || y - r > 3 ? 1 : smooth(0.95, 1.4, Math.hypot((x * c - z * s) / (0.75 + r), (x * s + z * c) / (1.7 + r)));
      if (a <= 0 || a > off + 0.4) return out;
      // (Up to her mast's top.)
      const up = d[1] - way[1] * a, tall = 1.9 * (a / off);
      return out * smooth(0.5, 1.15, Math.hypot(d[0] - way[0] * a, up > 0 ? Math.max(0, up - tall) : up, d[2] - way[2] * a) / (r * 0.8 + 1.5 * (a / off) + 0.01));
    };
    // (What is off the page is neither reckoned further nor sent: on a tall page most of it.)
    const { fwd, right, up: above, tanX, tanY } = this.ink.lens, offX = Math.hypot(1, tanX), offY = Math.hypot(1, tanY), unseen = (p: V3, r: number): boolean => {
      const x = p[0] - eye[0], y = p[1] - eye[1], z = p[2] - eye[2], d = x * fwd[0] + y * fwd[1] + z * fwd[2];
      return d < -r || Math.abs(x * right[0] + y * right[1] + z * right[2]) > d * tanX + r * offX || Math.abs(x * above[0] + y * above[1] + z * above[2]) > d * tanY + r * offY;
    };
    // (On a phone's page less than half as many, a quarter larger.)
    const few = this.ink.small ? 0.45 : 1, more = this.ink.small ? 1.25 : 1;
    for (let i = 0; i < N * few; i++) {
      const x = along(i, 3), age = ageAt(x), high = highAt(x), broken = 1.12 * smooth(1.05, 1.7, age) - 0.06, turns = kept(i, 4) - broken, rank = i % 3;
      // (As it comes down they give way to billows, and are fewer and greater.)
      const heavy = smooth(0.05, 0.75, age);
      if (high < 0.15 || (turns >= 0 && kept(i, 34) < 0.68 * heavy)) continue;
      let p: V3, size: number;
      if (turns < 0) {
        // Broken, there are only a few, small, torn off its edges: the front's, and the top's, where it goes over.
        const at = kept(i, 24), k = (t * (0.5 + 0.3 * kept(i, 31)) + kept(i, 32)) % 1;
        if (at > 0.24) continue;
        p = skin(x, at < 0.1 ? 0.03 + 0.18 * kept(i, 26) : 0.05 * kept(i, 26), at >= 0.1);
        size = high * lerp(0.04, 0.1, kept(i, 5) ** 2) * Math.sin(Math.PI * k);
        p = [p[0], p[1] + (at < 0.1 ? 0.35 : 1.1) * size, p[2] + size * 0.6];
      } else {
        // (On its lip: the great ones at its edge, smaller behind; heavier as it falls.)
        // (Down, its outer side is the front of it all: thick with them from the water to its top.)
        const down = smooth(0.7, 1, age), back_ = rank === 2 || kept(i, 33) < 0.6 * down, v = back_ ? lerp(0.01 + 0.24 * kept(i, 6) ** 1.5, 0.004 + 0.27 * kept(i, 6), down) : rank ? 0.955 + 0.03 * kept(i, 6) : 0.99;
        [p, size] = [skin(x, v, back_), high * (rank === 0 ? 0.17 : 0.12) * (0.55 + 0.7 * kept(i, 7)) * (0.8 + 0.6 * heavy)];
      }
      if (unseen(p, 3.2 * size)) continue;
      // (None is a great smooth thing right before the eye.)
      size = Math.min(size * smooth(0, 0.06, Math.abs(turns)), 0.04 + 0.1 * Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]));
      size *= more;
      size *= clear(p, size);
      const roll = (kept(i, 8) - 0.5) * 1.1 + 0.08 * Math.sin(t * 5 + i), yaw = (kept(i, 9) - 0.5) * 1.6 + (kept(i, 11) > 0.5 ? Math.PI : 0), pitch = -0.35 + 0.6 * kept(i, 12);
      const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2), cr = Math.cos(roll / 2), sr = Math.sin(roll / 2);
      claws[rank]!.set([p[0], p[1], p[2], size, cy * sp * cr + sy * cp * sr, sy * cp * cr - cy * sp * sr, cy * cp * sr - sy * sp * cr, cy * cp * cr + sy * sp * sr, 0, 1 + (i % 7), 0, 0], count[rank]!++ * 12);
    }
    // What has broken: billows, great and small and none like the next, over one another, that well up at the top of each roll of it, tumble down its front and go under.
    let nb = 0, ns = 0;
    for (let i = 0; i < M * few; i++) {
      const x = along(i, 41), age = ageAt(x), high = highAt(x), there = smooth(0.08, 0.7, age + 0.25 * kept(i, 42)) * smooth(0.05, 0.4, high), spent = smooth(2.5, 3.0, age);
      if (there <= 0) continue;
      const life = t * (0.55 + 0.35 * kept(i, 43)) + kept(i, 44), k = life % 1, nth = Math.floor(life) * 7, at = hash(i + nth, 45), s = hash(i + nth, 46), fell = kept(i, 49) - 1.12 * smooth(1, 1.35, age) + 0.06, front = at < 0.42, middle = !front && at < 0.8;
      // (As the lip comes down they are on its outer side; when it is down, in the three rolls.)
      const v = fell > 0 ? 0.01 + 0.26 * hash(i + nth, 50) : front ? 0.03 + 0.21 * (1 - k) : middle ? 0.27 + 0.4 * hash(i + nth, 52) ** 0.7 * (1 - 0.3 * k) : k < 0.3 ? 0.3 - k : 1 - (0.24 * (k - 0.3)) / 0.7, behind = fell > 0 || (!front && !middle && k < 0.3), p = skin(x, v, behind), far = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
      // (Right before the eye the small ones are left out: there it is a few great ones.)
      let r = (0.12 + high * 0.03 + (0.25 + high * 0.13) * s ** 4 + (front ? 0.34 * s * s * smooth(1.8, 2.6, age) : 0)) * smooth(0.12, 0.7, w.tall) * there * Math.sin(Math.PI * clamp(0.1 + 0.9 * k)) ** 0.5;
      if (s < 0.75) r *= smooth(4, 13, far + 9 * s);
      if (unseen(p, 2.5 * r)) continue;
      r = Math.min(r, 0.13 * far) * smooth(0, 0.06, Math.abs(fell));
      r *= more;
      r *= clear(p, r);
      // (Run out, they sink into it: only its very front keeps any.)
      r *= 1 - spent * (front ? 0.25 : 1);
      if (r < 0.03) continue;
      // (The body is drawn in coarser steps than it is reckoned here: over its top small ones sit deep in it, or they would hang in the air.)
      const sunk = front || fell > 0 ? 0 : 1.3 * Math.max(0, 0.75 - r);
      const a = kept(i, 47) * 3.14 + 0.7 * k, to = r > 0.045 * far ? big : small, n = to === big ? nb++ : ns++;
      to.set([p[0], p[1] + r * 0.12 - sunk, p[2] + r * 0.1, r, 0, Math.sin(a), 0, Math.cos(a), 1, 0, 0, hash(i + nth, 48)], n * 12);
      // Small curls, torn off its brow the way it rolls.
      if (s > 0.5 && r > 0.025 * far && far > 8 && k > 0.1 && k < 0.9 && (fell > 0 || at >= 0.8 || v > 0.56 || (front && v > 0.19))) for (let j = 0; j < 3; j++) {
        const kind = (i + j) % 3, u = (hash(i + nth, 51 + j) - 0.5) * 1.9, z = r * (0.32 + 0.4 * hash(i, 54 + j)) * smooth(0.1, 0.2, k) * smooth(0.9, 0.75, k) * clear(p, r), roll = u * 0.7 + 0.1 * Math.sin(t * 4 + i), yaw = u * 0.5 + (j === 1 ? Math.PI : 0), cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cr = Math.cos(roll / 2), sr = Math.sin(roll / 2);
        if (count[kind]! < N) claws[kind]!.set([p[0] + Math.sin(u) * r * 1.1, p[1] + r * (0.1 + 1.02 * Math.cos(u)) + z * 0.25, p[2] + r * 0.3, z, sy * sr, sy * cr, cy * sr, cy * cr, 0, 1 + (i % 7), 0, 0], count[kind]!++ * 12);
      }
    }
    const soft = { ...told, uManyInk: 0.5 };
    for (const [m, d, n] of [[this.great, big, nb], [this.lesser, small, ns]] as const) if (n) {
      this.ink.place(m, d, n, true);
      this.ink.crowd(m, soft);
    }
    // What is thrown up where the lip comes down: sheets of drops, higher than the wave, and falling.
    let m = 0;
    for (let i = 0; i < D; i++) {
      const x = along(i, 13), age = ageAt(x), high = highAt(x), s = (age - 0.95) * 0.62 - 0.12 * kept(i, 14);
      if (s < 0 || s > 1.15 || high < 0.5) {
        // (Else: what the wind takes off its lip.)
        if (age > 1.2 || kept(i, 15) > 0.45) continue;
        const k = (t * 1.3 + kept(i, 16)) % 1, p = wallAt(w, [], x / w.long, 0.03, true, columnBy(x));
        drops.set([p[0] + 0.05 * high * (kept(i, 17) - 0.5), p[1] + high * (0.12 * k - 0.1 * k * k), p[2] - high * 0.55 * k * (0.4 + kept(i, 18)), high * 0.009 * (0.4 + kept(i, 19) ** 3 * 1.8) * Math.sin(Math.PI * k), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], m++ * 12);
        continue;
      }
      const p = wallAt(w, [], x / w.long, 0.6, false, columnBy(x)), up = high * (0.5 + 1.1 * kept(i, 20)), out = high * (kept(i, 21) - 0.35) * 0.9;
      drops.set([p[0] + high * 0.35 * (kept(i, 22) - 0.5) * s, p[1] + up * 2.4 * s * (1 - s * 0.95), p[2] + out * s, high * 0.02 * (0.4 + 1.1 * kept(i, 23) ** 3) * (1 - s * 0.7), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], m++ * 12);
    }
    claws.forEach((d, k) => {
      if (!count[k]) return;
      this.ink.place(this.crowdOf[k]!, d, count[k]!, true);
      this.ink.crowd(this.crowdOf[k]!, told);
    });
    for (let i = 0; i < m; i++) drops[i * 12 + 3] = Math.min(drops[i * 12 + 3]!, 0.009 * Math.hypot(drops[i * 12]! - eye[0], drops[i * 12 + 1]! - eye[1], drops[i * 12 + 2]! - eye[2]));
    if (m) {
      this.ink.place(this.drops, drops, m, true);
      this.ink.crowd(this.drops, { ...told, uManyInk: 0.5 });
    }
  }
  /** Water on the glass before the eye: gobs of it that strike, and run down it. `k`: how much of it. */
  lens(e: Eye, t: number, k: number): void {
    const f = unit(sub(e.at, e.eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), n = 14, d = new Float32Array(n * 12);
    let m = 0;
    for (let i = 0; i < n; i++) {
      const life = t * 1.7 + hash(i, 71), turn = Math.floor(life), age = life - turn;
      if (hash(i, turn + 80) > k) continue;
      const x = (hash(i, turn + 90) - 0.5) * 1.5, y = (hash(i, turn + 91) - 0.5) * 0.95 - 0.22 * age * age, s = 0.006 * (0.5 + 1.6 * hash(i, turn + 92) ** 3) * (1 - age), at = add(add(add(e.eye, f, 0.6), r, x * 0.6), u, y * 0.6);
      d.set([...at, s, 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], m++ * 12);
    }
    if (!m) return;
    this.ink.place(this.drops, d, m, true);
    this.ink.crowd(this.drops, { uManyC: WHITE, uManyShade: hue('#a9c4ec'), uManyInk: 0.5 });
  }
  /**
   * A sheet of water thrown across before the eye: a torn front and what trails after it, `k` from -1 (coming) to 1 (gone), 0 as it is over
   * the middle of the picture; the way it goes (x, y, in the picture). It hides what is behind it for a moment, and what is there after comes out of it.
   */
  sheet(e: Eye, k: number, way: readonly [number, number], aspect: number, seed: number, near = 3, full = 1): void {
    if (Math.abs(k) >= 1) return;
    const f = unit(sub(e.at, e.eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), high = Math.tan((e.fov * Math.PI) / 360) * near * (aspect < 1.15 ? Math.min(1.7, Math.sqrt(1.15 / aspect) * 1.06) : 1), wide = high * aspect, reach = Math.abs(way[0]) * wide + Math.abs(way[1]) * high, across = Math.abs(way[0]) * high + Math.abs(way[1]) * wide;
    const n = Math.round(240 * full), d = [0, 1, 2].map(() => new Float32Array(n * 12)), count = [0, 0, 0], drops = new Float32Array(60 * 12), front = k * (2.6 * reach + 0.6 * high);
    for (let i = 0; i < n + 60; i++) {
      const drop = i >= n, back = drop ? -0.7 * hash(i, seed) : hash(i, seed) ** 1.25 * 2.1 * reach * lerp(0.4, 1, full), a = (hash(i, seed + 1) * 2 - 1) * 1.2 * across, torn = 0.35 * high * Math.sin((a / high) * 3.1 + seed) + 0.18 * high * Math.sin((a / high) * 7.7 + seed * 2);
      const p = front - back + torn + 0.6 * reach, x = way[0] * p - way[1] * a, y = way[1] * p + way[0] * a, z = near * (0.12 * hash(i, seed + 2));
      if (Math.abs(x) > wide * 1.5 || Math.abs(y) > high * 1.6) continue;
      const at = add(add(add(e.eye, f, near + z), r, x), u, y), size = high * (drop ? 0.012 + 0.04 * hash(i, seed + 3) ** 3 : (0.34 + 0.4 * hash(i, seed + 3)) * lerp(0.45, 1, full) * (1 - 0.35 * (back / (2.1 * reach)))), turn = Math.atan2(way[1], way[0]) + (hash(i, seed + 4) - 0.5) * 1.5, h = Math.atan2(-f[0], -f[2]) / 2, ch = Math.cos(h), sh = Math.sin(h), cz = Math.cos(turn / 2), sz = Math.sin(turn / 2);
      const o = [...at, size, sh * sz, sh * cz, ch * sz, ch * cz, 0, 1 + (i % 7), 0, 0];
      if (drop) drops.set(o, count[2]!++ * 12);
      else d[i % 2]!.set(o, count[i % 2]!++ * 12);
    }
    const told = { uManyC: WHITE, uManyShade: hue('#5f8fd0'), uManyInk: 1 };
    for (const c of [0, 1]) if (count[c]) {
      this.ink.place(this.claws[c]!, d[c]!, count[c]!, true);
      this.ink.crowd(this.claws[c]!, told);
    }
    if (count[2]) {
      this.ink.place(this.drops, drops, count[2]!, true);
      this.ink.crowd(this.drops, told);
    }
  }
  /** White water flung up from a point: gobs of it, thrown and falling. */
  spray(at: V3, way: V3, s: number, n: number, size: number, seed: number, shade = hue('#6f8fc4'), ink = 1): void {
    const d = new Float32Array(n * 12), k = s + 0.02;
    for (let i = 0; i < n; i++) {
      const sp = 0.4 + 1.1 * hash(i, seed), x = (hash(i, seed + 1) - 0.5) * 1.4, y = 0.5 + 0.9 * hash(i, seed + 2), z = (hash(i, seed + 3) - 0.5) * 1.4;
      const v: V3 = [(way[0] + x) * sp, (way[1] + y) * sp, (way[2] + z) * sp], l = Math.hypot(...way) || 1;
      d.set([at[0] + v[0] * k * 9, at[1] + v[1] * k * 9 - 6 * k * k * 2.2, at[2] + v[2] * k * 9, size * (0.16 + 0.8 * hash(i, seed + 4) ** 4) * Math.max(0.15, 1 - k * 0.7) * Math.min(1, l), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], i * 12);
    }
    const told = { uManyC: WHITE, uManyShade: shade, uManyInk: ink }, m = Math.floor(n / 4), c = new Float32Array(m * 12);
    this.ink.place(this.drops, d, n, true);
    this.ink.crowd(this.drops, told);
    // (Torn with it, claws of white water nearer to where it broke.)
    for (let i = 0; i < m; i++) {
      const a = hash(i, seed + 7) * 6.283, near = 0.25 + 0.4 * hash(i, seed + 8);
      c.set([at[0] + (d[i * 12]! - at[0]) * near, at[1] + (d[i * 12 + 1]! - at[1]) * near, at[2] + (d[i * 12 + 2]! - at[2]) * near, size * (2.4 + 3.4 * hash(i, seed + 9)) * Math.max(0.2, 1 - k * 0.8), 0, 0, Math.sin(a / 2), Math.cos(a / 2), 0, 1 + (i % 7), 0, 0], i * 12);
    }
    this.ink.place(this.claws[1]!, c, m, true);
    this.ink.crowd(this.claws[1]!, told);
  }
}
