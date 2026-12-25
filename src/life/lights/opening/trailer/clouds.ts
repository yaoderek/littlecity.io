// The film's cloud, laid puff by puff (Slice 07). Pure. Owner: Slice.

import { hash, type V3 } from '../../films/ink/maths';

/** Eight numbers a puff: x, y, z, radius; flatness, chance, depth, along (./../../films/ink/glsl.ts PUFF_V). */
export class Puffs {
  out: number[] = [];
  add(x: number, y: number, z: number, r: number, flat = 0.8, seed = 0): void {
    this.out.push(x, y, z, r, flat, seed, 0, 0);
  }
  get count(): number {
    return this.out.length / 8;
  }
  /** A heaped cloud: broad below, its heads rising. `wide`: its half breadth; `tall`: how high it heaps. */
  heap(at: V3, wide: number, tall: number, seed: number, n = 46): void {
    const heads = 3 + Math.floor(hash(seed, 1) * 3);
    for (let i = 0; i < n; i++) {
      const k = i % heads, hx = (hash(seed, 10 + k) - 0.5) * 1.3 * wide, hz = (hash(seed, 20 + k) - 0.5) * 0.9 * wide, hh = tall * (0.5 + 0.5 * hash(seed, 30 + k)) * (k === 0 ? 1 : 0.78);
      const h = hash(seed + i, 40) ** 0.8, a = hash(seed + i, 50) * 6.283, slim = 1 - 0.72 * h ** 1.3, r = Math.sqrt(hash(seed + i, 60)) * wide * 0.62 * slim;
      const size = wide * (0.44 - 0.2 * h) * (0.7 + 0.6 * hash(seed + i, 70));
      this.add(at[0] + hx * (1 - h * 0.25) + Math.cos(a) * r, at[1] + h * hh, at[2] + hz * (1 - h * 0.25) + Math.sin(a) * r * 0.8, size, 0.86, seed + i);
    }
  }
  /** The sea of cloud over a stretch: one low heap a cell where `has` says so (0 none to 1). */
  floor(x0: number, z0: number, x1: number, z1: number, cell: number, has: (x: number, z: number) => number, y = 0): void {
    for (let z = z0; z < z1; z += cell) for (let x = x0; x < x1; x += cell) {
      const s = x * 0.731 + z * 1.377, px = x + (hash(s, 1) - 0.5) * cell, pz = z + (hash(s, 2) - 0.5) * cell, k = has(px, pz);
      if (k <= hash(s, 3) * 0.5) continue;
      const r = cell * (0.62 + 0.62 * hash(s, 4)) * (0.55 + 0.45 * k);
      this.add(px, y - r * 0.42 + 5 * k * hash(s, 5), pz, r, 0.62, s);
    }
  }
}
