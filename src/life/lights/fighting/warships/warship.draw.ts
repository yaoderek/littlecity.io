// (Look 10) One of the enemy's warships as it is seen, from what the rules say of it: its hull on the swell, each turret
// exactly where the rules have turned it, its barrels lifting and kicking, its masts braced to the wind, smoke, bow wave and
// wake; what it has lost thrown off it, holes, fires, a list; its end (./death.ts). Past FAR it is one coarse piece. All its
// meshes are made one a frame as it comes, so nothing is made when it is hit or sinks. Its numbers:
// src/parts/actors/ships/warships/plan.ts. Owner: Look; whoever has the ship calls `draw` each frame.

import { SEA_Y } from '@/core/grid';
import { invertAffine, type Mat4, type Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import type { MeshData } from '@/gen/mesh';
import { directionOf } from '@/empire/voyage/sailing';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { gunPuff, smokeSeen } from '@/life/lights/ships/funnel-smoke';
import { fly, mulInto, place } from '@/life/motion/pose';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { barrelsMesh, bridgeMesh, coalMesh, footOf, funnelMesh, staysMesh, turretMesh } from '@/parts/actors/ships/warships/iron';
import { muzzleOf, WARSHIPS, type WarshipKind, type WarshipPlan, type WarshipSide } from '@/parts/actors/ships/warships/plan';
import { mastMesh, riggingMesh } from '@/parts/actors/ships/warships/red';
import { dabMesh, gunBarrelMesh, gunMesh, sprayMesh } from '@/parts/actors/ships/warships/small';
import { BREAKS, bridgeStump, coarseMesh, funnelStump, halfMesh, hullMesh, hullSteps, mastStump, turretStump, woundsMesh, type Breaks } from '@/parts/actors/ships/warships/wreck';
import { flameMesh } from '@/parts/lights/battle';
import { joltOf, splashAt, warmHits } from '../blast/hit';
import { shakeView } from '../blast/shake';
import { readySmall, smallBlast } from '../blast/small/small.show';
import { DEATHS, FIRES, HURT, poseOf, type Off } from './death';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const mat = (): Mat4 => new Array<number>(16).fill(0);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, c: number): number => Math.min(c, Math.max(a, v));

/**
 * How each goes through the water: `way` columns a second at which its bow wave stands whole; the wave's breadth, height and
 * length; how far its bow lifts at speed; how hard it leans in a turn; how much the swell moves it; how fast its barrels lift.
 */
const RIDE: Record<WarshipKind, { way: number; wave: Vec3; bow: number; lift: number; lean: number; swell: number; raise: number }> = {
  dart: { way: 5, wave: [1.05, 0.5, 1.6], bow: 0.62, lift: 0.13, lean: 0.3, swell: 1, raise: 0 },
  gunboat: { way: 4.5, wave: [1.6, 0.85, 3], bow: 1.75, lift: 0.075, lean: 0.24, swell: 0.8, raise: 1.4 },
  cruiser: { way: 2.8, wave: [2.7, 0.85, 4.6], bow: 6.1, lift: 0.012, lean: 0.1, swell: 0.35, raise: 0.5 },
  battleship: { way: 2, wave: [4, 1.2, 7], bow: 9.7, lift: 0.005, lean: 0.05, swell: 0.22, raise: 0.35 },
  firstrate: { way: 2.4, wave: [2.7, 0.8, 4], bow: 5, lift: 0.01, lean: 0.12, swell: 0.4, raise: 0 },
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

/** Columns from where she looks beyond which it is drawn coarse, and within which whole again. */
export const FAR = { out: 64, back: 57 } as const;

/** One drawn thing of it, and where it was last put. */
class Piece {
  readonly w: Mat4 = mat();
  private shown = false;
  constructor(readonly h: InstanceHandle) {}
  set(m: ArrayLike<number>): void {
    for (let i = 0; i < 16; i++) this.w[i] = m[i]!;
    this.h.setMatrix(this.w);
    this.shown = true;
  }
  hide(): void {
    if (this.shown) this.h.setMatrix(HIDDEN);
    this.shown = false;
  }
}
/** What can go: its pieces, what is left in its place, its foot and its middle in her frame. */
interface Part {
  pieces: Piece[];
  stump: Piece | null;
  foot: Vec3;
  mid: Vec3;
  size: number;
  falls: boolean;
}
interface Gun {
  yaw: number;
  raise: number;
  kick: number;
}
/** Something on its way off her: thrown (its middle's flight, in the world) or fallen over her side (about its foot, in her frame). */
interface Loose {
  t: number;
  part: Part;
  was: Mat4[];
  c: readonly [number, number, number];
  v: readonly [number, number, number];
  spin: number;
  turn: number;
  side: number;
  wet: number;
}

export class WarshipDrawing {
  readonly plan: WarshipPlan;
  readonly m: Mat4 = mat();
  private readonly t1 = mat();
  private readonly t2 = mat();
  private readonly t3 = mat();
  private readonly t4 = mat();
  /** Her halves once she has broken: the fore, the after. */
  private readonly halfAt = [mat(), mat()] as const;
  private readonly todo: (() => void)[] = [];
  private readonly all: Piece[] = [];
  private coarse: Piece | null = null;
  private hull: Piece | null = null;
  private wave: Piece | null = null;
  private halves: Piece[] = [];
  private wounds: Piece[] = [];
  private stays: Piece | null = null;
  private rigging: Piece[] = [];
  private flames: Piece[] = [];
  private flags: { p: Piece; at: Vec3 }[] = [];
  private readonly parts = new Map<string, Part>();
  private readonly guns: Gun[];
  private readonly off = new Set<string>();
  private loose: Loose[] = [];
  private readonly swell: Swell = { heave: 0, roll: 0, pitch: 0 };
  private yaw: number;
  private lean = 0;
  private brace = 0;
  private wake = 0;
  private smoke = 0;
  private puffs = 0;
  private dabs = 0;
  private fire = 0;
  private boil = 0;
  private far = false;
  private seen = false;
  private broken = false;
  private readonly foam: Fx;
  /** Its fires' smoke, and its end's water: apart from the wake, so neither crowds the other out. */
  private readonly burns: Fx;
  private readonly boom: Fx;
  /** How far under: 0 afloat, 1 gone. */
  sink = 0;

  constructor(private readonly stage: LifeStage, p: WarshipLook) {
    const kind = p.kind, side = p.side, plan = (this.plan = WARSHIPS[kind]);
    const piece = (h: InstanceHandle): Piece => (this.all.push(new Piece(h)), this.all[this.all.length - 1]!), spawn = (m: MeshData): Piece => piece(stage.spawnMesh(m, HIDDEN));
    this.yaw = yawOf(p.heading);
    this.foam = new Fx(stage);
    this.burns = new Fx(stage);
    this.boom = new Fx(stage);
    this.guns = plan.guns.map((g) => ({ yaw: g.faces, raise: 0, kick: 0 }));
    const later = (...f: (() => void)[]): void => void this.todo.push(...f);
    const part = (name: string, foot: Vec3, mid: Vec3, size: number, falls: boolean): Part => {
      const q: Part = { pieces: [], stump: null, foot, mid, size, falls };
      this.parts.set(name, q);
      return q;
    };
    // First the coarse ship, at once; then the whole one; then what it may come to.
    this.coarse = spawn(coarseMesh(kind, side));
    this.wave = spawn(sprayMesh());
    later(...hullSteps(kind), () => void (this.hull = spawn(hullMesh(kind, side))));
    const stumps: (() => void)[] = [];
    for (const g of plan.guns) {
      if (kind === 'dart' || kind === 'firstrate') break;
      const great = g.at[0] === 0, q = part(g.part, g.at, g.at, g.tube * 0.45, false);
      if (kind === 'gunboat') later(() => q.pieces.push(spawn(gunMesh(side)), spawn(gunBarrelMesh(side))));
      else later(() => void q.pieces.push(spawn(turretMesh(kind, great)), ...(great ? [spawn(barrelsMesh(kind))] : [])));
      stumps.push(() => void (q.stump = spawn(turretStump(kind, great))));
    }
    if (kind === 'cruiser' || kind === 'battleship') {
      for (const name of ['bridge', 'funnel-1', 'funnel-2'] as const) {
        const q = part(name, footOf(kind, name), plan.hits.find((h) => h.part === name)!.at, name === 'bridge' ? 2.2 : 1.5, true);
        later(() => void q.pieces.push(spawn(name === 'bridge' ? bridgeMesh(kind) : funnelMesh(kind, name === 'funnel-1' ? 0 : 1))));
        stumps.push(() => void (q.stump = spawn(name === 'bridge' ? bridgeStump(kind) : funnelStump(kind))));
      }
      later(() => void (this.stays = spawn(staysMesh(kind))));
    }
    if (kind === 'firstrate') for (let i = 0; i < 4; i++) {
      const at = plan.hits[i]!.at, q = part(`mast-${i + 1}`, [0, 1.7, at[2]], at, 1.8, true);
      later(() => void q.pieces.push(spawn(mastMesh(i))), () => void this.rigging.push(spawn(riggingMesh(i))));
      stumps.push(() => void (q.stump = spawn(mastStump(i))));
    }
    const style = side === 'red' ? EMPIRE_STYLE.red : EMPIRE_STYLE.iron;
    for (const f of COLOURS[kind] ?? []) later(() => void this.flags.push({ p: piece(stage.spawn({ actor: 'ship-flag', variant: f.variant, params: { look: 0, length: f.long, style } }, HIDDEN)), at: f.at }));
    this.whole = this.todo.length;
    later(...stumps);
    if (kind !== 'dart') later(() => void this.wounds.push(spawn(woundsMesh(kind, 0))), () => void this.wounds.push(spawn(woundsMesh(kind, 1))));
    if (kind in BREAKS) later(() => void this.halves.push(spawn(halfMesh(kind as Breaks, side, 1))), () => void this.halves.push(spawn(halfMesh(kind as Breaks, side, -1))));
    later(() => FIRES[kind].forEach(() => this.flames.push(spawn(flameMesh()))), () => readySmall(stage), () => warmHits(this.boom));
    for (let i = 0; i < 4; i++) later(() => this.burns.warm(`coal${i}`, () => coalMesh(i)));
  }
  /** How many of `todo` make the ship as she sails; and how many have been done. */
  private readonly whole: number;
  private made = 0;

  /** A point of its own frame, in the world (once she has broken: of the half it is on). */
  at(q: Vec3): { x: number; y: number; z: number } {
    return on(this.base(q[2]), q);
  }
  /** What a point `z` along her rides on now. */
  private base(z: number): Mat4 {
    return this.broken ? this.halfAt[z > BREAKS[this.plan.kind as Breaks] ? 0 : 1] : this.m;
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
    const t = signals.time.seconds, plan = this.plan, ride = RIDE[p.kind], w = signals.wind(p.x, p.z), going = clamp(p.way / ride.way, 0, 1.4), low = HURT[p.kind];
    // One more of its meshes (all that is left of her, if she is already going down).
    const upTo = p.sunk && this.sink === 0 ? this.todo.length : Math.min(this.todo.length, this.made + 1);
    while (this.made < upTo) this.todo[this.made++]!();
    this.far = p.far > (this.far ? FAR.back : FAR.out) && !p.sunk;
    const coarse = this.made < this.whole || this.far;

    const was = this.yaw;
    this.yaw += wrap(yawOf(p.heading) - this.yaw) * Math.min(1, dt * 8);
    // It leans into its turn: hard, if it is small and fast.
    const turn = dt > 0 ? wrap(this.yaw - was) / dt : 0;
    this.lean += (clamp(turn * ride.lean * going, -0.45, 0.45) - this.lean) * Math.min(1, dt * 4);
    const before = this.sink * plan.down;
    if (p.sunk) this.sink = Math.min(1, this.sink + dt / plan.down);
    const dies = p.sunk ? this.sink * plan.down : -1, sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), hurt = clamp(p.hurt, 0, 1), side = p.i % 2 ? 1 : -1;
    swellAt(t, (p.i * 0.37) % 1, plan.long * 0.35, w.strength * (1 + Math.min(1, going)), this.swell);
    joltOf(this.stage, p.x, p.z, t, this.swell);
    const bob = p.kind === 'dart' || p.kind === 'gunboat' ? Math.sin(t * 9 + p.i) * 0.014 * going : 0;
    const end = poseOf(p.kind, dies, side), sag = hurt * hurt;
    fly(p.x, SEA_Y + this.swell.heave * 0.5 * ride.swell - low.settle * sag - end.drop, p.z, this.yaw,
      this.swell.pitch * 0.5 * ride.swell + ride.lift * going * (1 - 0.6 * hurt) + bob - low.trim * sag + end.pitch, this.swell.roll * 0.5 * ride.swell - this.lean + side * low.list * sag + end.roll, 1, this.m);
    if (end.halves) end.halves.forEach((q, i) => mulInto(this.halfAt[i]!, this.m, mulInto(this.t2, fly(0, -q.drop, q.about, 0, q.pitch, q.roll, 1, this.t1), fly(0, 0, -q.about, 0, 0, 0, 1, this.t3))));

    if (coarse) {
      this.coarse!.set(this.m);
      for (const q of this.all) if (q !== this.coarse && q !== this.wave) q.hide();
      this.guns.forEach((d, i) => void (d.yaw = p.guns[i] && p.guns[i]!.yaw !== null ? wrap(p.guns[i]!.yaw! - this.yaw) : d.yaw));
      for (const name of p.gone) this.off.add(name);
      this.water(p, dt, t, going, sin, cos, w);
      return;
    }
    this.coarse!.hide();

    // What has been shot off her since: thrown clear, or over the side. (Gone before she was first drawn: only gone.)
    for (const name of p.gone) if (!this.off.has(name)) this.goes(name, this.seen ? 'alive' : null, p);
    this.seen = true;
    if (p.sunk) this.dying(p, before, dies);

    if (this.broken) {
      this.hull!.hide();
      this.halves.forEach((h, i) => h.set(this.halfAt[i]!));
    } else this.hull!.set(this.m);
    this.wounds.forEach((q, i) => (hurt > (i ? 0.68 : 0.32) && !this.broken ? q.set(this.m) : q.hide()));
    if (this.stays) {
      if (this.off.has('bridge') || this.broken) this.stays.hide();
      else this.stays.set(this.m);
    }

    plan.guns.forEach((g, i) => {
      const d = this.guns[i]!, to = p.guns[i], q = this.parts.get(g.part);
      if (!p.sunk) d.yaw = to && to.yaw !== null ? wrap(to.yaw - this.yaw) : d.yaw + wrap(g.faces - d.yaw) * Math.min(1, dt * g.turns);
      // (A dying ship's barrels droop.)
      const up = p.sunk ? g.raise[0] : clamp(to?.raise ?? 0.06, g.raise[0], g.raise[1]);
      d.raise += clamp(up - d.raise, -ride.raise * dt, ride.raise * dt);
      d.kick = Math.max(0, d.kick - dt * (g.tube > 2 ? 0.9 : 1.8));
      if (!q?.pieces.length) return;
      const base = this.base(g.at[2]);
      if (this.off.has(g.part)) return void q.stump?.set(mulInto(this.t2, base, fly(g.at[0], g.at[1], g.at[2], g.faces, 0, 0, 1, this.t1)));
      const back = d.kick * d.kick * g.tube * 0.2;
      mulInto(this.t2, base, fly(g.at[0], g.at[1], g.at[2], d.yaw, 0, 0, 1, this.t1));
      q.pieces[0]!.set(this.t2);
      q.pieces[1]?.set(mulInto(this.t3, this.t2, fly(0, -Math.sin(d.raise) * back, g.hinge - Math.cos(d.raise) * back, 0, d.raise, 0, 1, this.t1)));
    });

    for (const [name, q] of this.parts) {
      if (!q.falls) continue;
      const mast = name.startsWith('mast'), base = this.base(q.foot[2]);
      if (this.off.has(name)) q.stump?.set(mulInto(this.t2, base, fly(0, mast ? 0 : q.foot[1], q.foot[2], 0, 0, 0, 1, this.t1)));
      else if (!mast) q.pieces[0]?.set(mulInto(this.t2, base, fly(q.foot[0], q.foot[1], q.foot[2], 0, 0, 0, 1, this.t1)));
    }

    // Its yards braced round to the wind, its sails breathing.
    if (this.rigging.length) {
      const lee = w.dirX * cos - w.dirZ * sin, along = w.dirX * sin + w.dirZ * cos, way = Math.atan2(lee, Math.max(0.25, along)) * 0.8, want = (way < 0 ? -1 : 1) * clamp(Math.abs(way), 0.35, 0.65);
      this.brace += (want - this.brace) * Math.min(1, dt * 0.5);
      for (let i = 0; i < 4; i++) {
        const name = `mast-${i + 1}`;
        if (this.off.has(name)) {
          this.rigging[i]!.hide();
          continue;
        }
        const fill = 0.92 + 0.12 * w.strength + 0.05 * Math.sin(t * 1.1 + i * 1.7);
        const m = fly(0, 0, plan.hits[i]!.at[2], this.brace * (i === 3 ? 0.5 : 1), 0, 0, 1, this.t1);
        for (const k of [8, 9, 10]) m[k]! *= fill;
        this.parts.get(name)!.pieces[0]!.set(mulInto(this.t2, this.m, m));
        this.rigging[i]!.set(this.m);
      }
    }
    const down = Math.atan2(w.dirX, w.dirZ);
    for (const f of this.flags) {
      const q = this.at(f.at);
      // (The Red Sails' pennant flies from the second mast.)
      if (q.y < SEA_Y + 0.4 || (f.at[1] > 9 && this.off.has('mast-2')) || (this.broken && f.at[1] > 3 && dies > 3)) f.p.hide();
      else f.p.set(fly(q.x, q.y, q.z, down, 0, 0, 1, this.t1));
    }
    this.drops(dt);
    this.fires(p, dt, t, hurt, w);
    this.water(p, dt, t, going, sin, cos, w);
  }

  /** A part goes: off her in a leap (a turret), or over her side (a funnel, the bridge, a mast). `how` null: it is only no longer there. */
  private goes(name: string, how: Off | 'alive' | null, p: WarshipLook): void {
    this.off.add(name);
    const q = this.parts.get(name);
    if (!q?.pieces.length) return;
    if (!how) return void q.pieces.forEach((x) => x.hide());
    const n = p.i * 7 + this.loose.length + name.length, c = this.at(q.mid), side = q.mid[0] ? Math.sign(q.mid[0]) : rand(n, 'off-side') < 0.5 ? -1 : 1;
    const cos = Math.cos(this.yaw), sin = Math.sin(this.yaw), r = (k: string): number => rand(n, 'off', k), up = (how === 'high' ? 9 : 6.2) * (0.6 + 0.2 * q.size), out = side * (2 + 1.4 * r('o')) * (0.7 + 0.3 * q.size), fore = (r('f') - 0.5) * 3;
    this.loose.push({
      t: 0, part: q, was: q.pieces.map((x) => [...(q.falls ? mulInto(mat(), invertAffine(this.base(q.foot[2])), x.w) : x.w)]), c: [c.x, c.y, c.z],
      v: [cos * out + sin * fore, up, -sin * out + cos * fore], spin: 1.5 + 2 * r('s'), turn: this.yaw + (side * Math.PI) / 2 + r('t') - 0.5, side, wet: 0,
    });
    if (how === 'high' || how === 'alive') this.bang(q.falls ? q.foot : q.mid, 0.35 + 0.2 * q.size, 0);
  }
  /** A blast on her at a point of her frame, `big` times a mortar's; `shake`: how hard the view jolts for it close by. */
  private bang(at: Vec3, big: number, shake: number, clears = 1): void {
    const q = this.at(at);
    smallBlast(this.stage, { x: q.x, y: clamp(q.y, SEA_Y + 0.3, SEA_Y + 2.9), z: q.z, big, brisk: clears });
    if (shake > 0) shakeView(this.stage, shake);
  }
  /** What is on its way off her, a step on. */
  private drops(dt: number): void {
    if (!this.loose.length) return;
    for (const o of this.loose) {
      o.t += dt;
      const { part: q, t } = o;
      if (q.falls) {
        // Over about its foot, faster as it goes; then off her and under.
        const a = Math.min(1.75, 0.12 * t + 0.62 * t * t), left = Math.max(0, t - 1.65), [x, y, z] = q.foot, base = this.base(z);
        fly(x + o.side * left * 1.6, y - 2.6 * left * left, z, 0, 0, -o.side * a, 1, this.t1);
        mulInto(this.t2, base, this.t1);
        mulInto(this.t3, this.t2, fly(-x, -y, -z, 0, 0, 0, 1, this.t1));
        q.pieces.forEach((h, i) => h.set(mulInto(this.t2, this.t3, o.was[i]!)));
        if (!o.wet && a > 1.4) {
          o.wet = t;
          for (const f of [0.6, 1, 1.35]) {
            const s = on(this.t3, [x + (q.mid[0] - x) * f, y + (q.mid[1] - y) * f, z]);
            splashAt(this.boom, this.stage, s.x, s.z, 0.6 + 0.35 * q.size * f);
          }
        }
        if (left > 2) q.pieces.forEach((h) => h.hide());
        continue;
      }
      let x = o.c[0] + o.v[0] * t, y = o.c[1] + o.v[1] * t - 5.4 * t * t, z = o.c[2] + o.v[2] * t, a = o.spin * t;
      if (!o.wet && y < SEA_Y && t > 0.2) {
        o.wet = t;
        splashAt(this.boom, this.stage, x, z, 0.7 + 0.8 * q.size);
      }
      if (o.wet) {
        const u = t - o.wet;
        [x, y, z, a] = [o.c[0] + o.v[0] * (o.wet + 0.12 * (1 - Math.exp(-u * 5))), SEA_Y - 0.3 - 1.7 * u, o.c[2] + o.v[2] * (o.wet + 0.12 * (1 - Math.exp(-u * 5))), o.spin * (o.wet + 0.3 * u)];
      }
      // (Turned about its own middle, head over heels the way it flies.)
      fly(x, y, z, o.turn, -a, 0, 1, this.t1);
      mulInto(this.t2, this.t1, fly(0, 0, 0, -o.turn, 0, 0, 1, this.t3));
      mulInto(this.t4, this.t2, fly(-o.c[0], -o.c[1], -o.c[2], 0, 0, 0, 1, this.t3));
      q.pieces.forEach((h, i) => h.set(mulInto(this.t2, this.t4, o.was[i]!)));
      if (o.wet && t - o.wet > 2) q.pieces.forEach((h) => h.hide());
    }
    this.loose = this.loose.filter((o) => (o.part.falls ? o.t < 3.7 : !o.wet || o.t - o.wet <= 2));
  }

  /** Her end, a step of it: what is due between two moments of it (seconds since she was beaten). */
  private dying(p: WarshipLook, from: number, to: number): void {
    const near = clamp(1.3 - p.far / 60, 0.15, 1), due = (at: number): boolean => at < to && (at >= from || (from === 0 && at <= 0));
    for (const e of DEATHS[p.kind]) {
      if (!due(e.at)) continue;
      if (e.breaks && this.halves.length === 2) this.broken = true;
      if (e.blast) this.bang(e.blast, e.big ?? 1, (e.shake ?? 0) * near, e.clears);
      if (e.off && !this.off.has(e.off)) this.goes(e.off, e.how ?? 'high', p);
      if (e.splash) {
        const q = this.at(e.splash);
        splashAt(this.boom, this.stage, q.x, q.z, e.big ?? 1);
      }
    }
    // The sea boils where she goes in.
    this.boil -= to - from;
    if (this.boil <= 0 && to > (this.plan.long > 8 ? 0.8 : this.plan.down * 0.6) && to < this.plan.down - 0.4) {
      const n = this.puffs++, half = this.plan.long / 2, z = (rand(n, 'bz') * 2 - 1) * half * (this.broken ? 0.55 : 0.9), s = rand(n, 'bs') < 0.5 ? 1 : -1, q = this.at([s * this.plan.beam * (0.4 + 0.25 * rand(n, 'bx')), 0, z]);
      splashAt(this.boom, this.stage, q.x, q.z, 0.35 + 0.25 * rand(n, 'bb'));
      this.boil = this.plan.long > 8 ? 0.3 : 0.45;
    }
  }

  /** Fires on her deck, more as she is worse hurt, and their black smoke. */
  private fires(p: WarshipLook, dt: number, t: number, hurt: number, wind: { dirX: number; dirZ: number; strength: number }): void {
    this.burns.step(dt);
    this.boom.step(dt);
    const spots = FIRES[p.kind], big = HURT[p.kind].flame, n = p.sunk ? spots.length : spots.filter((_, i) => hurt > 0.3 + i * 0.17).length;
    this.flames.forEach((h, i) => {
      const q = i < n ? this.at(spots[i]!) : null;
      if (!q || q.y < SEA_Y + 0.05) return h.hide();
      const k = big * (0.85 + 0.2 * Math.sin(t * 11 + i * 2) + 0.1 * Math.sin(t * 17.3 + i));
      h.set(place(q.x, q.y - 0.05, q.z, i * 1.7 + Math.floor(t * 8) * 0.9, k * 1.1, k * (1.15 + 0.2 * Math.sin(t * 9 + i * 3)), k * 1.1, this.t1));
    });
    this.fire -= dt;
    if (n && this.fire <= 0) {
      const i = this.puffs++ % n, q = this.at(spots[i]!);
      if (q.y > SEA_Y) this.coal({ x: q.x, y: q.y + big * 0.4, z: q.z }, wind, this.puffs + p.i, big * 0.17, this.burns);
      this.fire = Math.max(0.1, 0.26 / n);
    }
  }

  /** What it throws up at the bow and leaves behind it; its smoke. */
  private water(p: WarshipLook, dt: number, t: number, going: number, sin: number, cos: number, wind: { dirX: number; dirZ: number; strength: number }): void {
    const ride = RIDE[p.kind], plan = this.plan, [bw, bh, bl] = ride.wave;
    if (p.sunk || going < 0.12) this.wave!.hide();
    else {
      const beat = 0.88 + 0.12 * Math.sin(t * 13 + p.i * 2) + 0.06 * Math.sin(t * 21.7), high = bh * going ** 1.4 * beat, wide = bw * (0.55 + 0.45 * going);
      const m = fly(p.x + sin * ride.bow, SEA_Y - 0.02, p.z + cos * ride.bow, this.yaw, 0, -this.lean * 0.5, 1, this.t1);
      for (let k = 0; k < 3; k++) {
        m[k]! *= wide;
        m[4 + k]! *= high;
        m[8 + k]! *= bl * (0.7 + 0.3 * going);
      }
      this.wave!.set(m);
    }
    // Its wake: two lines of foam laid from its quarters, opening behind it, and the churn between them.
    this.foam.step(dt);
    this.wake -= dt;
    if (going > 0.1 && this.wake <= 0 && !p.sunk && p.far < 110) {
      const quick = plan.long < 6, a = plan.long * 0.44, wide = 0.26 + plan.beam * 0.13, life = 1.5 + plan.long * 0.09, n = this.dabs++;
      this.wake = clamp((quick ? 0.5 : 1) / Math.max(0.3, p.way), 0.07, 0.6);
      const long = p.way * this.wake * 1.15 + 0.12;
      for (const s of quick || n % 2 ? [1, -1, 0] : [1, -1]) {
        const side = s ? s * plan.beam * 0.4 : (((n * 7) % 5) / 5 - 0.4) * plan.beam * 0.6, x0 = p.x - sin * a + cos * side, z0 = p.z - cos * a - sin * side, yaw = this.yaw, open = s * (0.2 + 0.07 * p.way);
        this.foam.play('dab', dabMesh, s ? life : life * 0.6, (u, m) => {
          const out = open * u * life * (1 - 0.35 * u), thin = wide * (s ? 1 : 0.8) * Math.sin(Math.PI * Math.min(1, 0.25 + u * 0.75)) * (1 - 0.3 * u);
          place(x0 + cos * out, SEA_Y + 0.005 - 0.02 * u, z0 - sin * out, yaw - s * 0.12, thin, 0.022, long * (1 + 0.3 * u) * (u > 0.7 ? (1 - u) / 0.3 : 1), m);
        });
      }
    }
    this.smoke -= dt;
    if (this.smoke <= 0 && plan.smokes.length && smokeSeen(p.x, p.z)) {
      const n = this.puffs++, f = plan.smokes[n % plan.smokes.length]!, q = this.at(f.at);
      if (!this.off.has(f.part) && q.y > SEA_Y + 0.5) this.coal(q, wind, n + p.i, f.r, this.foam);
      this.smoke = f.r < 0.2 ? 0.11 : (0.16 + f.r * 0.45) / (0.6 + 0.4 * going) / plan.smokes.length + 0.05;
    }
  }

  /** A roll of coal smoke from a funnel's mouth, `r` its half width: it swells as it goes downwind, and thins away. */
  private coal(q: { x: number; y: number; z: number }, wind: { dirX: number; dirZ: number; strength: number }, n: number, r: number, fx: Fx): void {
    const look = n % 4, carry = 1.6 + 2.4 * wind.strength, slight = r < 0.2, life = slight ? 1.7 : 3 + r * 1.6;
    fx.play(`coal${look}`, () => coalMesh(look), life, (u, m) => {
      const k = r * (slight ? 2.6 + 5 * u ** 0.7 : 1.7 + 3.1 * u ** 0.7) * (u > 0.65 ? (1 - u) / 0.35 : 1);
      place(q.x + wind.dirX * carry * u * life * 0.5, q.y - r * 0.6 + (1.4 + r * 2) * (1 - (1 - u) ** 2), q.z + wind.dirZ * carry * u * life * 0.5, n * 2.3, k, k * 0.9, k, m);
    });
  }

  release(): void {
    this.foam.release();
    this.burns.release();
    this.boom.release();
    for (const q of this.all) q.h.release();
  }
}

/** A point of a frame, in the world. */
const on = (m: Mat4, [x, y, z]: Vec3): { x: number; y: number; z: number } =>
  ({ x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! });
const yawOf = (heading: number): number => {
  const [fx, fz] = directionOf(heading);
  return Math.atan2(fx, fz);
};
