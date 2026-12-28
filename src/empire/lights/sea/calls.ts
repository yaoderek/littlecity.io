// A boat that lies somewhere for a while and then somewhere else (Sea 52): the merchant's cog. Pure. Owner: Sea.
//
// It is never put down, nor taken away, where the camera of this moment shows it (../shared/births.ts). Wanted at a place she
// can see: it comes in under sail from the nearest open water she cannot see, and lies to. Wanted no more: it makes sail and
// stands off till it is out of sight. No such water now: asked again a second later.

import { headingOf, type HullBox } from '@/empire/voyage/sailing';
import { sailClear } from '../fighting/hulls';
import { inSight, mayGo, SIGHT } from '../shared/births';
import type { Ctx } from '../shared/context';

export const CALLS = {
  /** Columns a second under sail, and degrees a second it turns. */
  pace: 2.6,
  turn: 50,
  /** How far off open water is looked for (columns), by steps of so many. */
  far: 150,
  step: 6,
  /** There, this near its place. */
  there: 0.7,
} as const;

export interface Place {
  id: string;
  x: number;
  z: number;
  heading: number;
}
export interface Caller {
  /** Its number: one boat's from when it comes to when it is gone. */
  n: number;
  place: Place;
  x: number;
  z: number;
  heading: number;
  /** It lies at its place. */
  lies: boolean;
  /** It is off, to there. */
  off: { x: number; z: number } | null;
}

export class Calls {
  boats: Caller[] = [];
  private n = 0;
  private look = 0;

  /** `hull`: its name among the hulls with its number put after it, its length and beam; `open`: water all round for it. */
  constructor(private readonly ctx: Ctx, private readonly hull: { what: string; long: number; beam: number }, private readonly open: (x: number, z: number) => boolean) {}

  /** The boat that lies at that place, or null: none there yet. */
  at(id: string): Readonly<Caller> | null {
    return this.boats.find((b) => b.place.id === id && b.lies && !b.off) ?? null;
  }

  step(dt: number, want: Place | null): void {
    const { ctx } = this;
    for (const b of this.boats) {
      const stays = want?.id === b.place.id;
      if (!stays && !b.off) [b.off, b.lies] = [this.away(b), false];
      if (stays) b.off = null;
      if (!b.lies) this.sail(b, b.off ?? b.place, dt);
    }
    this.boats = this.boats.filter((b) => !b.off || !mayGo(ctx, b.x, b.z));
    if (!want || this.boats.some((b) => !b.off) || (this.look -= dt) > 0) return;
    this.look = 1;
    const from = inSight(ctx, want.x, want.z) ? this.beyond(want) : want;
    if (from) this.boats.push({ n: ++this.n, place: want, x: from.x, z: from.z, heading: from === want ? want.heading : headingOf(want.x - from.x, want.z - from.z), lies: from === want, off: null });
  }

  private sail(b: Caller, to: { x: number; z: number }, dt: number): void {
    const dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz);
    if (d < CALLS.there) {
      if (b.off) return;
      // (At its place: round to the way it lies.)
      const turn = ((((b.place.heading - b.heading) % 360) + 540) % 360) - 180, most = CALLS.turn * 0.5 * dt;
      b.heading = (b.heading + Math.max(-most, Math.min(most, turn)) + 360) % 360;
      b.lies = Math.abs(turn) < 1;
      return;
    }
    const me: HullBox = { x: b.x, z: b.z, heading: b.heading, long: this.hull.long, beam: this.hull.beam };
    const at = sailClear(this.ctx, { what: `foe:${this.hull.what}-${b.n}`, me, want: headingOf(dx, dz), pace: Math.min(CALLS.pace, 0.4 + d * 0.5), turn: CALLS.turn, dt, fits: (x, z) => this.open(x, z) });
    [b.x, b.z, b.heading] = [at.x, at.z, at.heading];
  }

  /** The nearest water she cannot see with a straight way in to the place, or null. */
  private beyond(to: { x: number; z: number }): { x: number; z: number } | null {
    let best: { x: number; z: number } | null = null, bd = Infinity;
    for (let k = 0; k < 32; k++) {
      const c = Math.cos((k * Math.PI) / 16), s = Math.sin((k * Math.PI) / 16);
      for (let r = 2; r <= CALLS.far && r < bd; r += 2) {
        const x = to.x + c * r, z = to.z + s * r;
        if (!this.open(x, z)) break;
        if (r % CALLS.step || inSight(this.ctx, x, z, SIGHT.ship)) continue;
        [best, bd] = [{ x, z }, r];
        break;
      }
    }
    return best;
  }

  /** The way off: the nearest water out of her sight; none, the longest clear way. */
  private away(b: { x: number; z: number }): { x: number; z: number } {
    const near = this.beyond(b);
    if (near) return near;
    let best = { x: b.x, z: b.z }, bd = 0;
    for (let k = 0; k < 16; k++) {
      const c = Math.cos((k * Math.PI) / 8), s = Math.sin((k * Math.PI) / 8);
      let r = 0;
      while (r < CALLS.far && this.open(b.x + c * (r + 3), b.z + s * (r + 3))) r += 3;
      if (r > bd) [best, bd] = [{ x: b.x + c * r, z: b.z + s * r }, r];
    }
    return best;
  }
}
