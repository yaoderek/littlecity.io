// What goes on about the World Tree (World 20). Owner: World.
//
//   leaves   now and then a few come off a heap and down on the air, in slow swings, lie on the sea turning, and are gone under
//   birds    a flock wheels round the crown; by twos and threes they come down on it, sit, and go up again; at night all sit
//   shafts   by day, light comes down through the gaps in the crown and moves with the wind

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { leafMesh } from '@/life/lights/fighting/wonder-gifts/world-tree/leaf.draw';
import { capFor } from '@/life/lights/view';
import { fly, place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { SUN } from '@/parts/ground/kit';
import type { Body } from './body';
import { crownParts, type Mass3 } from './leaves';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const ease = (v: number): number => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const M = new Array<number>(16).fill(0);

/** A white bird: a slim body, two wings bent at the wrist, dark at their tips. */
const birdMesh = (): MeshData => cached('world-tree-bird', () => {
  const b = new MeshBuilder({ ink: 'world-tree-bird' });
  const both = (p: readonly (readonly [number, number, number])[]): void => { for (let i = 1; i + 1 < p.length; i++) { b.tri(p[0]!, p[i]!, p[i + 1]!); b.tri(p[0]!, p[i + 1]!, p[i]!); } };
  b.setPattern(airborne(PATTERN.none)).setInk('bird').setColor('#fbf6ea');
  both([[0, 0.05, 0.42], [0.07, 0, 0.1], [0.04, 0, -0.42], [-0.04, 0, -0.42], [-0.07, 0, 0.1]]);
  for (const s of [-1, 1]) {
    both([[0, 0.03, 0.16], [s * 0.42, 0.16, 0.12], [s * 0.42, 0.14, -0.1], [0, 0.03, -0.12]]);
    b.setColor('#cfc6bd');
    both([[s * 0.42, 0.16, 0.12], [s * 0.95, 0.06, -0.12], [s * 0.42, 0.14, -0.1]]);
    b.setColor('#fbf6ea');
  }
  return b.build();
});
/** A shaft of light: three thin walls turned to each other, 1 long, down along -y. */
const shaftMesh = (): MeshData => cached('world-tree-shaft', () => {
  const b = new MeshBuilder({ ink: 'world-tree-shaft' }), N = 12;
  b.setPattern(PATTERN.beam).setInk('shaft').setColor('#ffe9a8');
  const ring = (i: number, r: number, y: number): [number, number, number] => [Math.cos((i / N) * Math.PI * 2) * r, y, Math.sin((i / N) * Math.PI * 2) * r];
  for (let i = 0; i < N; i++) {
    const n = (j: number): [number, number, number] => [Math.cos((j / N) * Math.PI * 2), 0, Math.sin((j / N) * Math.PI * 2)];
    b.quad(ring(i + 1, 1.5, -1), ring(i, 1.5, -1), ring(i, 1, 0), ring(i + 1, 1, 0), { normals: [n(i + 1), n(i), n(i), n(i + 1)], edge: [1, 1, 0.05, 0.05] });
  }
  return b.build();
});

interface Leaf { h: InstanceHandle; t: number; from: readonly [number, number, number]; seed: number; x: number; z: number }
interface Bird { h: InstanceHandle; sits: Mass3; turn: number; r: number; y: number; pace: number; at: number; seed: number }

export class Lively {
  private readonly leaves: Leaf[] = [];
  private readonly birds: Bird[] = [];
  private readonly shafts: { h: InstanceHandle; x: number; z: number; y: number; long: number; r: number }[] = [];
  private t = 0;
  private n = 1;
  private next = 1;
  private readonly tops: Mass3[];
  private readonly all: Mass3[];

  constructor(private readonly stage: LifeStage, private readonly body: Body) {
    const parts = crownParts();
    this.tops = parts.map((l) => l[0]!);
    this.all = parts.flat();
    for (let i = 0; i < capFor(18, 9, 5); i++) this.leaves.push({ h: stage.spawnMesh(leafMesh(0), HIDDEN), t: -1, from: [0, 0, 0], seed: i, x: 0, z: 0 });
    for (let i = 0; i < capFor(16, 8, 5); i++) {
      const v = (q: string): number => rand(20, i, q);
      this.birds.push({ h: stage.spawnMesh(birdMesh(), HIDDEN), sits: this.tops[Math.floor(v('s') * this.tops.length)]!, turn: v('t') * 6.28, r: 17 + 9 * v('r'), y: 37 + 11 * v('y'), pace: 0.16 + 0.07 * v('p'), at: v('a') * 60, seed: i });
    }
    for (let i = 0; i < capFor(6, 3, 0); i++) {
      const a = 0.5 + i * 1.15, r = 8 + 4 * rand(21, i);
      this.shafts.push({ h: stage.spawnMesh(shaftMesh(), HIDDEN), x: Math.cos(a) * r, z: Math.sin(a) * r, y: 35.5, long: 20 + 8 * rand(22, i), r: 0.7 + 0.7 * rand(23, i) });
    }
  }

  step(dt: number, signals: Signals): void {
    this.t += dt;
    const { x, z } = this.body, w = signals.wind(x, z), light = signals.time.light;
    // Leaves: more in a gust.
    if ((this.next -= dt * (0.6 + 1.6 * w.strength)) < 0) {
      const f = this.leaves.find((l) => l.t < 0), s = this.n++;
      this.next = 0.5 + 1.6 * rand(24, s);
      if (f) {
        const m = this.all[Math.floor(rand(25, s) * this.all.length)]!, a = rand(26, s) * 6.28;
        if (this.body.holds(x + m.x, m.y, z + m.z)) Object.assign(f, { t: 0, seed: s, from: [x + m.x + Math.cos(a) * m.w * 0.95, m.y - m.h * 0.45, z + m.z + Math.sin(a) * m.w * 0.95] });
      }
    }
    for (const l of this.leaves) {
      if (l.t < 0) continue;
      l.t += dt;
      const s = l.seed, fall = 1.7 + 0.5 * rand(s, 'v'), down = (l.from[1] - SEA_Y) / fall, lies = 7 + 5 * rand(s, 'l'), u = Math.min(l.t, down), size = 0.62 + 0.3 * rand(s, 'b');
      if (l.t > down + lies) {
        l.t = -1;
        l.h.setMatrix(HIDDEN);
        continue;
      }
      // (To and fro in slow swings, farther out on the wind; it tips the way it swings.)
      const q = u * 1.35 + s, side = Math.sin(q) * 1.1, dir = s * 2.4, px = l.from[0] + w0(u, w.dirX) + Math.cos(dir) * side, pz = l.from[2] + w0(u, w.dirZ) + Math.sin(dir) * side, y = l.from[1] - fall * u + 0.28 * Math.cos(2 * q);
      const on = l.t - down, k = Math.min(1, l.t * 2.5) * (on > lies - 1.5 ? Math.max(0.01, (lies - on) / 1.5) : 1);
      if (on < 0) l.h.setMatrix(fly(px, Math.max(SEA_Y + 0.06, y), pz, dir + u * 0.5, 0.35 * Math.sin(q + 0.7), 0.75 * Math.cos(q), size * k, M));
      // On the water: it turns about, slower and slower, and is let go under.
      else l.h.setMatrix(fly(px + 0.25 * on * w.dirX, SEA_Y + 0.05 + 0.03 * Math.sin(on * 1.4 + s), pz + 0.25 * on * w.dirZ, dir + down * 0.5 + 1.6 * (1 - Math.exp(-on * 0.35)) * (s % 2 ? 1 : -1), 0.05 * Math.sin(on * 1.2), 0.06 * Math.cos(on), size * k, M));
    }
    for (const b of this.birds) this.bird(b, x, z, light);
    const k = Math.max(0, Math.min(1, (light - 0.45) * 2.2));
    for (const [i, s] of this.shafts.entries()) {
      const a = k * (0.62 + 0.38 * Math.sin(this.t * 0.23 + i * 1.9)) * 0.34;
      if (a <= 0.01) {
        s.h.setMatrix(HIDDEN);
        continue;
      }
      // (Leaning as the sun's light does.)
      const m = place(x + s.x + 0.4 * Math.sin(this.t * 0.31 + i), s.y, z + s.z, 0, s.r, s.long, s.r, M);
      m[4] = SUN[0] * s.long * 0.32;
      m[6] = SUN[1] * s.long * 0.32;
      s.h.setMatrix(m);
      s.h.setParams(a, 0, -1);
    }
  }

  /** A bird's round: a while on the wing, down to its perch, a while on it, and up again. */
  private bird(b: Bird, x: number, z: number, light: number): void {
    const wing = 26 + 12 * rand(b.seed, 'w'), sit = light < 0.25 ? 90 : 12 + 9 * rand(b.seed, 'q'), all = wing + sit, t = (this.t + b.at) % all, perch = b.sits;
    const stands = this.body.holds(x + perch.x, perch.y, z + perch.z);
    // 0 on its perch to 1 on its round.
    const up = stands ? ease(t / 5) * (1 - ease((t - wing + 6) / 6)) : 1, c = (this.t + b.at) * b.pace + b.turn;
    const rx = Math.cos(c) * b.r, rz = Math.sin(c) * b.r * 0.92, ry = b.y + 1.4 * Math.sin(this.t * 0.5 + b.seed), px = perch.x + ((b.seed % 3) - 1) * 0.8, pz = perch.z + ((b.seed % 5) - 2) * 0.5, py = perch.y + perch.h * 1.12 + 0.1;
    const at = (v: number): [number, number, number] => [x + px + (rx - px) * v, py + (ry - py) * v + 2.5 * Math.sin(v * Math.PI), z + pz + (rz - pz) * v];
    const [bx, by, bz] = at(up), beat = this.t * (8.5 + 1.5 * rand(b.seed, 'b')) + b.seed, glide = ease(Math.sin(this.t * 0.55 + b.seed * 1.3) * 1.6), flap = up < 0.02 ? 0.05 : (Math.sin(beat) * 1.6 + 0.5) * (1 - 0.85 * glide * (up > 0.98 ? 1 : 0)) + 0.5 * glide;
    const m = fly(bx, by, bz, up < 0.02 ? b.turn : Math.atan2(-Math.sin(c), Math.cos(c) * 0.92), 0, up < 0.02 ? 0 : 0.32 * up, 0.95, M);
    // (Folded as it sits.)
    const fold = up < 0.02 ? 0.35 : 0.35 + 0.65 * ease(up * 12);
    for (let i = 0; i < 3; i++) {
      m[i] = m[i]! * fold;
      m[4 + i] = m[4 + i]! * flap;
    }
    if (up < 0.02) m[5] = 0.6;
    b.h.setMatrix(m);
  }

  release(): void {
    for (const l of [...this.leaves, ...this.birds, ...this.shafts]) l.h.release();
  }
}
/** How far the wind has carried a leaf in so long. */
const w0 = (u: number, d: number): number => d * 0.55 * u;
