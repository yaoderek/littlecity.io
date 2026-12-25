// A ship of hers changed by a beaten giant's item before her eyes (Fighting 33): fitted, the change goes over her from her stem aft, or
// up out of the water (src/parts/actors/ships/items `sweep`), she lifts and shakes as it goes; taken off, it runs back the other way.
// A ship first drawn with it on is simply so. What flies up where it is (leaves, spray) is src/life/lights/fighting/wonder-gifts/changing.draw.ts.
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import gifts from '@/life/lights/fighting/wonder-gifts/wonder-gifts.rules';
import type { ShipBody } from '@/life/ships/body';
import { itemIndex, TURNS } from '@/parts/actors/ships/items';

/** Seconds the change takes to go over her: on, and off again. */
export const CHANGE = { on: 2.6, off: 1.2 } as const;

export interface Changing {
  /** The item by number, how far over her it is (0 to 1), and whether it is coming on. */
  item: number;
  u: number;
  on: boolean;
}

const STILL = { heave: 0, roll: 0 };

export class ItemChange {
  now: Changing | null = null;
  private seen = false;
  private readonly moved = { heave: 0, roll: 0 };

  /** Her body as it should be now; how she lifts and rolls with it. */
  step(stage: LifeStage, body: ShipBody, ship: number, at: Mat4Like, dt: number): Readonly<{ heave: number; roll: number }> {
    const e = empireOf(stage), want = itemIndex(e ? contentOf(e, gifts)?.dressed(ship) : null);
    if (!this.seen) {
      this.seen = true;
      body.wear(want, at);
      return STILL;
    }
    // (Off first, then the other on; asked otherwise in the middle of it, it turns round where it is.)
    if (!this.now) {
      if (want === body.item) return STILL;
      this.now = body.item ? { item: body.item, u: 1, on: false } : { item: want, u: 0, on: true };
    } else this.now.on = this.now.item === want;
    const c = this.now;
    c.u += c.on ? dt / CHANGE.on : -dt / CHANGE.off;
    if (c.u >= 1 || c.u <= 0) {
      body.wear(c.u >= 1 ? c.item : 0, at);
      this.now = null;
      return STILL;
    }
    const turn = Math.floor(c.u * TURNS);
    body.wear(turn ? c.item : 0, at, turn);
    const k = Math.sin(c.u * Math.PI);
    this.moved.heave = 0.16 * k;
    this.moved.roll = 0.05 * k * Math.sin(c.u * 22);
    return this.moved;
  }
}
