// (Fighting 50) The Angler put together and posed: ./angler.show.ts says where it is and what it does, this lays its pieces.

import { SEA_Y } from '@/core/grid';
import type { Mat4, Vec3 } from '@/core/mat4';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { fly, mulInto, place } from '@/life/motion/pose';
import { lampGlowMesh, towerBeamMesh, towerMesh, towerSize } from '@/parts/lights/lighthouse';
import { facingCamera } from '@/life/lights/view';
import { WhirlDraw } from '@/life/lights/sea/hostile/whirlpool/whirl.draw';
import { tellThroat } from '@/life/lights/sea/hostile/wild';
import { clamp01 } from '@/life/motion/ease';
import { cupMesh, EYES, eyeMesh, FIN, finMesh, foamMesh, hash, headMesh, hingeMesh, HEAD, jawMesh, lidMesh, onHead, pourMesh, ROOT, shadeMesh, stalkMesh, TAIL, tailMesh } from './angler.meshes';
import { chestShutMesh } from '@/life/lights/sea/treasure/meshes';
import { dinghyMesh } from '@/life/lights/sea/meshes';
import { bellMesh } from '@/life/lights/sea/shop/belt/belt.meshes';
import { firelightMesh } from '@/life/mischief/meshes';
import { ISLE, isleMesh, jettyMesh, shoreMesh } from './bait.meshes';
import type { Shape } from './angler.rules';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -90, 0, 1];
const mat = (): Mat4 => new Array<number>(16).fill(0);
const JOINTS = 16;
/** It is this many times as large as its meshes; its lure is the size of a lighthouse. */
export const SIZE = 1.45;
/** Its throat (columns): how wide the sea goes down it, how far before its hinge. */
const THROAT = { r: 12.5, ahead: 8 } as const;

/** How it is held. Lengths in world units, angles in radians. */
export interface Held {
  /** Its hinge's place, its heading (0: +Z), nose up, rolled. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  /** Its mouth: 0 shut to 1 as wide as it goes. */
  jaw: number;
  /** How far the sea is open down it (0 to 1): only as it drinks. */
  drinks: number;
  /** Its fins' beat (−1 to 1), its tail's swing. */
  fin: number;
  tail: number;
  /** What each eye looks at (the world), and how open its lids are (0 to 1). */
  look: Vec3;
  lids: number;
  angry: boolean;
  /** White water where it breaks the sea, and water still running off it (0 to 1). */
  foam: number;
  wet: number;
  /** Its lure: the rock's foot (the sea's line on it) in the world, how it leans, whether its lamp burns (0 to 1). Null: torn off. */
  lure: { x: number; y: number; z: number; yaw: number; tilt: number; roll: number; lit: number; shape?: Shape; jetty?: boolean } | null;
}
const POURS = 34;
/** Those of its side lamps that throw light by night (./angler.meshes.ts `headMesh`'s row, every other one). */
const DROPS = [0, 2, 4, 6, 8].map((i) => { const u = (9 - i) / 9; return [158 - i * 1.5 - 118 * u * u * (3 - 2 * u) * 0.06, 80 - i * 6.5] as const; });
/** How far its jaw opens (radians). */
export const GAPE = 1.42;

export class AnglerBody {
  private readonly parts: InstanceHandle[] = [];
  private head!: InstanceHandle;
  private jaw!: InstanceHandle;
  private readonly hinges: InstanceHandle[] = [];
  private readonly eyes: { calm: InstanceHandle; angry: InstanceHandle; up: InstanceHandle; low: InstanceHandle }[] = [];
  private readonly fins: InstanceHandle[] = [];
  private tail!: InstanceHandle;
  private readonly stalk: InstanceHandle[] = [];
  private cup!: InstanceHandle;
  private readonly foam: InstanceHandle[] = [];
  private shade!: InstanceHandle;
  /** Its open throat: a hole in the sea as a whirlpool is, the water going down it over its teeth. */
  private throat!: WhirlDraw;
  private readonly halos: InstanceHandle[] = [];
  private warm!: InstanceHandle;
  private readonly pours: InstanceHandle[] = [];
  readonly bait: Bait;
  private readonly m = mat();
  private readonly l = mat();
  private readonly o = mat();
  /** What is still to be made: one piece at a time as she nears, so no frame is long. */
  private readonly todo: (() => void)[];

  constructor(stage: LifeStage) {
    const add = (mesh: Parameters<LifeStage['spawnMesh']>[0]): InstanceHandle => {
      const h = stage.spawnMesh(mesh, HIDDEN);
      this.parts.push(h);
      return h;
    };
    this.bait = new Bait(stage);
    this.todo = [
      () => void (this.head = add(headMesh())),
      () => void (this.jaw = add(jawMesh())),
      () => void this.hinges.push(add(hingeMesh()), add(hingeMesh())),
      () => {
        for (const _ of EYES) this.eyes.push({ calm: add(eyeMesh(false)), angry: add(eyeMesh(true)), up: add(lidMesh(false)), low: add(lidMesh(true)) });
      },
      () => void this.fins.push(add(finMesh(1))),
      () => void this.fins.push(add(finMesh(-1))),
      () => void (this.tail = add(tailMesh())),
      () => {
        for (let i = 0; i < JOINTS; i++) this.stalk.push(add(stalkMesh()));
      },
      () => void (this.cup = add(cupMesh(ISLE.r))),
      () => void this.foam.push(add(foamMesh(0)), add(foamMesh(1))),
      () => void (this.shade = add(shadeMesh())),
      () => void (this.throat = new WhirlDraw(stage, 0.6)),
      () => {
        this.warm = add(firelightMesh());
        for (let i = 0; i < DROPS.length * 2; i++) this.halos.push(add(lampGlowMesh()));
      },
      () => {
        for (let i = 0; i < POURS; i++) this.pours.push(add(pourMesh(i % 3)));
      },
    ];
  }
  /** One more piece of it (`all`: every one). True: it is whole. */
  make(all = false): boolean {
    do this.todo.shift()?.();
    while (all && this.todo.length);
    return !this.todo.length;
  }
  get whole(): boolean {
    return !this.todo.length;
  }

  /** `eye`: the camera's place. */
  pose(p: Held, night: number, seconds: number, eye: Vec3 | null = null): void {
    const { m, l, o } = this, gape = this.gape(p);
    fly(p.x, p.y, p.z, p.yaw, p.pitch, p.roll, SIZE, m);
    this.head.setMatrix(m);
    // (Its throat open, its under jaw hangs clear of the water going down.)
    this.jaw.setMatrix(mulInto(o, m, fly(0, 0, 0, 0, -p.jaw * GAPE - 0.55 * gape, 0, 1, l)));
    this.hinges.forEach((h, i) => h.setMatrix(mulInto(o, m, place(i ? -HEAD.wide * 0.93 : HEAD.wide * 0.93, 0.2, 0, i ? Math.PI : 0, 1, 1, 1, l))));
    this.eyes.forEach((e, i) => {
      const d = EYES[i]!, c = onHead(d.up, d.side, 1.05), r = d.r;
      // Where it looks, in the head's own frame; never further round than an eye goes.
      const wx = m[0]! * c[0] + m[4]! * c[1] + m[8]! * c[2] + m[12]!, wy = m[1]! * c[0] + m[5]! * c[1] + m[9]! * c[2] + m[13]!, wz = m[2]! * c[0] + m[6]! * c[1] + m[10]! * c[2] + m[14]!;
      // (At her ship; and, more than half, at whoever looks on.)
      const g = eye ? 0.6 : 0, to = (a: number): number => p.look[a]! + ((eye?.[a] ?? 0) - p.look[a]!) * g;
      const dx = to(0) - wx, dy = to(1) - wy, dz = to(2) - wz;
      const lx = m[0]! * dx + m[1]! * dy + m[2]! * dz, ly = m[4]! * dx + m[5]! * dy + m[6]! * dz, lz = m[8]! * dx + m[9]! * dy + m[10]! * dz;
      const yaw = Math.max(-0.9, Math.min(0.9, Math.atan2(lx, lz))), pitch = Math.max(-0.2, Math.min(0.75, Math.atan2(ly, Math.hypot(lx, lz))));
      const [on, off] = p.angry ? [e.angry, e.calm] : [e.calm, e.angry];
      on.setMatrix(mulInto(o, m, fly(c[0], c[1], c[2], yaw, pitch, 0, r, l)));
      on.setParams(0.45 + 0.55 * night);
      off.setMatrix(HIDDEN);
      const out = d.side * 0.35 * (Math.PI / 180);
      e.up.setMatrix(mulInto(o, m, fly(c[0], c[1], c[2], out, 0.12 + 0.95 * p.lids, d.side > 0 ? 0.24 : -0.24, r, l)));
      // (The under lid is the upper one hung the other way.)
      e.low.setMatrix(mulInto(o, m, fly(c[0], c[1], c[2], out, 0.35 - 0.75 * p.lids, Math.PI, r, l)));
    });
    this.fins.forEach((h, i) => {
      const s = i ? -1 : 1;
      h.setMatrix(mulInto(o, m, fly(FIN[0] * s, FIN[1], FIN[2], 0.25 * s, 0.1 * p.fin, s * (0.3 + 0.42 * p.fin), 1, l)));
    });
    this.tail.setMatrix(mulInto(o, m, fly(TAIL[0], TAIL[1], TAIL[2], p.tail, 0.06, 0, 1, l)));
    this.pull(p);
    this.water(p, gape, seconds);
    this.lights(p, night, seconds);
    this.bait.pose(p.lure, night, seconds, eye);
  }

  /** The stalk from its brow to its lure: a rod bent by what hangs on it, coming up under the stone. */
  private pull(p: Held): void {
    const { m, o } = this, g = p.lure;
    const x0 = m[0]! * ROOT[0] + m[4]! * ROOT[1] + m[8]! * ROOT[2] + m[12]!, y0 = m[1]! * ROOT[0] + m[5]! * ROOT[1] + m[9]! * ROOT[2] + m[13]!, z0 = m[2]! * ROOT[0] + m[6]! * ROOT[1] + m[10]! * ROOT[2] + m[14]!;
    // (Its root's way: up and a little back out of its head; torn off, a stump that droops.)
    const f = 1 / SIZE, ux = (m[4]! * 0.97 + m[8]! * 0.1) * f, uy = (m[5]! * 0.97 + m[9]! * 0.1) * f, uz = (m[6]! * 0.97 + m[10]! * 0.1) * f;
    let ex: number, ey: number, ez: number, ax: number, ay: number, az: number;
    if (g) {
      fly(g.x, g.y, g.z, g.yaw, g.tilt, g.roll, 1, o);
      this.cup.setMatrix(o);
      const d = ISLE.r * 0.78 + 0.6;
      [ax, ay, az] = [o[4]!, o[5]!, o[6]!];
      [ex, ey, ez] = [g.x - ax * d, g.y - ay * d, g.z - az * d];
    } else {
      this.cup.setMatrix(HIDDEN);
      [ex, ey, ez] = [x0 + ux * 5 + m[8]! * 6, y0 + uy * 5 - 1, z0 + uz * 5 + m[10]! * 6];
      [ax, ay, az] = [-m[8]! * 0.3, 1, -m[10]! * 0.3];
    }
    const far = Math.hypot(ex - x0, ey - y0, ez - z0), a = Math.max(5, far * 0.5), c = g ? Math.max(1.5, far * 0.27) : 2;
    const at = (u: number, k: 0 | 1 | 2): number => {
      const q = 1 - u, s = [x0, y0, z0][k]!, e = [ex, ey, ez][k]!, su = [ux, uy, uz][k]!, eu = [ax, ay, az][k]!;
      return q * q * q * s + 3 * q * q * u * (s + su * a) + 3 * q * u * u * (e - eu * c) + u * u * u * e;
    };
    for (let i = 0; i < JOINTS; i++) {
      const u0 = i / JOINTS, u1 = (i + 1) / JOINTS, x = at(u0, 0), y = at(u0, 1), z = at(u0, 2), dx = at(u1, 0) - x, dy = at(u1, 1) - y, dz = at(u1, 2) - z;
      const long = Math.hypot(dx, dy, dz) || 1e-3, r = 1.2 - 0.62 * u0;
      fly(x, y, z, Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)), i * 0.7, 1, o);
      for (const k of [0, 1, 2, 4, 5, 6]) o[k]! *= r;
      for (const k of [8, 9, 10]) o[k]! *= long;
      this.stalk[i]!.setMatrix(o);
    }
  }
  /** By night its lamp is the one bright thing: a warm light from it over its brow, its eyes and its teeth, and a glow at each of its side lamps. */
  private lights(p: Held, night: number, seconds: number): void {
    const { m, l } = this, g = p.lure;
    // (Only once it is truly dark: by day it would lie on the sea as a brown stain.)
    const dusk = clamp01((night - 0.45) / 0.4);
    if (g && g.lit > 0.05 && dusk > 0) {
      const r = 15.5 + 0.4 * Math.sin(seconds * 2.1);
      this.warm.setMatrix(place(g.x, g.y + 1, g.z, 0, r, r, r, l));
      this.warm.setParams(0.075 * dusk * Math.min(1.2, g.lit));
    } else this.warm.setMatrix(HIDDEN);
    this.halos.forEach((h, i) => {
      const [up, side] = DROPS[i >> 1]!, [x, y, z] = onHead(up, i % 2 ? -side : side, 1.04);
      const wy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
      if (night < 0.05 || wy < SEA_Y) return h.setMatrix(HIDDEN);
      h.setMatrix(facingCamera(m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, wy, m[2]! * x + m[6]! * y + m[10]! * z + m[14]!, 1.5 + 0.12 * Math.sin(seconds * 2 + i), l as number[]));
      h.setParams(0.55 * night, 0, -1);
    });
  }
  /** How far its throat is open to the sea (0 to 1): as wide as its jaws are, while it lies with its mouth at the water. */
  private gape(p: Held): number {
    const high = (p.y - SEA_Y) / (HEAD.r * SIZE * 1.06), wide = clamp01((p.jaw - 0.12) / 0.6) * clamp01((high + 1.25) / 0.3) * clamp01((0.75 - high) / 0.2);
    return wide * wide * (3 - 2 * wide) * p.drinks;
  }
  /** Its foam, its dark, the water off it. */
  private water(p: Held, gape: number, seconds: number): void {
    const { m, l, o } = this;
    fly(p.x, p.y, p.z, p.yaw, p.pitch, p.roll, SIZE, m);
    // Its throat: the sea open before it, and running down. (No foam nor shade lies over that.)
    const deep = gape > 0.02 ? { x: p.x + Math.sin(p.yaw) * THROAT.ahead, z: p.z + Math.cos(p.yaw) * THROAT.ahead, r: THROAT.r * gape, full: THROAT.r } : null;
    this.throat.draw(deep, seconds);
    tellThroat(deep);
    // (Where the sea cuts it: a ball about its hinge, and its long back behind while it lies level.)
    const r = HEAD.r * SIZE * 1.06, up = (p.y - SEA_Y) / r, cut = Math.sqrt(Math.max(0, 1 - up * up)), level = Math.max(0, Math.cos(p.pitch)), back = HEAD.back * SIZE * 0.72 * level * cut;
    const front = r * cut * (1 + 0.55 * p.jaw) * (1 - gape) - 15 * gape, half = Math.max(1.5, (front + Math.max(back, r * cut)) / 2), off = front - half, w = HEAD.wide * SIZE * 1.04 * cut;
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = p.x + s * off, z = p.z + c * off;
    this.foam.forEach((h, i) => {
      if (p.foam < 0.02 || cut < 0.05) return h.setMatrix(HIDDEN);
      const k = 1 + 0.03 * Math.sin(seconds * (1.3 + i * 0.6) + i * 2) + i * 0.16 * p.foam;
      h.setMatrix(place(x, SEA_Y + 0.05 - i * 0.015, z, p.yaw + (i ? 0.05 : 0), w * k, 1, half * k, l));
    });
    this.shade.setMatrix(place(x, SEA_Y + 0.09, z, p.yaw, w * 1.75, 1, half * 1.6, l));
    this.shade.setParams(0.9 * Math.min(1, cut * 1.6) * (1 - gape));
    this.pours.forEach((h, i) => {
      if (p.wet < 0.03) return h.setMatrix(HIDDEN);
      const a = 6 + 42 * hash(i, 5), q = onHead(a, -84 + (168 * i) / (POURS - 1), 1.03), wx = m[0]! * q[0] + m[4]! * q[1] + m[8]! * q[2] + m[12]!, wy = m[1]! * q[0] + m[5]! * q[1] + m[9]! * q[2] + m[13]!, wz = m[2]! * q[0] + m[6]! * q[1] + m[10]! * q[2] + m[14]!;
      const long = Math.max(0, Math.min(wy - SEA_Y, (6 + 15 * hash(i, 6)) * p.wet)), t = 2.2 + 2.6 * hash(i, 7);
      if (long < 0.2) h.setMatrix(HIDDEN);
      else h.setMatrix(place(wx, wy, wz, i, t * (0.4 + 0.6 * p.wet), long, t * (0.4 + 0.6 * p.wet), o));
    });
  }
  hide(): void {
    for (const h of this.parts) h.setMatrix(HIDDEN);
    if (this.whole) this.throat.draw(null, 0);
    tellThroat(null);
    this.bait.hide();
  }
  remove(): void {
    for (const h of this.parts) h.release();
    (this.throat as WhirlDraw | undefined)?.release();
    tellThroat(null);
    this.bait.remove();
  }
}

/** A lit light's lamp as the real ones burn (../../lighthouses/towers.show.ts): its beam's turn in seconds, how it fades as it points at the eye. */
const LAMP = { turn: 24, day: 0.8, night: 1, gone: 0.22, full: 0.5, glow: 1.5, least: 0.016, strong: 0.85 } as const;
/** What stands on the rock when it is no lighthouse: its drawing, how big, how high its light hangs. */
const PROPS: Readonly<Record<Exclude<Shape, 'light'>, { mesh: () => ReturnType<typeof chestShutMesh>; size: number; lamp: number; up?: number }>> = {
  chest: { mesh: chestShutMesh, size: 3.2, lamp: 2.6 },
  bell: { mesh: bellMesh, size: 5, lamp: 3.4 },
  boat: { mesh: dinghyMesh, size: 3.6, lamp: 2.6, up: 0.7 },
};

/** The lure as she sees it before she knows: a little lighthouse on its rock (later a chest, a bell, a boat run aground). */
export class Bait {
  private readonly isle: InstanceHandle;
  private readonly shore: InstanceHandle;
  private readonly jetty: InstanceHandle;
  private readonly lit: InstanceHandle;
  private readonly dead: InstanceHandle;
  private readonly glow: InstanceHandle;
  private readonly beam: InstanceHandle;
  private readonly pool: InstanceHandle;
  private readonly props = new Map<Shape, InstanceHandle>();
  private readonly m = mat();
  private readonly g = mat();
  constructor(private readonly stage: LifeStage) {
    this.isle = stage.spawnMesh(isleMesh(), HIDDEN);
    this.shore = stage.spawnMesh(shoreMesh(), HIDDEN);
    this.jetty = stage.spawnMesh(jettyMesh(), HIDDEN);
    this.lit = stage.spawnMesh(towerMesh('harbour', 'lit'), HIDDEN);
    this.dead = stage.spawnMesh(towerMesh('harbour', 'dead'), HIDDEN);
    this.glow = stage.spawnMesh(lampGlowMesh(), HIDDEN);
    this.beam = stage.spawnMesh(towerBeamMesh(), HIDDEN);
    this.pool = stage.spawnMesh(firelightMesh(), HIDDEN);
  }
  /** `g.y`: the sea's line on its rock. `eye`: the camera's place, if it is known. `beam`: its light goes round, as a light's does. */
  pose(g: Held['lure'], night: number, seconds: number, eye: Vec3 | null = null, beam = false): void {
    if (!g) return this.hide();
    const { m } = this, shape = g.shape ?? 'light';
    fly(g.x, g.y, g.z, g.yaw, g.tilt, g.roll, 1, m);
    this.isle.setMatrix(m);
    this.jetty.setMatrix(g.jetty ? m : HIDDEN);
    this.shore.setMatrix(HIDDEN);
    const up = ISLE.top;
    for (const k of [0, 1, 2]) m[12 + k]! += m[4 + k]! * up;
    const on = g.lit > 0.35, h = shape === 'light' ? towerSize('harbour').lamp : PROPS[shape].lamp;
    if (shape === 'light') {
      (on ? this.lit : this.dead).setMatrix(m);
      (on ? this.lit : this.dead).setParams(on ? 1 : 0);
      (on ? this.dead : this.lit).setMatrix(HIDDEN);
    } else {
      this.lit.setMatrix(HIDDEN);
      this.dead.setMatrix(HIDDEN);
      let p = this.props.get(shape);
      if (!p) this.props.set(shape, (p = this.stage.spawnMesh(PROPS[shape].mesh(), HIDDEN)));
      const z = PROPS[shape].size;
      p.setMatrix(mulInto(this.g, m, place(0, PROPS[shape].up ?? 0, 0, 0.5, z, z, z, mat())));
    }
    for (const [k, p] of this.props) if (k !== shape) p.setMatrix(HIDDEN);
    const x = m[12]! + m[4]! * h, y = m[13]! + m[5]! * h, z = m[14]! + m[6]! * h;
    if (g.lit > 0.01) {
      const far = eye ? Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z) : 0, size = Math.max(shape === 'light' ? LAMP.glow : 0.9, far * LAMP.least) * Math.min(1.15, g.lit) * (1 + 0.03 * Math.sin(seconds * 1.7));
      this.glow.setMatrix(facingCamera(x, y, z, size, this.g as number[]));
      this.glow.setParams(LAMP.strong * Math.min(1.1, g.lit), 0, -2);
    } else this.glow.setMatrix(HIDDEN);
    // (Its beam, as a light's: never straight at the eye.)
    const yaw = ((seconds / LAMP.turn) % 1) * Math.PI * 2 + 1.7, off = eye ? Math.atan2(eye[0] - x, eye[2] - z) - yaw : Math.PI, turned = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
    const strong = beam && shape === 'light' ? (LAMP.day + (LAMP.night - LAMP.day) * night) * Math.max(0, Math.min(1, (turned - LAMP.gone) / (LAMP.full - LAMP.gone))) * g.lit : 0;
    if (strong > 0.01) {
      this.beam.setMatrix(place(x, y, z, yaw, 1, 1, 1, this.g));
      this.beam.setParams(strong, 0, -1);
    } else this.beam.setMatrix(HIDDEN);
    if (beam && night > 0.05 && g.lit > 0.05) {
      this.pool.setMatrix(place(x, m[13]! - 0.1, z, 0, 4.4, 1.2, 4.4, this.g));
      this.pool.setParams(0.12 * night * g.lit);
    } else this.pool.setMatrix(HIDDEN);
  }
  /** At rest on the sea, its foam round it. */
  rest(x: number, y: number, z: number, yaw: number): void {
    this.shore.setMatrix(place(x, y + 0.012, z, yaw, 1, 1, 1, this.m));
  }
  private all(): InstanceHandle[] {
    return [this.isle, this.jetty, this.shore, this.lit, this.dead, this.glow, this.beam, this.pool, ...this.props.values()];
  }
  hide(): void {
    for (const h of this.all()) h.setMatrix(HIDDEN);
  }
  remove(): void {
    for (const h of this.all()) h.release();
  }
}
