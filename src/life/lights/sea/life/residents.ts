// Where the sea's settled life lives (Life 01): turtles on warm shoals, seals on cold low rocks, puffins on cold cliffs,
// ice floes in the coldest water, crabs on beaches, goats on high ground, sheep on green islands, the fishing shoals.
// The world is cut into square cells; each cell, by the seed alone, has one of a kind or none, at a column that suits
// it. So the same rock always has its seals and the same bank its turtle, and nothing is kept for the far sea: only
// the cells round her are worked out (each once, kept while she is near), and only the nearest are drawn.
// Pure: no clock, no chance but rand(seed, …).

import { rand } from '@/core/rand';
import type { Waters } from './waters';

export interface Resident {
  /** Stable for the seed: `<kind>:<cell x>,<cell z>`. */
  id: string;
  /** Its column's middle (world). */
  x: number;
  z: number;
  /** 0 to 1, its own (a phase, a size, a variant). */
  r: number;
}

export interface ResidentKind {
  name: string;
  /** Columns a cell a side. */
  cell: number;
  /** The share of cells that have one where one may be. */
  chance: number;
  /** Columns tried in a cell for a place that suits it. */
  tries: number;
  /** Does this column suit it? */
  suits(w: Waters, x: number, z: number): boolean;
}

/** A kind's cells worked out so far (dropped once she is far from them). */
export class Residents {
  private cells = new Map<number, Resident | null>();
  constructor(
    readonly kind: ResidentKind,
    private readonly seed: number,
  ) {}

  private at(w: Waters, i: number, j: number): Resident | null {
    const k = i * 65536 + j;
    let got = this.cells.get(k);
    if (got !== undefined) return got;
    got = null;
    const { name, cell, chance, tries } = this.kind;
    if (rand(this.seed, 'sealife', name, i, j) < chance) {
      for (let n = 0; n < tries; n++) {
        const x = i * cell + Math.floor(rand(this.seed, 'sealife', name, i, j, n, 'x') * cell);
        const z = j * cell + Math.floor(rand(this.seed, 'sealife', name, i, j, n, 'z') * cell);
        if (!this.kind.suits(w, x, z)) continue;
        got = { id: `${name}:${i},${j}`, x: x + 0.5, z: z + 0.5, r: rand(this.seed, 'sealife', name, i, j, 'r') };
        break;
      }
    }
    this.cells.set(k, got);
    return got;
  }

  /** Every one within `reach` columns of (x, z), nearest first, at most `cap`. */
  near(w: Waters, x: number, z: number, reach: number, cap: number, out: Resident[] = []): Resident[] {
    out.length = 0;
    const c = this.kind.cell;
    const i0 = Math.floor((x - reach) / c), i1 = Math.floor((x + reach) / c);
    const j0 = Math.floor((z - reach) / c), j1 = Math.floor((z + reach) / c);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (i < 0 || j < 0 || i * c >= w.size || j * c >= w.size) continue;
        const r = this.at(w, i, j);
        if (r && (r.x - x) ** 2 + (r.z - z) ** 2 <= reach * reach) out.push(r);
      }
    }
    out.sort((a, b) => (a.x - x) ** 2 + (a.z - z) ** 2 - ((b.x - x) ** 2 + (b.z - z) ** 2));
    if (out.length > cap) out.length = cap;
    // Forget cells far behind her: a long voyage keeps no more than about a thousand.
    if (this.cells.size > 1200) {
      for (const k of this.cells.keys()) {
        const i = Math.floor(k / 65536), j = k - i * 65536;
        if (Math.abs((i + 0.5) * c - x) > reach * 3 || Math.abs((j + 0.5) * c - z) > reach * 3) this.cells.delete(k);
      }
    }
    return out;
  }
}
