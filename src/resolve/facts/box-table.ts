// (Platform 33) A small number a column (0–255), kept for the scan box it was made in (src/core/grid.ts): the whole map
// in Free build, and in one district of a big world only its own columns, where a table of the whole map was a megabyte
// for each fact and rule of each of its 250 districts. Outside the box nothing is noted, and everything reads as 0: a
// district's pieces and land all lie in its box.

import { SCAN_X0, SCAN_X1, SCAN_Z0, SCAN_Z1 } from '@/core/grid';

export class BoxTable {
  private readonly x0 = SCAN_X0;
  private readonly z0 = SCAN_Z0;
  private readonly w = Math.max(0, SCAN_X1 - SCAN_X0);
  private readonly h = Math.max(0, SCAN_Z1 - SCAN_Z0);
  private readonly at = new Uint8Array(this.w * this.h);
  /** Something other than 0 was noted. */
  any = false;
  get(x: number, z: number): number {
    const i = x - this.x0, j = z - this.z0;
    return i >= 0 && j >= 0 && i < this.w && j < this.h ? this.at[i + j * this.w]! : 0;
  }
  set(x: number, z: number, v: number): void {
    const i = x - this.x0, j = z - this.z0;
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return;
    this.at[i + j * this.w] = v;
    if (v !== 0) this.any = true;
  }
}
