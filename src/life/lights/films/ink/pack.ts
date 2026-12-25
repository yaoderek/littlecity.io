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
    const pat = m.pattern[i]! & 63;
    if (skip.has(pat)) continue;
    for (let d = 0; d < 3; d++) {
      u16[o * 8 + d] = Math.round(((m.position[i * 3 + d]! - lo[d]!) / size[d]!) * 65535);
      i8[o * 16 + 8 + d] = Math.round(m.normal[i * 3 + d]! * 127);
      u8[o * 16 + 12 + d] = m.color[i * 3 + d]!;
    }
    u16[o * 8 + 3] = m.inkId[i]!;
    u8[o * 16 + 11] = pat;
    u8[o * 16 + 15] = Math.round(Math.min(1, m.sway[i]!) * 255);
    o++;
  }
  return { bytes, corners: n, lo, size };
}
