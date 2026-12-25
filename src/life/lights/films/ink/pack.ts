// A drawing of the game's own (src/gen/mesh.ts) packed small for the ink kit (Slice 07): sixteen bytes a corner. Pure: a worker packs too.
//
//   0  x, y, z   uint16 within the drawing's box      6  ink id   uint16
//   8  normal    int8 × 3, pattern uint8              12 colour   uint8 × 3, sway uint8

import type { MeshData } from '@/gen/mesh';

export interface Packed {
  bytes: ArrayBuffer;
  corners: number;
  lo: [number, number, number];
  size: [number, number, number];
}

/** One corner of a drawing written down as the `o`th of the packed ones. */
function corner({ u16, i8, u8 }: { u16: Uint16Array; i8: Int8Array; u8: Uint8Array }, o: number, m: MeshData, i: number, lo: readonly number[], size: readonly number[]): void {
  for (let d = 0; d < 3; d++) {
    u16[o * 8 + d] = Math.round(((m.position[i * 3 + d]! - lo[d]!) / size[d]!) * 65535);
    i8[o * 16 + 8 + d] = Math.round(m.normal[i * 3 + d]! * 127);
    u8[o * 16 + 12 + d] = m.color[i * 3 + d]!;
  }
  u16[o * 8 + 3] = m.inkId[i]!;
  u8[o * 16 + 11] = m.pattern[i]! & 63;
  u8[o * 16 + 15] = Math.round(Math.min(1, m.sway[i]!) * 255);
}

/** `skip`: patterns left out (the sea's own sheet, say). */
export function pack(meshes: readonly MeshData[], skip: ReadonlySet<number> = new Set()): Packed {
  let n = 0;
  const lo: [number, number, number] = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const m of meshes) for (let i = 0; i < m.pattern.length; i++) {
    if (skip.has(m.pattern[i]! & 63)) continue;
    n++;
    for (let d = 0; d < 3; d++) {
      const v = m.position[i * 3 + d]!;
      if (v < lo[d]!) lo[d] = v;
      if (v > hi[d]!) hi[d] = v;
    }
  }
  const size: [number, number, number] = [Math.max(1e-4, hi[0]! - lo[0]), Math.max(1e-4, hi[1]! - lo[1]), Math.max(1e-4, hi[2]! - lo[2])];
  const bytes = new ArrayBuffer(n * 16), u16 = new Uint16Array(bytes), i8 = new Int8Array(bytes), u8 = new Uint8Array(bytes);
  let o = 0;
  for (const m of meshes) for (let i = 0; i < m.pattern.length; i++) {
    if (skip.has(m.pattern[i]! & 63)) continue;
    corner({ u16, i8, u8 }, o++, m, i, lo, size);
  }
  return { bytes, corners: n, lo, size };
}

/** The same, a drawing at a time: none of them is held once it is packed. `lo`, `size`: a box round all of them; `seen`: does a triangle show (its three corners in `position` from `i`)? */
export class Packing {
  private readonly done: Uint8Array[] = [];
  private corners = 0;
  constructor(private readonly lo: [number, number, number], private readonly size: [number, number, number], private readonly skip: ReadonlySet<number>, private readonly seen: (position: Float32Array, i: number) => boolean) {}
  add(m: MeshData): void {
    const n = m.pattern.length, bytes = new ArrayBuffer(n * 16), all = { u16: new Uint16Array(bytes), i8: new Int8Array(bytes), u8: new Uint8Array(bytes) };
    let o = 0;
    for (let i = 0; i < n; i += 3) {
      if (this.skip.has(m.pattern[i]! & 63) || !this.seen(m.position, i)) continue;
      for (let c = 0; c < 3; c++) corner(all, o++, m, i + c, this.lo, this.size);
    }
    if (o) this.done.push(new Uint8Array(bytes.slice(0, o * 16)));
    this.corners += o;
  }
  end(): Packed {
    const bytes = new Uint8Array(this.corners * 16);
    let at = 0;
    for (const d of this.done) {
      bytes.set(d, at);
      at += d.length;
    }
    this.done.length = 0;
    return { bytes: bytes.buffer, corners: this.corners, lo: this.lo, size: this.size };
  }
}
