// What the wonders' gestures are made of (Slice 06): lamps that come on, birds, what drifts and what falls the wrong way.
// Each is a handful of meshes moved by the film's own clock; nothing is made after its set is laid. Owner: Slice.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { clamp01, easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import type { At } from './wonder';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
export const hash = (a: number, b: number): number => {
  const x = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return x - Math.floor(x);
};
export const share = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));

/** A lamp: a small warm ball, lit from within. */
export const glow = (hue: string): MeshData =>
  cached(`film-lamp-${hue}`, () => {
    const b = new MeshBuilder({ ink: 'film-lamp' });
    b.setPattern(airborne(PATTERN.glow)).setInk('glow').setColor(hue);
    smoothBall(b, 0, 0, 0, 1, 1, 1, 10, 7);
    return b.build();
  });
/**
 * (Look 09) A paper lantern: round and lit from within, deeper towards its ends, a dark lid and foot. A lone ball of one
 * yellow read as a disc pasted on the picture by night.
 */
const lantern = (hue: string): MeshData =>
  cached(`film-lantern-${hue}`, () => {
    const b = new MeshBuilder({ ink: 'film-lamp' });
    const way: [number, number][] = [[0.42, -0.86], [0.8, -0.52], [0.97, 0], [0.8, 0.52], [0.42, 0.86]];
    b.setInk('glow').setPattern(airborne(PATTERN.glow));
    for (let i = 0; i + 1 < way.length; i++) b.setColor(i === 0 ? '#e9983f' : i === 3 ? '#f4ad4e' : hue).lathe([way[i]!, way[i + 1]!], { segments: 10 });
    b.setInk('lid').setPattern(airborne(PATTERN.none)).setColor('#5a4336');
    b.lathe([[0, -1.02], [0.46, -1.02], [0.46, -0.84], [0, -0.84]], { segments: 8 });
    b.lathe([[0.5, 0.84], [0.5, 0.98], [0.16, 1.16], [0, 1.16]], { segments: 8 });
    return b.build();
  });
/** A bird far off: a body no thicker than a pencil's stroke, two wings, a dark tip to each. */
const birdMesh = (hue: string): MeshData =>
  cached(`film-bird-${hue}`, () => {
    const b = new MeshBuilder({ ink: 'film-bird' });
    b.setPattern(airborne(PATTERN.none)).setInk('bird').setColor(hue);
    for (const s of [-1, 1]) {
      const p: [number, number, number][] = [[0, 0, 0.3], [s * 0.55, 0.34, 0.14], [s * 1.15, 0.12, -0.16], [s * 0.5, 0.26, -0.14], [0, 0, -0.32]];
      for (let i = 1; i < 4; i++) {
        b.tri(p[0]!, p[i]!, p[i + 1]!);
        b.tri(p[0]!, p[i + 1]!, p[i]!);
      }
    }
    return b.build();
  });
const leafMesh = (hue: string): MeshData =>
  cached(`film-leaf-${hue}`, () => {
    const b = new MeshBuilder({ ink: 'film-leaf' });
    b.setPattern(airborne(PATTERN.none)).setInk('leaf').setColor(hue);
    b.quad([0, 0, 0.5], [0.24, 0.05, 0.05], [0, 0, -0.5], [-0.24, 0.05, 0.05]);
    b.quad([-0.24, 0.05, 0.05], [0, 0, -0.5], [0.24, 0.05, 0.05], [0, 0, 0.5]);
    return b.build();
  });
/** A drop, or a bubble: round, pale. */
export const dropMesh = (): MeshData =>
  cached('film-drop', () => {
    const b = new MeshBuilder({ ink: 'film-drop' });
    b.setPattern(airborne(PATTERN.none)).setInk('drop').setColor('#dcecf7');
    smoothBall(b, 0, 0, 0, 1, 1.25, 1, 7, 5);
    return b.build();
  });

/** A ring on the water, thin, one unit across from its middle: it grows by its scale. */
const ringMesh = (): MeshData =>
  cached('film-ring', () => {
    const b = new MeshBuilder({ ink: 'film-ring' }), N = 96;
    b.setPattern(airborne(PATTERN.none)).setInk('ring').setColor('#eaf4fa');
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, e = ((i + 1) / N) * Math.PI * 2;
      const at = (r: number, v: number): [number, number, number] => [Math.cos(v) * r, 0, Math.sin(v) * r];
      b.quad(at(0.985, a), at(0.985, e), at(1, e), at(1, a));
    }
    return b.build();
  });
/** Rings that run out over the sea from (x, z), each from its moment. */
export class Rings {
  private readonly all: Many;
  constructor(stage: LifeStage, private readonly o: { x: number; z: number; at: readonly number[]; from: number; pace: number; long: number }) {
    this.all = new Many(stage, ringMesh(), o.at.length);
  }
  step(t: number): void {
    const o = this.o;
    o.at.forEach((on, i) => {
      const u = (t - on) / o.long, r = o.from + o.pace * (t - on);
      // (It thins to nothing by sinking: under the sea it is not seen.)
      if (u <= 0 || u >= 1) this.all.hide(i);
      else this.all.put(i, o.x, SEA_Y + 0.07 * (1 - u) + 0.01, o.z, 0, r, 1, r);
    });
  }
  release(): void {
    this.all.release();
  }
}

let there = 1;
/** How much of what a film added is still there, 1 to 0: as the view goes home it dwindles, small and far off, and is gone (./wonder.ts). */
export const stillThere = (): number => there;
export function setStillThere(k: number): void {
  there = k;
}

/** Some of one mesh, each posed every frame. */
export class Many {
  private readonly list: InstanceHandle[] = [];
  private readonly m = new Array<number>(16).fill(0);
  constructor(stage: LifeStage, mesh: MeshData, readonly n: number) {
    for (let i = 0; i < n; i++) this.list.push(stage.spawnMesh(mesh, HIDDEN));
  }
  hide(i: number): void {
    this.list[i]!.setMatrix(HIDDEN);
  }
  put(i: number, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number): void {
    this.list[i]!.setMatrix(place(x, y, z, yaw, sx * there, sy * there, sz * there, this.m));
  }
  turn(i: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, size: number, flap = 1): void {
    const m = fly(x, y, z, yaw, pitch, roll, size * there, this.m);
    m[4] = m[4]! * flap;
    m[5] = m[5]! * flap;
    m[6] = m[6]! * flap;
    this.list[i]!.setMatrix(m);
  }
  release(): void {
    for (const h of this.list) h.release();
    this.list.length = 0;
  }
}

/** Lanterns, each coming on at its own moment with a small leap, and then a slow flicker. */
export class Lamps {
  private readonly all: Many;
  constructor(stage: LifeStage, private readonly at: readonly (At & { on: number; size?: number })[], hue = '#ffd37a') {
    this.all = new Many(stage, lantern(hue), at.length);
  }
  step(t: number): void {
    this.at.forEach((p, i) => {
      const u = share(t, p.on, p.on + 0.35);
      if (u <= 0) return this.all.hide(i);
      const s = 0.72 * (p.size ?? 0.42) * (easeOut(u) + 0.7 * Math.sin(u * Math.PI)) * (1 + 0.06 * Math.sin(t * 5 + i * 2.4));
      this.all.put(i, p.x, p.y, p.z, 0, s, s, s);
    });
  }
  release(): void {
    this.all.release();
  }
}

/** Birds that go up from where they sat and wheel round (x, z), wider and higher. */
export class Birds {
  private readonly all: Many;
  constructor(stage: LifeStage, n: number, private readonly o: { x: number; z: number; from: readonly At[]; at: number; r: number; high: number; up: number; size?: number; hue?: string }) {
    this.all = new Many(stage, birdMesh(o.hue ?? '#f7f2e6'), n);
  }
  step(t: number): void {
    const o = this.o;
    for (let i = 0; i < this.all.n; i++) {
      const s = t - o.at - 0.9 * hash(i, 3);
      if (s <= 0) {
        this.all.hide(i);
        continue;
      }
      const home = o.from[i % o.from.length]!, a0 = Math.atan2(home.x - o.x, home.z - o.z), r0 = Math.hypot(home.x - o.x, home.z - o.z);
      const go = easeOut(share(s, 0, 4.5)), pace = 0.34 + 0.16 * hash(i, 5), a = a0 + pace * s, r = r0 + (o.r * (0.7 + 0.6 * hash(i, 7)) - r0) * go;
      const y = home.y + (o.high + o.up * (hash(i, 9) - 0.3) - home.y) * go + 0.6 * Math.sin(s * 1.1 + i);
      const beat = Math.sin(s * (9 + 2 * hash(i, 11)) + i * 1.7), glide = clamp01(Math.sin(s * 0.7 + i) * 2);
      this.all.turn(i, o.x + Math.sin(a) * r, y, o.z + Math.cos(a) * r, a + Math.PI / 2, 0.12 * (1 - go), -0.28, (o.size ?? 0.8) * (0.8 + 0.4 * hash(i, 13)), beat * (1 - 0.8 * glide) + 0.5 * glide);
    }
  }
  release(): void {
    this.all.release();
  }
}

/** What drifts off a place on the wind: leaves off a crown. */
export class Leaves {
  private readonly all: Many[];
  constructor(stage: LifeStage, private readonly n: number, private readonly o: { from: readonly At[]; at: readonly number[]; wind: readonly [number, number]; size: number; long: number }, hues: readonly string[]) {
    this.all = hues.map((h) => new Many(stage, leafMesh(h), Math.ceil(n / hues.length)));
  }
  step(t: number): void {
    const o = this.o, k = this.all.length;
    for (let i = 0; i < this.n; i++) {
      const many = this.all[i % k]!, j = Math.floor(i / k), begins = o.at[i % o.at.length]! + 1.3 * hash(i, 2), s = t - begins, long = o.long * (0.7 + 0.5 * hash(i, 4));
      if (s <= 0 || s >= long) {
        many.hide(j);
        continue;
      }
      const u = s / long, p = o.from[Math.floor(hash(i, 6) * o.from.length)]!, sp = 2.6 + 2.2 * hash(i, 8), side = 1.6 * Math.sin(s * 1.3 + i);
      const [wx, wz] = o.wind, size = o.size * (0.7 + 0.6 * hash(i, 10)) * Math.min(1, 5 * u, 6 * (1 - u));
      many.turn(j, p.x + wx * sp * s - wz * side, p.y + 1.6 * Math.sin(s * 0.9 + i * 2) - 0.32 * s * s * 0.5, p.z + wz * sp * s + wx * side, s * 1.7 + i, s * 2.1 + i, s * 1.3, size);
    }
  }
  release(): void {
    for (const m of this.all) m.release();
  }
}

/** Drops (or bubbles) that rise, each from its place to its height, over and over. */
export class Risers {
  private readonly all: Many;
  constructor(stage: LifeStage, private readonly at: readonly (At & { to: number; on: number; size: number; long: number })[]) {
    this.all = new Many(stage, dropMesh(), at.length);
  }
  step(t: number, till: number): void {
    this.at.forEach((p, i) => {
      const s = t - p.on;
      if (s <= 0 || (Math.floor(s / p.long) * p.long + p.on > till)) return this.all.hide(i);
      const u = (s % p.long) / p.long, k = u * u * (0.35 + 0.65 * u), size = p.size * Math.min(1, u * 8, (1 - u) * 10);
      this.all.put(i, p.x + 0.12 * Math.sin(t * 3 + i), Math.max(SEA_Y, p.y) + (p.to - p.y) * k, p.z + 0.12 * Math.cos(t * 2.6 + i), 0, size, size * (1 + 0.8 * u), size);
    });
  }
  release(): void {
    this.all.release();
  }
}
