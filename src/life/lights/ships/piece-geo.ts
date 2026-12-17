// A shipyard of pieces (src/empire/lights/sea/yard.ts) in the base yard's frame (a YardGeo), so the hull on
// its slip, the launch and the ships lying off it are posed as an old yard's are. Owner: Sea.

import { CELL_H, key } from '@/core/grid';
import { slipOf, type PieceYard, type YardPiece } from '@/empire/lights/sea/yard';
import type { Yard } from '@/empire/lights-api';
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

/**
 * The yards of pieces as the rules read them (`Empire.yards()`, Sea 28: kept where they stand), with their frames;
 * worked out again only when one of them changes. A yard whose slip is missing a Dock (tier 0) is not drawn.
 */
export function pieceYardsOf(): (yards: readonly Yard[]) => PieceYardDrawn[] {
  let at: { k: string; out: PieceYardDrawn[] } | null = null;
  return (yards) => {
    const mine = yards.filter((y) => y.pieces?.some((p) => p.kind === 'slip'));
    const k = mine.map((y) => `${y.key}|${y.tier ?? y.slip}|${y.pieces!.map((p) => `${p.kind}${p.x},${p.z},${p.n},${p.y}`).join(';')}`).join('/');
    if (at && at.k === k) return at.out;
    const out = mine.map((y) => {
      const yard: PieceYard = { key: y.key, at: y.at, tier: y.tier ?? y.slip, slip: y.slip, pieces: y.pieces!.map((p) => ({ ...p, cols: [...p.cols] })) };
      const s = slipOf(yard);
      const house = yard.pieces.find((p) => p.kind === 'shed') ?? s;
      return { key: y.key, yard, geo: pieceGeo(s), slip: s, ground: house.y * CELL_H };
    });
    at = { k, out };
    return out;
  };
}
