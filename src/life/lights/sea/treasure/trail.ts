// The route's ink on the sea itself (Sea 42): dashes of a pen laid on the water along the drawn line ahead of her, to the
// red X. Owner: Sea.
//
// A dash lies still where it was laid. As she sails over one it is taken up and laid again at the far end, so the line is
// always COUNT dashes long before her and nothing is worked out for the rest. A line newly drawn runs out ahead of her, a
// dash after another. On the map from above it is the map's own line that is seen (./map.show.ts): these are put away.

import { SEA_Y } from '@/core/grid';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { easeOut, pop } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { DASHES, dashMesh, crossMesh } from './meshes';
import type { P } from './maps';
import { ROUTE, type Route } from './route';

export const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Dashes laid at once; points of the line from one to the next; how long a stroke is; columns kept clear before her; dashes a second as it runs out. */
const TRAIL = { count: 52, step: 2, long: 1.62, clear: 3.4, out: 34, y: SEA_Y + 0.014 } as const;
/** Columns off at which the X is no longer drawn. */
const X_FAR = 150;

const M = new Array<number>(16).fill(0);

export class Trail {
  private hs: InstanceHandle[] = [];
  /** The dash laid in each, or -1. */
  private at: number[] = [];
  private of: Route | null = null;
  private cross: InstanceHandle | null = null;
  private crossKey = '';
  private out = 0;
  private laid = 0;
  constructor(private stage: LifeStage) {}

  private lay(i: number, d: number, pts: readonly P[]): void {
    const p = pts[d * TRAIL.step], q = pts[d * TRAIL.step + 1];
    if (!p || !q || this.at[i] === d) return;
    this.at[i] = d;
    place((p.x + q.x) / 2, TRAIL.y, (p.z + q.z) / 2, Math.atan2(q.x - p.x, q.z - p.z), 1, 1, 1, M);
    this.hs[i]!.setMatrix(M);
  }

  private put(i: number): void {
    if (this.at[i] === -1) return;
    this.at[i] = -1;
    this.hs[i]!.setMatrix(HIDDEN);
  }

  /** The line as it is now, or none (`shown` false: put away). `fresh`: it runs out from her. */
  step(route: Route | null, shown: boolean, dt: number): void {
    if (!route || !shown) {
      if (this.of) for (let i = 0; i < this.hs.length; i++) this.put(i);
      this.of = null;
      return;
    }
    if (!this.hs.length)
      for (let i = 0; i < TRAIL.count; i++) {
        const h = this.stage.spawnMesh(dashMesh(i % DASHES, TRAIL.long), HIDDEN);
        // (Its own light, and never under the mist: the line shows on ground she has not seen.)
        h.setParams(1, 0, 0, 2);
        this.hs.push(h);
        this.at.push(-1);
      }
    if (route !== this.of) {
      // (Another line: only one from nothing runs out; one drawn again from where she strayed simply lies there.)
      if (!this.of) this.out = 0;
      this.of = route;
      for (let i = 0; i < this.hs.length; i++) this.put(i);
      this.laid = -1;
    }
    const first = Math.ceil((route.at + TRAIL.clear / ROUTE.pitch) / TRAIL.step);
    const was = this.out;
    this.out = Math.min(TRAIL.count, this.out + dt * TRAIL.out);
    if (first === this.laid && was === this.out) return;
    this.laid = first;
    const last = Math.floor((route.pts.length - 2) / TRAIL.step);
    for (let i = 0; i < this.hs.length; i++) {
      // The dash of this slot: the one in [first, first + COUNT) that falls to it.
      const d = first + ((((i - first) % TRAIL.count) + TRAIL.count) % TRAIL.count);
      if (d > last || d - first >= this.out) this.put(i);
      else this.lay(i, d, route.pts);
    }
  }

  /** The X where it lies (null: none), `grown` 0 to 1 as it is drawn or rubbed out. */
  mark(at: P | null, y: number, grown: number, from: P, yaw: number): void {
    const near = at && grown > 0 && Math.hypot(at.x - from.x, at.z - from.z) < X_FAR;
    const key = near ? `${at.x},${at.z},${y.toFixed(2)},${grown.toFixed(2)}` : '';
    if (key === this.crossKey) return;
    this.crossKey = key;
    if (!near) return void this.cross?.setMatrix(HIDDEN);
    if (!this.cross) {
      this.cross = this.stage.spawnMesh(crossMesh(), HIDDEN);
      this.cross.setParams(1, 0, 0, 2);
    }
    const s = grown < 1 ? pop(easeOut(grown)) : 1;
    this.cross.setMatrix(place(at.x, y, at.z, yaw, s, 1, s, M));
  }

  release(): void {
    for (const h of this.hs) h.release();
    this.cross?.release();
  }
}
