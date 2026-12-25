// The mate: who sails the ship that leads her fleet while nobody is at a helm and a fight is on (Fighting 32). Pure.
// Owner: Fighting. Which ship leads, and when, is the fleet's (../fleet/fleet.rules.ts); here is only how she is sailed.
//
// He sails her as a middling player does: under sail, her side to the foe a gun's length off, never lying still; a sign
// drawn on the water (./danger.ts) is seen MATE.late seconds after it stands, and then, every MATE.think seconds, of the
// plain orders a helm has (over either way or not, under sail or held back) the one that keeps her out of it is held.

import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { headingOf, turnFrom } from '@/empire/voyage/sailing';
import { sailOn, type Order, type Sailing } from '../serpent/dodge';
import type { Danger } from './danger';

export const MATE = {
  /** Seconds a sign stands before he answers it, and between his orders. */
  late: 1.1,
  think: 0.3,
  /** Seconds he looks ahead with nothing falling, at most with something, and the step he looks by. */
  ahead: 2.4,
  most: 7,
  step: 0.2,
  /** He keeps her no nearer a foe than this (columns). */
  near: 7.5,
  /** This share of the way out to the edge of a fight's own water he turns back. */
  inside: 0.7,
  /** The leading ship's guns take this much longer to load without her there to call the shots (times). */
  reload: 1.15,
} as const;

const ORDERS: readonly Order[] = [
  { steer: 0, sail: 1 },
  { steer: 0.4, sail: 1 },
  { steer: -0.4, sail: 1 },
  { steer: 1, sail: 1 },
  { steer: -1, sail: 1 },
  { steer: 0, sail: -1 },
  { steer: 1, sail: -1 },
  { steer: -1, sail: -1 },
];

/** What he is told of the sea about her. */
export interface Waters {
  kind: CraftKind;
  /** Her pace's share of her kind's (torn, fitted), and what the water does to her now. */
  pace: number;
  carry: Readonly<{ x: number; z: number; turn: number }>;
  /** Her hull may be taken from where she lies to there (land, hulls). */
  fits(s: Readonly<Sailing>): boolean;
  /** The foe she is fought against, and how far off he would keep it. */
  foe: Readonly<{ x: number; z: number }> | null;
  stand: number;
  /** The fight's own water: past its edge the foe is gone. */
  water?: Readonly<{ x: number; z: number; r: number }>;
  /** Water there it does not come into. */
  shuns?(x: number, z: number): boolean;
  dangers: readonly Danger[];
}

export class Mate {
  v = 0;
  private order: Order = ORDERS[0]!;
  private due = 0;
  private round: 1 | -1 = 1;
  private seen = new Map<string, number>();

  /** He takes her as she goes; `late`: seconds a sign stands before he answers it. */
  constructor(v = 0, private late: number = MATE.late) {
    this.v = v;
  }

  /** The signs he has seen long enough to answer. */
  known(dangers: readonly Danger[], now: number): Danger[] {
    for (const id of [...this.seen.keys()]) if (!dangers.some((d) => d.id === id)) this.seen.delete(id);
    return dangers.filter((d) => {
      const at = this.seen.get(d.id) ?? now;
      this.seen.set(d.id, at);
      return now - at >= this.late;
    });
  }

  /** One step of her, in place. */
  step(o: { x: number; z: number; heading: number }, w: Waters, now: number, dt: number): void {
    const signs = this.known(w.dangers, now);
    if (now >= this.due || now < this.due - 1) {
      this.due = now + MATE.think;
      this.order = this.choose(o, w, signs);
    }
    const s: Sailing = { x: o.x, z: o.z, heading: o.heading, v: this.v };
    // (A long tick in short steps, as the helm's own.)
    const n = Math.max(1, Math.ceil(dt / 0.1 - 1e-9)), q = dt / n;
    for (let i = 0; i < n; i++) {
      const was = { ...s };
      this.on(s, w, this.order, q);
      s.x += w.carry.x * q;
      s.z += w.carry.z * q;
      s.heading += w.carry.turn * q;
      if (w.fits(s)) continue;
      // Held: she turns where she lies, or backs off a little.
      const turned = { ...was, heading: s.heading, v: 0 };
      const [bx, bz] = [was.x - (s.x - was.x) * 0.4, was.z - (s.z - was.z) * 0.4];
      if (w.fits(turned)) Object.assign(s, turned);
      else if (w.fits({ ...was, x: bx, z: bz })) Object.assign(s, was, { x: bx, z: bz, v: 0 });
      else Object.assign(s, was, { v: 0 });
      this.due = Math.min(this.due, now + 0.1);
    }
    this.v = s.v;
    o.x = s.x;
    o.z = s.z;
    o.heading = ((s.heading % 360) + 360) % 360;
  }

  private on(s: Sailing, w: Waters, o: Readonly<Order>, dt: number): void {
    const { x, z } = s;
    sailOn(s, w.kind, o, dt);
    s.x = x + (s.x - x) * w.pace;
    s.z = z + (s.z - z) * w.pace;
  }

  private choose(from: { x: number; z: number; heading: number }, w: Waters, signs: readonly Danger[]): Order {
    const start: Sailing = { ...from, v: this.v };
    const orders: Order[] = [...ORDERS];
    for (const d of signs) if (d.to) {
      const off = turnFrom(from.heading, headingOf(d.to.x - from.x, d.to.z - from.z));
      orders.push({ steer: Math.max(-1, Math.min(1, -off / 12)), sail: 1 });
    }
    const until = Math.min(MATE.most, Math.max(MATE.ahead, ...signs.map((d) => d.ends + MATE.step)));
    if (w.foe) this.turnRound(start, w);
    let best = orders[0]!, least = Infinity;
    for (const o of orders) {
      const s = { ...start };
      let bad = o === this.order ? -0.05 : 0;
      const struck = new Set<string>();
      let good: Sailing | null = null;
      for (let t = MATE.step; t <= until + 1e-9; t += MATE.step) {
        this.on(s, w, o, MATE.step);
        if (!w.fits(s)) {
          // (The sooner she is held, the worse: she cannot sail on from there.)
          bad += 6 * (1 - t / (until + 1));
          break;
        }
        for (const d of signs) if (!struck.has(d.id) && t <= d.ends && d.hits(t, s, w.kind)) {
          struck.add(d.id);
          bad += 10 + (d.ends - t) * 0.2;
        }
        if (!good && t >= MATE.ahead - 1e-9) good = { ...s };
      }
      for (const d of signs) if (d.to && struck.has(d.id)) bad += Math.hypot(d.to.x - s.x, d.to.z - s.z) * 0.3;
      if (w.foe) bad += this.place(good ?? s, w);
      if (w.shuns) for (const q of [good ?? s, s]) if (w.shuns(q.x, q.z)) bad += 3;
      if (w.water) bad += Math.max(0, Math.hypot(s.x - w.water.x, s.z - w.water.z) - w.water.r * MATE.inside) * 0.8;
      // (Never lying still: a ship that lies still is found.)
      bad += 1.2 * (1 - Math.min(1, Math.abs(s.v) / CRAFT[w.kind].top));
      if (bad < least - 1e-9) [best, least] = [o, bad];
    }
    return best;
  }

  /** Which way round the foe she goes: as she lies already. */
  private turnRound(s: Readonly<Sailing>, w: Waters): void {
    const off = turnFrom(s.heading, headingOf(w.foe!.x - s.x, w.foe!.z - s.z));
    if (Math.abs(off) > 25 && Math.abs(off) < 155) this.round = off > 0 ? -1 : 1;
  }

  /** How ill she lies there for the fight: too far or too near, her side not to it. */
  private place(s: Readonly<Sailing>, w: Waters): number {
    const f = w.foe!, d = Math.hypot(f.x - s.x, f.z - s.z);
    const far = Math.max(0, d - w.stand) * 0.35 + Math.max(0, Math.min(MATE.near, w.stand) - d) * 0.5;
    const bend = Math.max(-70, Math.min(80, (d - w.stand) * 14));
    const want = headingOf(f.x - s.x, f.z - s.z) + this.round * (90 - bend);
    return far + (Math.abs(turnFrom(s.heading, want)) / 180) * 1.5;
  }
}
