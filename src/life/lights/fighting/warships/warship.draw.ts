// (Look 10) One of the enemy's warships as it is seen, from what the rules say of it: its hull on the swell, each turret
// exactly where the rules have turned it, its barrels lifting and kicking, its masts braced to the wind, smoke, bow wave and
// wake. Its numbers: src/parts/actors/ships/warships/plan.ts. Owner: Look; whoever has the ship calls `draw` each frame.

import { SEA_Y } from '@/core/grid';
import type { Mat4, Vec3 } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { directionOf } from '@/empire/voyage/sailing';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { gunPuff, smokePuff, smokeSeen } from '@/life/lights/ships/funnel-smoke';
import { fly, mulInto, place } from '@/life/motion/pose';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { barrelsMesh, coalMesh, ironHullMesh, turretMesh } from '@/parts/actors/ships/warships/iron';
import { muzzleOf, WARSHIPS, type WarshipKind, type WarshipPlan, type WarshipSide } from '@/parts/actors/ships/warships/plan';
import { firstrateHullMesh, mastMesh } from '@/parts/actors/ships/warships/red';
import { dabMesh, gunBarrelMesh, gunMesh, smallHullMesh, sprayMesh } from '@/parts/actors/ships/warships/small';
import { joltOf } from '../blast/hit';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const mat = (): Mat4 => new Array<number>(16).fill(0);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, c: number): number => Math.min(c, Math.max(a, v));

/**
 * How each goes through the water: `way` columns a second at which its bow wave stands whole; the wave's breadth, height and
 * length; how far its bow lifts at speed; how hard it leans in a turn; how much the swell moves it; how fast its barrels lift.
 */
const RIDE: Record<WarshipKind, { way: number; wave: Vec3; bow: number; lift: number; lean: number; swell: number; raise: number }> = {
  dart: { way: 5, wave: [0.62, 0.42, 1.5], bow: 0.62, lift: 0.13, lean: 0.3, swell: 1, raise: 0 },
  gunboat: { way: 4.5, wave: [0.95, 0.72, 2.6], bow: 1.75, lift: 0.075, lean: 0.24, swell: 0.8, raise: 1.4 },
  cruiser: { way: 2.8, wave: [1.5, 0.6, 3.8], bow: 6.1, lift: 0.012, lean: 0.1, swell: 0.35, raise: 0.5 },
  battleship: { way: 2, wave: [2.3, 0.85, 5.5], bow: 9.7, lift: 0.005, lean: 0.05, swell: 0.22, raise: 0.35 },
  firstrate: { way: 2.4, wave: [1.6, 0.55, 3.2], bow: 5, lift: 0.01, lean: 0.12, swell: 0.4, raise: 0 },
};
/** Her colours: where the ensign's staff stands, how long the flag. */
const COLOURS: Partial<Record<WarshipKind, { at: Vec3; long: number; variant: 'ensign' | 'pennant' }[]>> = {
  gunboat: [{ at: [0, 1.72, -0.5], long: 0.6, variant: 'ensign' }],
  cruiser: [{ at: [0, 4.8, -3.05], long: 1.1, variant: 'ensign' }],
  battleship: [{ at: [0, 7, -4.95], long: 1.7, variant: 'ensign' }],
  firstrate: [{ at: [0, 10.35, 1], long: 2.6, variant: 'pennant' }, { at: [0, 4.6, -6], long: 1.4, variant: 'ensign' }],
};

export interface WarshipLook {
  id: string;
  /** Its number among those afloat: no two ride the swell together. */
  i: number;
  kind: WarshipKind;
  side: WarshipSide;
  x: number;
  z: number;
  /** Degrees, as the rules' headings. */
  heading: number;
  /** Columns a second through the water. */
  way: number;
  /** 0 whole, 1 all but gone. */
  hurt: number;
  /** The parts shot off it (the plan's names). */
  gone: readonly string[];
  /** Each gun of the plan in its order: the world yaw it points now (null: at rest), and how high it is wanted (radians). */
  guns: readonly { yaw: number | null; raise: number }[];
  sunk: boolean;
  /** Columns from where she looks. */
  far: number;
}

interface Gun {
  turret: InstanceHandle | null;
  barrels: InstanceHandle | null;
  yaw: number;
  raise: number;
  kick: number;
}

export class WarshipDrawing {
  readonly plan: WarshipPlan;
  readonly m: Mat4 = mat();
  private readonly t1 = mat();
  private readonly t2 = mat();
  private readonly t3 = mat();
  private readonly hull: InstanceHandle;
  private readonly wave: InstanceHandle;
  private readonly guns: Gun[];
  private readonly masts: InstanceHandle[];
  private readonly flags: { h: InstanceHandle; at: Vec3 }[];
  private readonly swell: Swell = { heave: 0, roll: 0, pitch: 0 };
  private yaw: number;
  private lean = 0;
  private brace = 0;
  private wake = 0;
  private smoke = 0;
  private puffs = 0;
  private dabs = 0;
  private readonly foam: Fx;
  /** How far under: 0 afloat, 1 gone. */
  sink = 0;

  constructor(private readonly stage: LifeStage, p: WarshipLook) {
    const kind = p.kind, spawn = (m: MeshData): InstanceHandle => stage.spawnMesh(m, HIDDEN);
    this.plan = WARSHIPS[kind];
    this.yaw = yawOf(p.heading);
    this.foam = new Fx(stage);
    this.hull = spawn(kind === 'firstrate' ? firstrateHullMesh() : kind === 'cruiser' || kind === 'battleship' ? ironHullMesh(kind) : smallHullMesh(kind, p.side));
    this.wave = spawn(sprayMesh());
    this.guns = this.plan.guns.map((g) => {
      const great = g.at[0] === 0;
      let turret: InstanceHandle | null = null, barrels: InstanceHandle | null = null;
      if (kind === 'cruiser' || kind === 'battleship') {
        turret = spawn(turretMesh(kind, great));
        if (great) barrels = spawn(barrelsMesh(kind));
      } else if (kind === 'gunboat') {
        turret = spawn(gunMesh(p.side));
        barrels = spawn(gunBarrelMesh(p.side));
      }
      return { turret, barrels, yaw: g.faces, raise: 0, kick: 0 };
    });
    this.masts = kind === 'firstrate' ? [0, 1, 2, 3].map((i) => spawn(mastMesh(i))) : [];
    const style = p.side === 'red' ? EMPIRE_STYLE.red : EMPIRE_STYLE.iron;
    this.flags = (COLOURS[kind] ?? []).map((f) => ({ h: stage.spawn({ actor: 'ship-flag', variant: f.variant, params: { look: 0, length: f.long, style } }, HIDDEN), at: f.at }));
  }

  /** A point of its own frame, in the world. */
  at([x, y, z]: Vec3): { x: number; y: number; z: number } {
    const m = this.m;
    return { x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! };
  }
  /** Where a part of the plan's `hits` is now, in the world (none of that name: her middle). */
  place(part: string): { x: number; y: number; z: number } {
    return this.at((this.plan.hits.find((h) => h.part === part) ?? this.plan.hits.find((h) => h.part === 'middle')!).at);
  }
  /** Where barrel `barrel` of gun `i` ends, as it is drawn now, in the world. */
  muzzle(i: number, barrel = 0): { x: number; y: number; z: number } {
    const g = this.plan.guns[i]!, d = this.guns[i]!;
    return this.at(muzzleOf(g, barrel, d.yaw, d.raise));
  }
  /** Gun `i` has just fired: it kicks, and its smoke is blown out along it. */
  fired(i: number, barrel?: number): void {
    const g = this.plan.guns[i]!, d = this.guns[i]!, a = this.yaw + d.yaw, size = g.tube * 0.42 + 0.25;
    d.kick = 1;
    for (let b = 0; b < g.barrels; b++) {
      if (barrel !== undefined && b !== barrel) continue;
      const m = this.muzzle(i, b);
      gunPuff(this.stage, m.x, m.y, m.z, Math.sin(a), Math.cos(a), size, 0.03 * b);
    }
  }

  draw(p: WarshipLook, dt: number, signals: Signals): void {
    const t = signals.time.seconds, plan = this.plan, ride = RIDE[p.kind], w = signals.wind(p.x, p.z), going = clamp(p.way / ride.way, 0, 1.4);
    const was = this.yaw;
    this.yaw += wrap(yawOf(p.heading) - this.yaw) * Math.min(1, dt * 8);
    // It leans into its turn: hard, if it is small and fast.
    const turn = dt > 0 ? wrap(this.yaw - was) / dt : 0;
    this.lean += (clamp(turn * ride.lean * going, -0.45, 0.45) - this.lean) * Math.min(1, dt * 4);
    if (p.sunk) this.sink = Math.min(1, this.sink + dt / plan.down);
    const s = this.sink, sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    swellAt(t, (p.i * 0.37) % 1, plan.long * 0.35, w.strength * (1 + Math.min(1, going)), this.swell);
    joltOf(this.stage, p.x, p.z, t, this.swell);
    const bob = p.kind === 'dart' || p.kind === 'gunboat' ? Math.sin(t * 9 + p.i) * 0.014 * going : 0;
    fly(p.x, SEA_Y + this.swell.heave * 0.5 * ride.swell - s * s * (plan.top + 1), p.z, this.yaw,
      this.swell.pitch * 0.5 * ride.swell + ride.lift * going + bob + s * 0.4, this.swell.roll * 0.5 * ride.swell - this.lean - s * 0.5, 1, this.m);
    this.hull.setMatrix(this.m);

    plan.guns.forEach((g, i) => {
      const d = this.guns[i]!, to = p.guns[i], gone = p.gone.includes(g.part);
      d.yaw = to && to.yaw !== null ? wrap(to.yaw - this.yaw) : d.yaw + wrap(g.faces - d.yaw) * Math.min(1, dt * g.turns);
      const up = clamp(to?.raise ?? 0.06, g.raise[0], g.raise[1]);
      d.raise += clamp(up - d.raise, -ride.raise * dt, ride.raise * dt);
      d.kick = Math.max(0, d.kick - dt * (g.tube > 2 ? 0.9 : 1.8));
      if (!d.turret) return;
      if (gone) {
        d.turret.setMatrix(HIDDEN);
        d.barrels?.setMatrix(HIDDEN);
        return;
      }
      const back = d.kick * d.kick * g.tube * 0.2;
      mulInto(this.t2, this.m, fly(g.at[0], g.at[1], g.at[2], d.yaw, 0, 0, 1, this.t1));
      d.turret.setMatrix(this.t2);
      d.barrels?.setMatrix(mulInto(this.t3, this.t2, fly(0, -Math.sin(d.raise) * back, g.hinge - Math.cos(d.raise) * back, 0, d.raise, 0, 1, this.t1)));
    });

    // Its yards braced round to the wind, its sails breathing.
    if (this.masts.length) {
      const lee = w.dirX * cos - w.dirZ * sin, along = w.dirX * sin + w.dirZ * cos, want = clamp(Math.atan2(lee, Math.max(0.25, along)) * 0.55, -0.5, 0.5);
      this.brace += (want - this.brace) * Math.min(1, dt * 0.5);
      this.masts.forEach((h, i) => {
        const fill = 0.92 + 0.12 * w.strength + 0.05 * Math.sin(t * 1.1 + i * 1.7);
        const foot = plan.hits[i]!.at, m = fly(0, 0, foot[2], this.brace * (i === 3 ? 0.5 : 1), 0, 0, 1, this.t1);
        for (const k of [8, 9, 10]) m[k]! *= fill;
        h.setMatrix(p.gone.includes(`mast-${i + 1}`) ? HIDDEN : mulInto(this.t2, this.m, m));
      });
    }
    const down = Math.atan2(w.dirX, w.dirZ);
    for (const f of this.flags) {
      const q = this.at(f.at);
      f.h.setMatrix(s > 0.6 ? HIDDEN : fly(q.x, q.y, q.z, down, 0, 0, 1, this.t1));
    }
    this.water(p, dt, t, going, sin, cos, w);
  }

  /** What it throws up at the bow and leaves behind it; its smoke. */
  private water(p: WarshipLook, dt: number, t: number, going: number, sin: number, cos: number, wind: { dirX: number; dirZ: number; strength: number }): void {
    const ride = RIDE[p.kind], plan = this.plan, [bw, bh, bl] = ride.wave;
    if (p.sunk || going < 0.12) this.wave.setMatrix(HIDDEN);
    else {
      const beat = 0.88 + 0.12 * Math.sin(t * 13 + p.i * 2) + 0.06 * Math.sin(t * 21.7), high = bh * going ** 1.4 * beat, wide = bw * (0.55 + 0.45 * going);
      const m = fly(p.x + sin * ride.bow, SEA_Y - 0.02, p.z + cos * ride.bow, this.yaw, 0, -this.lean * 0.5, 1, this.t1);
      for (let k = 0; k < 3; k++) {
        m[k]! *= wide;
        m[4 + k]! *= high;
        m[8 + k]! *= bl * (0.7 + 0.3 * going);
      }
      this.wave.setMatrix(m);
    }
    // Its wake: two lines of foam laid from its quarters, opening behind it, and the churn between them.
    this.foam.step(dt);
    this.wake -= dt;
    if (going > 0.1 && this.wake <= 0 && !p.sunk && p.far < 110) {
      const quick = plan.long < 6, a = plan.long * 0.44, wide = 0.1 + plan.beam * 0.07, life = 1.5 + plan.long * 0.09, n = this.dabs++;
      this.wake = clamp((quick ? 0.42 : 0.9) / Math.max(0.3, p.way), 0.07, 0.6);
      const long = p.way * this.wake * 1.5 + 0.1;
      for (const s of quick || n % 2 ? [1, -1, 0] : [1, -1]) {
        const side = s ? s * plan.beam * 0.4 : (((n * 7) % 5) / 5 - 0.4) * plan.beam * 0.6, x0 = p.x - sin * a + cos * side, z0 = p.z - cos * a - sin * side, yaw = this.yaw, open = s * (0.22 + 0.1 * p.way);
        this.foam.play('dab', dabMesh, s ? life : life * 0.6, (u, m) => {
          const out = open * u * life * (1 - 0.35 * u), thin = wide * (s ? 1 : 0.8) * Math.sin(Math.PI * Math.min(1, 0.25 + u * 0.75)) * (1 - 0.3 * u);
          place(x0 + cos * out, SEA_Y + 0.005 - 0.02 * u, z0 - sin * out, yaw - s * 0.12, thin, 0.022, long * (1 + 0.3 * u) * (u > 0.7 ? (1 - u) / 0.3 : 1), m);
        });
      }
    }
    this.smoke -= dt;
    if (this.smoke <= 0 && this.sink < 0.4 && plan.smokes.length && smokeSeen(p.x, p.z)) {
      const n = this.puffs++, f = plan.smokes[n % plan.smokes.length]!, q = this.at(f.at);
      const there = !p.gone.includes(f.part);
      if (there && plan.long > 8) this.coal(q, wind, n + p.i, f.r);
      else if (there) smokePuff(this.stage, q.x, q.y, q.z, wind, n + p.i, f.r * 3.1, 0.7 + f.r * 3, 1.4 + f.r * 3.5);
      this.smoke = (0.16 + f.r * 0.45) / (0.6 + 0.4 * going) / plan.smokes.length + 0.05;
    }
  }

  /** A roll of coal smoke from a funnel's mouth, `r` its half width: it swells as it goes downwind, and thins away. */
  private coal(q: { x: number; y: number; z: number }, wind: { dirX: number; dirZ: number; strength: number }, n: number, r: number): void {
    const look = n % 4, carry = 1.6 + 2.4 * wind.strength, life = 3 + r * 1.6;
    this.foam.play(`coal${look}`, () => coalMesh(look), life, (u, m) => {
      const k = r * (1.7 + 3.1 * u ** 0.7) * (u > 0.65 ? (1 - u) / 0.35 : 1);
      place(q.x + wind.dirX * carry * u * life * 0.5, q.y - r * 0.6 + (1.4 + r * 2) * (1 - (1 - u) ** 2), q.z + wind.dirZ * carry * u * life * 0.5, n * 2.3, k, k * 0.9, k, m);
    });
  }

  release(): void {
    this.foam.release();
    this.hull.release();
    this.wave.release();
    for (const g of this.guns) {
      g.turret?.release();
      g.barrels?.release();
    }
    for (const h of this.masts) h.release();
    for (const f of this.flags) f.h.release();
  }
}

const yawOf = (heading: number): number => {
  const [fx, fz] = directionOf(heading);
  return Math.atan2(fx, fz);
};
