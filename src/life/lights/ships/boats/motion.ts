// How each of the Boatyard's boats moves on the water, and the wake she leaves (Sea 43): what a player tells her by from the
// helm's high view, besides her hull. Owner: Sea. Called by ../fleet.system.ts for a boat, in place of a ship's own small heel and
// ring wake; the numbers a boat are MOVES below, a line each.
//
//   sloop      over on her side the moment she has way, and further as she runs: her lee rail in white water, one long thin
//              line astern as straight as a rule; into a turn she swings upright and falls over on the other side
//   catamaran  flat; lifted out of the water on her two hulls, two white lines astern; hard over she picks one hull up. In
//              the shallows, where she is quickest, water flies off both her bows
//   explorer   steady: she takes half the swell others do, and pushes a broad slow bow wave out either side
//   smack      bobs like a cork, her nets' two short lines astern
//   whaler     flat and light, a hair of a wake
//   steamer    level whatever the sea does, a broad churned road astern of each wheel, smoke over it
//   towboat    bow up, a fat boil of white under her stern
//   salvager   hardly stirs: a slow wave pushed ahead of a flat bow
//   fireship   like any old hull
//   submersible low, her bow down

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import type { BoatKind } from '@/empire/lights/sea/boats';
import { CRAFT } from '@/empire/lights/sea/tuning';
import { drawnHullOf } from '@/empire/voyage/sailing';
import type { LifeStage } from '@/life/api';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { crownMesh } from '@/life/lights/sea/life/splash';
import { strokeMesh } from '@/life/lights/sea/meshes';
import { capFor, rough } from '@/life/lights/view';
import { place } from '@/life/motion/pose';

interface Move {
  /** Radians she lies over at her full way, to leeward; and out of a turn (by degrees a second, at full way). */
  heel: number;
  lean: number;
  /** Lifted by her way (columns), and her bow (radians). */
  rise: number;
  bow: number;
  /** The share of the swell she takes. */
  swell: number;
  /** Her wake: lines astern this far off her middle line (a share of her half beam), how wide, how long they lie (seconds). */
  lines: { off: number; wide: number; life: number };
  /** White water off her bow: crowns of foam a column run, thrown this far; from both bows, or the lee one. */
  spray: { per: number; far: number; both: boolean };
  /** Her bow wave: strokes this long pushed out either side, or none. */
  push: number;
}

export const MOVES: Readonly<Record<BoatKind, Move>> = {
  sloop: { heel: 0.4, lean: 0.0035, rise: 0, bow: 0.03, swell: 0.7, lines: { off: 0, wide: 0.13, life: 3.4 }, spray: { per: 1.5, far: 0.8, both: false }, push: 0.5 },
  catamaran: { heel: 0.03, lean: 0.0028, rise: 0.09, bow: 0.05, swell: 0.5, lines: { off: 0.86, wide: 0.12, life: 2.4 }, spray: { per: 0.5, far: 0.6, both: true }, push: 0 },
  explorer: { heel: 0.05, lean: 0.0008, rise: 0, bow: 0.015, swell: 0.5, lines: { off: 0, wide: 0.2, life: 2 }, spray: { per: 0, far: 0, both: true }, push: 1.1 },
  smack: { heel: 0.1, lean: 0.002, rise: 0, bow: 0.02, swell: 1.25, lines: { off: 0.9, wide: 0.09, life: 1.4 }, spray: { per: 0, far: 0, both: true }, push: 0.6 },
  whaler: { heel: 0.04, lean: 0.0025, rise: 0.02, bow: 0.06, swell: 1.1, lines: { off: 0, wide: 0.07, life: 1.8 }, spray: { per: 0.4, far: 0.4, both: true }, push: 0 },
  steamer: { heel: 0, lean: 0.0012, rise: 0, bow: 0.01, swell: 0.4, lines: { off: 0.8, wide: 0.42, life: 3.2 }, spray: { per: 0, far: 0, both: true }, push: 0.7 },
  towboat: { heel: 0, lean: 0.0025, rise: 0, bow: 0.05, swell: 0.8, lines: { off: 0, wide: 0.5, life: 1.8 }, spray: { per: 0.6, far: 0.4, both: true }, push: 0.9 },
  salvager: { heel: 0, lean: 0.0005, rise: 0, bow: 0, swell: 0.45, lines: { off: 0.85, wide: 0.12, life: 1.2 }, spray: { per: 0, far: 0, both: true }, push: 1.3 },
  fireship: { heel: 0.12, lean: 0.002, rise: 0, bow: 0.02, swell: 1, lines: { off: 0, wide: 0.16, life: 1.8 }, spray: { per: 0, far: 0, both: true }, push: 0.5 },
  submersible: { heel: 0, lean: 0.004, rise: -0.05, bow: -0.03, swell: 0.6, lines: { off: 0, wide: 0.28, life: 1.6 }, spray: { per: 0, far: 0, both: true }, push: 0.4 },
  firecracker: { heel: 0.03, lean: 0.0012, rise: 0, bow: 0.02, swell: 0.6, lines: { off: 0.85, wide: 0.16, life: 2 }, spray: { per: 0.3, far: 0.4, both: true }, push: 1 },
  freighter: { heel: 0, lean: 0.0004, rise: 0, bow: 0, swell: 0.22, lines: { off: 0.85, wide: 0.3, life: 4 }, spray: { per: 0, far: 0, both: true }, push: 1.3 },
  carrier: { heel: 0, lean: 0.0004, rise: 0, bow: 0, swell: 0.18, lines: { off: 0.85, wide: 0.4, life: 4.5 }, spray: { per: 0, far: 0, both: true }, push: 1.6 },
};

/** Columns run between one stretch of a wake's line and the next. */
const EVERY = 0.7;
const BOTH = [1, -1] as const, MIDDLE = [0] as const;

const shoals = new WeakMap<LifeStage, (x: number, z: number) => boolean>();
/** The shell tells where the water is shallow (../../sea/start.ts), so a catamaran there throws it up. */
export const setShoals = (stage: LifeStage, at: ((x: number, z: number) => boolean) | null): void => void (at ? shoals.set(stage, at) : shoals.delete(stage));

const dives = new WeakMap<LifeStage, { id: number; k: number }>();
/** How far under water this submersible of hers is now, 0 (afloat) to 1 (../../sea/boatyard/submersible/dive.show.ts tells; one at a time). */
export const setDive = (stage: LifeStage, id: number, k: number): void => void dives.set(stage, { id, k });
export function diveOf(stage: LifeStage, id: number): number {
  const d = dives.get(stage);
  return d && d.id === id ? d.k : 0;
}
/** Columns she goes down: her periscope stays out. */
export const DIVE_DEPTH = 1.25;

export interface Under {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  /** How much of her canvas is set, 0–1. */
  canvas: number;
  /** Under water, 0–1: only her periscope cuts the surface. */
  dive?: number;
}

const angle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** One boat's motion, kept with her drawing. Read `heel`, `bow`, `rise` and `swell` after `step`. */
export class BoatMotion {
  heel = 0;
  bow = 0;
  rise = 0;
  readonly swell: number;
  private readonly move: Move;
  private readonly top: number;
  private readonly fx: Fx;
  private readonly half: readonly [number, number];
  /** Which way the wind lays her (+1: over to her +X side), eased as she comes about; her turn (radians a second), eased. */
  private side = 0;
  private want = 1;
  private turn = 0;
  private yaw: number | null = null;
  private x = 0;
  private z = 0;
  private run = 0;
  private flung = 0;
  private n = 1;
  /** Where each line of her wake ends now. */
  private readonly ends: { x: number; z: number }[] = [];

  constructor(private readonly stage: LifeStage, readonly kind: BoatKind) {
    this.move = MOVES[kind];
    this.top = CRAFT[kind].top;
    this.swell = this.move.swell;
    this.fx = new Fx(stage);
    const [long, beam] = drawnHullOf(kind);
    this.half = [long / 2, beam / 2];
  }

  step(d: Under, wind: { dirX: number; dirZ: number; strength: number }, dt: number): void {
    const m = this.move, sin = Math.sin(d.yaw), cos = Math.cos(d.yaw), way = Math.min(1.3, Math.abs(d.speed) / this.top);
    const lee = wind.dirX * cos - wind.dirZ * sin;
    if (Math.abs(lee) > 0.12) this.want = Math.sign(lee);
    this.side += (this.want - this.side) * Math.min(1, dt * 2.2);
    if (this.yaw !== null && dt > 0) this.turn += ((angle(d.yaw - this.yaw) / dt) - this.turn) * Math.min(1, dt * 5);
    this.yaw = d.yaw;
    const over = m.heel * d.canvas * Math.min(1.1, 0.06 + way) * (0.75 + 0.25 * Math.min(1.3, wind.strength));
    // (Turning to port, her yaw grows and she is thrown over to starboard, −X.)
    const out = Math.max(-0.3, Math.min(0.3, ((this.turn * 180) / Math.PI) * m.lean * way));
    const ease = Math.min(1, dt * 4);
    this.heel += (-over * this.side + out - this.heel) * ease;
    this.rise += (m.rise * way - this.rise) * ease;
    this.bow += (m.bow * way - this.bow) * ease;
    this.fx.step(dt);
    const moved = Math.hypot(d.x - this.x, d.z - this.z);
    [this.x, this.z] = [d.x, d.z];
    if (moved > 3 || Math.abs(d.speed) < 0.3 || rough() || capFor(2, 1, 0) === 0) return;
    const deep = (d.dive ?? 0) > 0.5;
    this.run += moved;
    if (deep) {
      // (Under water she leaves no white line: her bubbles are her wake, ../../sea/boatyard/submersible/dive.show.ts.)
      this.run = this.ends.length = 0;
      return;
    }
    if (this.run >= EVERY) {
      this.wake(d, sin, cos, way);
      this.run = 0;
    }
    const shoal = m.spray.both && (shoals.get(this.stage)?.(d.x, d.z) ?? false);
    this.flung += moved * m.spray.per * (shoal ? 5 : 1) * way * way * capFor(1, 0.5, 0);
    while (this.flung >= 1) {
      this.flung--;
      this.drop(d, sin, cos, way, shoal);
    }
  }

  private wake(d: Under, sin: number, cos: number, way: number): void {
    const m = this.move, [long, half] = this.half;
    // (Each stretch lies from where the last one ended to her stern now, so a turn's line is one curve, never a frayed one.)
    (m.lines.off ? BOTH : MIDDLE).forEach((side, i) => {
      const off = side * m.lines.off * half, x = d.x - sin * long * 0.8 + cos * off, z = d.z - cos * long * 0.8 - sin * off;
      const was = this.ends[i], len = was ? Math.hypot(was.x - x, was.z - z) : 0;
      this.ends[i] = { x, z };
      if (!was || len < 0.05 || len > 3) return;
      const yaw = Math.atan2(was.x - x, was.z - z), wide = m.lines.wide * (0.6 + 0.5 * way), sx = Math.sin(yaw), sz = Math.cos(yaw), over = len * (m.lines.wide > 0.24 ? 1.5 : 0.45);
      this.fx.play('boat-wake', strokeMesh, m.lines.life, (t, o) => {
        place(x - sx * over, SEA_Y + 0.014 - (1 - Math.min(1, t * 30)) * 0.03 - t * t * 0.045, z - sz * over, yaw, wide * (1 + 0.8 * t), 1, len + 2 * over, o);
      });
    });
    if (m.push === 0) return;
    for (const side of [1, -1]) {
      const x0 = d.x + sin * long * 0.7 + cos * side * half * 0.35, z0 = d.z + cos * long * 0.7 - sin * side * half * 0.35;
      const yaw = d.yaw + Math.PI - side * 0.45, out = 0.35 + 0.35 * way, len = m.push * (0.5 + 0.6 * way), wide = 0.09 + 0.05 * m.push;
      this.fx.play('boat-wake', strokeMesh, 2.1, (t, o) => {
        place(x0 + cos * side * out * t * 2.1, SEA_Y + 0.013 - (1 - Math.min(1, t * 6)) * 0.03 - t * t * 0.045, z0 - sin * side * out * t * 2.1, yaw, wide, 1, len * (0.7 + 0.8 * t), o);
      });
    }
  }

  /** White water thrown up at her bows, or along her lee rail: a crown of foam (the sea life's own), out and falling back as she runs on. */
  private drop(d: Under, sin: number, cos: number, way: number, shoal: boolean): void {
    const m = this.move, [long, half] = this.half, n = this.n++;
    const r = (what: string): number => rand(n, 'boat-spray', what);
    const side = m.spray.both ? (n % 2 ? 1 : -1) : this.want;
    const at = m.spray.both ? 0.7 + 0.15 * r('at') : 0.05 + 0.65 * r('at'), edge = half * 1.05;
    const x0 = d.x + sin * long * at + cos * side * edge, z0 = d.z + cos * long * at - sin * side * edge;
    const out = side * m.spray.far * (0.6 + 0.8 * r('out')) * (shoal ? 1.5 : 1), on = d.speed * 0.45, size = (0.3 + 0.25 * r('big')) * Math.min(1.1, way) * (shoal ? 1.5 : 1), life = 0.55 + 0.15 * r('life'), turn = n * 1.9;
    this.fx.play('life-crown', () => crownMesh(6), life, (t, o) => {
      const up = Math.sin(Math.PI * Math.min(1, t * 1.02) ** 0.7), wide = size * (0.5 + 0.8 * t) * Math.min(1, (1 - t) * 4);
      place(x0 + (cos * out + sin * on) * t * life, SEA_Y - 0.03, z0 + (-sin * out + cos * on) * t * life, turn, wide, Math.max(0.01, size * 1.2 * up), wide, o);
    });
  }

  release(): void {
    this.fx.release();
  }
}
