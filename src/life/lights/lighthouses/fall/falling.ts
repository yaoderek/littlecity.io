// A drawn tower broken, down and up again (Fighting 38): the stones of ./cut.ts moved by ./fall.ts, with their dust, water
// and noise. Owner: Lighthouses. ../towers.show.ts has one of these for a tower a missile flies at (`ready`), and draws the
// whole tower itself only while `whole`.
//
//   ready    the tower is cut and its stones drawn, hidden, a slice of a frame at a time: the blow costs no long frame
//   down     the stones fall; dust rolls over the island; the stump smokes
//   rising   `UP.after` seconds later, once nothing of it moves and nothing flies: the stones go back, from the foot up

import type { Mat4Like } from '@/core/mat4';
import { rand } from '@/core/rand';
import { slice } from '@/core/slices';
import { frameLeft } from '@/render/frame-work';
import { NO_TURN, type Rot } from '@/gen/damage/turn';
import type { MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { capFor } from '@/life/lights/view';
import { dustMesh, emberMesh, smokeMesh, sprayMesh } from '@/life/mischief/meshes';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import type { Outline } from '../../fighting/blast/solid';
import { Fx } from '../../sea/acts/gun.show';
import { crownMesh } from '../../sea/life/splash';
import { cutTower, type Cut, type Stone } from './cut';
import { riseAt, towerFall, type Fall, type FallEvent, type FallWorld, type Lay, type Mass } from './fall';
import { fallSound, type FallSound } from './sound';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Seconds after the last blow it goes up again; the lamp comes back over so many after it stands. */
export const UP = { after: 180, lamp: 4 } as const;
/** Milliseconds of cutting in a frame; stones first drawn in one. */
const WORK = { ms: 3.5, least: 2.2, stones: 5, lumps: 9 } as const;
const M = new Array<number>(16).fill(0);

export interface TowerAt {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export class Falling {
  phase: 'ready' | 'down' | 'rising' = 'ready';
  private lumps: boolean;
  private cutting: Generator<void, Stone[]> | null;
  private stones: Stone[] = [];
  private drawn: InstanceHandle[] = [];
  private fall: Fall | null = null;
  private fx: Fx[] = [];
  private lays: Lay[] = [];
  private order: number[] = [];
  private set = new Set<number>();
  private t = 0;
  private smoke = 0;
  private splashed = 0;
  private dusted = 0;
  private falls = 0;
  /** How big it is beside the Great Lighthouse (1), and its clouds beside that one's. */
  private big: number;
  private cloud: number;
  private sound: FallSound | null = null;
  /** Seconds since it was hit first, and the ground's shake now. */
  shake = 0;
  private waiting: { x: number; y: number; z: number; dir: readonly [number, number]; reach: number }[] = [];

  /** What is cut loose of something built (../../wonders/falling): it goes over by itself, no blow bursts it, and it stands as long as its caller says. */
  private masses: { m: Mass; dir: readonly [number, number] }[] = [];

  constructor(private stage: LifeStage, mesh: MeshData | Generator<void, Stone[]>, private cut: Cut, private at: TowerAt, private world: FallWorld, private seed: number, private crush: (x: number, z: number, r: number) => void) {
    this.lumps = 'next' in mesh;
    this.cutting = 'next' in mesh ? mesh : cutTower(mesh, cut, seed);
    this.big = Math.min(1, (cut.stages[0]!.r * cut.scale) / 8);
    this.cloud = this.big ** 0.8;
  }

  /** The whole tower is to be drawn: nothing has broken it yet. */
  get whole(): boolean {
    return this.phase === 'ready';
  }
  /** It was hit, and its stones are not cut yet. */
  get struck(): boolean {
    return this.waiting.length > 0;
  }
  get since(): number {
    return this.fall ? this.fall.since + this.lain : 0;
  }
  /** Seconds it has lain still (its fall's own clock stops then). */
  private lain = 0;
  get broke(): number {
    return this.fall?.broke ?? Infinity;
  }
  get middle(): readonly [number, number, number] | null {
    const m = this.fall && this.phase === 'down' ? this.fall.middle() : null;
    return m && this.out(m);
  }
  get dir(): readonly [number, number] {
    const d = this.fall?.dir ?? [0, 1];
    return this.turn(d[0], d[1], 1);
  }

  /** What still stands of a tower drawn so wide at each height. */
  outline(whole: Outline): Outline {
    const top = this.broke, out: [number, number][] = [];
    for (const [r, h] of whole) {
      if (h >= top) {
        out.push([r, Math.max(top, whole[0]![1] + 0.1)]);
        break;
      }
      out.push([r, h]);
    }
    return out;
  }

  /** The tower's own way from the world's, or back (`way` 1). */
  private turn(x: number, z: number, way: 1 | -1): [number, number] {
    const c = Math.cos(this.at.yaw * way), s = Math.sin(this.at.yaw * way);
    return [x * c + z * s, z * c - x * s];
  }
  private out(p: readonly number[]): [number, number, number] {
    const [x, z] = this.turn(p[0]!, p[2]!, 1);
    return [this.at.x + x, this.at.y + p[1]!, this.at.z + z];
  }

  /** Its stones are cut and drawn, in their places. */
  get cutUp(): boolean {
    return !this.cutting && this.drawn.length >= this.stones.length;
  }
  /** Drawn as they stood, over what they are of. */
  show(): void {
    this.stones.forEach((s, i) => this.pose(i, s.from, NO_TURN));
  }
  topple(m: Mass, dir: readonly [number, number]): void {
    this.masses.push({ m, dir });
  }

  /** It is breaking, and stands yet a moment: dust bursts from its seams up to `tall`, `wide` to each side of it along `along`; it groans and shakes. */
  crack(along: readonly [number, number], wide: number, tall: number): void {
    // (Its stones may not be cut yet.)
    this.warm();
    this.shake = 1;
    this.sound ??= fallSound(this.stage, this.at, this.big);
    this.sound.crash(1, false, this.at.x, this.at.z);
    this.sound.rumble(0.8);
    for (let i = 0; i < 22; i++) {
      const s = i % 2 ? 1 : -1, y = tall * (0.06 + 0.9 * (Math.floor(i / 2) / 10));
      this.puff(this.at.x + along[0] * wide * s, y, this.at.z + along[1] * wide * s, 1.5 + 1.5 * rand(i, 'cb'), 2.2, (i / 2) * 0.09, -3);
    }
  }
  /** Its dust rolls out over the water at its foot. */
  billow(size: number): void {
    this.roll(this.at.x, this.at.z, size);
  }

  /** A blast at a point of the world, flying that way. */
  blow(p: { x: number; y: number; z: number; dir: readonly [number, number]; reach: number }): void {
    const [x, z] = this.turn(p.x - this.at.x, p.z - this.at.z, -1);
    this.waiting.push({ x, y: p.y - this.at.y, z, dir: this.turn(p.dir[0], p.dir[1], -1), reach: p.reach });
  }

  /**
   * (Platform 38) What the frame has left, but never less than WORK.least, and no turns taken with the rest of a blast's work: all wait for
   * it to come down (in turn, the World Tree stood two and a half seconds longer after the hit).
   */
  private till(): number {
    const now = performance.now();
    return now + Math.max(slice(WORK.least), Math.min(slice(WORK.ms), frameLeft(now)));
  }
  private work(): boolean {
    if (this.cutting) {
      for (const end = this.till(); performance.now() < end; ) {
        const r = this.cutting.next();
        if (r.done) {
          this.stones = r.value;
          this.cutting = null;
          break;
        }
      }
      return false;
    }
    const till = this.till();
    for (let n = 0; n < (this.lumps ? WORK.lumps : WORK.stones) && this.drawn.length < this.stones.length && performance.now() < till; n++) this.drawn.push(this.stage.spawnMesh(this.stones[this.drawn.length]!.mesh, HIDDEN));
    if (this.drawn.length < this.stones.length) return false;
    this.warm();
    return true;
  }
  private warm(): void {
    if (this.fx.length) return;
    this.fx = [new Fx(this.stage), new Fx(this.stage), new Fx(this.stage)];
    const f = this.fx[0]!;
    for (let i = 0; i < 3; i++) f.warm(`dust${i}`, () => dustMesh(i));
    f.warm('crown', () => crownMesh(11));
    f.warm('spray', sprayMesh);
  }

  private pose(i: number, at: readonly number[], r: Rot, k = 1): void {
    const h = this.drawn[i]!, c = Math.cos(this.at.yaw), s = Math.sin(this.at.yaw), [x, y, z] = this.out(at);
    // (The tower's own turn after the stone's.)
    for (let j = 0; j < 3; j++) {
      const a = r[j * 3]!, b = r[j * 3 + 1]!, d = r[j * 3 + 2]!;
      M[j * 4] = (a * c + d * s) * k;
      M[j * 4 + 1] = b * k;
      M[j * 4 + 2] = (d * c - a * s) * k;
      M[j * 4 + 3] = 0;
    }
    M[12] = x;
    M[13] = y;
    M[14] = z;
    M[15] = 1;
    h.setMatrix(M);
  }

  /** `calm`: nothing flies and she may see it rise. True: it stands whole again, and this is done. */
  step(dt: number, calm: boolean): boolean {
    for (const f of this.fx) f.step(dt);
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const ready = this.work();
    if (!ready) return false;
    for (const w of this.waiting.splice(0)) {
      if (this.phase !== 'down') {
        // (Rising again: it breaks as it stands so far.)
        const f = towerFall(this.stones, this.cut, this.world, this.seed + ++this.falls);
        this.fall = f;
        this.phase = 'down';
        this.sound?.end();
        this.sound = fallSound(this.stage, this.at, this.big);
      }
      this.fall!.blow(w);
      this.lain = 0;
      this.shake = 1;
      this.set.clear();
      const p = this.out([w.x, w.y, w.z]);
      for (let i = 0; i < 9; i++) this.puff(p[0] + (rand(i, 'px') - 0.5) * 9 * this.big, p[1] + (rand(i, 'py') - 0.4) * 8 * this.big, p[2] + (rand(i, 'pz') - 0.5) * 9 * this.big, 2.6 + 2 * rand(i, 'pb'), 2.6, i * 0.03, 3);
      this.move();
    }
    for (const { m, dir } of this.masses.splice(0)) {
      if (!this.fall) {
        this.fall = towerFall(this.stones, this.cut, this.world, this.seed);
        this.sound = fallSound(this.stage, this.at, this.big);
      }
      this.phase = 'down';
      this.fall.topple(m, dir);
      this.lain = 0;
      this.shake = 1;
    }
    if (this.phase === 'down') {
      const f = this.fall!;
      if (!f.still) {
        f.step(dt, (e) => this.tell(e));
        this.move();
        const m = f.middle();
        this.sound?.rumble(m ? Math.min(1, 0.25 + f.since / 5) : 0);
      } else {
        this.sound?.end();
        this.sound = null;
        this.lain += dt;
        if (this.since > UP.after && calm) this.raise();
      }
      this.smoulder(dt);
      return false;
    }
    if (this.phase === 'rising') {
      this.t += dt;
      this.order.forEach((i, n) => {
        if (this.set.has(i)) return;
        const q = riseAt(this.stones[i]!, n / Math.max(1, this.order.length - 1), this.lays[i]!, this.t);
        if (q.k <= 0) return;
        this.pose(i, q.at, q.turn);
        if (q.k < 1) return;
        this.set.add(i);
        const p = this.out(this.stones[i]!.from);
        if (n % 3 === 0) this.puff(p[0], p[1] - 0.6, p[2], 0.8, 0.8, 0, 0.5);
      });
      return this.set.size >= this.order.length;
    }
    return false;
  }

  /** Up again now (its light is to be lit; `step` does it by itself when the time has come). */
  raise(): void {
    if (this.phase !== 'down') return;
    const f = this.fall!, all = this.stones.map((_, i) => i).filter((i) => !f.stands(i));
    this.lays = this.stones.map((_, i) => ({ at: [...f.lay(i).at], turn: f.lay(i).turn }));
    this.order = all.sort((a, b) => this.stones[a]!.from[1] - this.stones[b]!.from[1] || a - b);
    this.phase = 'rising';
    this.t = 0;
    this.set.clear();
  }

  private move(): void {
    const f = this.fall!;
    this.stones.forEach((_, i) => {
      if (this.set.has(i)) return;
      const p = f.pose(i);
      if (!p) {
        this.drawn[i]!.setMatrix(HIDDEN);
        this.set.add(i);
      } else this.pose(i, p.at, p.turn);
      this.drawn[i]!.setParams(Math.max(0, 1 - f.t * 2.5));
    });
  }

  private play(key: string, mesh: () => MeshData, life: number, pose: (t: number, m: number[]) => void, delay = 0): void {
    (this.fx.find((f) => f.count < 95) ?? this.fx[0]!).play(key, mesh, life, pose, delay);
  }
  /** A round cloud of its dust: it opens, rises a little, and shrinks away. */
  private puff(x: number, y: number, z: number, size: number, life: number, delay = 0, rise = 1.5): void {
    const big = size * this.cloud, up = rise * this.cloud;
    const look = Math.floor(rand(x, z, 'look') * 3), a = rand(z, x, 'turn') * 6;
    this.play(`dust${look}`, () => dustMesh(look), life, (t, m) => {
      const s = Math.max(0.01, big * easeOut(Math.min(1, t * 2.4)) * (1 - Math.max(0, (t - 0.45) / 0.55) ** 1.5));
      place(x, y + up * easeOut(t), z, a, s, s, s, m);
    }, delay);
  }
  /** The dust: it stands up over where it struck, and rolls out over the land, up and down the terraces, in one bank. */
  private roll(x: number, z: number, size: number): void {
    const few = this.big < 0.5 ? 0.5 : 1, n = Math.round(capFor(44, 28, 14) * few), up = Math.round(capFor(12, 8, 4) * few), big = size * this.cloud;
    for (let i = 0; i < n; i++) {
      // (Side by side, each into the next: one bank, two rows deep.)
      const row = i % 2, a = (i / n) * Math.PI * 2, far = big * (row ? 2.6 : 4.1) * (0.9 + 0.2 * rand(i, z, 'far')), size = big * (row ? 1.6 : 1.3) * (0.75 + 0.5 * rand(i, 'size')), look = i % 3;
      this.play(`dust${look}`, () => dustMesh(look), 3.8 + 0.8 * rand(i, 'life'), (t, m) => {
        const k = 1 - (1 - t) ** 2.6, px = x + Math.cos(a) * (1 + far * k), pz = z + Math.sin(a) * (1 + far * k);
        const s = Math.max(0.01, size * Math.min(1, 0.45 + t * 2.4) * (1 + 0.25 * t) * (1 - Math.max(0, (t - 0.5) / 0.5) ** 1.6));
        place(px, this.ground(px, pz) + s * 0.3 + 0.8 * t * this.cloud, pz, a + t, s * 1.15, s, s * 1.15, m);
      });
    }
    for (let i = 0; i < up; i++) this.puff(x + (rand(i, x, 'ux') - 0.5) * big * 2.4, this.ground(x, z) + big * 0.4, z + (rand(i, z, 'uz') - 0.5) * big * 2.4, size * (1 + 0.6 * rand(i, 'ub')), 3.4 + rand(i, 'ul'), i * 0.05, size * (1 + 1.6 * rand(i, 'uh')));
  }
  private ground(x: number, z: number): number {
    const [lx, lz] = this.turn(x - this.at.x, z - this.at.z, -1);
    return this.at.y + (this.world.ground(lx, lz) ?? this.world.sea);
  }

  private tell(e: FallEvent): void {
    const [x, y, z] = this.out([e.x, e.y, e.z]), t = this.fall!.since, size = e.size / this.big;
    if (e.kind === 'joint') {
      for (let i = 0; i < 9; i++) this.puff(x + (rand(i, y, 'x') - 0.5) * 13 * this.big, y + (rand(i, y, 'y') - 0.5) * 3 * this.big, z + (rand(i, y, 'z') - 0.5) * 11, 2.2 + 2.2 * rand(i, y, 'b'), 2.2, i * 0.04, -3);
      this.sound?.crash(0.6, false, x, z);
      return;
    }
    if (e.kind === 'sea') {
      if (size < 0.9) return;
      this.sound?.crash(Math.min(1, size / 2.6), true, x, z);
      if (t - this.splashed < 0.05) return;
      this.splashed = t;
      const wide = Math.min(10, 2 + size * 2.3) * (e.whole ? 1 : 0.5) * this.cloud, tall = wide * (2.3 + 0.8 * rand(x, z, 'tall'));
      for (const [k, h, wait] of [[0.7, 1, 0], [1.15, 0.5, 0.08]] as const)
        this.play('crown', () => crownMesh(11), 2.4, (q, m) => {
          const w = wide * k * (0.45 + 0.75 * easeOut(q)) * Math.min(1, (1 - q) * 3.5);
          place(x, this.at.y + this.world.sea - 0.06, z, x + k, w, Math.max(0.02, tall * h * Math.sin(Math.PI * Math.min(1, q * 1.05) ** 0.6)), w, m);
        }, wait);
      for (let i = 0; i < 4; i++) {
        const a = rand(i, x, 'way') * 6.3, out = wide * (0.6 + 0.8 * rand(i, z, 'out')), up = tall * (0.8 + 0.7 * rand(i, 'up', x));
        this.play('spray', sprayMesh, 1.7, (q, m) => {
          const s = wide * 0.17 * Math.min(1, q * 9) * (1 - q) ** 0.7;
          place(x + Math.cos(a) * out * q, this.at.y + this.world.sea + up * 4 * q * (1 - q), z + Math.sin(a) * out * q, a, s, s, s, m);
        });
      }
      this.shake = Math.max(this.shake, Math.min(0.5, size * 0.15) * this.cloud);
      return;
    }
    if (size < 0.7) return;
    this.sound?.crash(Math.min(1, size / 2.4), false, x, z);
    this.shake = Math.max(this.shake, Math.min(0.9, size * 0.28) * this.cloud);
    if (size > 0.9) this.crush(x, z, e.size);
    this.puff(x, y, z, 1.2 + size * 1.5, 2 + size * 0.4, 0, 2.2);
    if (size > 1.6 && t - this.dusted > 1.1 && t > 2.5) {
      this.dusted = t;
      this.roll(x, z, 4.2);
    }
  }

  /** The stump smokes: thick at first, a thread at the end. */
  private smoulder(dt: number): void {
    const f = this.fall!, old = this.since;
    if ((this.smoke -= dt) > 0 || old > UP.after - 25) return;
    const k = Math.max(0.25, 1 - old / 60);
    this.smoke = 0.55 / k;
    const r = 0.5 * (this.cut.stages.find((s) => f.broke < s.y1 * this.cut.scale) ?? this.cut.stages[0]!).r * this.cut.scale, n = Math.floor(old * 10);
    const p = this.out([(rand(n, 'sx') - 0.5) * r * 2, Math.max(this.big, f.broke - 1.5 * this.big), (rand(n, 'sz') - 0.5) * r * 2]), look = n % 3, big = (2.2 + 1.8 * rand(n, 'sb')) * (0.45 + 0.65 * k) * Math.max(0.3, Math.min(1, r / 2.5));
    const shade = old < 20 ? n % 2 : 2;
    this.play(`smoke${look}${shade}`, () => smokeMesh(false, look, shade), 5.5, (t, m) => {
      const s = Math.max(0.01, big * (0.35 + 1.1 * easeOut(t)) * (1 - Math.max(0, (t - 0.55) / 0.45) ** 1.4));
      place(p[0] + t * t * 9 * this.cloud, p[1] + t * 15 * this.cloud, p[2] - t * 1.6, n + t, s, s, s, m);
    });
    if (old < 25 && this.big > 0.5) this.play('ember', emberMesh, 1.6, (t, m) => {
      const s = 0.5 * (1 - t);
      place(p[0] + Math.sin(n + t * 5) * 0.8, p[1] + t * 6, p[2] + Math.cos(n) * t, n + t * 6, s, s, s, m);
    });
  }

  release(): void {
    for (const h of this.drawn) h.release();
    for (const f of this.fx) f.release();
    this.drawn = [];
    this.fx = [];
    this.sound?.end();
    this.sound = null;
  }
}
