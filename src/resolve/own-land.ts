// (Platform 33) A district's land. A district sees only its own columns, all else is open sea (./districts.ts), and the
// rules read a terrain by the map's own column index: so every district had a height and a material table of the whole
// map, 2 MB each on the big world's 1024 chart, and the 250 districts of one held half a gigabyte of sea. Now a district
// keeps its own columns alone, side by side, and its two tables are laid out when something reads them; only the last
// few districts read keep theirs. (Whoever still holds a table laid out before has the same numbers: none is written to.)

import { MAT, type Terrain } from '@/core/world';

/** Districts whose tables stay laid out: the one being worked on, and a few asked about beside it. */
const OPEN_MOST = 4;
const open: OwnLand[] = [];
/** (Platform 35) Told at every frame in which nothing is worked out: after so many the last few are let go too (2 MB each on the big chart). */
const QUIET = 180;
let quiet = 0;
export function restLands(): void {
  if (open.length === 0 || ++quiet < QUIET) return;
  for (const l of open.splice(0)) l.letGo();
}

export class OwnLand implements Terrain {
  private h: Uint8Array | null = null;
  private m: Uint8Array | null = null;
  /** `columns`: the map's. `own`: the district's column indices, with their heights and grounds in the same order. */
  constructor(
    readonly seed: number,
    private readonly columns: number,
    readonly own: Int32Array,
    readonly heights: Uint8Array,
    readonly grounds: Uint8Array,
  ) {}
  get height(): Uint8Array {
    if (this.h === null) this.layOut();
    return this.h!;
  }
  get material(): Uint8Array {
    if (this.m === null) this.layOut();
    return this.m!;
  }
  /** Its tables are laid out now. */
  get laidOut(): boolean {
    return this.h !== null;
  }
  letGo(): void {
    this.h = this.m = null;
  }

  private layOut(): void {
    quiet = 0;
    const h = new Uint8Array(this.columns), m = new Uint8Array(this.columns);
    // (Platform 18) Water is 0, so a new table is already all water, and filling it would write the whole of it.
    if (MAT.water !== 0) m.fill(MAT.water);
    const { own, heights, grounds } = this;
    for (let k = 0; k < own.length; k++) {
      h[own[k]!] = heights[k]!;
      m[own[k]!] = grounds[k]!;
    }
    this.h = h;
    this.m = m;
    open.push(this);
    if (open.length > OPEN_MOST) {
      open.shift()!.letGo();
    }
  }
}

/** These columns of an island, as a district's own land. */
export function ownLand(t: Terrain, own: Int32Array): OwnLand {
  const n = own.length, heights = new Uint8Array(n), grounds = new Uint8Array(n);
  const { height, material } = t;
  for (let k = 0; k < n; k++) {
    heights[k] = height[own[k]!]!;
    grounds[k] = material[own[k]!]!;
  }
  return new OwnLand(t.seed, height.length, own, heights, grounds);
}
