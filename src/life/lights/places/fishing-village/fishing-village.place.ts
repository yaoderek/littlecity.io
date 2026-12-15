// A fishing village (World 07), 24 across: seven houses round a cove that opens south, a pier of dock pieces
// into it, nets on poles (fence pieces) along the cove's shore, trees behind. Its one thing: E at the pier, the
// headman's line and the village's gift (src/life/lights/places/places.act.ts). (World 08) Variant 1 is of the
// Red Sails' waters: brick and red (its walls salmon and peach, the region's palette swapping them), low on red
// rock and sand, its nets on poles, palms on the strand.

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt, styledAt } from '../../wonders/kit';
import { makePlace, scatterTrees } from '../lib';

export const version = 2;
const A = 24;

export function make(variant: number, seed: number): Place {
  const cove = (x: number, z: number): boolean => Math.hypot(x - 12, z - 17.5) < 4.6;
  const height = (x: number, z: number): number => {
    const d = Math.hypot((x - 12) / 9.5, (z - 10) / 8.5);
    if (d > 1 || cove(x, z)) return 0;
    if (variant === 1) return d > 0.7 ? 1 : 2;
    return d > 0.78 ? 1 : d > 0.45 ? 2 : 3;
  };
  return makePlace('fishing village', A, seed, height, (b, roll): PlaceMark[] => {
    const homes: [number, number, number][] = [
      [12, 5, 2], [8, 7, 1], [16, 7, 1], [6, 11, 1], [18, 11, 2], [8, 14, 1], [16, 14, 1], [12, 9, 1],
    ];
    const walls = variant === 1 ? [2, 6, 2, 6] : [6, 5, 0, 2];
    homes.slice(0, 7 + (variant % 2)).forEach(([x, z, floors], i) => {
      const y = b.ground(x, z);
      if (y === 0) return;
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, 3, walls[i % walls.length]!));
    });
    // The pier, out from the cove's head.
    let z0 = 12;
    while (b.ground(12, z0) > 0) z0++;
    for (let z = z0; z < z0 + 6; z++) attempt(() => b.block('dock', 12, 0, z));
    // Nets on poles along the cove's two sides.
    for (const [x, z] of [[8, 15], [9, 16], [15, 16], [16, 15]] as const) attempt(() => b.fenceEdge(x, z, 'S'));
    scatterTrees(b, roll, 0.22, (x, z) => Math.abs(x - 12) <= 1 || cove(x, z + 1));
    return [
      { kind: 'pier', x: 12, y: 0, z: z0 + 6 },
      { kind: 'door', x: 12, y: b.ground(12, 5), z: 5 },
    ];
  }, variant === 1 ? (x, z, h) => h > 1 && (x * 7 + z * 3) % 6 === 0 : undefined);
}
