// The heavy cloud a storm brings (Slice 08): it comes up over the sea from where the wind does, and shuts over her all round.
// Soft washes, as the Harpooners' dark is (../../../fighting/harpooners/dread.ts). Seen by an eye that has the sky in sight
// only: from high over her it would lie between her and the view. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { place } from '@/life/motion/pose';
import { wash, FOG } from '../../../fighting/town-attack/fogbank';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
export const BANK = {
  /** Round her: rolls a row, columns off, how high over the sea, how large; the rows: its foot, its belly, its brow over her. */
  rows: [
    { n: 13, off: 47, up: 11, size: 9 },
    { n: 12, off: 38, up: 19, size: 9.5 },
    { n: 8, off: 22, up: 24, size: 9 },
  ],
  colours: ['#3a4456', '#4b576c', '#333c4d'],
  thick: 0.62,
} as const;
const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

export class CloudBank {
  private readonly rolls: InstanceHandle[] = [];
  private readonly m = new Array<number>(16).fill(0);
  /** `k`: how far the storm has come; `seen`: how much of the sky is in sight; `dirX, dirZ`: the wind's way; `lit`: lightning in it. */
  step(stage: LifeStage, x: number, z: number, k: number, seen: number, dirX: number, dirZ: number, t: number): void {
    if (k * seen <= 0.01) {
      if (k <= 0.01) this.release();
      else for (const h of this.rolls) h.setMatrix(HIDDEN);
      return;
    }
    const wind = Math.atan2(-dirX, -dirZ);
    let i = 0;
    BANK.rows.forEach((r, row) => {
      for (let j = 0; j < r.n; j++, i++) {
        const h = (this.rolls[i] ??= stage.spawnMesh(wash(BANK.colours[(j + row) % 3]!), HIDDEN));
        // (From the wind's side round both ways: the last of it shuts behind her.)
        const turn = ((j + 0.5 * (row % 2)) / r.n) * Math.PI * 2 - Math.PI, late = Math.abs(turn) / Math.PI;
        const come = smooth((k * 1.75 - late * 0.75) / 1);
        const a = wind + turn + 0.05 * Math.sin(t * 0.11 + i), off = r.off + (1 - come) * 16 + 2.5 * Math.sin(i * 2.7), s = r.size * (0.86 + 0.3 * Math.abs(Math.sin(i * 1.9))) * (0.75 + 0.25 * come) * (1 + 0.03 * Math.sin(t * 0.4 + i));
        h.setMatrix(place(x + Math.sin(a) * off, SEA_Y + r.up + 1.6 * Math.sin(i * 3.1), z + Math.cos(a) * off, a, s * 1.65, s * 0.72, s, this.m));
        h.setParams(BANK.thick * come * seen, i * 0.13, FOG, 0);
      }
    });
  }
  release(): void {
    for (const h of this.rolls) h.release();
    this.rolls.length = 0;
  }
}
