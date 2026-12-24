// (Fighting 28) The kraken's signs on the water, in the one language every beast of the sea warns in (../../sea/met/kit/signs.ts):
// a warm wash filling inside red strokes as the time runs out, and what is inside it when it is full is struck.
//   slam    a lane from the arm's foot, as long and as wide as the arm that comes down on it
//   sweep   the slice of the sea it sweeps, filling round from where it begins
//   grab    a round, drawing in on the ship it means to take
//   lunge   the lane its head comes along

import { SEA_Y } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import { clamp01, easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { Pool, Signs } from '../../sea/met/kit/signs';
import { SLICE, sliceMesh } from '../serpent/serpent.meshes';
import { KRAKEN, signOf, type KrakenNow } from './kraken.rules';

export class KrakenSigns {
  private readonly signs: Signs;
  private readonly slices: Pool;
  private readonly m = new Array<number>(16).fill(0);
  private drawn = false;
  constructor(stage: LifeStage) {
    this.signs = new Signs(stage, { strokes: 110, washes: 36, discs: 2 });
    this.slices = new Pool(stage, sliceMesh, 26);
  }
  /** Draws what it means to do now (null: nothing). */
  draw(k: KrakenNow | null): void {
    if (!k && !this.drawn) return;
    const { signs, slices } = this;
    this.drawn = k !== null;
    signs.begin();
    slices.begin();
    if (k && !k.ending) {
      const z = k.size, sign = signOf(k);
      for (const a of k.arms) {
        if ((a.phase === 'rear' || a.phase === 'slam') && a.aim) {
          const e = a.phase === 'slam' ? 1 : clamp01(a.pt / (KRAKEN.rear * sign)), dx = a.aim.x - a.x, dz = a.aim.z - a.z, d = Math.hypot(dx, dz) || 1, l = KRAKEN.long * z;
          signs.lane(a.x + (dx / d) * 0.6 * z, a.z + (dz / d) * 0.6 * z, a.x + (dx / d) * l, a.z + (dz / d) * l, KRAKEN.blow * Math.sqrt(z), e, 0, 8);
        } else if ((a.phase === 'reach' || a.phase === 'lash') && a.aim)
          signs.round(a.aim.x, a.aim.z, KRAKEN.grabR * Math.sqrt(z), a.phase === 'lash' ? 1 : clamp01(a.pt / (KRAKEN.reachOut * sign)), k.t);
        else if ((a.phase === 'coil' || a.phase === 'sweep') && a.sweep) this.fan(a.x, a.z, a.sweep, KRAKEN.sweepReach * z, a.phase === 'sweep' ? 1 : clamp01(a.pt / (KRAKEN.coil * sign)));
      }
      const h = k.head, l = h.lane;
      if (l && (h.phase === 'gather' || h.phase === 'lunge')) {
        const d = Math.hypot(l.x1 - l.x0, l.z1 - l.z0) || 1;
        signs.lane(l.x0, l.z0, l.x1, l.z1, KRAKEN.lane * z, h.phase === 'lunge' ? 1 : clamp01(h.pt / (KRAKEN.gather * sign)), h.phase === 'lunge' ? clamp01(h.pt / KRAKEN.lunge) : 0, Math.max(6, Math.min(12, Math.round(d))));
      }
    }
    signs.end();
    slices.end();
  }
  private fan(x: number, z: number, sw: { from: number; to: number; at: number }, r: number, e: number): void {
    const span = sw.to - sw.from, n = Math.max(1, Math.round(Math.abs(span) / SLICE)), drawn = easeOut(clamp01(e * 2.2)), dir = Math.sign(span) || 1;
    // (What its arm has passed over is let go.)
    const gone = e >= 1 ? clamp01((sw.at - sw.from) / span) : 0;
    for (let j = 0; j < n; j++) {
      const u = j / n;
      if (u >= drawn) break;
      if ((j + 1) / n < gone) continue;
      const h = this.slices.next();
      h?.setMatrix(place(x, SEA_Y + 0.035, z, sw.from + (span * (j + 0.5)) / n, r * (Math.abs(span) / n / SLICE), 1, r, this.m));
      h?.setParams(0.4 * clamp01(e * 6) + 0.45 * clamp01((e - u) * 7 + 0.5));
    }
    const a0 = sw.from + span * gone, a1 = sw.from + span * drawn;
    if ((a1 - a0) * dir > 0.02) this.signs.arc(x, z, r, a0, a1, 22);
    for (const a of drawn >= 1 ? [a0, a1] : [a0]) this.signs.stroke(x + Math.sin(a) * 0.9, z + Math.cos(a) * 0.9, x + Math.sin(a) * r, z + Math.cos(a) * r, 1.6);
  }
  release(): void {
    this.signs.release();
    this.slices.release();
  }
}
