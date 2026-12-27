// The long race as it is seen (Sea 44), drawn for ./race.show.ts from ./long.run.ts: the stacks, the leap, the gusts on the water, the
// water that runs; what tells of speed (foam astern, spray at her bow, lines of wind); knocks; and the cliffs coming down: cracks run
// down the face, dust pours, the ledge tips and goes, its blocks tumble and break, each throws its column of water, a wave runs out, and
// what is left lies there above the water for good, exactly as wide as it is solid. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { InstanceHandle, LifeStage } from '@/life/api';
import type { Swell } from '@/life/boats/afloat';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { splashAt } from '@/life/lights/fighting/blast/hit';
import { shakeView } from '@/life/lights/fighting/blast/shake';
import { tossedBy } from '@/life/lights/fighting/wonder-fights/swell';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { crownMesh } from '@/life/lights/sea/life/splash';
import { soundAt } from '@/life/lights/sound/hooks';
import { rough } from '@/life/lights/view';
import { fly, place } from '@/life/motion/pose';
import { dustPuffMesh, powderSmokeMesh, timberMesh } from '@/parts/lights/battle';
import { wayAt } from './courses';
import { DASH, paceOf, type Dash } from './dash';
import type { LongCourse, Slide } from './long.course';
import { blockMesh, crackMesh, crestMesh, gustMesh, leapMesh, ribbonMesh, streakMesh, stackMesh } from './long.meshes';
import { flowAt, LONG_RUN, type Falling, type LongRun, type LongTick } from './long.run';
import { shadowMesh } from './race.meshes';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const TAU = Math.PI * 2;
const spread = (a: number, b: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** A block of a ledge: its place on the ledge, where it comes to lie, how big, its turn, and whether it stays above water. */
interface Block {
  h: InstanceHandle;
  /** Out from the cliff, along it, up. */
  at: readonly [number, number, number];
  to: readonly [number, number];
  size: number;
  spin: readonly [number, number, number];
  late: number;
  stays: boolean;
  splashed: boolean;
}
interface Ledge {
  slide: Slide;
  /** Out from the cliff to the water (a unit). */
  ox: number;
  oz: number;
  blocks: Block[];
  cracks: InstanceHandle[];
  shade: InstanceHandle | null;
  dust: number;
  f: Falling | null;
}

export class LongDrawn {
  private readonly set: InstanceHandle[] = [];
  private readonly ledges: Ledge[] = [];
  private readonly gusts: InstanceHandle[] = [];
  private readonly crests: InstanceHandle[] = [];
  /** Foam and wind in one pool, rock and its water in another, so neither starves the other. */
  private readonly foam: Fx;
  private readonly rockFx: Fx;
  private readonly run = new WeakMap<Dash, number>();
  private n = 0;
  private wind = 0;
  private flow = 0;
  private spray = 0;
  private of: LongRun | null = null;
  private m: Mat4 = [...HIDDEN];

  constructor(private readonly stage: LifeStage, private readonly course: LongCourse) {
    this.foam = new Fx(stage);
    this.rockFx = new Fx(stage);
    course.stacks.forEach((s, i) => this.set.push(stage.spawnMesh(stackMesh(i % 4, s.r, 3 + (i % 3) * 0.8), place(s.x, SEA_Y, s.z, i * 1.3, 1, 1, 1))));
    const l = course.leap, [lx, lz] = wayAt(course.line, l.at);
    this.set.push(stage.spawnMesh(leapMesh(l.half, l.run, l.high), place(l.x, SEA_Y, l.z, Math.atan2(lx, lz), 1, 1, 1)));
    for (const g of course.gusts) this.gusts.push(stage.spawnMesh(gustMesh(), place(g.x, SEA_Y + 0.05, g.z, 0, 0.01, 1, 0.01)));
    for (const s of course.slides) this.ledges.push(this.ledge(s));
  }

  private ledge(s: Slide): Ledge {
    const [fx, , fz] = s.from, d = Math.hypot(s.to.x - fx, s.to.z - fz) || 1, r = s.r, blocks: Block[] = [];
    const add = (at: [number, number, number], to: [number, number], size: number, stays: boolean): void => {
      const k = blocks.length, q = fx + fz + k * 3.1;
      blocks.push({ h: this.stage.spawnMesh(blockMesh(k % 5, at[2] > 0.3 * r && k % 3 === 0), HIDDEN), at, to, size, spin: [2 + spread(q, 1) * 5, (spread(q, 2) - 0.5) * 6, (spread(q, 3) - 0.5) * 9], late: stays ? k * 0.035 : 0.05 + spread(q, 4) * 0.4, stays, splashed: false });
    };
    // What stays: one great block and three about it, together as wide as the rock is solid.
    add([0.35 * r, 0, 0.1 * r], [0, 0], 0.6 * r, true);
    add([0.1 * r, 0.85 * r, 0], [0.4 * r, 0.24 * r], 0.38 * r, true);
    add([0.1 * r, -0.85 * r, 0.05 * r], [-0.38 * r, 0.26 * r], 0.36 * r, true);
    add([0.95 * r, 0.35 * r, 0], [0.02 * r, -0.44 * r], 0.36 * r, true);
    // What breaks and goes under: along the foot of the cliff, and flung out past it.
    if (!rough()) for (let i = 0; i < 7; i++) add([(spread(fx, i) - 0.25) * 1.2 * r, (spread(fz, i) - 0.5) * 2.6 * r, (0.35 + spread(fx + fz, i) * 0.5) * r], [(spread(fz, i + 5) - 0.5) * 3 * r, (spread(fx, i + 7) - 0.6) * 2.4 * r], (0.2 + spread(fx - fz, i) * 0.22) * r, false);
    return { slide: s, ox: (s.to.x - fx) / d, oz: (s.to.z - fz) / d, blocks, cracks: [], shade: null, dust: 0, f: null };
  }

  /** The race's water under a boat as she is drawn: its waves, and how high she flies. */
  private toss(r: LongRun, x: number, z: number, yaw: number, out: Swell): void {
    for (const w of r.waves) {
      const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz) || 1, s = (d - 1 - w.t * LONG_RUN.wave.speed) / 1.7;
      if (Math.abs(s) > 3) continue;
      const h = 1.05 * w.amp * (1 - w.t / LONG_RUN.wave.life) * Math.exp(-s * s), along = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / d, across = (Math.cos(yaw) * dx - Math.sin(yaw) * dz) / d;
      out.heave += h;
      out.pitch -= h * s * along * 0.5;
      out.roll -= h * s * across * 0.5;
    }
    for (const d of [r.hers, ...r.rivals.map((s) => r.dash(s))]) if (Math.abs(d.x - x) < 0.6 && Math.abs(d.z - z) < 0.6) {
      out.heave += d.up;
      if (d.air) out.pitch -= Math.max(-0.35, Math.min(0.4, d.rise * 0.07));
      else if (d.up > 0) out.pitch -= 0.22;
      return;
    }
  }

  private dust(x: number, y: number, z: number, size: number, life: number, out: readonly [number, number], fall: number, delay = 0): void {
    const k = this.n++, look = k % 4, a = k * 2.4;
    this.rockFx.play(k % 3 ? 'race-dust' : `race-smoke${look}`, k % 3 ? dustPuffMesh : () => powderSmokeMesh(look), life, (t, m) => {
      const s = Math.max(0.01, size * (0.35 + 1.1 * (1 - (1 - t) ** 3)) * (1 - Math.max(0, t - 0.6) * 2.4));
      place(x + out[0] * t + Math.cos(a) * t * 0.7, Math.max(SEA_Y + 0.2, y - fall * t * t), z + out[1] * t + Math.sin(a) * t * 0.7, a, s, s * 0.9, s, m);
    }, delay);
  }

  private shard(x: number, y: number, z: number, size: number, vx: number, vy: number, vz: number, delay = 0): void {
    const k = this.n++;
    this.rockFx.play(`race-shard${k % 5}`, () => blockMesh(k % 5), 1.3, (t, m) => {
      const s = t * 1.3;
      fly(x + vx * s, Math.max(SEA_Y - 0.5, y + vy * s - 6 * s * s), z + vz * s, k + s * 7, s * 9, s * 6, size, m);
    }, delay);
  }

  private drawLedges(r: LongRun, t: number, dt: number): void {
    const low = rough();
    for (const l of this.ledges) {
      const s = l.slide, [fx, , fz] = s.from, fy = s.from[1] - s.r * 0.8, f = (l.f ??= r.falling.find((q) => q.slide === s) ?? null), sx = -l.oz, sz = l.ox;
      const near = Math.hypot(r.hers.x - fx, r.hers.z - fz);
      if (near > 110) {
        for (const b of l.blocks) b.h.setMatrix(HIDDEN);
        continue;
      }
      const age = f?.t ?? 0, crack = f ? Math.min(1, age / s.wait) : 0, tip = Math.max(0, (crack - 0.55) / 0.45) ** 2 * 0.5, gone = f ? age - s.wait : -1;
      if (f && gone < 0) {
        // Cracks run down the face from under it, dust and pebbles pour out of them, and it shudders.
        while (l.cracks.length < (low ? 1 : 3)) {
          const k = l.cracks.length;
          l.cracks.push(this.stage.spawnMesh(crackMesh(k + (Math.round(fx) % 3)), HIDDEN));
        }
        if ((l.dust -= dt) <= 0) {
          l.dust = low ? 0.16 : 0.07;
          const k = this.n, side = (spread(k, 1) - 0.5) * 2.2 * s.r;
          this.dust(fx + l.ox * s.r * 0.7 + sx * side, SEA_Y + fy - 0.5, fz + l.oz * s.r * 0.7 + sz * side, 0.5 + crack * 0.7, 1.1, [l.ox * 0.7, l.oz * 0.7], fy * 0.6);
          this.shard(fx + l.ox * s.r + sx * side, SEA_Y + fy - 0.5, fz + l.oz * s.r + sz * side, 0.1 + spread(k, 2) * 0.12, l.ox * 1.3, 0.3, l.oz * 1.3);
        }
      }
      l.cracks.forEach((h, k) => {
        const u = gone >= 0 ? 0 : Math.min(1, crack * 1.7 - k * 0.2), side = (k - 1) * s.r * 0.75;
        h.setMatrix(u <= 0 ? HIDDEN : place(fx + l.ox * (s.r * 0.86) + sx * side, SEA_Y + fy - s.r * 0.1, fz + l.oz * (s.r * 0.86) + sz * side, Math.atan2(l.ox, l.oz), 1.3, Math.max(0.01, u * fy * 0.6), 1, this.m));
      });
      // Where it will lie, told on the water while it is still ahead of her.
      const ahead = (s.to.x - r.hers.x) * -Math.sin(r.hers.h) + (s.to.z - r.hers.z) * -Math.cos(r.hers.h) > 1;
      if (f && !f.down && ahead) {
        l.shade ??= this.stage.spawnMesh(shadowMesh(), HIDDEN);
        const k = s.r * (0.4 + 0.6 * Math.min(1, age / (s.wait + LONG_RUN.falls)));
        l.shade.setMatrix(place(s.to.x, SEA_Y + 0.07, s.to.z, 0, k, 1, k, this.m));
      } else l.shade?.setMatrix(HIDDEN);
      const shake = f && gone < 0 ? crack * 0.06 : 0;
      l.blocks.forEach((b, k) => {
        // On the ledge: tipping out about its foot.
        const c = Math.cos(tip), n = Math.sin(tip), out = b.at[0] * c + (b.at[2] + s.r * 0.4) * n, up = -b.at[0] * n + (b.at[2] + s.r * 0.4) * c - s.r * 0.4;
        const jx = Math.sin(t * 51 + k) * shake, jz = Math.cos(t * 47 + k * 2) * shake;
        const x0 = fx + l.ox * out + sx * b.at[1] + jx, z0 = fz + l.oz * out + sz * b.at[1] + jz, y0 = SEA_Y + fy + up, yaw = Math.atan2(l.ox, l.oz) + (k % 3) * 0.5;
        if (gone < 0) {
          b.h.setMatrix(fly(x0, y0, z0, yaw, tip, 0, b.size * 1.12, this.m));
          return;
        }
        const life = LONG_RUN.falls + b.late, u = Math.min(1, gone / life), x1 = s.to.x + b.to[0], z1 = s.to.z + b.to[1], seat = SEA_Y + b.size * 0.42;
        if (u < 1) {
          const e = u * (0.55 + 0.45 * u);
          b.h.setMatrix(fly(x0 + (x1 - x0) * e, y0 + 0.5 * Math.sin(u * Math.PI) - (y0 - seat) * u * u, z0 + (z1 - z0) * e, yaw + b.spin[1] * u, tip + b.spin[0] * u, b.spin[2] * u, b.size, this.m));
          return;
        }
        const since = gone - life;
        if (!b.splashed) {
          b.splashed = true;
          if (near < 70) splashAt(this.rockFx, this.stage, x1, z1, k === 0 ? 2.1 : b.stays ? 1.1 : 0.55);
          if (k === 0) this.lands(l, near);
        }
        const bob = Math.exp(-since * 2.6) * Math.cos(since * 8) * 0.5 * b.size;
        const drop = b.stays ? 0 : (since * 0.9) ** 2;
        b.h.setMatrix(drop > 2.5 ? HIDDEN : fly(x1, seat - bob - drop, z1, yaw + b.spin[1], b.stays ? 0.34 - k * 0.2 : tip + b.spin[0] + since, b.stays ? 0.18 * (k - 2) + 0.1 : b.spin[2], b.size, this.m));
      });
      if (f && gone >= 0 && gone < 0.5 && (l.dust -= dt) <= 0) {
        // The dust of its going, pouring down after it.
        l.dust = low ? 0.12 : 0.05;
        const side = (spread(this.n, 5) - 0.5) * 2.8 * s.r;
        this.dust(fx + l.ox * s.r * 0.6 + sx * side, SEA_Y + fy + 0.3, fz + l.oz * s.r * 0.6 + sz * side, 1.1 + spread(this.n, 6) * 1.1, 2 + spread(this.n, 7), [l.ox * 1.6, l.oz * 1.6], fy * 0.95);
      }
    }
  }

  private lands(l: Ledge, near: number): void {
    const { to, r, wave } = l.slide, low = rough();
    for (let i = 0; i < (low ? 3 : 9); i++) {
      const a = (i / 9) * TAU + r, q = 1.6 + spread(i, r) * 2.2;
      this.shard(to.x, SEA_Y + 0.8, to.z, (0.12 + spread(i, 9) * 0.16) * r, Math.cos(a) * q, 3.4 + spread(i, 4) * 2.6, Math.sin(a) * q);
    }
    for (let i = 0; i < (low ? 1 : 4); i++) this.dust(to.x, SEA_Y + 0.9, to.z, 0.9 + r * 0.3, 1.6, [Math.cos(i * 1.6) * 2, Math.sin(i * 1.6) * 2], -0.6, i * 0.05);
    soundAt(this.stage, 'splash-big', { x: to.x, z: to.z }, { gain: 0.7 + wave * 0.4 });
    soundAt(this.stage, 'crumble', { x: to.x, z: to.z }, { gain: 0.4 + wave * 0.3 });
    if (near < 26) shakeView(this.stage, Math.min(1, wave * (1 - near / 34)));
  }

  /** What tells of one boat's speed: foam astern, and spray off her bow. */
  private drawWay(d: Dash, hers: boolean, dt: number): void {
    const v = paceOf(d), fx = -Math.sin(d.h), fz = -Math.cos(d.h), way = v / DASH.top, off = (this.run.get(d) ?? 0) + v * dt;
    if (d.air || v < 1.5) return;
    if (off > (hers ? 0.55 : 0.85)) {
      this.run.set(d, 0);
      const x = d.x - fx * (d.half + d.r * 0.4), z = d.z - fz * (d.half + d.r * 0.4), yaw = Math.atan2(fx, fz), wide = d.r * (0.62 + way * 0.25), turn = Math.min(1, Math.abs(d.w) / 1.6);
      this.foam.play('race-ribbon', ribbonMesh, hers ? 1.5 : 1.15, (t, m) => {
        const s = wide * (1 + t * (1.5 + turn)) * Math.min(1, (1 - t) * 2.4);
        place(x, SEA_Y + 0.05 - t * 0.03, z, yaw, Math.max(0.01, s), 1, hers ? 1.15 : 1.35, m);
      });
    } else this.run.set(d, off);
    if (!hers || rough() || way < 0.55) return;
    // Her bow throws it out on both sides; hard over, a sheet of it off her outer side.
    this.spray -= dt * way;
    if (this.spray <= 0) {
      this.spray = 0.085;
      const k = this.n++, side = k % 2 ? 1 : -1, hard = Math.abs(d.w) > 1.1 && Math.sign(d.w) === side ? 1 : 0, x = d.x + fx * d.half * (0.9 - hard * 0.8) - fz * side * d.r * 0.8, z = d.z + fz * d.half * (0.9 - hard * 0.8) + fx * side * d.r * 0.8;
      const big = (0.42 + spread(k, 1) * 0.25) * (0.6 + way * 0.5) + hard * 0.35, vx = -fz * side * (1.5 + hard * 1.5) + fx * v * 0.45, vz = fx * side * (1.5 + hard * 1.5) + fz * v * 0.45;
      this.foam.play('race-spray', () => crownMesh(5), 0.5, (t, m) => {
        const s = big * (0.5 + t * 0.9) * Math.min(1, (1 - t) * 2.5);
        place(x + vx * t * 0.5, SEA_Y + 0.02 + Math.sin(t * Math.PI) * 0.25, z + vz * t * 0.5, k, Math.max(0.01, s), Math.max(0.01, s * 1.1 * Math.sin(Math.min(1, t * 1.3 + 0.2) * Math.PI)), Math.max(0.01, s), m);
      });
    }
  }

  /** Lines of wind on the water, running past her: more, and longer, the faster she goes. */
  private drawWind(d: Dash, dt: number): void {
    const way = paceOf(d) / DASH.top, rate = Math.max(0, way - 0.72) * 34 + (d.gust > 0 ? 22 : 0) + d.lee * 14;
    if (rate <= 0 || (this.wind += dt * rate * (rough() ? 0.35 : 1)) < 1) return;
    this.wind = 0;
    const k = this.n++, a = d.h, fx = -Math.sin(a), fz = -Math.cos(a), yaw = Math.atan2(fx, fz), side = (k % 2 ? 1 : -1) * (1.6 + spread(k, 1) * 5), on = 3 + spread(k, 2) * 9, long = 1.6 + way * 1.6 + spread(k, 4);
    const x = d.x + fx * on - fz * side, z = d.z + fz * on + fx * side, back = 5 + way * 4;
    this.foam.play('race-flow', streakMesh, 0.5, (t, m) => {
      place(x - fx * back * t, SEA_Y + 0.02, z - fz * back * t, yaw, Math.max(0.01, Math.sin(t * Math.PI) * 0.17), 1, long * (0.6 + 1.4 * Math.sin(t * Math.PI)), m);
    });
  }

  /** The water that runs, seen running: long strokes going its way, white where it is quick. */
  private drawFlow(r: LongRun, dt: number): void {
    if ((this.flow -= dt) > 0) return;
    this.flow = rough() ? 0.09 : 0.03;
    const d = r.hers, k = this.n++, on = spread(k, 1) * 24 - 2, side = (spread(k, 2) - 0.5) * 20, fx = -Math.sin(d.h), fz = -Math.cos(d.h), x = d.x + fx * on - fz * side, z = d.z + fz * on + fx * side, f: [number, number] = [0, 0];
    flowAt(this.course, r.at + on / 3, x, z, f);
    const v = Math.hypot(f[0], f[1]);
    if (v < 0.8) return;
    const yaw = Math.atan2(f[0], f[1]), long = 1 + v * 0.55, white = k % 3 === 0;
    if (white) this.foam.play('race-ribbon', ribbonMesh, 0.9, (t, m) => place(x + f[0] * 1.5 * t, SEA_Y + 0.02, z + f[1] * 1.5 * t, yaw, Math.max(0.01, Math.sin(t * Math.PI) * 0.34), 1, Math.max(0.01, Math.sin(t * Math.PI) * long * 0.5), m));
    else this.foam.play('race-flow', streakMesh, 0.9, (t, m) => place(x + f[0] * 1.5 * t, SEA_Y + 0.018, z + f[1] * 1.5 * t, yaw, Math.max(0.01, Math.sin(t * Math.PI) * 0.3), 1, long, m));
  }

  /** What came of a tick: knocks, gusts caught, leaps and landings, rock beginning to go. */
  tick(r: LongRun, k: LongTick): void {
    const at = (w: 'her' | LongRun['rivals'][number]): Dash => (w === 'her' ? r.hers : r.dash(w)), H = r.hers;
    for (const q of k.touched) {
      const { x, z, hard } = q.by;
      if (Math.hypot(x - H.x, z - H.z) > 45) continue;
      const s = Math.min(0.9, 0.35 + hard * 0.09);
      for (let i = 0; i < 2; i++) this.foam.play('race-spray', () => crownMesh(5), 0.6, (t, m) => {
        const u = s * (0.6 + t * 0.9 + i * 0.4);
        place(x + (i - 0.5) * 0.5, SEA_Y, z + (i - 0.5) * 0.4, i + x, u, Math.max(0.01, u * Math.sin(Math.min(1, t + 0.25) * Math.PI)), u, m);
      });
      wakeRing(this.stage, x, z, 0.4, 2.6, 1);
      if (hard > 2.2) for (let i = 0; i < 4; i++) {
        const a = spread(x, i) * TAU, look = i % 3;
        if (q.by.what === 'boat') this.rockFx.play(`race-timber${look}`, () => timberMesh(look), 0.9, (t, m) => fly(x + Math.cos(a) * 1.6 * t, Math.max(SEA_Y - 0.3, SEA_Y + 0.7 + 2.4 * t - 4.4 * t * t), z + Math.sin(a) * 1.6 * t, a + t * 6, t * 8, t * 5, 1.1, m));
        else this.shard(x, SEA_Y + 0.6, z, 0.12, Math.cos(a) * 1.8, 2.4, Math.sin(a) * 1.8);
      }
      if (q.who === 'her' && q.by.stopped) shakeView(this.stage, 0.8);
    }
    for (const w of k.gusts) {
      const d = at(w);
      wakeRing(this.stage, d.x, d.z, 0.8, 4, 0.9);
      if (w === 'her') {
        soundAt(this.stage, 'splash', { x: d.x, z: d.z }, { gain: 0.5, rate: 1.5 });
        this.wind = 1;
      }
    }
    for (const w of k.landed) {
      const d = at(w), fx = -Math.sin(d.h), fz = -Math.cos(d.h);
      if (Math.hypot(d.x - H.x, d.z - H.z) > 60) continue;
      splashAt(this.rockFx, this.stage, d.x + fx * 1.2, d.z + fz * 1.2, 1.15);
      for (const s of [-1, 1]) splashAt(this.rockFx, this.stage, d.x - fz * s * 1.3, d.z + fx * s * 1.3, 0.75);
      soundAt(this.stage, 'splash-big', { x: d.x, z: d.z }, { gain: w === 'her' ? 1 : 0.5, rate: 1.15 });
      if (w === 'her') shakeView(this.stage, 0.6);
    }
    for (const w of k.leapt) if (w === 'her') soundAt(this.stage, 'splash', { x: H.x, z: H.z }, { gain: 0.6 });
    for (const f of k.cracked) soundAt(this.stage, 'hit-stone', { x: f.slide.from[0], z: f.slide.from[2], y: f.slide.from[1] }, { gain: 1, rate: 0.7 });
  }

  draw(r: LongRun, t: number, dt: number): void {
    if (this.of !== r) {
      // (Raced again: every ledge back on its cliff.)
      this.of = r;
      tossedBy(this.stage, (x, z, yaw, out) => this.toss(r, x, z, yaw, out));
      for (const l of this.ledges) {
        l.f = null;
        for (const b of l.blocks) b.splashed = false;
        for (const h of [...l.cracks, ...(l.shade ? [l.shade] : [])]) h.setMatrix(HIDDEN);
      }
    }
    this.foam.step(dt);
    this.rockFx.step(dt);
    this.course.gusts.forEach((g, i) => {
      const on = !r.caught.has(g), near = Math.hypot(g.x - r.hers.x, g.z - r.hers.z) < 90, k = 2 * (1 + Math.sin(t * 3 + i) * 0.07);
      this.gusts[i]!.setMatrix(on && near ? place(g.x, SEA_Y + 0.022, g.z, -t * 3.2 + i, k, 1, k, this.m) : HIDDEN);
    });
    this.drawLedges(r, t, dt);
    r.waves.forEach((w, i) => {
      const h = (this.crests[i] ??= this.stage.spawnMesh(crestMesh(), HIDDEN)), u = w.t / LONG_RUN.wave.life, R = 1 + w.t * LONG_RUN.wave.speed;
      h.setMatrix(u > 0.96 ? HIDDEN : place(w.x, SEA_Y + 0.021 - 0.05 * Math.max(0, u - 0.6), w.z, i * 1.7, R, 1, R, this.m));
    });
    for (let i = r.waves.length; i < this.crests.length; i++) this.crests[i]!.setMatrix(HIDDEN);
    if (r.t > 0) {
      this.drawWay(r.hers, true, dt);
      for (const s of r.rivals) {
        const d = r.dash(s);
        if (Math.hypot(d.x - r.hers.x, d.z - r.hers.z) < 40) this.drawWay(d, false, dt);
      }
      this.drawWind(r.hers, dt);
      this.drawFlow(r, dt);
    }
  }

  release(): void {
    tossedBy(this.stage, null);
    for (const h of [...this.set, ...this.gusts, ...this.crests]) h.release();
    for (const l of this.ledges) {
      for (const b of l.blocks) b.h.release();
      for (const h of l.cracks) h.release();
      l.shade?.release();
    }
    this.foam.release();
    this.rockFx.release();
  }
}
