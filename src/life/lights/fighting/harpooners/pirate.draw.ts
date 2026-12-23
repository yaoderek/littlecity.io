// One Harpooner as it is seen (Fighting 27), from what the rules say of it (./harpooners.rules.ts): its hull and sails
// riding the swell, its bow guns swinging to what they are laid on (loaded or empty), its winch turning as fast as it
// winds, and its crew: a gunner behind the gun, two at the winch's wheels, the chief at the tiller, and, hooked on, a
// gang at the rail who leap across as their time runs out. Owner: Fighting. ./harpooners.show.ts calls it.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { directionOf } from '@/empire/voyage/sailing';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { swellAt, wakeRing, type Swell } from '@/life/boats/afloat';
import { billowSails } from '@/life/lights/ships/billow';
import { fly, mulInto } from '@/life/motion/pose';
import { Figure } from '@/life/raid/figure';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { harpoonGunMesh, winchMesh } from '@/parts/actors/ships/harpooner';
import { HARPOONER_PLAN } from '@/parts/actors/ships/rig';
import { BARBARIANS } from '@/parts/people/barbarian';
import { joltOf } from '../blast/hit';
import { HARPOONER_LOOK, hullOfKind, KINDS, type PirateKind } from './band';
import type { Point } from './ropes.draw';

export const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Seconds one takes to go under. */
export const DOWN = 4.2;
const TAU = Math.PI * 2;
/** Its two guns stand this far either side of its middle (its own frame); a gun's muzzle from its pivot; its drum's round. */
const TWIN = 0.17;
const MUZZLE = 0.5;
const DRUM = 0.17;
/** Within this of the eye's ship its crew are drawn. */
const CREW_NEAR = 34;

export interface PirateLook {
  id: string;
  i: number;
  kind: PirateKind;
  /** Against the frigate drawn at 1. */
  size: number;
  x: number;
  z: number;
  heading: number;
  way: number;
  sunk: boolean;
  /** Lying still, its sails furled (a guard at its lair). */
  moored: boolean;
  winchBroken: boolean;
  winds: number;
  /** Each gun: where it points (world yaw, null: ahead) and whether its harpoon is in it. */
  guns: readonly { yaw: number | null; loaded: boolean }[];
  /** Hooked on: the hull it holds, and how much of the time to the boarding is gone (0 to 1). */
  hook: { x: number; z: number; gone: number } | null;
  /** Columns from where she looks. */
  far: number;
}

export class PirateDrawing {
  readonly m: Mat4 = new Array<number>(16).fill(0);
  private readonly t1: Mat4 = new Array<number>(16).fill(0);
  private readonly t2: Mat4 = new Array<number>(16).fill(0);
  private readonly body: ShipBody;
  private readonly guns: { full: InstanceHandle; bare: InstanceHandle; yaw: number; kick: number }[];
  private winch: InstanceHandle;
  private broken = false;
  private turned = 0;
  private yaw: number;
  private crew: Figure[] = [];
  private gang: Figure[] = [];
  private readonly swell: Swell = { heave: 0, roll: 0, pitch: 0 };
  private wake = 0;
  sink = 0;
  x: number;
  z: number;
  readonly dims: ReturnType<typeof hullOfKind>;
  private readonly k: number;

  constructor(private readonly stage: LifeStage, p: PirateLook) {
    this.body = new ShipBody(stage, 'frigate', HARPOONER_LOOK, HIDDEN, 1, { style: EMPIRE_STYLE.harpooner });
    this.body.setAll(1);
    const n = KINDS[p.kind].lances;
    this.guns = Array.from({ length: n }, () => ({ full: stage.spawnMesh(harpoonGunMesh(true), HIDDEN), bare: stage.spawnMesh(harpoonGunMesh(false), HIDDEN), yaw: 0, kick: 0 }));
    this.winch = stage.spawnMesh(winchMesh(false), HIDDEN);
    const [fx, fz] = directionOf(p.heading);
    this.yaw = Math.atan2(fx, fz);
    this.x = p.x;
    this.z = p.z;
    this.k = p.size;
    this.dims = hullOfKind(p.kind, p.size);
  }

  /** A point of its own frame, in the world. */
  at(x: number, y: number, z: number): Point {
    const m = this.m;
    return { x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! };
  }
  private gunAt(i: number): [number, number, number] {
    const rig = this.body.rig, side = this.guns.length > 1 ? (i ? -TWIN : TWIN) : 0;
    return [side, HARPOONER_PLAN.gunY, rig.hull.z(HARPOONER_PLAN.gun, 0.68)];
  }
  private winchAt(): [number, number, number] {
    return [0, HARPOONER_PLAN.winchY, this.body.rig.hull.z(HARPOONER_PLAN.winch, 0.4)];
  }
  /** Where a gun's rope leaves it: its muzzle. */
  muzzle(i: number): Point {
    const g = this.guns[i] ?? this.guns[0]!, [x, y, z] = this.gunAt(i), a = g.yaw;
    return this.at(x + Math.sin(a) * MUZZLE, y + 0.03, z + Math.cos(a) * MUZZLE);
  }
  /** The top of its winch's drum, and the lead at the foot of a gun its rope runs through. */
  drum(): Point {
    const [x, y, z] = this.winchAt();
    return this.at(x, y + DRUM, z);
  }
  lead(i: number): Point {
    const [x, , z] = this.gunAt(i);
    return this.at(x, 0.82, z - 0.12);
  }
  /** A place on its rail: `along` −1 (stern) to 1 (bow), on the side of a world point. */
  rail(along: number, to: { x: number; z: number }): Point {
    const hull = this.body.rig.hull, t = 0.47 + along * 0.27, y = hull.rail(t);
    const side = Math.sign((to.x - this.x) * Math.cos(this.yaw) - (to.z - this.z) * Math.sin(this.yaw)) || 1;
    return this.at(side * hull.outer(t, y), y, hull.z(t, y));
  }
  /** A gun has just thrown: it kicks. */
  kicked(i: number): void {
    const g = this.guns[i];
    if (g) g.kick = 1;
  }

  draw(p: PirateLook, dt: number, signals: Signals): void {
    const t = signals.time.seconds, k = this.k;
    this.x = p.x;
    this.z = p.z;
    const [fx, fz] = directionOf(p.heading), want = Math.atan2(fx, fz);
    this.yaw += wrap(want - this.yaw) * Math.min(1, dt * 6);
    if (p.sunk) this.sink = Math.min(1, this.sink + dt / DOWN);
    const way = Math.min(1, p.way / 2.6), s = this.sink;
    this.wake -= dt;
    if (p.way > 0.25 && this.wake <= 0 && !p.sunk) {
      wakeRing(this.stage, p.x - fx * this.dims.long * 0.44, p.z - fz * this.dims.long * 0.44, 0.4, 2.4 + way, 1.5);
      if (way > 0.6) wakeRing(this.stage, p.x + fx * this.dims.long * 0.42, p.z + fz * this.dims.long * 0.42, 0.3, 1.8, 0.9);
      this.wake = 0.42;
    }
    const w = signals.wind(p.x, p.z), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const along = w.dirX * sin + w.dirZ * cos;
    this.body.setAll(p.sunk || p.moored ? 0 : p.hook ? 0.35 : 1);
    this.body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along, strength: w.strength }, 1.1);
    swellAt(t, (p.i * 0.37 + this.guns.length * 0.21) % 1, this.dims.long * 0.35, w.strength * (1 + way), this.swell);
    joltOf(this.stage, p.x, p.z, t, this.swell);
    // (Hauling, its bow is drawn down a little by the rope.)
    const haul = Math.min(1, p.winds) * 0.03;
    fly(p.x - sin * this.dims.mid, SEA_Y + this.swell.heave * 0.5 - s * s * 3.4, p.z - cos * this.dims.mid, this.yaw, this.swell.pitch * 0.5 - haul + s * 0.42, this.swell.roll * 0.5 + way * 0.05 - s * 0.5, k, this.m);
    this.body.pose(this.m, Math.atan2(w.dirX, w.dirZ), k);
    billowSails(this.body, this.m, 1, along, w.strength, way, dt, t, 71 + p.i);

    // Its guns: swung to what they are laid on, kicking back as they throw.
    this.guns.forEach((g, i) => {
      const to = p.guns[i], [x, y, z] = this.gunAt(i);
      const local = to?.yaw === null || !to ? 0 : wrap(to.yaw - this.yaw);
      g.yaw += wrap(local - g.yaw) * Math.min(1, dt * (to?.yaw === null ? 1.5 : 7));
      g.kick = Math.max(0, g.kick - dt * 2.6);
      const back = 0.22 * g.kick * g.kick;
      mulInto(this.t2, this.m, fly(x - Math.sin(g.yaw) * back, y, z - Math.cos(g.yaw) * back, g.yaw, 0.06 + 0.25 * g.kick, 0, 1, this.t1));
      g.full.setMatrix(to?.loaded ? this.t2 : HIDDEN);
      g.bare.setMatrix(to?.loaded ? HIDDEN : this.t2);
    });
    // Its winch.
    if (p.winchBroken !== this.broken) {
      this.broken = p.winchBroken;
      this.winch.release();
      this.winch = this.stage.spawnMesh(winchMesh(this.broken), HIDDEN);
    }
    this.turned = (this.turned + (p.winds * dt) / (DRUM * k)) % TAU;
    const [wx, wy, wz] = this.winchAt();
    this.winch.setMatrix(mulInto(this.t2, this.m, fly(wx, wy, wz, 0, this.broken ? 0 : -this.turned, 0, 1, this.t1)));
    this.hands(p, t);
  }

  private hands(p: PirateLook, t: number): void {
    const near = p.far < CREW_NEAR && this.sink < 0.3;
    if (!near) {
      if (p.far > CREW_NEAR * 1.3 || this.sink >= 0.3) {
        for (const f of [...this.crew, ...this.gang]) f.release();
        this.crew = [];
        this.gang = [];
      }
      return;
    }
    if (!this.crew.length) this.crew = [0, 1, 2, 3].map((i) => new Figure(this.stage, 460 + p.i * 11 + i, i === 3 ? 'chief' : BARBARIANS[(p.i * 3 + i) % 8]!, `harpooner-${p.id}-${i}`));
    const hull = this.body.rig.hull, head = this.yaw, g = this.guns[0]!;
    const gx = this.gunAt(0)[2];
    // The gunner behind the gun, at its bar; two at the winch's wheels, heaving round as it turns; the chief at the tiller.
    const gunner = this.at(-Math.sin(g.yaw) * 0.72, 0.68, gx - Math.cos(g.yaw) * 0.72);
    this.crew[0]!.pose(gunner.x, gunner.y, gunner.z, head + g.yaw, 'stand', t, { rigid: true, grow: false, gear: false, tweak: (q) => void ((q.armL = 1.2), (q.armR = 1.2)) });
    const wz = this.winchAt()[2];
    for (const side of [1, -1]) {
      const f = this.crew[side > 0 ? 1 : 2]!;
      if (this.broken) {
        const s = this.at(side * 0.42, 0.4, wz - 0.5);
        f.pose(s.x, s.y, s.z, head, 'cheer', t + side, { rigid: true, grow: false, gear: true });
        continue;
      }
      const s = this.at(side * 0.45, 0.4, wz - 0.36);
      const u = this.turned + (side > 0 ? 0 : 1.6), work = Math.min(1, p.winds * 2);
      f.pose(s.x, s.y, s.z, head, 'stand', t, { rigid: true, grow: false, gear: false, tweak: (q) => void ((q.armL = 1.25 + 0.5 * work * Math.sin(u)), (q.armR = 1.25 + 0.5 * work * Math.sin(u + 0.6))) });
    }
    const c = this.at(0, 0.68, hull.z(0.1, 0.68));
    this.crew[3]!.pose(c.x, c.y, c.z, head, 'stand', t, { rigid: true, grow: false, gear: true });

    // Hooked on: a gang at the rail, arms up; as their time runs out they leap across, one after another.
    if (!p.hook) {
      for (const f of this.gang) f.setVisible(false);
      return;
    }
    if (!this.gang.length) this.gang = [0, 1, 2].map((i) => new Figure(this.stage, 520 + p.i * 7 + i, BARBARIANS[(p.i + i * 2 + 3) % 8]!, `harpooner-gang-${p.id}-${i}`));
    const to = p.hook, face = Math.atan2(to.x - p.x, to.z - p.z);
    this.gang.forEach((f, i) => {
      const r = this.rail(-0.55 + i * 0.5, to);
      const leap = Math.max(0, Math.min(1, (to.gone - 0.72 - i * 0.07) / 0.14));
      // (Her deck: toward her middle from the rail, a little abaft or ahead as they stand.)
      const d = Math.hypot(to.x - r.x, to.z - r.z) || 1, reach = Math.min(d, 1.5);
      const x = r.x + ((to.x - r.x) / d) * reach * leap, z = r.z + ((to.z - r.z) / d) * reach * leap;
      const y = r.y - 0.02 + (leap > 0 ? Math.sin(leap * Math.PI) * 0.75 + leap * 0.05 : 0);
      f.pose(x, y, z, face, leap > 0 && leap < 1 ? 'cheer' : 'cheer', t * 1.3 + i * 0.4, { rigid: true, grow: false, gear: true });
    });
  }

  release(): void {
    this.body.release();
    for (const g of this.guns) {
      g.full.release();
      g.bare.release();
    }
    this.winch.release();
    for (const f of [...this.crew, ...this.gang]) f.release();
    this.crew = [];
    this.gang = [];
  }
}

export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
