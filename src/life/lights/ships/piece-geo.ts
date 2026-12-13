// A shipyard of four pieces (src/empire/lights/sea/yard.ts) in the base yard's frame (a YardGeo), so the hull on
// its slip, the launch and the ships lying off it are posed as an old yard's are. Owner: Sea.

import { CELL_H, key } from '@/core/grid';
import type { World } from '@/core/world';
import { findPieceYards, slipOf, type PieceYard, type YardPiece } from '@/empire/lights/sea/yard';
import type { YardGeo } from '@/life/town/chains/shipyard';

/** A four-piece yard as drawn: its pieces, the slip's frame, and the quay's run (its first column, along, out). */
export interface PieceYardDrawn {
  key: string;
  yard: PieceYard;
  geo: YardGeo;
  slip: YardPiece;
  /** The ground the shed and the loft stand on (world y of its top). */
  ground: number;
}

/** The slip's frame as the base yard's: its land end's middle, the way out, the deck cells. */
export function pieceGeo(p: YardPiece): YardGeo {
  const ax = -p.dz, az = p.dx;
  const ox = p.x + 0.5 + ax * 0.5 - p.dx * 0.5, oz = p.z + 0.5 + az * 0.5 - p.dz * 0.5;
  const yaw = Math.atan2(p.dx, p.dz);
  const slip: number[] = [], left: number[] = [], right: number[] = [];
  for (let i = 0; i < p.n; i++) {
    slip.push(key(p.x + p.dx * i, 1, p.z + p.dz * i));
    left.push(key(p.x + ax + p.dx * i, 1, p.z + az + p.dz * i));
  }
  return { ox, oz, sx: p.dx, sz: p.dz, yaw, n: p.n, slip, left, right, head: key(p.x - p.dx, 1, p.z - p.dz) };
}

/** The four-piece yards in a world (water: no land there), with their frames; cached on the world. */
export function pieceYardsOf(): (w: World, water: (x: number, z: number) => boolean, keys: ReadonlySet<string>) => PieceYardDrawn[] {
  let at: { w: World; keys: string; out: PieceYardDrawn[] } | null = null;
  return (w, water, keys) => {
    const k = [...keys].sort().join(',');
    if (at && at.w === w && at.keys === k) return at.out;
    const out = findPieceYards(w, water)
      .filter((y) => keys.has(y.key))
      .map((y) => {
        const s = slipOf(y);
        const house = y.pieces.find((p) => p.kind === 'shed') ?? s;
        return { key: y.key, yard: y, geo: pieceGeo(s), slip: s, ground: house.y * CELL_H };
      });
    at = { w, keys: k, out };
    return out;
  };
}
