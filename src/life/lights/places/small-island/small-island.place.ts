// A small wooded island (World 07), about 22 across: three shapes (round, long, two humps), its trees by its
// ground. One in three hides a chest on its shore (the region's table may say which); E alongside opens it, once.
// (World 08) Variant 3 is the Red Sails' waters' two humps: low (never over height 4), red rock showing on them.

import type { Place, PlaceMark } from '@/world/big/places';
import { makePlace, oval, scatterTrees, shoreFrom, union } from '../lib';

export const version = 2;

const SHAPES = [
  { across: 22, height: oval(11, 11, 8.5, 8, 1, 5) },
  { across: 24, height: union(oval(12, 12, 10.5, 5, 1, 3), oval(9, 12, 4, 3.5, 2, 5)) },
  { across: 22, height: union(oval(7, 8, 5.5, 5, 1, 6), oval(15, 14, 5, 5.5, 1, 4)) },
  { across: 22, height: union(oval(7, 8, 5.5, 5, 1, 4), oval(15, 14, 5, 5.5, 1, 3)), rock: (x: number, z: number, h: number) => h > 2 && (x * 5 + z * 3) % 4 !== 0 },
];

export function make(variant: number, seed: number): Place {
  const s = SHAPES[variant % SHAPES.length]!;
  return makePlace('small island', s.across, seed, s.height, (b, roll): PlaceMark[] => {
    scatterTrees(b, roll, 0.38);
    const mid = Math.floor(s.across / 2);
    const sea = shoreFrom(b, mid, mid, 0, 1);
    return [
      { kind: 'chest', x: sea.x, y: 1, z: sea.z - 1 },
      { kind: 'pier', x: sea.x, y: 0, z: sea.z },
    ];
  }, 'rock' in s ? s.rock : undefined);
}
