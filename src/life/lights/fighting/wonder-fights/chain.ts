// A great chain hung between two points, link by link (Fighting 25): the Colossus's three, the Floating Isles' anchors'. Owner: Fighting.
//
// It hangs by its length: slack, it sags (and what sags under the sea is not drawn); taut, it is straight. Struck, a shiver runs along it.

import { SEA_Y } from '@/core/grid';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { fly } from '@/life/motion/pose';
import { linkMesh } from './iron.meshes';
import { HIDDEN } from './signs';

export type P3 = readonly [number, number, number];

/** How far apart its links lie, for links of size 1. */
const GAP = 0.94;

export class Chain {
  private readonly links: InstanceHandle[] = [];
  private readonly m = new Array<number>(16).fill(0);
  private shown = false;
  readonly n: number;

  constructor(private readonly stage: LifeStage, readonly long: number, private readonly size = 1.35) {
    this.n = Math.max(2, Math.round(long / (GAP * size)));
  }

  /** Hangs it from `a` to `b`. `shiver` 0 to 1: just struck. `t` seconds. `only`: links from its `a` end drawn (the rest broken away).
   * `out`: how much of it is let out from `a` (the rest hauled in: its links go in at `a`, one after another). */
  hang(a: P3, b: P3, t: number, shiver = 0, only = this.n, out = this.long): void {
    const long = Math.min(this.long, out), n = Math.min(this.n, long / (GAP * this.size)), whole = out >= this.long;
    this.shown = true;
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-3;
    // (A shallow arc of this length over that span sags so much.)
    const sag = d >= long ? 0 : Math.min(long * 0.5, Math.sqrt(0.375 * d * (long - d) + (long - d) ** 2 * 0.25));
    const at = (u: number, o: number[]): void => {
      const w = shiver > 0 ? shiver * 0.34 * Math.sin(u * 19 - t * 46) * Math.sin(u * Math.PI) : 0;
      o[0] = a[0] + dx * u + (dz / d) * w;
      o[1] = a[1] + dy * u - sag * 4 * u * (1 - u) + w * 0.5;
      o[2] = a[2] + dz * u - (dx / d) * w;
    };
    const p = [0, 0, 0], q = [0, 0, 0];
    for (let i = 0; i < this.n; i++) {
      const h = (this.links[i] ??= this.stage.spawnMesh(linkMesh(i % 3), HIDDEN));
      // (Counted from `a`; one hauled in, from `b`, so that no link slides along it.)
      const u = whole ? i / this.n : 1 - (i + 1) / n;
      at(u, p);
      at(whole ? (i + 1) / this.n : 1 - i / n, q);
      const x = (p[0]! + q[0]!) / 2, y = (p[1]! + q[1]!) / 2, z = (p[2]! + q[2]!) / 2;
      if (i >= only || u < -0.02 || y < SEA_Y - 0.5) {
        h.setMatrix(HIDDEN);
        continue;
      }
      const ex = q[0]! - p[0]!, ey = q[1]! - p[1]!, ez = q[2]! - p[2]!, flat = Math.hypot(ex, ez), l = Math.hypot(flat, ey);
      fly(x, y, z, flat > 1e-3 ? Math.atan2(ex, ez) : 0, Math.atan2(ey, flat), i % 2 ? Math.PI / 2 : 0, this.size, this.m);
      // (Drawn out along its length to keep its hold of the next.)
      const k = Math.max(0.6, Math.min(1.5, l / (GAP * this.size)));
      this.m[8] = this.m[8]! * k;
      this.m[9] = this.m[9]! * k;
      this.m[10] = this.m[10]! * k;
      h.setMatrix(this.m);
    }
  }

  hide(): void {
    if (!this.shown) return;
    this.shown = false;
    for (const h of this.links) h.setMatrix(HIDDEN);
  }
  release(): void {
    for (const h of this.links) h.release();
    this.links.length = 0;
  }
}
