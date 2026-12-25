// Her ship as a film sees her (Slice 06): her hull as it is drawn now, whatever she sails, and her crew on its deck.
// Owner: Slice.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { ShipKind } from '@/empire/lights-api';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { directionOf, drawingOf } from '@/empire/voyage/sailing';
import type { Voyage } from '@/empire/voyage/voyage';
import type { LifeStage, Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { fly, place } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import type { PoseName } from '@/parts/people/pose';
import { WRECK_SCALE } from '@/parts/lights/landfall';
import { hopeSpec } from '@/parts/lights/hope';
import { hullShape } from '@/parts/actors/boats/hull';
import { GUNNERS, gunnersAt } from '../sea/acts/gun.show';
import { hullOf } from '../sea/boat.system';
import { RIG } from '../sea/meshes';
import { lookOf } from '../ships/director';
import { drawnHull } from '../ships/fleet.system';
import { waveSwellOf } from '../fighting/wonder-fights/swell';
import { Walker } from '../walker';
import type { Place } from './film';
import { setCrewActs } from './hold';

type V3 = readonly [number, number, number];

export interface HerShape {
  /** Her length and, at `z` along her (her own frame, + to her bow), her half beam and her rail over the water (columns). */
  long: number;
  half(z: number): number;
  rail(z: number): number;
  /** Where an arm would lie across her deck: clear of her masts, before the mainmast. */
  clear: number;
  /** Where three of her crew stand, in her own frame. */
  crew: readonly V3[];
}

/** The ship she had when a film was first seen: its kind, and the seed of its paint. */
export interface HerCraft {
  kind: CraftKind;
  look: number;
}
/** The ship she steers now, as a film remembers it. */
export const craftNow = (v: Voyage): HerCraft => ({ kind: v.craft.kind, look: v.craft.ship === null ? 0 : lookOf(v.craft.ship) });

/**
 * A film seen again from the Almanac has no ship of hers where it happened: the one she had then is drawn there for it,
 * hove to, and everything here reads that one. Her own lies where she left it (moving it would be saved).
 */
export class StandIn {
  readonly kind: ShipKind;
  readonly rig: ShipBody['rig'];
  readonly m: Mat4 = new Array<number>(16).fill(0);
  private readonly body: ShipBody;
  private readonly scale: number;
  private readonly yaw: number;
  private readonly swell: Swell = { heave: 0, roll: 0, pitch: 0 };
  constructor(private readonly stage: LifeStage, craft: HerCraft, readonly at: Place) {
    // (The first boat and the dinghy have no drawing but hers: a skiff, the next thing to them.)
    this.kind = craft.kind === 'first' || craft.kind === 'dinghy' ? 'skiff' : craft.kind;
    const d = drawingOf(this.kind), [fx, fz] = directionOf(at.heading);
    this.scale = d.scale;
    this.yaw = Math.atan2(fx, fz);
    this.body = new ShipBody(stage, d.hull, craft.look, HIDDEN, 0, { style: EMPIRE_STYLE.hers });
    this.rig = this.body.rig;
    this.lay(0, 0);
    standIns.set(stage, this);
  }
  private lay(downwind: number, up: number): void {
    const s = this.swell, w = waveSwellOf(this.stage, this.at.x, this.at.z, this.yaw);
    this.body.pose(fly(this.at.x, SEA_Y + (s.heave + w.heave) * up, this.at.z, this.yaw, (s.pitch + w.pitch) * up, (s.roll + w.roll) * up, this.scale, this.m), downwind, this.scale);
  }
  step(signals: Signals): void {
    const w = signals.wind(this.at.x, this.at.z);
    swellAt(signals.time.seconds, 0.3, (this.rig.bow - this.rig.stern) * 0.35 * this.scale, w.strength, this.swell);
    this.lay(Math.atan2(w.dirX, w.dirZ), 1);
  }
  release(): void {
    standIns.delete(this.stage);
    this.body.release();
  }
}
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const standIns = new WeakMap<LifeStage, StandIn>();

/** Where she lies, as the film has it. */
export const herPlace = (stage: LifeStage, v: Voyage): { readonly x: number; readonly z: number } => standIns.get(stage)?.at ?? v.boat;

const frame = new Array<number>(16).fill(0);
/** Her hull's frame as drawn (its scale in it), or null: not drawn yet. */
export function herFrame(stage: LifeStage, v: Voyage): readonly number[] | null {
  const other = standIns.get(stage);
  if (other) return other.m as readonly number[];
  if (v.craft.ship !== null) return (drawnHull(stage, v.craft.ship)?.m as readonly number[] | undefined) ?? null;
  // (Its matrix is its drawing's own scratch: her frame is made from where she lies.)
  const h = hullOf(stage);
  return h ? place(h.x, h.y, h.z, h.yaw, 1, 1, 1, frame) : null;
}

/** Her shape, in columns. */
export function herShape(stage: LifeStage, v: Voyage): HerShape {
  const d = standIns.get(stage) ?? (v.craft.ship !== null ? drawnHull(stage, v.craft.ship) : null);
  if (d) {
    const { rig } = d, h = rig.hull, k = Math.hypot(d.m[0]!, d.m[1]!, d.m[2]!) || 1, t = (z: number): number => Math.max(0.02, Math.min(0.98, h.t(z / k)));
    // (The widest gap between what stands on her deck, from her mainmast forward.)
    const at = [...rig.masts.map((m) => m.z), rig.bow * 0.8].sort((a, b) => a - b);
    let clear = 0, wide = 0;
    for (let i = 1; i < at.length; i++) if (at[i]! - at[i - 1]! > wide) [clear, wide] = [(at[i]! + at[i - 1]!) / 2, at[i]! - at[i - 1]!];
    return {
      long: (rig.bow - rig.stern) * k,
      half: (z) => h.outer(t(z), h.rail(t(z))) * k,
      rail: (z) => h.rail(t(z)) * k,
      clear: clear * k,
      crew: rig.crew.slice(0, 3).map((p) => [p[0], p[1], p[2]] as const),
    };
  }
  const h = hullShape(hopeSpec()), S = WRECK_SCALE, t = (z: number): number => Math.max(0.02, Math.min(0.98, h.t(z / S)));
  return {
    long: RIG.bow - RIG.stern,
    half: (z) => h.outer(t(z), h.sheer(t(z))) * S,
    rail: (z) => h.sheer(t(z)) * S,
    clear: RIG.mastZ + (RIG.bow - RIG.mastZ) * 0.42,
    crew: [[0.2, RIG.seat.y - 0.04, RIG.mastZ - 0.74], [-0.06, RIG.seat.y - 0.04, RIG.mastZ - 1.02]],
  };
}

/** Seconds they take to their places as a film begins, and back as it is left. */
const TO_PLACE = 0.8, BACK = 0.5;
/** Below her deck, where those who were not up yet come from (columns). */
const BELOW = 0.6;

/**
 * Some of her crew, on her deck for as long as a film shows them (in place of her gunners: ./hold.ts). The two at her gun
 * are the same two, and go from it to their places and back; the rest come up from below, and go down again.
 */
export class Crew {
  private t = 0;
  private k = 0;
  private away = false;
  private readonly who: { w: Walker; at: V3; from: { x: number; y: number; z: number } | null; off: [number, number, number] | null }[];
  constructor(stage: LifeStage, spots: readonly V3[]) {
    const guns = gunnersAt(stage).map((g) => ({ x: g.x, y: g.y, z: g.z }));
    setCrewActs(true);
    this.who = spots.map((at, i) => {
      const g = GUNNERS[i];
      return { w: g ? new Walker(stage, g[0], g[1]) : new Walker(stage, 0xf11a + i * 53, i + 31), at, from: guns[i] ?? null, off: null };
    });
  }
  /** They go back to what they were at. */
  leave(): void {
    this.away = true;
  }
  /** They are back. */
  get gone(): boolean {
    return this.away && this.k <= 0;
  }
  /** Each in its pose, turned to (x, z); cheering, they jump, and every other one turns round to the rest. */
  step(m: readonly number[] | null, poses: readonly PoseName[], x: number, z: number, dt: number): void {
    this.t += dt;
    this.k = Math.max(0, Math.min(1, this.k + (this.away ? -dt / BACK : dt / TO_PLACE)));
    if (!m) return;
    const off = 1 - this.k * this.k * (3 - 2 * this.k);
    this.who.forEach((one, i) => {
      const { w, at: p } = one;
      const at = { x: m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, y: m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, z: m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]! };
      const o = (one.off ??= one.from ? [one.from.x - at.x, one.from.y - at.y, one.from.z - at.z] : [0, -BELOW, 0]);
      const there = off < 0.02, pose = there ? poses[i % poses.length]! : 'stand', cheers = pose === 'cheer', u = (this.t * 1.55 + i * 0.41) % 1, up = cheers && u < 0.55;
      at.x += o[0] * off;
      at.y += o[1] * off;
      at.z += o[2] * off;
      w.still = up ? 'hop' : pose;
      w.lift = up ? 0.17 * Math.sin((u / 0.55) * Math.PI) : 0;
      w.at(at, Math.atan2(x - at.x, z - at.z) + (cheers && i % 2 === 0 ? 2.2 : 0));
      w.update(dt);
    });
  }
  release(): void {
    setCrewActs(false);
    for (const { w } of this.who) w.release();
  }
}
