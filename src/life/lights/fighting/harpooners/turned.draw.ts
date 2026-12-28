// (Sea 56) A ship of hers the Harpooners have taken, as it is seen: the same ship, its hull and what was fitted to it, with
// their black canvas dropping over hers, their horned skull hung on its stem, red lanterns lit at stem and stern, and their
// men all over its deck, howling, then fighting it. While it is still drawn as hers (../duel DUEL.taken, and for a moment
// after it is won back) only what is theirs is laid over it, at `over`. Drawn from ./harpooners.rules.ts `Turned`.
// Owner: Sea. ./harpooners.show.ts calls it.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { directionOf, drawnHullOf, hullMiddleOf } from '@/empire/voyage/sailing';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { shipWake } from '@/life/lights/sea/wake.show';
import { billowSails } from '@/life/lights/ships/billow';
import { drawingOf } from '@/life/lights/ships/director';
import { fly, mulInto, place } from '@/life/motion/pose';
import { Figure } from '@/life/raid/figure';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { redLanternMesh, skullMesh } from '@/parts/actors/ships/harpooner';
import { BARBARIANS } from '@/parts/people/barbarian';
import { joltOf } from '../blast/hit';
import { deckOfHull } from './boarders.draw';
import type { Turned } from './harpooners.rules';
import { HIDDEN, wrap } from './pirate.draw';
import type { Point } from './ropes.draw';

/** Seconds their canvas takes to come down over hers; seconds it takes to go, once it is won back. */
const DROPS = 1.5;
export const STRIKES = 1.4;
const MEN = 6;

export class TurnedDrawing {
  readonly long: number;
  private readonly hers: ShipBody;
  private readonly theirs: ShipBody;
  private readonly skull: InstanceHandle;
  private readonly lamps: InstanceHandle[];
  private readonly men: Figure[];
  private readonly m: Mat4 = new Array<number>(16).fill(0);
  private readonly black: Mat4 = new Array<number>(16).fill(0);
  private readonly t: Mat4 = new Array<number>(16).fill(0);
  private readonly swell: Swell = { heave: 0, roll: 0, pitch: 0 };
  private readonly k: number;
  private readonly mid: number;
  private yaw: number;
  private wake = 0;
  /** Seconds since it was won back (null: theirs). */
  struck: number | null = null;

  constructor(private readonly stage: LifeStage, t: Readonly<Turned>, look: number, item: number) {
    const kind = t.craft.kind as CraftKind, first = kind === 'first', d = first ? { hull: 'cog' as const, scale: drawnHullOf('first')[0] / drawnHullOf('cog')[0] } : drawingOf(kind as Parameters<typeof drawingOf>[0]);
    this.hers = new ShipBody(stage, d.hull, look, HIDDEN, 0, { style: EMPIRE_STYLE.hers, ...(item ? { item } : {}) });
    this.theirs = new ShipBody(stage, d.hull, look, HIDDEN, 0, { style: EMPIRE_STYLE.harpooner, ...(item ? { item } : {}) });
    this.k = d.scale;
    this.mid = hullMiddleOf((first ? 'cog' : kind) as Parameters<typeof hullMiddleOf>[0]) * (first ? d.scale : 1);
    this.long = drawnHullOf(kind)[0];
    this.skull = stage.spawnMesh(skullMesh(), HIDDEN);
    this.lamps = [0, 1, 2].map(() => stage.spawnMesh(redLanternMesh(), HIDDEN));
    this.men = Array.from({ length: MEN }, (_, i) => new Figure(stage, 610 + t.ship * 7 + i, i === 0 ? 'chief' : BARBARIANS[(t.ship + i * 3) % 8]!, `taken-${t.ship}-${i}`));
    const [fx, fz] = directionOf(t.heading);
    this.yaw = Math.atan2(fx, fz);
  }

  private at(x: number, y: number, z: number): Point {
    const m = this.m;
    return { x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! };
  }
  /** Where its red lights burn: at the skull on its stem, at its stern. */
  reds(): Point[] {
    const h = this.hers.rig.hull;
    return [this.at(0, h.rail(1) * 0.8, h.z(1, h.rail(1)) + 0.3), this.at(0, h.rail(0) + 0.9, h.z(0, h.rail(0)))];
  }

  /** `over`: her own drawing of it still stands there, in this frame. */
  draw(t: Readonly<Turned>, over: readonly number[] | null, dt: number, signals: Signals): void {
    const now = signals.time.seconds, w = signals.wind(t.x, t.z), struck = this.struck;
    const [fx, fz] = directionOf(t.heading);
    this.yaw += wrap(Math.atan2(fx, fz) - this.yaw) * Math.min(1, dt * 6);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), along = w.dirX * sin + w.dirZ * cos, way = Math.min(1, t.way / 2.6), k = this.k;
    if (over) for (let i = 0; i < 16; i++) this.m[i] = over[i]!;
    else {
      swellAt(now, (t.ship * 0.137) % 1, this.long * 0.35, w.strength * (1 + way), this.swell);
      joltOf(this.stage, t.x, t.z, now, this.swell);
      fly(t.x - sin * this.mid, SEA_Y + this.swell.heave * 0.5, t.z - cos * this.mid, this.yaw, this.swell.pitch * 0.5, this.swell.roll * 0.5 + way * 0.05, k, this.m);
      this.wake -= dt;
      if (t.way > 0.25 && this.wake <= 0) {
        shipWake(this.stage, t.x, t.z, this.yaw, this.long, way);
        this.wake = 0.42;
      }
    }
    if (struck !== null) this.struck = struck + dt;
    const wind = { lee: w.dirX * cos - w.dirZ * sin, along, strength: w.strength }, downwind = Math.atan2(w.dirX, w.dirZ);
    this.hers.pose(over ? HIDDEN : this.m, downwind, k);
    // Their canvas comes down from her yards, a hair outside hers.
    this.theirs.setAll(struck === null ? 1 : 0);
    this.theirs.trim(dt, wind, struck === null ? DROPS : STRIKES);
    mulInto(this.black, this.m, place(0, 0, 0, 0, 1.015, 1.015, 1.015, this.t));
    this.theirs.pose(this.black, downwind, k);
    this.theirs.hull.setMatrix(HIDDEN);
    billowSails(this.theirs, this.black, 1, along, w.strength, way, dt, now, 40 + t.ship);

    const hull = this.hers.rig.hull, gone = struck === null ? 0 : Math.min(1, struck / (STRIKES * 0.5)), lit = Math.min(1, t.pt / 0.6) * (1 - gone);
    const rail = hull.rail(1), size = Math.max(0.001, 0.62 * (0.4 + 0.6 * lit) * (1 - gone)) * Math.min(1.6, Math.max(1, hull.rail(0.5) * 1.1));
    this.skull.setMatrix(mulInto(this.black, this.m, place(0, rail * 0.78 - gone * 1.2, hull.z(1, rail * 0.78) + 0.16, 0, size, size, size, this.t)));
    const spots: [number, number, number][] = [[0, hull.rail(0), hull.z(0, hull.rail(0))], [hull.outer(0.3, hull.rail(0.3)), hull.rail(0.3), hull.z(0.3, hull.rail(0.3))], [-hull.outer(0.3, hull.rail(0.3)), hull.rail(0.3), hull.z(0.3, hull.rail(0.3))]];
    this.lamps.forEach((h, i) => {
      const [x, y, z] = spots[i]!, s = Math.max(0.001, lit * (i ? 0.75 : 1.1));
      h.setMatrix(mulInto(this.black, this.m, place(x, y, z, 0, s, s, s, this.t)));
    });
    // Their men: up over the rail one after another, howling; then at her guns. Struck, over the side.
    const deck = deckOfHull(hull, this.m, this.yaw);
    this.men.forEach((f, i) => {
      if (struck !== null && struck > 0.25 + i * 0.12) return f.setVisible(false);
      f.setVisible(true);
      const p = deck.at(-0.95 + (i * 1.9) / (MEN - 1), (i % 2 ? 0.45 : -0.45) * (i % 3 ? 1 : 0.4), 0), hop = struck !== null ? 0 : Math.abs(Math.sin(now * 3.1 + i * 1.7)) * (t.pt < 4 ? 0.16 : 0.03);
      f.pose(p.x, p.y + hop, p.z, this.yaw + (i % 2 ? 1.4 : -1.4) + Math.sin(now * 0.8 + i) * 0.3, t.pt < 4 || i === 0 ? 'cheer' : 'swing', now * 1.2 + i * 0.37, { rigid: true, grow: false, size: 1.5, gear: true });
    });
  }

  release(): void {
    this.hers.release();
    this.theirs.release();
    this.skull.release();
    for (const h of this.lamps) h.release();
    for (const f of this.men) f.release();
  }
}
