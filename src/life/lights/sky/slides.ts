// (Look 10, for Fighting 48) Her planes as her carrier goes down under them: they slide down the deck as she heels, over its edge and into
// the sea; the blimp slips the mast and floats away. A picture only: she loses none of them (./planes.rules.ts). ./sky.show.ts
// tells where each stood and draws them where this says. Owner: Look.

import { SEA_Y } from '@/core/grid';
import { invertAffine, type Mat4 } from '@/core/mat4';
import type { LifeStage } from '@/life/api';
import { SLIPS, sinksNow } from '@/life/lights/fighting/carrier/end';
import { fly, mulInto } from '@/life/motion/pose';
import { MID } from '@/parts/actors/ships/carrier/carrier';
import { CARRIER as C } from '@/parts/actors/ships/carrier/plan';
import type { PlaneKind } from '@/parts/lights/planes/planes';

const mat = (): Mat4 => new Array<number>(16).fill(0);
/** How the boards hold each back; how fast one falls. */
const HOLDS: Record<PlaneKind, number> = { glider: 0.1, biplane: 0.16, blimp: 0 }, G = 7;

interface Slide {
  /** On her deck: its place on her, how far it has slid (her own frame) and how fast. Off it: where it is and how fast, in the world. */
  on: Mat4;
  x: number;
  z: number;
  vx: number;
  vz: number;
  off: { p: [number, number, number]; v: [number, number, number]; t: number; wet: number | null } | null;
  t: number;
}

export class DeckSlides {
  /** Where each stood on her deck when last drawn there, and when. */
  private readonly stood: Partial<Record<PlaneKind, { m: Mat4; at: number }>> = {};
  private readonly going = new Map<PlaneKind, Slide>();
  private readonly a = mat();
  private readonly b = mat();
  private readonly c = mat();
  private readonly d = mat();
  private began = false;

  /** `k` was drawn at `m` on her deck now. */
  stands(k: PlaneKind, m: ArrayLike<number>, now: number): void {
    const s = (this.stood[k] ??= { m: mat(), at: 0 });
    for (let i = 0; i < 16; i++) s.m[i] = m[i]!;
    s.at = now;
  }
  /** It is this one's to draw (or it was on her deck a moment ago, and the deck has only just been taken away). */
  has(k: PlaneKind, now: number): boolean {
    return this.going.has(k) || now - (this.stood[k]?.at ?? -9) < 0.2;
  }
  /** Any of them its own to draw. */
  any(now: number): boolean {
    return this.going.size > 0 || this.has('glider', now) || this.has('biplane', now) || this.has('blimp', now);
  }
  /** A step on. `decked`: her deck is still a deck. `draw`: one of them, where it is; null: gone. `splash`: it meets the sea. */
  step(stage: LifeStage, dt: number, now: number, decked: boolean, draw: (k: PlaneKind, m: Mat4 | null) => void, splash: (x: number, z: number) => void): void {
    const ship = decked ? null : sinksNow(stage);
    if (ship && !this.began) {
      this.began = true;
      const inv = invertAffine(ship.m);
      for (const k of ['glider', 'biplane', 'blimp'] as const) {
        const s = this.stood[k];
        if (s && now - s.at < 0.5) this.going.set(k, { on: mulInto(mat(), inv, s.m), x: 0, z: 0, vx: 0, vz: 0, off: null, t: 0 });
      }
    }
    if (!ship) this.began = false;
    for (const [k, s] of this.going) {
      s.t += dt;
      const gone = k === 'blimp' ? this.floats(s, ship?.m ?? null, dt) : this.slides(k, s, ship?.m ?? null, dt, splash);
      draw(k, gone ? null : this.a);
      if (gone) this.going.delete(k);
    }
  }
  /** The blimp: held by its nose till it slips, then up and away. True: out of sight. */
  private floats(s: Slide, ship: Mat4 | null, dt: number): boolean {
    if (!s.off) {
      if (!ship) return true;
      const m = mulInto(this.b, ship, s.on), l = Math.hypot(m[8]!, m[10]!) || 1;
      s.x = Math.atan2(m[8]!, m[10]!);
      // (Let go, it drifts astern, clear of the mast.)
      s.off = { p: [m[12]!, m[13]!, m[14]!], v: [(-1.1 * m[8]!) / l, 0.3, (-1.1 * m[10]!) / l], t: 0, wet: null };
    }
    const o = s.off;
    if (s.t < SLIPS && ship) {
      const m = mulInto(this.b, ship, s.on);
      o.p = [m[12]!, m[13]!, m[14]!];
    } else {
      o.t += dt;
      o.v[1] += 0.75 * dt;
      for (let i = 0; i < 3; i++) o.p[i]! += o.v[i]! * dt * (i === 1 ? 1 : Math.min(1, o.t));
    }
    fly(o.p[0], o.p[1], o.p[2], s.x, 0.16 * Math.sin(o.t * 1.3) * Math.exp(-o.t * 0.3), 0.12 * Math.sin(o.t * 1.7), 1, this.a);
    return o.t > 14;
  }
  /** A plane with wheels. True: under. */
  private slides(k: PlaneKind, s: Slide, ship: Mat4 | null, dt: number, splash: (x: number, z: number) => void): boolean {
    if (!s.off) {
      if (!ship) return true;
      // How her deck slopes: what of the way down lies along her side to side, and end to end.
      const scale = Math.hypot(ship[0]!, ship[1]!, ship[2]!), dx = -ship[1]! / scale, dz = -ship[9]! / scale, steep = Math.hypot(dx, dz);
      if (steep > HOLDS[k] || s.vx || s.vz) {
        const pull = (G / scale) * Math.max(0, 1 - HOLDS[k] / Math.max(0.01, steep));
        s.vx += dx * pull * dt;
        s.vz += dz * pull * dt;
        s.x += s.vx * dt;
        s.z += s.vz * dt;
      }
      const was = [...this.at(ship, s)];
      const x = s.on[12]! + s.x, z = s.on[14]! + s.z - MID;
      if (Math.abs(x) > C.deck.half - 0.1 || z > C.deck.z1 || z < C.deck.z0 || was[13]! < SEA_Y + 0.25) {
        const v = (i: number): number => ship[i]! * s.vx + ship[8 + i]! * s.vz;
        s.off = { p: [was[12]!, was[13]!, was[14]!], v: [v(0), v(1), v(2)], t: 0, wet: null };
        // (As it lay, about its own middle.)
        for (let i = 0; i < 16; i++) s.on[i] = i > 11 && i < 15 ? 0 : was[i]!;
      }
      if (!s.off) return false;
    }
    const o = s.off;
    o.t += dt;
    if (o.wet === null) {
      o.v[1] -= G * dt;
      for (let i = 0; i < 3; i++) o.p[i]! += o.v[i]! * dt;
      if (o.p[1] < SEA_Y + 0.1) {
        o.wet = o.t;
        splash(o.p[0], o.p[2]);
      }
    } else {
      o.p[0] += o.v[0] * dt * 0.15;
      o.p[2] += o.v[2] * dt * 0.15;
      o.p[1] -= dt * (0.15 + 1.1 * (o.t - o.wet));
    }
    // Over the edge nose or wing first, the way it goes.
    const way = Math.atan2(o.v[0], o.v[2]), over = 1.5 * Math.min(o.wet ?? 9, o.t) + 0.25 * (o.wet === null ? 0 : o.t - o.wet);
    mulInto(this.b, fly(o.p[0], o.p[1], o.p[2], way, -over, 0, 1, this.d), fly(0, 0, 0, -way, 0, 0, 1, this.c));
    mulInto(this.a, this.b, s.on);
    return o.wet !== null && o.t - o.wet > 1.8;
  }
  private at(ship: Mat4, s: Slide): Mat4 {
    for (let i = 0; i < 16; i++) this.c[i] = s.on[i]!;
    this.c[12]! += s.x;
    this.c[14]! += s.z;
    return mulInto(this.a, ship, this.c);
  }
}
